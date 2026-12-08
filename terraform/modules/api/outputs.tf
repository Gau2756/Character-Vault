# goes in VITE_API_URL
output "api_url" {
  value = aws_apigatewayv2_api.this.api_endpoint
}

output "api_function_name" {
  value = aws_lambda_function.api.function_name
}
# monitoring needs this for the AWS/ApiGateway metrics (ApiId dimension)
output "api_id" {
  value = aws_apigatewayv2_api.this.id
}
