# one block per module. everyone edits their own module folder, and only
# touches this file when they need to pass something in from another module

module "data" {
  source      = "./modules/data"
  name_prefix = var.name
}

module "auth" {
  source      = "./modules/auth"
  name_prefix = var.name
}

module "api" {
  source      = "./modules/api"
  name_prefix = var.name
}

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
