variable "region" {
  type    = string
  default = "us-east-1"
}

# everything gets named with this, so we can find our stuff in the console
variable "name" {
  type    = string
  default = "character-vault"
}

# what the github oidc token puts after "repo:" in its sub claim (includes owner and repo ids)
variable "github_repo_sub" {
  type = string
}



#EDIT: add app_url / callback URLs

# terraform/variables.tf
variable "app_urls" {
  type    = list(string)
  default = ["http://localhost:5173/"]
}

