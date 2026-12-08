variable "name_prefix" {
  type = string
}

variable "region" {
  type        = string
  description = "Region the dashboard widgets read metrics from."
}

# from module.api
variable "api_id" {
  type        = string
  description = "ID of the HTTP API (AWS/ApiGateway metrics use the ApiId dimension)."
}

variable "api_function_name" {
  type = string
}

# from module.export
variable "worker_function_name" {
  type = string
}

variable "queue_name" {
  type = string
}

variable "dlq_name" {
  type = string
}

# everyone in this list gets a confirmation email from aws and has to click
# the link before alarms reach them (that step cant be done in terraform)
variable "alert_emails" {
  type        = list(string)
  default     = []
  description = "Email addresses subscribed to the alarm SNS topic."
}
