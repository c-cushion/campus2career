# ===== ADZUNA JOB FETCHER LAMBDA - Complete Configuration =====

# Adzuna job fetcher module
module "adzuna_job_fetcher" {
  source = "./modules/api-lambda"
  
  lambda_src_name       = "adzuna_job_fetcher"
  name_prefix           = "adzuna-job-fetcher-${random_id.suffix.hex}"
  vpc_id                = aws_vpc.main.id
  vpc_cidr              = var.vpc_cidr
  subnet_id             = aws_subnet.private_subnet.id
  cognito_user_pool_arn = aws_cognito_user_pool.main.arn
  cors_origin           = "http://localhost:3000"
  region                = var.region
  api_name              = "adzuna-job"
  add_api               = false  # No API needed

  environment_variables = {
    ADZUNA_API_ENDPOINT = "https://api.adzuna.com/v1/api"
    ADZUNA_API_KEY      = module.adzuna_api_secret.secret_name
    NODE_ENV            = var.node_env
    SCRAPER_EC2_IP      = module.ec2_scraper.private_ip
    SCRAPER_EC2_PORT    = "3000"     

 
  }
}

# Attach Adzuna secret access policy to Lambda
resource "aws_iam_role_policy_attachment" "adzuna_fetcher_secret_access" {
  role       = module.adzuna_job_fetcher.lambda_role_name
  policy_arn = module.adzuna_api_secret.access_policy_arn
  
  depends_on = [
    module.adzuna_job_fetcher,
    module.adzuna_api_secret
  ]
}


# Output for Adzuna Lambda ARN (needed by controller)
output "adzuna_job_fetcher_arn" {
  description = "ARN of Adzuna job fetcher Lambdaddddddd"
  value       = module.adzuna_job_fetcher.lambda_arn
}

# Output for Adzuna Lambda name (needed by controller)
output "adzuna_job_fetcher_name" {
  description = "Name of Adzuna job fetcher Lambda"
  value       = module.adzuna_job_fetcher.lambda_function_name
}