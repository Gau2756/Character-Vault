output "github_actions_role_arn" {
  value = module.cicd.role_arn
}

output "ecr_repo_urls" {
  value = module.cicd.repo_urls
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