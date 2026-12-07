# one block per module. everyone edits their own module folder, and only
# touches this file when they need to pass something in from another module
#
# cognito, data and api are wired up in main.tf instead, because they take
# values from each other. only keep a block below if terraform/modules/<name>
# exists, otherwise terraform init fails with "Unreadable module directory"

module "export" {
  source      = "./modules/export"
  name_prefix = var.name
}

module "frontend" {
  source      = "./modules/frontend"
  name_prefix = var.name
}

module "monitoring" {
  source      = "./modules/monitoring"
  name_prefix = var.name
}