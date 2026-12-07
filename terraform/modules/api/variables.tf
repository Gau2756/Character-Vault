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

variable "export_queue_url" {
  type        = string
  description = "URL of the PDF export SQS queue."
}

variable "export_queue_arn" {
  type        = string
  description = "ARN of the PDF export SQS queue."
}

variable "exports_bucket_name" {
  type        = string
  description = "Name of the private PDF exports bucket."
}

variable "exports_bucket_arn" {
  type        = string
  description = "ARN of the private PDF exports bucket."
}