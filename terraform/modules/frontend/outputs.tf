output "site_bucket_name" {
  value       = aws_s3_bucket.site.bucket
  description = "Bucket to aws s3 sync the built frontend (frontend/dist) into."
}

output "cloudfront_domain" {
  value       = aws_cloudfront_distribution.site.domain_name
  description = "Hostname like d123abc.cloudfront.net (no https://, no trailing slash)."
}

output "cloudfront_distribution_id" {
  value       = aws_cloudfront_distribution.site.id
  description = "Needed for aws cloudfront create-invalidation after a deploy."
}
