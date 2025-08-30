# save_job_lambda.tf - Lambda function and API for saving jobs

module "save_job_api" {
  source = "./modules/api-lambda"

  lambda_src_name       = "save_job"
  name_prefix           = "save-job-${random_id.suffix.hex}"
  vpc_id                = aws_vpc.main.id
  vpc_cidr              = var.vpc_cidr
  subnet_id             = aws_subnet.private_subnet.id
  cognito_user_pool_arn = aws_cognito_user_pool.main.arn
  cors_origin           = "*"
  stage_name            = "prod"
  region                = var.region
  api_name              = "save-job"
  add_api               = true

  environment_variables = {
    SAVED_JOBS_TABLE_NAME = aws_dynamodb_table.saved_jobs.name
  }
}

# Attach DynamoDB policy to Save Job Lambda
resource "aws_iam_role_policy_attachment" "save_job_dynamodb" {
  role       = module.save_job_api.lambda_role_name
  policy_arn = aws_iam_policy.save_job_dynamodb.arn
  
  depends_on = [
    module.save_job_api,
    aws_iam_policy.save_job_dynamodb
  ]
}

# Outputs
output "save_job_api_endpoint" {
  value       = module.save_job_api.api_url
  description = "API endpoint for saving jobs"
}

output "save_job_lambda_name" {
  value       = module.save_job_api.lambda_function_name
  description = "Name of the Save Job Lambda function"
}

output "save_job_lambda_role" {
  value       = module.save_job_api.lambda_role_name
  description = "IAM role name for Save Job Lambda"
}