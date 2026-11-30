data "aws_caller_identity" "current" {}
data "aws_region" "current" {}

locals {
  account_id = data.aws_caller_identity.current.account_id
  region     = data.aws_region.current.name

  # the lambdas get created in other modules but they have to use these
  # exact names, otherwise the CI role cant update them
  function_names = ["${var.name_prefix}-api", "${var.name_prefix}-worker"]
}

# one repo for each lambda image
resource "aws_ecr_repository" "repo" {
  for_each = toset(["api", "worker"])

  name                 = "${var.name_prefix}-${each.key}"
  image_tag_mutability = "MUTABLE"
  force_delete         = true # lets terraform destroy work even with images in it

  image_scanning_configuration {
    scan_on_push = true
  }
}

# lets github actions get aws credentials without storing any keys.
# only one of these can exist per account, so if the account already has
# one for github this will fail and we should import it instead
resource "aws_iam_openid_connect_provider" "github" {
  url            = "https://token.actions.githubusercontent.com"
  client_id_list = ["sts.amazonaws.com"]
  # aws doesnt really check this for github anymore but older provider
  # versions still want it
  thumbprint_list = ["6938fd4d98bab03faadb97b34396831e3780aea1"]
}

resource "aws_iam_role" "github_actions" {
  name = "${var.name_prefix}-github-actions"

  # only runs from the main branch of our repo can use this role
  assume_role_policy = jsonencode({
    Version = "2012-10-17"
    Statement = [{
      Effect    = "Allow"
      Action    = "sts:AssumeRoleWithWebIdentity"
      Principal = { Federated = aws_iam_openid_connect_provider.github.arn }
      Condition = {
        StringEquals = {
          "token.actions.githubusercontent.com:aud" = "sts.amazonaws.com"
          "token.actions.githubusercontent.com:sub" = "repo:${var.github_repo}:ref:refs/heads/main"
        }
      }
    }]
  })
}

resource "aws_iam_role_policy" "ci" {
  name = "push-images-and-update-lambda"
  role = aws_iam_role.github_actions.id

  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        # aws doesnt let you limit this one to a resource, it has to be "*"
        Effect   = "Allow"
        Action   = "ecr:GetAuthorizationToken"
        Resource = "*"
      },
      {
        Effect = "Allow"
        Action = [
          "ecr:BatchCheckLayerAvailability",
          "ecr:InitiateLayerUpload",
          "ecr:UploadLayerPart",
          "ecr:CompleteLayerUpload",
          "ecr:PutImage",
        ]
        Resource = [for r in aws_ecr_repository.repo : r.arn]
      },
      {
        Effect   = "Allow"
        Action   = "lambda:UpdateFunctionCode"
        Resource = [for n in local.function_names : "arn:aws:lambda:${local.region}:${local.account_id}:function:${n}"]
      },
    ]
  })
}
