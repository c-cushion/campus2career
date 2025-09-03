# user_stats_lambda.tf - Lambda function and API for retrieving user statistics

# Create the Lambda function using your existing module
module "user_stats_api" {
  source = "./modules/api-lambda"
  
  lambda_src_name       = "user_stats"
  name_prefix           = "user-stats-${random_id.suffix.hex}"
  vpc_id                = aws_vpc.main.id
  vpc_cidr              = var.vpc_cidr
  subnet_id             = aws_subnet.private_subnet.id
  cognito_user_pool_arn = aws_cognito_user_pool.main.arn
  cors_origin           = "*"
  stage_name            = "prod"
  region                = var.region
  api_name              = "user-stats"
  add_api               = true
  
  environment_variables = {
    SCORED_TABLE_NAME = aws_dynamodb_table.scored_jobs.name
    SAVED_JOBS_TABLE_NAME  = aws_dynamodb_table.saved_jobs.name
  }
}

# IAM Policy for DynamoDB access
resource "aws_iam_policy" "user_stats_dynamodb" {
  name        = "user-stats-dynamodb-${random_id.suffix.hex}"
  description = "IAM policy for User Stats Lambda to access DynamoDB tables"
  
  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Effect = "Allow"
        Action = [
          "dynamodb:Query",
          "dynamodb:GetItem",
          "dynamodb:BatchGetItem",
          "dynamodb:DescribeTable"
        ]
        Resource = [
          aws_dynamodb_table.cv_analysis_results.arn,
          "${aws_dynamodb_table.cv_analysis_results.arn}/index/*",
          aws_dynamodb_table.saved_jobs.arn,
          "${aws_dynamodb_table.saved_jobs.arn}/index/*",
           aws_dynamodb_table.scored_jobs.arn,
          "${aws_dynamodb_table.scored_jobs.arn}/index/*"
        ]
      }
    ]
  })
}

# Attach DynamoDB policy to User Stats Lambda
resource "aws_iam_role_policy_attachment" "user_stats_dynamodb" {
  role       = module.user_stats_api.lambda_role_name
  policy_arn = aws_iam_policy.user_stats_dynamodb.arn
  
  depends_on = [
    module.user_stats_api,
    aws_iam_policy.user_stats_dynamodb
  ]
}

# Outputs
output "user_stats_api_endpoint" {
  value       = module.user_stats_api.api_url
  description = "API endpoint for retrieving user statistics"
}

output "user_stats_lambda_name" {
  value       = module.user_stats_api.lambda_function_name
  description = "Name of the User Stats Lambda function"
}

output "user_stats_lambda_role" {
  value       = module.user_stats_api.lambda_role_name
  description = "IAM role name for User Stats Lambda"
}

