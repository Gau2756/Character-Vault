# Character Vault

Character Vault is a cloud-based character management application for tabletop role-playing games. Users can create, edit, delete, share, and export character sheets through a web interface backed by serverless AWS infrastructure.

## Features

- User registration and authentication through Amazon Cognito.
- Character creation, editing, and deletion.
- Persistent character storage using DynamoDB.
- Read-only character sharing between users.
- Asynchronous PDF character sheet generation.
- Automated backend deployment using GitHub Actions.
- Infrastructure provisioning using Terraform.
- Application monitoring and email alerts.

## Technology Stack

| Component | Technology |
|---|---|
| Frontend | React, TypeScript, Vite |
| Backend | Python, AWS Lambda |
| API | Amazon API Gateway |
| Authentication | Amazon Cognito |
| Database | Amazon DynamoDB |
| Message queue | Amazon SQS |
| PDF generation | ReportLab |
| Storage | Amazon S3 |
| Frontend hosting | Amazon CloudFront |
| Container registry | Amazon ECR |
| Infrastructure as code | Terraform |
| CI/CD | GitHub Actions |
| Monitoring | Amazon CloudWatch, Amazon SNS |

## Repository Structure

```text
Character-Vault/
├── .github/
│   └── workflows/
├── backend/
│   ├── api/
│   └── worker/
├── frontend/
│   ├── src/
│   └── package.json
├── terraform/
│   ├── modules/
│   ├── main.tf
│   ├── modules.tf
│   ├── variables.tf
│   └── outputs.tf
└── README.md
```

## Prerequisites

Install the following tools before setting up the application:

- Git
- AWS CLI v2
- Terraform 1.10 or later
- Docker with Buildx support
- Node.js 22.12 or later and npm

An AWS account with sufficient permissions to provision and manage the application's resources is also required.

The application is deployed in the `us-east-1` AWS region.

## 1. Initial Setup

Clone the repository:

```bash
git clone https://github.com/Gau2756/Character-Vault.git
cd Character-Vault
```

Configure AWS credentials using your assigned AWS credentials or authentication method:

```bash
aws configure
```

Verify that AWS authentication is working:

```bash
aws sts get-caller-identity
```

Set the default AWS region:

```bash
export AWS_DEFAULT_REGION=us-east-1
```

### Terraform Configuration

Navigate to the Terraform directory:

```bash
cd terraform
```

Create a `terraform.tfvars` file if one does not already exist:

```hcl
github_repo_sub = "YOUR_GITHUB_REPOSITORY_SUBJECT"

alert_emails = [
  "your-email@example.com"
]
```

The `github_repo_sub` value must match the GitHub OIDC subject expected by the CI/CD IAM role.

The `alert_emails` variable contains the email addresses that should receive monitoring notifications.

The project uses an S3 remote backend for shared Terraform state. The configured state bucket must already exist, and the deploying AWS identity must have permission to access it.

For deployment into a different AWS account, configure an appropriate remote state bucket and update the backend configuration before initializing Terraform.

Initialize and validate Terraform:

```bash
terraform init
terraform fmt -check -recursive
terraform validate
```

## 2. Backend and Infrastructure Deployment

### First-Time Deployment

Skip the ECR bootstrap steps if the container repositories and required images already exist.

The API and worker Lambda functions use container images stored in Amazon ECR. These images must exist before the Lambda functions can be created.

Provision the CI/CD infrastructure first:

```bash
terraform plan -target=module.cicd
terraform apply -target=module.cicd
```

Retrieve the ECR repository URLs:

```bash
terraform output -json ecr_repo_urls
```

Return to the repository root:

```bash
cd ..
```

Set the AWS account ID and container registry:

```bash
AWS_ACCOUNT_ID=$(aws sts get-caller-identity \
  --query Account --output text)

REGISTRY="$AWS_ACCOUNT_ID.dkr.ecr.us-east-1.amazonaws.com"

IMAGE_TAG=$(git rev-parse HEAD)
```

Authenticate Docker with Amazon ECR:

```bash
aws ecr get-login-password --region us-east-1 | \
  docker login --username AWS \
  --password-stdin "$REGISTRY"
```

Build the API container image:

```bash
docker build \
  --platform linux/amd64 \
  --provenance=false \
  -t "$REGISTRY/character-vault-api:$IMAGE_TAG" \
  backend/api
```

Build the PDF worker container image:

