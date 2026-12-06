output "github_actions_role_arn" {
  value = module.cicd.role_arn
}

output "ecr_repo_urls" {
  value = module.cicd.repo_urls
}

output "cognito_user_pool_id" {
  value = module.cognito.user_pool_id
}

output "cognito_client_id" {
  value = module.cognito.client_id
}

output "cognito_domain_url" {
  value = module.cognito.domain_url
}

output "cognito_issuer" {
  value = module.cognito.issuer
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
  value = module.api.function_name
}