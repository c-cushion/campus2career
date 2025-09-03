# delete_cv_analysis_api.tf - API and Lambda for deleting CV files and analysis results

# Create the API Gateway and Lambda using your existing module
module "delete_cv_analysis_api" {
  source = "./modules/api-lambda"
  
  lambda_src_name       = "delete_cv_analysis"
  name_prefix           = "delete-cv-analysis-${random_id.suffix.hex}"
  vpc_id                = aws_vpc.main.id
  vpc_cidr              = var.vpc_cidr
  subnet_id             = aws_subnet.private_subnet.id
  cognito_user_pool_arn = aws_cognito_user_pool.main.arn
  cors_origin           = "*"
  stage_name            = "prod"
  region                = var.region
  api_name              = "delete"
  add_api               = true
  
  # Pass environment variables
  environment_variables = {
    CV_ANALYSIS_TABLE_NAME = aws_dynamodb_table.cv_analysis_results.name
    SAVED_JOBS_TABLE_NAME  = aws_dynamodb_table.scored_jobs.name
    S3_BUCKET_NAME         = aws_s3_bucket.user_files.id
  }
}

## IAM policy for S3 delete operations
resource "aws_iam_policy" "delete_cv_analysis_s3" {
  name        = "delete-cv-analysis-s3-${random_id.suffix.hex}"
  description = "Allow Delete CV Analysis Lambda to delete from S3"
  
  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Effect = "Allow"
        Action = [
          "s3:ListBucket"
        ]
        Resource = aws_s3_bucket.user_files.arn
        Condition = {
          StringLike = {
            "s3:prefix" = "private/*"
          }
        }
      },
      {
        Effect = "Allow"
        Action = [
          "s3:DeleteObject",
          "s3:GetObject"
        ]
        Resource = "${aws_s3_bucket.user_files.arn}/private/*"
      }
    ]
  })
}

# IAM policy for DynamoDB delete operations
resource "aws_iam_policy" "delete_cv_analysis_dynamodb" {
  name        = "delete-cv-analysis-dynamodb-${random_id.suffix.hex}"
  description = "Allow Delete CV Analysis Lambda to delete from DynamoDB"
  
  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Effect = "Allow"
        Action = [
          "dynamodb:Query",
          "dynamodb:DeleteItem"
        ]
        Resource = [
          aws_dynamodb_table.cv_analysis_results.arn,
          "${aws_dynamodb_table.cv_analysis_results.arn}/index/*"
        ]
      }
    ]
  })
}

# Attach the S3 policy to the Lambda's execution role
resource "aws_iam_role_policy_attachment" "delete_cv_analysis_s3" {
  role       = module.delete_cv_analysis_api.lambda_role_name
  policy_arn = aws_iam_policy.delete_cv_analysis_s3.arn
  
  depends_on = [
    module.delete_cv_analysis_api,
    aws_iam_policy.delete_cv_analysis_s3
  ]
}

# Attach the DynamoDB policy to the Lambda's execution role
resource "aws_iam_role_policy_attachment" "delete_cv_analysis_dynamodb" {
  role       = module.delete_cv_analysis_api.lambda_role_name
  policy_arn = aws_iam_policy.delete_cv_analysis_dynamodb.arn
  
  depends_on = [
    module.delete_cv_analysis_api,
    aws_iam_policy.delete_cv_analysis_dynamodb
  ]
}

# Outputs
output "delete_cv_analysis_api_endpoint" {
  value = module.delete_cv_analysis_api.api_url
  description = "API endpoint for deleting CV files and analysis"
}

output "delete_cv_analysis_lambda_name" {
  value = module.delete_cv_analysis_api.lambda_function_name
  description = "Name of the Delete CV Analysis Lambda function"
}