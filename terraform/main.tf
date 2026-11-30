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
    bucket       = "CHANGE-ME-state-bucket" # TODO put our real bucket name here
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
  source      = "./modules/cicd"
  name_prefix = var.name
  github_repo = var.github_repo
}
