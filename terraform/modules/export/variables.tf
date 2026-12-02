variable "name_prefix" {
  type        = string
  description = "Prefix used for AWS resource names."
}

variable "table_name" {
  type        = string
  description = "Name of the DynamoDB character table."
}

variable "table_arn" {
  type        = string
  description = "ARN of the DynamoDB character table."
}

variable "worker_image_uri" {
  type        = string
  description = "ECR image URI for the PDF export worker."
}