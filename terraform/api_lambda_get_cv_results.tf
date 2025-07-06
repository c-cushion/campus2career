# get_cv_results_api.tf - API and Lambda for retrieving CV analysis results

# Create the API Gateway and Lambda using your existing module
module "get_cv_results_api" {
  source = "./modules/api-lambda"
  
  lambda_src_name       = "get_cv_results"
  name_prefix           = "get-cv-results-${random_id.suffix.hex}"
  vpc_id                = aws_vpc.main.id
  vpc_cidr              = var.vpc_cidr
  subnet_id             = aws_subnet.private_subnet.id
  cognito_user_pool_arn = aws_cognito_user_pool.main.arn
  cors_origin           = "http://localhost:3000"
  stage_name            = "prod"
  region                = var.region
  api_name              = "results"
  add_api               = true  # Make sure API Gateway is created
  
  # Pass environment variables
  environment_variables = {
    CV_ANALYSIS_TABLE_NAME = aws_dynamodb_table.cv_analysis_results.name
  }
}

# IAM policy for reading from DynamoDB
resource "aws_iam_policy" "get_cv_results_dynamodb_read" {
  name        = "get-cv-results-dynamodb-read-${random_id.suffix.hex}"
  description = "Allow Get CV Results Lambda to read from DynamoDB"
  
  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Effect = "Allow"
        Action = [
          "dynamodb:Query",
          "dynamodb:GetItem",
          "dynamodb:Scan",
          "dynamodb:BatchGetItem"
        ]
        Resource = [
          aws_dynamodb_table.cv_analysis_results.arn,
          "${aws_dynamodb_table.cv_analysis_results.arn}/index/*"
        ]
      }
    ]
  })
}

# Attach the policy to the Lambda's execution role
resource "aws_iam_role_policy_attachment" "get_cv_results_dynamodb" {
  role       = module.get_cv_results_api.lambda_role_name
  policy_arn = aws_iam_policy.get_cv_results_dynamodb_read.arn
  
  depends_on = [
    module.get_cv_results_api,
    aws_iam_policy.get_cv_results_dynamodb_read
  ]
}

# Outputs
output "get_cv_results_api_endpoint" {
  value = module.get_cv_results_api.api_url
  description = "API endpoint for getting CV analysis results"
}

output "get_cv_results_lambda_name" {
  value = module.get_cv_results_api.lambda_function_name
  description = "Name of the Get CV Results Lambda function"
}

output "get_cv_results_lambda_role" {
  value = module.get_cv_results_api.lambda_role_name
  description = "Name of the Lambda execution role"
}