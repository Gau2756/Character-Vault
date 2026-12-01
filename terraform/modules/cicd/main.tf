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

# the account already has a github oidc provider (only one is allowed per
# account), so we look it up instead of creating it. dont import it, or
# terraform destroy would delete it for everything else that uses it
data "aws_iam_openid_connect_provider" "github" {
  url = "https://token.actions.githubusercontent.com"
}

resource "aws_iam_role" "github_actions" {
  name = "${var.name_prefix}-github-actions"

  # only runs from the main branch of our repo can use this role
  assume_role_policy = jsonencode({
    Version = "2012-10-17"
    Statement = [{
      Effect    = "Allow"
      Action    = "sts:AssumeRoleWithWebIdentity"
      Principal = { Federated = data.aws_iam_openid_connect_provider.github.arn }
      Condition = {
        StringEquals = {
          "token.actions.githubusercontent.com:aud" = "sts.amazonaws.com"
          "token.actions.githubusercontent.com:sub" = "repo:${var.github_repo_sub}:ref:refs/heads/main"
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
          "ecr:BatchGetImage",
          "ecr:GetDownloadUrlForLayer",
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
