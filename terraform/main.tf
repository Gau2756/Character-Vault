terraform {
  required_version = ">= 1.10"

  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 5.0"
    }
  }

  # remote state so all 4 of us share it. the bucket gets made once by hand
  # with the aws cli (terraform cant create its own backend)
  backend "s3" {
    bucket       = "character-vault-tfstate-se7enb2st"
    key          = "character-vault/terraform.tfstate"
    region       = "us-east-1"
    use_lockfile = true
  }
}

provider "aws" {
  region = var.region

  default_tags {
    tags = {
      Project = "character-vault"
    }
  }
}

module "cicd" {
  source          = "./modules/cicd"
  name_prefix     = var.name
  github_repo_sub = var.github_repo_sub
}


# the deployed site plus localhost. cognito needs the trailing slash (it has
# to match redirect_uri in auth.ts exactly), cors needs it without
locals {
  app_urls = concat(var.app_urls, ["https://${module.frontend.cloudfront_domain}/"])
}

# terraform/main.tf
module "auth" {
  source        = "./modules/auth"
  name_prefix   = var.name
  callback_urls = local.app_urls
  logout_urls   = local.app_urls
}

moved {
  from = module.cognito
  to   = module.auth
}

module "api" {
  source             = "./modules/api"
  name_prefix        = var.name
  ecr_repository_url = module.cicd.repo_urls["api"]
  table_name         = module.data.table_name
  table_arn          = module.data.table_arn
  cognito_issuer     = module.auth.issuer
  cognito_client_id  = module.auth.app_client_id
  allowed_origins    = [for u in local.app_urls : trimsuffix(u, "/")]

  export_queue_url    = module.export.queue_url
  export_queue_arn    = module.export.queue_arn
  exports_bucket_name = module.export.exports_bucket_name
  exports_bucket_arn  = module.export.exports_bucket_arn
}

module "data" {
  source      = "./modules/data"
  name_prefix = var.name
}