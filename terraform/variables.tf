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


variable "worker_image_tag" {
  type        = string
  description = "Initial ECR image tag for the PDF export worker."
  default     = "b8f3d702c149070732e996c73b972f6045743dbf"
}

#EDIT: add app_url / callback URLs

# terraform/variables.tf
variable "app_urls" {
  type    = list(string)
  default = ["http://localhost:5173/"]
}


# who gets the alarm emails (each person clicks the aws confirmation link once)
variable "alert_emails" {
  type    = list(string)
  default = []
}
