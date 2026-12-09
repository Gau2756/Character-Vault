# Character-Vault



![Untitled](https://github.com/user-attachments/assets/c121557d-9816-4ed6-8599-a38a47979c70)


## Deploying the frontend (S3 + CloudFront)

After `terraform apply` in `terraform/`:

```bash
cd terraform
BUCKET=$(terraform output -raw site_bucket_name)
DIST=$(terraform output -raw cloudfront_distribution_id)
terraform output -raw app_url   # the live site

# fill in frontend/.env from the terraform outputs first (see frontend/.env.example)
cd ../frontend
npm ci && npm run build
aws s3 sync dist/ "s3://$BUCKET" --delete
aws cloudfront create-invalidation --distribution-id "$DIST" --paths "/*"
```

The CloudFront URL is added to the Cognito callback/logout URLs and the API
CORS origins automatically, alongside `http://localhost:5173/`.

## Monitoring

- Dashboard: CloudWatch -> Dashboards -> `character-vault`
  (API 5xx/4xx and latency, Lambda errors and duration, queue and DLQ depth).
- Alarms (email the team through the `character-vault-alerts` SNS topic):
  any API 5xx, any API or worker Lambda error, any message in the export DLQ.
- Everyone in `alert_emails` (terraform.tfvars) gets an AWS confirmation email
  after the first apply and has to click the link once.
- Failed exports: look at the message in `character-vault-export-dlq`, fix the
  bug, then use "Start DLQ redrive" in the SQS console.
