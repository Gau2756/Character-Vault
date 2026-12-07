variable "name_prefix" {
  type = string
}

# from module.cicd.repo_urls["api"]
variable "ecr_repository_url" {
  type = string
}

# from module.data
variable "table_name" {
  type = string
}

variable "table_arn" {
  type = string
}

# from module.cognito
variable "cognito_issuer" {
  type = string
}

variable "cognito_client_id" {
  type = string
}

# browser origins allowed to call the api: no trailing slash
# (http://localhost:5173, not http://localhost:5173/)
variable "allowed_origins" {
  type = list(string)
}