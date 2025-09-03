# score_cv_job_lambda.tf - Lambda function and API for scoring CV against jobs

module "score_cv_job_api" {
  source = "./modules/api-lambda"

  lambda_src_name       = "score_cv_job"
  name_prefix           = "score-cv-job-${random_id.suffix.hex}"
  vpc_id                = aws_vpc.main.id
  vpc_cidr              = var.vpc_cidr
  subnet_id             = aws_subnet.private_subnet.id
  cognito_user_pool_arn = aws_cognito_user_pool.main.arn
  cors_origin           = "*"
  stage_name            = "prod"
  region                = var.region
  api_name              = "score-cv"
  add_api               = true

  environment_variables = {
    SAVED_JOBS_TABLE_NAME  = aws_dynamodb_table.scored_jobs.name
    CV_TABLE_NAME          = aws_dynamodb_table.cv_analysis_results.name
  }
}

# Attach DynamoDB policy to Score CV Job Lambda
resource "aws_iam_role_policy_attachment" "score_cv_job_dynamodb" {
  role       = module.score_cv_job_api.lambda_role_name
  policy_arn = aws_iam_policy.score_cv_job_dynamodb.arn
  
  depends_on = [
    module.score_cv_job_api,
    aws_iam_policy.score_cv_job_dynamodb
  ]
}

# Outputs
output "score_cv_job_api_endpoint" {
  value       = module.score_cv_job_api.api_url
  description = "API endpoint for scoring CV against job"
}

output "score_cv_job_lambda_name" {
  value       = module.score_cv_job_api.lambda_function_name
  description = "Name of the Score CV Job Lambda function"
}

output "score_cv_job_lambda_role" {
  value       = module.score_cv_job_api.lambda_role_name
  description = "IAM role name for Score CV Job Lambda"
}