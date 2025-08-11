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

# Update Lambda configuration with layer, memory, and timeout
resource "null_resource" "update_adzuna_lambda_config" {
  depends_on = [module.adzuna_job_fetcher]
  
  triggers = {
    lambda_name = module.adzuna_job_fetcher.lambda_function_name
    timestamp = timestamp()
  }
  
  provisioner "local-exec" {
    interpreter = ["PowerShell", "-Command"]
    command = <<-EOT
      Write-Host "Updating Adzuna Lambda configuration..."
      
      $functionName = "${module.adzuna_job_fetcher.lambda_function_name}"
      
      Write-Host "Adding Chromium layer for eu-west-1"
      Write-Host "Setting memory to 1536 MB and timeout to 60 seconds"
      
      aws lambda update-function-configuration `
        --function-name $functionName `
        --layers "arn:aws:lambda:eu-west-2:764866452798:layer:chrome-aws-lambda:31" `
        --memory-size 1536 `
        --timeout 60 `
        --region eu-west-2
      
      Write-Host "Configuration updated successfully"
    EOT
  }
}

# Output for Adzuna Lambda ARN (needed by controller)
output "adzuna_job_fetcher_arn" {
  description = "ARN of Adzuna job fetcher Lambda"
  value       = module.adzuna_job_fetcher.lambda_arn
}

# Output for Adzuna Lambda name (needed by controller)
output "adzuna_job_fetcher_name" {
  description = "Name of Adzuna job fetcher Lambda"
  value       = module.adzuna_job_fetcher.lambda_function_name
}