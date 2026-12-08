# modules

One folder per piece of the app. Edit your own folder, and ask in discord
before changing someone else's.

| module | who | has to give back (outputs) | needs from other modules (variables) |
| --- | --- | --- | --- |
| cicd | ethan | role_arn, repo_urls | nothing (done) |
| data | kang | table_name, table_arn | nothing |
| auth | kang | user_pool_id, user_pool_arn, app_client_id, cognito_domain | cloudfront_domain (for the login callback and logout urls) |
| export | gautam (+ismail) | queue_url, queue_arn, dlq_arn, exports_bucket_name, exports_bucket_arn, worker_function_name | table_name, table_arn |
| api | kang | api_url, api_function_name | table_name, table_arn, user_pool_arn, queue_url, queue_arn, exports_bucket_name, exports_bucket_arn, cloudfront_domain (for cors) |
| frontend | ismail | site_bucket_name, cloudfront_domain, cloudfront_distribution_id | nothing |
| monitoring | ismail | sns_topic_arn, dashboard_name | api_id, api_function_name, worker_function_name, queue_name, dlq_name, alert_emails |

Order that works with no loops: frontend, data, export, auth, api, monitoring.

## what the frontend needs

`frontend/.env.example` wants these, so these are the outputs that matter most:

| frontend variable | comes from |
| --- | --- |
| VITE_API_URL | api module, `api_url` |
| VITE_COGNITO_DOMAIN | auth module, `cognito_domain` (full hostname like `xxx.auth.us-east-1.amazoncognito.com`, no https://) |
| VITE_COGNITO_CLIENT_ID | auth module, `app_client_id` |
| VITE_COGNITO_USER_POOL_ID | auth module, `user_pool_id` |
| VITE_AWS_REGION | `us-east-1` |

The cognito app client needs the cloudfront url and `http://localhost:5173`
as callback and logout urls, so local dev works too.

## rules

- Start every resource name with `${var.name_prefix}-` (so it becomes
  `character-vault-...`). The team IAM policy only allows roles and policies
  with that name, so anything else gets AccessDenied.
- The two Lambda functions have to be named `character-vault-api` and
  `character-vault-worker`, or CI cant update them.
- Lambda `image_uri` uses the ECR url from `terraform output ecr_repo_urls`
  plus a tag, and the resource needs `lifecycle { ignore_changes = [image_uri] }`
  so `terraform apply` doesnt undo what CI deployed.
- Lambda execution roles live in an `iam.tf` inside the api and export
  modules (ethan writes those). They take the table, queue and bucket arns
  in as variables.
- Before a PR run `terraform fmt -recursive` and `terraform validate`.
