# request flow: browser -> API Gateway (checks the cognito jwt) -> api lambda -> dynamodb

locals {
  # has to match the name in cicd/main.tf (function_names), or the CI role
  # cant update the function
  function_name = "${var.name_prefix}-api"
}

# ---------------------------------------------------------------- lambda image

# the newest image in ecr. the workflow has to have pushed at least one
# (run "build and push" from the actions tab with deploy_lambda turned off)
data "aws_ecr_image" "api" {
  repository_name = "${var.name_prefix}-api"
  most_recent     = true
}

# ------------------------------------------------------------------------ iam

# names here must start with character-vault- or we get AccessDenied
resource "aws_iam_role" "api" {
  name = "${var.name_prefix}-api"

  assume_role_policy = jsonencode({
    Version = "2012-10-17"
    Statement = [{
      Effect    = "Allow"
      Action    = "sts:AssumeRole"
      Principal = { Service = "lambda.amazonaws.com" }
    }]
  })
}

resource "aws_iam_role_policy" "api" {
  name = "${var.name_prefix}-api"
  role = aws_iam_role.api.id

  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Effect = "Allow"
        Action = [
          "dynamodb:GetItem",
          "dynamodb:PutItem",
          "dynamodb:UpdateItem",
          "dynamodb:DeleteItem",
          "dynamodb:Query",
          "dynamodb:BatchGetItem",
        ]
        Resource = [var.table_arn, "${var.table_arn}/index/*"]
      },
      {
        Effect   = "Allow"
        Action   = ["logs:CreateLogStream", "logs:PutLogEvents"]
        Resource = "${aws_cloudwatch_log_group.api.arn}:*"
      },
      {
        Effect   = "Allow"
        Action   = ["sqs:SendMessage"]
        Resource = var.export_queue_arn
      },
      {
        Effect   = "Allow"
        Action   = ["s3:GetObject"]
        Resource = "${var.exports_bucket_arn}/exports/*"
      },
    ]
  })
}

# ----------------------------------------------------------------------- lambda

resource "aws_cloudwatch_log_group" "api" {
  name              = "/aws/lambda/${local.function_name}"
  retention_in_days = 14
}

resource "aws_lambda_function" "api" {
  function_name = local.function_name
  role          = aws_iam_role.api.arn
  package_type  = "Image"
  image_uri     = "${var.ecr_repository_url}@${data.aws_ecr_image.api.image_digest}"

  timeout     = 15
  memory_size = 512

  environment {
    variables = {
      TABLE_NAME       = var.table_name
      EXPORT_QUEUE_URL = var.export_queue_url
      EXPORTS_BUCKET   = var.exports_bucket_name
    }
  }
  depends_on = [aws_cloudwatch_log_group.api]

  # the github workflow deploys new images with update-function-code, so
  # terraform only sets the first one and then leaves the image alone
  lifecycle {
    ignore_changes = [image_uri]
  }
}

# ------------------------------------------------------------------ api gateway

resource "aws_apigatewayv2_api" "this" {
  name          = "${var.name_prefix}-api"
  protocol_type = "HTTP"

  # api gateway answers the browser's OPTIONS preflight itself, before auth
  cors_configuration {
    allow_origins = var.allowed_origins
    allow_methods = ["GET", "POST", "PUT", "DELETE", "OPTIONS"]
    allow_headers = ["authorization", "content-type"]
    max_age       = 3600
  }
}

# the frontend sends the cognito ID token, whose "aud" is the app client id
# (an access token has no aud, so it would be rejected here)
resource "aws_apigatewayv2_authorizer" "cognito" {
  api_id           = aws_apigatewayv2_api.this.id
  name             = "cognito"
  authorizer_type  = "JWT"
  identity_sources = ["$request.header.Authorization"]

  jwt_configuration {
    issuer   = var.cognito_issuer
    audience = [var.cognito_client_id]
  }
}

resource "aws_apigatewayv2_integration" "lambda" {
  api_id                 = aws_apigatewayv2_api.this.id
  integration_type       = "AWS_PROXY"
  integration_uri        = aws_lambda_function.api.invoke_arn
  payload_format_version = "2.0"
}

# public, so the frontend (or anyone) can check the api is up
resource "aws_apigatewayv2_route" "health" {
  api_id             = aws_apigatewayv2_api.this.id
  route_key          = "GET /health"
  target             = "integrations/${aws_apigatewayv2_integration.lambda.id}"
  authorization_type = "NONE"
}

# everything else needs a valid jwt. the lambda does its own routing
# (/characters, /shared, /exports, ...), so new routes need no terraform change
resource "aws_apigatewayv2_route" "default" {
  api_id             = aws_apigatewayv2_api.this.id
  route_key          = "$default"
  target             = "integrations/${aws_apigatewayv2_integration.lambda.id}"
  authorization_type = "JWT"
  authorizer_id      = aws_apigatewayv2_authorizer.cognito.id
}

resource "aws_apigatewayv2_stage" "default" {
  api_id      = aws_apigatewayv2_api.this.id
  name        = "$default"
  auto_deploy = true

  # cheap protection against a runaway client
  default_route_settings {
    throttling_burst_limit = 50
    throttling_rate_limit  = 25
  }
}

# preflight requests carry no token, so they can't go through the jwt authorizer
resource "aws_apigatewayv2_route" "options" {
  api_id             = aws_apigatewayv2_api.this.id
  route_key          = "OPTIONS /{proxy+}"
  target             = "integrations/${aws_apigatewayv2_integration.lambda.id}"
  authorization_type = "NONE"
}

resource "aws_lambda_permission" "apigw" {
  statement_id  = "AllowApiGatewayInvoke"
  action        = "lambda:InvokeFunction"
  function_name = aws_lambda_function.api.function_name
  principal     = "apigateway.amazonaws.com"
  source_arn    = "${aws_apigatewayv2_api.this.execution_arn}/*/*"
}