```bash
docker build \
  --platform linux/amd64 \
  --provenance=false \
  -t "$REGISTRY/character-vault-worker:$IMAGE_TAG" \
  backend/worker
```

Push both images to ECR:

```bash
docker push "$REGISTRY/character-vault-api:$IMAGE_TAG"

docker push "$REGISTRY/character-vault-worker:$IMAGE_TAG"
```

### Provision the Remaining Infrastructure

Navigate back to the Terraform directory:

```bash
cd terraform
```

Set `worker_image_tag` in `terraform.tfvars` to the tag of the worker image uploaded in the previous step:

```hcl
worker_image_tag = "YOUR_IMAGE_TAG"
```

Alternatively, pass the image tag directly when creating the Terraform plan:

```bash
terraform plan \
  -var="worker_image_tag=$IMAGE_TAG" \
  -out=deployment.tfplan
```

Review the plan before applying it:

```bash
terraform apply deployment.tfplan
```

If the image tag is already configured in `terraform.tfvars`, use:

```bash
terraform plan -out=deployment.tfplan
terraform apply deployment.tfplan
```

Terraform provisions the application's AWS resources, including:

- Cognito user pool and application client.
- API Gateway and API Lambda.
- DynamoDB table.
- SQS export queue and dead-letter queue.
- PDF worker Lambda.
- Private PDF exports bucket.
- Private frontend bucket and CloudFront distribution.
- IAM roles and permissions.
- CloudWatch dashboard and alarms.
- SNS notification topic.

Retrieve the deployment outputs:

```bash
terraform output
```

## 3. Frontend Configuration

The frontend requires environment variables containing the deployed API and Cognito configuration.

From the Terraform directory, generate the frontend environment file:

```bash
cat > ../frontend/.env.local <<EOF
VITE_API_URL=$(terraform output -raw api_url)
VITE_COGNITO_DOMAIN=$(terraform output -raw cognito_domain_url)
VITE_COGNITO_CLIENT_ID=$(terraform output -raw cognito_client_id)
VITE_COGNITO_USER_POOL_ID=$(terraform output -raw cognito_user_pool_id)
VITE_AWS_REGION=us-east-1
EOF
```

The resulting file should contain:

```env
VITE_API_URL=https://your-api.execute-api.us-east-1.amazonaws.com
VITE_COGNITO_DOMAIN=https://your-domain.auth.us-east-1.amazoncognito.com
VITE_COGNITO_CLIENT_ID=your-client-id
VITE_COGNITO_USER_POOL_ID=your-user-pool-id
VITE_AWS_REGION=us-east-1
```

Vite embeds these variables into the frontend at build time. If any of these values change, the frontend must be rebuilt and redeployed.

Do not commit local environment files containing private configuration or credentials.

## 4. Running the Frontend Locally

From the repository root:

```bash
cd frontend
npm ci
npm run dev
```

Open:

```text
http://localhost:5173/
```

The local frontend communicates with the deployed AWS backend using the configured environment variables.

The AWS infrastructure must already be running for authentication, character management, sharing, and PDF exports to function.

## 5. Deploying the Frontend (S3 + CloudFront)

After running `terraform apply` in `terraform/`, retrieve the frontend deployment information.

From the repository root:

```bash
cd terraform

BUCKET=$(terraform output -raw site_bucket_name)
DIST=$(terraform output -raw cloudfront_distribution_id)

terraform output -raw app_url
```

Ensure `frontend/.env.local` has been configured using the Terraform outputs.

Build the frontend:

```bash
cd ../frontend

npm ci
npm run build
```

Upload the compiled frontend to S3:

```bash
aws s3 sync dist/ "s3://$BUCKET" --delete
```

Invalidate the CloudFront cache:

```bash
aws cloudfront create-invalidation \
  --distribution-id "$DIST" \
  --paths "/*"
```

Wait for the cache invalidation to complete before testing the updated website.

Retrieve the live application URL:

```bash
cd ../terraform
terraform output -raw app_url
```

The CloudFront URL is automatically added to the Cognito callback and logout URLs and the API CORS origins, alongside `http://localhost:5173/`.

The frontend S3 bucket is private and is accessed by CloudFront through Origin Access Control.

## 6. CI/CD Pipeline

Backend deployment is automated using GitHub Actions.

When relevant backend changes are pushed to the `main` branch, the workflow:

