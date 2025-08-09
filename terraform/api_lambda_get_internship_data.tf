module "get_internship_data_api" {
  source = "./modules/api-lambda"
  
  lambda_src_name       = "get_internship_data"
  name_prefix           = "get_internship_data-${random_id.suffix.hex}"
  vpc_id                = aws_vpc.main.id
  vpc_cidr              = var.vpc_cidr
  subnet_id             = aws_subnet.private_subnet.id  # This ensures it's in the private subnet
  cognito_user_pool_arn = aws_cognito_user_pool.main.arn
  cors_origin           = "http://localhost:3000"
  stage_name            = "prod"
  region                = var.region
  api_name              = "get_internship_data"

  # Pass the secrets information
  is_chatgpt_lambda         = false
  chatgpt_secret_name       = module.chatgpt_secret.secret_name
  chatgpt_secret_policy_arn = module.chatgpt_secret.access_policy_arn
  
  # Add S3 permissions for reading CV files
  enable_s3_read_access = true
  s3_bucket_arn        = aws_s3_bucket.user_files.arn  # Replace with your actual S3 bucket resource
  
  # Optional: Add environment variables if needed
  environment_variables = {
    S3_BUCKET_NAME = aws_s3_bucket.user_files.id

    REED_API_ENDPOINT   = "https://www.reed.co.uk/api/1.0"
    ADZUNA_API_ENDPOINT = "https://api.adzuna.com/v1/api"

    # API Enable/Disable flags - Only Reed and Adzuna
    REED_API_ENABLED   = var.reed_api_enabled
    ADZUNA_API_ENABLED = var.adzuna_api_enabled
    
    # Mock/Real API flags - Only Reed and Adzuna
    REED_API_USE_MOCK   = var.reed_api_use_mock
    ADZUNA_API_USE_MOCK = var.adzuna_api_use_mock
    
    # API Credentials - Only Reed and Adzuna
    REED_API_KEY   = module.reed_api_secret.secret_name
    ADZUNA_API_KEY = module.adzuna_api_secret.secret_name

    
    NODE_ENV = var.node_env
  }
}

# Apply gateway responses to the second API Gateway
module "get_internship_data_gateway_responses" {
  source = "./modules/api-gateway-responses"
  
  rest_api_id = module.get_internship_data_api.api_gateway_id
  cors_origin = "http://localhost:3000"
}

output "get_internship_data_api_url" {
  description = "The public API URL for internship data"
  value       = module.get_internship_data_api.api_url
}

# IAM policy for S3 read operations on wiremock data
resource "aws_iam_policy" "get_internship_data_s3" {
  name        = "get-internship-data-s3-${random_id.suffix.hex}"
  description = "Allow Get Internship Data Lambda to read from S3 wiremock folder"
  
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
            "s3:prefix" = "wiremock-data/*"
          }
        }
      },
      {
        Effect = "Allow"
        Action = [
          "s3:GetObject"
        ]
        Resource = "${aws_s3_bucket.user_files.arn}/wiremock-data/*"
      }
    ]
  })
}

# Attach the S3 policy to the Lambda's execution role
resource "aws_iam_role_policy_attachment" "get_internship_data_s3" {
  role       = module.get_internship_data_api.lambda_role_name
  policy_arn = aws_iam_policy.get_internship_data_s3.arn
  
  depends_on = [
    module.get_internship_data_api,
    aws_iam_policy.get_internship_data_s3
  ]
}

resource "aws_iam_role_policy_attachment" "get_internship_data_reed_secret" {
  role       = module.get_internship_data_api.lambda_role_name
  policy_arn = module.reed_api_secret.access_policy_arn
  
  depends_on = [
    module.get_internship_data_api,
    module.reed_api_secret
  ]
}

# Attach Adzuna secret access policy to Lambda
resource "aws_iam_role_policy_attachment" "get_internship_data_adzuna_secret" {
  role       = module.get_internship_data_api.lambda_role_name
  policy_arn = module.adzuna_api_secret.access_policy_arn
  
  depends_on = [
    module.get_internship_data_api,
    module.adzuna_api_secret
  ]
}