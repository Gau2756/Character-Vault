# outputs this module has to expose (add them as you build it):
#   table_name
#   table_arn

output "table_name" {
  value = aws_dynamodb_table.this.name
}

# the api lambda's iam policy needs this, plus "<arn>/index/*" for the GSI
output "table_arn" {
  value = aws_dynamodb_table.this.arn
}