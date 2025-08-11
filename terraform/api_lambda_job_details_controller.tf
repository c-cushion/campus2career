# ===== JOB DETAILS CONTROLLER LAMBDA - Complete Configuration =====

# Job details controller module
module "job_details_controller" {
  source = "./modules/api-lambda"
  
  lambda_src_name       = "job_details_controller"
  name_prefix           = "job-details-controller-${random_id.suffix.hex}"
  vpc_id                = aws_vpc.main.id
  vpc_cidr              = var.vpc_cidr
  subnet_id             = aws_subnet.private_subnet.id
  cognito_user_pool_arn = aws_cognito_user_pool.main.arn
  cors_origin           = "http://localhost:3000"
  stage_name            = "prod"
  region                = var.region
  api_name              = "job-details"
  add_api               = true  # This one needs API for frontend

  environment_variables = {
    REED_LAMBDA_NAME   = module.reed_job_fetcher.lambda_function_name
    ADZUNA_LAMBDA_NAME = module.adzuna_job_fetcher.lambda_function_name
    NODE_ENV           = var.node_env
  }
  
  depends_on = [
    module.reed_job_fetcher,
    module.adzuna_job_fetcher
  ]
}

# Apply gateway responses to the controller API
module "job_details_gateway_responses" {
  source = "./modules/api-gateway-responses"
  
  rest_api_id = module.job_details_controller.api_gateway_id
  cors_origin = "http://localhost:3000"
}

# IAM policy for Lambda-to-Lambda invocation
resource "aws_iam_policy" "job_details_invoke_policy" {
  name        = "job-details-invoke-${random_id.suffix.hex}"
  description = "Allow job details controller to invoke fetcher lambdas"
  
  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Effect = "Allow"
        Action = "lambda:InvokeFunction"
        Resource = [
          module.reed_job_fetcher.lambda_arn,
          module.adzuna_job_fetcher.lambda_arn
        ]
      }
    ]
  })
  
  depends_on = [
    module.reed_job_fetcher,
    module.adzuna_job_fetcher
  ]
}

# Attach invoke policy to controller
resource "aws_iam_role_policy_attachment" "controller_invoke_policy" {
  role       = module.job_details_controller.lambda_role_name
  policy_arn = aws_iam_policy.job_details_invoke_policy.arn
  
  depends_on = [
    module.job_details_controller,
    aws_iam_policy.job_details_invoke_policy
  ]
}

# Output the API URL for frontend
output "job_details_api_url" {
  description = "The public API URL for job details"
  value       = module.job_details_controller.api_url
}

# Output the API endpoint for reference
output "job_details_api_endpoint" {
  description = "The API endpoint path"
  value       = "POST ${module.job_details_controller.api_url}"
}