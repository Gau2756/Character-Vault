variable "region" {
  type    = string
  default = "us-east-1"
}

# everything gets named with this, so we can find our stuff in the console
variable "name" {
  type    = string
  default = "character-vault"
}

# format is org/repo, set in terraform.tfvars
variable "github_repo" {
  type = string
}
