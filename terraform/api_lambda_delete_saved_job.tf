# delete_saved_job_lambda.tf - Lambda function and API for deleting saved jobs

module "delete_saved_job_api" {
  source = "./modules/api-lambda"

  lambda_src_name       = "delete_saved_job"
  name_prefix           = "delete-saved-job-${random_id.suffix.hex}"
  vpc_id                = aws_vpc.main.id
  vpc_cidr              = var.vpc_cidr
  subnet_id             = aws_subnet.private_subnet.id
  cognito_user_pool_arn = aws_cognito_user_pool.main.arn
  cors_origin           = "*"
  stage_name            = "prod"
  region                = var.region
  api_name              = "delete-job"
  add_api               = true

  environment_variables = {
    SAVED_JOBS_TABLE_NAME = aws_dynamodb_table.saved_jobs.name
  }
}

# Attach DynamoDB policy to Delete Saved Job Lambda
resource "aws_iam_role_policy_attachment" "delete_saved_job_dynamodb" {
  role       = module.delete_saved_job_api.lambda_role_name
  policy_arn = aws_iam_policy.delete_saved_job_dynamodb.arn
  
  depends_on = [
    module.delete_saved_job_api,
    aws_iam_policy.delete_saved_job_dynamodb
  ]
}

# Outputs
output "delete_saved_job_api_endpoint" {
  value       = module.delete_saved_job_api.api_url
  description = "API endpoint for deleting saved jobs"
}

output "delete_saved_job_lambda_name" {
  value       = module.delete_saved_job_api.lambda_function_name
  description = "Name of the Delete Saved Job Lambda function"
}

output "delete_saved_job_lambda_role" {
  value       = module.delete_saved_job_api.lambda_role_name
  description = "IAM role name for Delete Saved Job Lambda"
}