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