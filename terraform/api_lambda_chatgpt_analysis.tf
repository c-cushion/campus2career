# The second API Gateway and Lambda (ChatGPT)
module "chatgpt_analysis_api" {
  source = "./modules/api-lambda"
  
  lambda_src_name       = "chatgpt_analysis"
  name_prefix           = "chatgpt-analysis-${random_id.suffix.hex}"
  vpc_id                = aws_vpc.main.id
  vpc_cidr              = var.vpc_cidr
  subnet_id             = aws_subnet.private_subnet.id  # This ensures it's in the private subnet
  cognito_user_pool_arn = aws_cognito_user_pool.main.arn
  cors_origin           = "http://localhost:3000"
  stage_name            = "prod"
  region                = var.region
  api_name              = "chatgpt_analysis"

  # Pass the secrets information
  is_chatgpt_lambda         = true
  chatgpt_secret_name       = module.chatgpt_secret.secret_name
  chatgpt_secret_policy_arn = module.chatgpt_secret.access_policy_arn
  
  # Add S3 permissions for reading CV files
  enable_s3_read_access = true
  s3_bucket_arn        = aws_s3_bucket.user_files.arn  # Replace with your actual S3 bucket resource
  
  # Optional: Add environment variables if needed
  environment_variables = {
    S3_BUCKET_NAME = aws_s3_bucket.user_files.id  # Replace with your actual S3 bucket resource
    CV_ANALYSIS_TABLE_NAME = aws_dynamodb_table.cv_analysis_results.name
  }
}

# Apply gateway responses to the second API Gateway
module "chatgpt_analysis_gateway_responses" {
  source = "./modules/api-gateway-responses"
  
  rest_api_id = module.chatgpt_analysis_api.api_gateway_id
  cors_origin = "http://localhost:3000"
}

output "chatgpt_analysis_api_url" {
  description = "The public API URL for ChatGPT"
  value       = module.chatgpt_analysis_api.api_url
}