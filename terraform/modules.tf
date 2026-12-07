# one block per module. everyone edits their own module folder, and only
# touches this file when they need to pass something in from another module
#
# cognito, data and api are wired up in main.tf instead, because they take
# values from each other. only keep a block below if terraform/modules/<name>
# exists, otherwise terraform init fails with "Unreadable module directory"

module "export" {
  source      = "./modules/export"
  name_prefix = var.name

  table_name = module.data.table_name
  table_arn  = module.data.table_arn

  worker_image_uri = "${module.cicd.repo_urls["worker"]}:${var.worker_image_tag}"
}

module "frontend" {
  source      = "./modules/frontend"
  name_prefix = var.name
}

module "monitoring" {
  source      = "./modules/monitoring"
  name_prefix = var.name
  region      = var.region

  api_id               = module.api.api_id
  api_function_name    = module.api.api_function_name
  worker_function_name = module.export.worker_function_name
  queue_name           = module.export.queue_name
  dlq_name             = module.export.dlq_name

  alert_emails = var.alert_emails
}