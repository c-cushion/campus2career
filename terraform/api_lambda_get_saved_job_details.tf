# get_job_details_lambda.tf - Lambda function and API for retrieving single job details

module "get_saved_job_details_api" {
  source = "./modules/api-lambda"

  lambda_src_name       = "get_saved_job_details"
  name_prefix           = "get-saved-job-details-${random_id.suffix.hex}"
  vpc_id                = aws_vpc.main.id
  vpc_cidr              = var.vpc_cidr
  subnet_id             = aws_subnet.private_subnet.id
  cognito_user_pool_arn = aws_cognito_user_pool.main.arn
  cors_origin           = "*"
  stage_name            = "prod"
  region                = var.region
  api_name              = "saved-job-details"
  add_api               = true

  environment_variables = {
    SAVED_JOBS_TABLE_NAME = aws_dynamodb_table.saved_jobs.name
  }
}

# Attach DynamoDB policy to Get Job Details Lambda
resource "aws_iam_role_policy_attachment" "get_job_details_dynamodb" {
  role       = module.get_saved_job_details_api.lambda_role_name
  policy_arn = aws_iam_policy.get_job_details_dynamodb.arn
  
  depends_on = [
    module.get_saved_job_details_api,
    aws_iam_policy.get_job_details_dynamodb
  ]
}

# Outputs
output "get_saved_job_details_api_endpoint" {
  value       = module.get_saved_job_details_api.api_url
  description = "API endpoint for getting single job details"
}

output "get_job_details_lambda_name" {
  value       = module.get_saved_job_details_api.lambda_function_name
  description = "Name of the Get Job Details Lambda function"
}

output "get_job_details_lambda_role" {
  value       = module.get_saved_job_details_api.lambda_role_name
  description = "IAM role name for Get Job Details Lambda"
}