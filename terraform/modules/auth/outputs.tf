# outputs this module has to expose (add them as you build it):
#   user_pool_id
#   user_pool_arn
#   app_client_id
#   cognito_domain
output "user_pool_id" {
  value = aws_cognito_user_pool.this.id
}

output "user_pool_arn" {
  value = aws_cognito_user_pool.this.arn
}

output "app_client_id" {
  value = aws_cognito_user_pool_client.web.id
}

# full hosted ui url, goes in VITE_COGNITO_DOMAIN
output "cognito_domain" {
  value = "https://${aws_cognito_user_pool_domain.this.domain}.auth.${data.aws_region.current.name}.amazoncognito.com"
}

# not in the team table, but the api's jwt authorizer needs the issuer url
# (an http api authorizer takes an issuer, not a user pool arn)
output "issuer" {
  value = "https://cognito-idp.${data.aws_region.current.name}.amazonaws.com/${aws_cognito_user_pool.this.id}"
}