1. Authenticates with AWS using GitHub OpenID Connect.
2. Builds the API and worker Docker container images.
3. Tags each image with the Git commit SHA.
4. Pushes the images to Amazon ECR.
5. Updates the corresponding Lambda functions.

The workflow can be viewed under the **Actions** tab of the GitHub repository.

Terraform manages the Lambda infrastructure, while GitHub Actions manages subsequent container image deployments.

Frontend deployment is performed separately using the S3 and CloudFront deployment instructions above.

Infrastructure changes require a separate Terraform plan and apply:

```bash
cd terraform

terraform init
terraform validate
terraform plan -out=update.tfplan
terraform apply update.tfplan
```

Review the Terraform plan before applying any infrastructure changes.

## 7. Verifying the Deployment

### API Health Check

From the Terraform directory:

```bash
API_URL=$(terraform output -raw api_url)

curl -i "$API_URL/health"
```

The health endpoint should return HTTP `200 OK`.

Verify that protected endpoints reject unauthenticated requests:

```bash
curl -i "$API_URL/characters"
```

The protected endpoint should return HTTP `401 Unauthorized`.

### Application Verification

Open the deployed CloudFront URL and verify the following:

- [ ] Register a new account and verify the email address.
- [ ] Sign in through Cognito.
- [ ] Create a character.
- [ ] Edit and save character information.
- [ ] Refresh the page and verify that changes persist.
- [ ] Share a character with another registered user.
- [ ] Verify that the recipient has read-only access.
- [ ] Revoke character sharing.
- [ ] Export a character as a PDF.
- [ ] Download and open the generated PDF.
- [ ] Delete a character.
- [ ] Sign out.

### PDF Export Request Flow

PDF generation is performed asynchronously:

1. The frontend submits an export request to the API.
2. The API creates an export job in DynamoDB with a `QUEUED` status.
3. The API sends a message to the SQS export queue.
4. SQS triggers the worker Lambda.
5. The worker retrieves the character from DynamoDB and generates a PDF using ReportLab.
6. The worker uploads the PDF to the private exports bucket and updates the job status to `DONE`.
7. The frontend polls the API for the job status.
8. The API returns a presigned S3 download URL valid for five minutes.

Messages that repeatedly fail processing are moved to the dead-letter queue for investigation.

## 8. Monitoring

The application uses Amazon CloudWatch for monitoring and Amazon SNS for email notifications.

### CloudWatch Dashboard

Navigate to:

```text
AWS Console → CloudWatch → Dashboards → character-vault
```

The dashboard displays:

- API Gateway 4xx and 5xx errors.
- API Gateway request latency.
- API and worker Lambda errors.
- Lambda execution duration.
- Export queue depth.
- Dead-letter queue depth.

### CloudWatch Alarms

The following alarms notify the team through the `character-vault-alerts` SNS topic:

| Alarm | Condition |
|---|---|
| `character-vault-api-5xx` | API Gateway server errors |
| `character-vault-api-errors` | API Lambda execution errors |
| `character-vault-worker-errors` | Worker Lambda execution errors |
| `character-vault-export-dlq-not-empty` | Messages in the export dead-letter queue |

Everyone listed in `alert_emails` in `terraform.tfvars` receives an AWS subscription confirmation email after the first apply. Recipients must confirm their subscriptions before receiving alerts.

Check alarm states using the AWS CLI:

```bash
aws cloudwatch describe-alarms \
  --alarm-name-prefix character-vault \
  --region us-east-1 \
  --query 'MetricAlarms[*].{Name:AlarmName,State:StateValue}' \
  --output table
```

### Application Logs

View API Lambda logs:

```bash
aws logs tail /aws/lambda/character-vault-api \
  --since 1h \
  --region us-east-1
```

View PDF worker logs:

```bash
aws logs tail /aws/lambda/character-vault-worker \
  --since 1h \
  --region us-east-1
```

Add `--follow` to continuously stream new log entries.

### Failed PDF Exports

If an export fails repeatedly:

1. Inspect the message in `character-vault-export-dlq` using the SQS console.
2. Review the worker Lambda logs in CloudWatch.
3. Identify and resolve the underlying issue.
4. Deploy the corrected worker image.
5. Use **Start DLQ redrive** in the SQS console to return eligible failed messages to the export queue.

A job may remain in the `QUEUED` state if its message reaches the dead-letter queue without the worker updating its status.

## 9. Troubleshooting

