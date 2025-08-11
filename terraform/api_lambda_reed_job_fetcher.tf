# ===== REED JOB FETCHER LAMBDA - Complete Configuration =====

# Reed job fetcher module
module "reed_job_fetcher" {
  source = "./modules/api-lambda"
  
  lambda_src_name       = "reed_job_fetcher"
  name_prefix           = "reed-job-fetcher-${random_id.suffix.hex}"
  vpc_id                = aws_vpc.main.id
  vpc_cidr              = var.vpc_cidr
  subnet_id             = aws_subnet.private_subnet.id
  cognito_user_pool_arn = aws_cognito_user_pool.main.arn
  cors_origin           = "http://localhost:3000"
  region                = var.region
  api_name              = "reed-job"
  add_api               = false  # No API needed

  environment_variables = {
    REED_API_ENDPOINT = "https://www.reed.co.uk/api/1.0"
    REED_API_KEY      = module.reed_api_secret.secret_name
    NODE_ENV          = var.node_env
  }
}

# Attach Reed secret access policy to Lambda
resource "aws_iam_role_policy_attachment" "reed_fetcher_secret_access" {
  role       = module.reed_job_fetcher.lambda_role_name
  policy_arn = module.reed_api_secret.access_policy_arn
  
  depends_on = [
    module.reed_job_fetcher,
    module.reed_api_secret
  ]
}

# Output for Reed Lambda ARN (needed by controller)
output "reed_job_fetcher_arn" {
  description = "ARN of Reed job fetcher Lambda"
  value       = module.reed_job_fetcher.lambda_arn
}

# Output for Reed Lambda name (needed by controller)
output "reed_job_fetcher_name" {
  description = "Name of Reed job fetcher Lambda"
  value       = module.reed_job_fetcher.lambda_function_name
}