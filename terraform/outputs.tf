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