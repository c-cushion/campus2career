# get_saved_jobs_lambda.tf - Lambda function and API for retrieving saved jobs list

module "get_saved_jobs_api" {
  source = "./modules/api-lambda"

  lambda_src_name       = "get_saved_job"
  name_prefix           = "get-saved-job-${random_id.suffix.hex}"
  vpc_id                = aws_vpc.main.id
  vpc_cidr              = var.vpc_cidr
  subnet_id             = aws_subnet.private_subnet.id
  cognito_user_pool_arn = aws_cognito_user_pool.main.arn
  cors_origin           = "*"
  stage_name            = "prod"
  region                = var.region
  api_name              = "saved-job"
  add_api               = true

  environment_variables = {
    SAVED_JOBS_TABLE_NAME = aws_dynamodb_table.saved_jobs.name
    MAX_JOBS_LIMIT        = "5"  # Homepage limit
  }
}

# Attach DynamoDB policy to Get Saved Jobs Lambda
resource "aws_iam_role_policy_attachment" "get_saved_jobs_dynamodb" {
  role       = module.get_saved_jobs_api.lambda_role_name
  policy_arn = aws_iam_policy.get_saved_jobs_dynamodb.arn
  
  depends_on = [
    module.get_saved_jobs_api,
    aws_iam_policy.get_saved_jobs_dynamodb
  ]
}

# Outputs
output "get_saved_jobs_api_endpoint" {
  value       = module.get_saved_jobs_api.api_url
  description = "API endpoint for getting saved jobs list"
}

output "get_saved_jobs_lambda_name" {
  value       = module.get_saved_jobs_api.lambda_function_name
  description = "Name of the Get Saved Jobs Lambda function"
}

output "get_saved_jobs_lambda_role" {
  value       = module.get_saved_jobs_api.lambda_role_name
  description = "IAM role name for Get Saved Jobs Lambda"
}