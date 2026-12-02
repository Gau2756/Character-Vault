# gautam: the export resources go in this file
# see ../README.md for what this module has to take in and give back

#SQS
resource "aws_sqs_queue" "export_dlq" {
  name                      = "${var.name_prefix}-export-dlq"
  message_retention_seconds = 1209600
  sqs_managed_sse_enabled   = true
}

resource "aws_sqs_queue" "export_queue" {
  name                       = "${var.name_prefix}-export-queue"
  visibility_timeout_seconds = 180
  message_retention_seconds  = 345600
  sqs_managed_sse_enabled    = true

  redrive_policy = jsonencode({
    deadLetterTargetArn = aws_sqs_queue.export_dlq.arn
    maxReceiveCount     = 3
  })
}

resource "aws_sqs_queue_redrive_allow_policy" "export_dlq" {
  queue_url = aws_sqs_queue.export_dlq.id

  redrive_allow_policy = jsonencode({
    redrivePermission = "byQueue"
    sourceQueueArns   = [aws_sqs_queue.export_queue.arn]
  })
}

# S3 Bucket for frontend
# Private bucket for generated character sheet PDFs
resource "aws_s3_bucket" "exports" {
  bucket_prefix = "${var.name_prefix}-exports-"
}

# Block all public access
resource "aws_s3_bucket_public_access_block" "exports" {
  bucket = aws_s3_bucket.exports.id

  block_public_acls       = true
  block_public_policy     = true
  ignore_public_acls      = true
  restrict_public_buckets = true
}

# Disable object ACLs
resource "aws_s3_bucket_ownership_controls" "exports" {
  bucket = aws_s3_bucket.exports.id

  rule {
    object_ownership = "BucketOwnerEnforced"
  }
}

# Encrypt exported PDFs at rest
resource "aws_s3_bucket_server_side_encryption_configuration" "exports" {
  bucket = aws_s3_bucket.exports.id

  rule {
    apply_server_side_encryption_by_default {
      sse_algorithm = "AES256"
    }
  }
}

# PDF export worker Lambda
resource "aws_lambda_function" "worker" {
  function_name = "${var.name_prefix}-worker"
  role          = aws_iam_role.worker.arn

  package_type = "Image"
  image_uri    = var.worker_image_uri

  architectures = ["x86_64"]
  memory_size   = 512
  timeout       = 30

  environment {
    variables = {
      TABLE_NAME     = var.table_name
      EXPORTS_BUCKET = aws_s3_bucket.exports.bucket
    }
  }

  lifecycle {
    ignore_changes = [image_uri]
  }

  depends_on = [
    aws_iam_role_policy.worker,
    aws_iam_role_policy_attachment.worker_logs
  ]
}

# Trigger the worker whenever an export request arrives
resource "aws_lambda_event_source_mapping" "export_queue" {
  event_source_arn = aws_sqs_queue.export_queue.arn
  function_name    = aws_lambda_function.worker.arn

  batch_size = 1
  enabled    = true
}