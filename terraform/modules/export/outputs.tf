# outputs this module has to expose (add them as you build it):
#   queue_url
#   queue_arn
#   dlq_arn
#   exports_bucket_name
#   exports_bucket_arn
#   worker_function_name
output "queue_url" {
  value       = aws_sqs_queue.export_queue.url
  description = "URL of the PDF export queue."
}

output "queue_arn" {
  value       = aws_sqs_queue.export_queue.arn
  description = "ARN of the PDF export queue."
}

output "dlq_arn" {
  value       = aws_sqs_queue.export_dlq.arn
  description = "ARN of the export dead-letter queue."
}

output "queue_name" {
  value       = aws_sqs_queue.export_queue.name
  description = "Name of the PDF export queue."
}

output "dlq_name" {
  value       = aws_sqs_queue.export_dlq.name
  description = "Name of the export dead-letter queue."
}

#S3
output "exports_bucket_name" {
  value       = aws_s3_bucket.exports.bucket
  description = "Name of the private PDF exports bucket."
}

output "exports_bucket_arn" {
  value       = aws_s3_bucket.exports.arn
  description = "ARN of the private PDF exports bucket."
}

output "worker_function_name" {
  value       = aws_lambda_function.worker.function_name
  description = "Name of the PDF export worker Lambda."
}