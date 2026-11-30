output "role_arn" {
  value = aws_iam_role.github_actions.arn
}

output "repo_urls" {
  value = { for k, r in aws_ecr_repository.repo : k => r.repository_url }
}