| Issue | Possible Solution |
|---|---|
| Cognito login fails | Verify the frontend environment variables and Cognito callback URLs. Rebuild the frontend after configuration changes. |
| Browser reports a network error | Check the API URL, Cognito domain, AWS region, and browser network logs. |
| API returns HTTP 401 | Verify that the user is authenticated and the JWT has not expired. |
| Sharing returns HTTP 403 | Ensure the user's email address has been verified through Cognito. |
| Frontend changes do not appear | Rebuild the frontend, upload `dist/` to S3, and invalidate CloudFront. |
| Lambda image deployment fails | Verify that the image exists in ECR and was built for `linux/amd64` with provenance disabled. |
| PDF export remains queued | Inspect the export queue, worker Lambda logs, IAM permissions, and dead-letter queue. |
| Terraform state cannot be accessed | Verify AWS credentials and permissions for the remote state bucket. |
| Email alerts are not received | Confirm the SNS email subscription. |

## 10. Teardown

**Warning:** Destroying the infrastructure permanently removes application resources and may delete registered users, saved characters, sharing records, and generated PDFs. Back up any required data before proceeding.

Coordinate with all team members before destroying shared infrastructure.

### Stop Application Usage

Ensure that no users are actively using the application and that no GitHub Actions deployment is currently running.

Wait for any outstanding PDF export jobs to finish.

### Empty S3 Buckets

Terraform may be unable to delete non-empty S3 buckets unless `force_destroy` is enabled.

From the repository root:

```bash
cd terraform

SITE_BUCKET=$(terraform output -raw site_bucket_name)
EXPORTS_BUCKET=$(terraform output -raw exports_bucket_name)
```

Verify the bucket names before deleting their contents:

```bash
echo "$SITE_BUCKET"
echo "$EXPORTS_BUCKET"
```

Delete the frontend files and generated PDFs:

```bash
aws s3 rm "s3://$SITE_BUCKET" --recursive

aws s3 rm "s3://$EXPORTS_BUCKET" --recursive
```

### Remove ECR Container Images

Non-empty ECR repositories may also prevent Terraform from completing the teardown.

If necessary, delete the container images from the following repositories using the Amazon ECR console:

```text
character-vault-api
character-vault-worker
```

Alternatively, use the AWS CLI:

```bash
for REPO in character-vault-api character-vault-worker; do
  IMAGES=$(aws ecr list-images \
    --repository-name "$REPO" \
    --query 'imageIds[*].imageDigest' \
    --output text)

  for DIGEST in $(echo "$IMAGES" | tr '\t' '\n' | sort -u); do
    aws ecr batch-delete-image \
      --repository-name "$REPO" \
      --image-ids imageDigest="$DIGEST"
  done
done
```

### Destroy AWS Infrastructure

Generate and review a destruction plan:

```bash
terraform plan -destroy -out=destroy.tfplan
```

After confirming that the plan contains only the intended project resources, apply it:

```bash
terraform apply destroy.tfplan
```

CloudFront distributions may take several minutes to disable and delete.

Verify that Terraform no longer manages any application resources:

```bash
terraform state list
```

### Remote State and Remaining Resources

The remote Terraform state bucket is managed separately from the application infrastructure. Do not delete it before Terraform destruction has completed.

If the remote state bucket was created exclusively for this project and is no longer needed, it can be removed separately after confirming that no other deployments depend on it.

Check the AWS console for any remaining resources, including:

- CloudWatch log groups created automatically by Lambda.
- S3 buckets.
- ECR repositories.
- Lambda functions.
- CloudFront distributions.
- DynamoDB tables.
- SQS queues.
- Cognito user pools.
- SNS topics.

Remove any remaining project-specific resources that are no longer required.

## Security

- Authentication is managed by Amazon Cognito.
- Protected API endpoints require valid JWTs.
- Character ownership and sharing permissions are enforced by the backend.
- Frontend and PDF storage buckets are private.
- PDF downloads use temporary presigned S3 URLs.
- Lambda functions use scoped IAM permissions.
- GitHub Actions authenticates with AWS using OpenID Connect instead of permanent AWS access keys.
- Application traffic uses HTTPS.

## Team

CS 1660 / 2060 Final Project

| Team Member | Responsibilities |
|---|---|
| Gautam Udupa | Frontend, PDF worker, export infrastructure |
| Kang Shin Young | Backend API, authentication, database |
| Ethan He | Terraform, IAM, CI/CD |
| Ismail Miloua | Frontend hosting, monitoring |


## LLM Usage
