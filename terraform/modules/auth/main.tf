# fill out this folder
data "aws_caller_identity" "current" {}
data "aws_region" "current" {}

# users sign up and sign in with their email address
resource "aws_cognito_user_pool" "this" {
  name = "${var.name_prefix}-users"

  username_attributes      = ["email"]
  auto_verified_attributes = ["email"]

  password_policy {
    minimum_length    = 8
    require_lowercase = true
    require_uppercase = true
    require_numbers   = true
    require_symbols   = false
  }

  account_recovery_setting {
    recovery_mechanism {
      name     = "verified_email"
      priority = 1
    }
  }

  # anyone can self-register (the app's "Sign In / Register" button relies on this)
  admin_create_user_config {
    allow_admin_create_user_only = false
  }
}

# hosted UI lives at https://<domain>.auth.<region>.amazoncognito.com
# prefix must be unique per region, so the account id is added to it
resource "aws_cognito_user_pool_domain" "this" {
  domain       = "${var.name_prefix}-${data.aws_caller_identity.current.account_id}"
  user_pool_id = aws_cognito_user_pool.this.id
}

# public client for the react app: no secret, oidc-client-ts does PKCE
resource "aws_cognito_user_pool_client" "web" {
  name            = "${var.name_prefix}-web"
  user_pool_id    = aws_cognito_user_pool.this.id
  generate_secret = false

  allowed_oauth_flows_user_pool_client = true
  allowed_oauth_flows                  = ["code"]
  allowed_oauth_scopes                 = ["openid", "email", "profile"]
  supported_identity_providers         = ["COGNITO"]

  # must match redirect_uri / logout_uri in frontend/src/services/auth.ts
  # exactly, including the trailing slash
  callback_urls = var.callback_urls
  logout_urls   = var.logout_urls

  # refresh token flow is what automaticSilentRenew uses
  explicit_auth_flows = [
    "ALLOW_USER_SRP_AUTH",
    "ALLOW_REFRESH_TOKEN_AUTH",
  ]

  prevent_user_existence_errors = "ENABLED"
  enable_token_revocation       = true

  id_token_validity      = 60
  access_token_validity  = 60
  refresh_token_validity = 30

  token_validity_units {
    id_token      = "minutes"
    access_token  = "minutes"
    refresh_token = "days"
  }
}