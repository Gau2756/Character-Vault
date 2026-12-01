variable "name_prefix" {
  type = string
}

variable "github_repo_sub" {
  description = "the repo as it appears in the oidc sub claim, with owner and repo ids"
  type        = string
}
