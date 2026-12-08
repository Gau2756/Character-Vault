output "github_actions_role_arn" {
  value = module.cicd.role_arn
}

output "ecr_repo_urls" {
  value = module.cicd.repo_urls
}


#export stuff
output "export_queue_url" {
  value = module.export.queue_url
}

output "export_queue_arn" {
  value = module.export.queue_arn
}

output "export_dlq_arn" {
  value = module.export.dlq_arn
}

output "exports_bucket_name" {
  value = module.export.exports_bucket_name
}

output "worker_function_name" {
  value = module.export.worker_function_name
}
output "cognito_user_pool_id" {
  value = module.auth.user_pool_id
}

output "cognito_client_id" {
  value = module.auth.app_client_id
}

output "cognito_domain_url" {
  value = module.auth.cognito_domain
}

output "cognito_issuer" {
  value = module.auth.issuer
}

output "dynamodb_table_name" {
  value = module.data.table_name
}

output "dynamodb_table_arn" {
  value = module.data.table_arn
}

# goes in VITE_API_URL
output "api_url" {
  value = module.api.api_url
}

output "api_function_name" {
  value = module.api.api_function_name
}

# frontend hosting
output "site_bucket_name" {
  value = module.frontend.site_bucket_name
}

output "cloudfront_distribution_id" {
  value = module.frontend.cloudfront_distribution_id
}

# the live site. also already added to cognito callbacks and api cors
output "app_url" {
  value = "https://${module.frontend.cloudfront_domain}/"
}

# monitoring
output "sns_topic_arn" {
  value = module.monitoring.sns_topic_arn
}

output "dashboard_name" {
  value = module.monitoring.dashboard_name
}
