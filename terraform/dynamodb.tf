# dynamodb.tf - Fixed version with better role parsing

# Get the Lambda function name from your module
locals {
  chatgpt_lambda_name = module.chatgpt_analysis_api.lambda_function_name
}

# Create the DynamoDB table
resource "aws_dynamodb_table" "cv_analysis_results" {
  name           = "cv-analysis-results"
  billing_mode   = "PAY_PER_REQUEST"
  hash_key       = "userId"
  range_key      = "timestamp"

  attribute {
    name = "userId"
    type = "S"
  }

  attribute {
    name = "timestamp"
    type = "N"
  }

  ttl {
    attribute_name = "ttl"
    enabled        = true
  }

  point_in_time_recovery {
    enabled = false
  }

  server_side_encryption {
    enabled = true
  }

  tags = {
    Name = "cv-analysis-results"
  }
}

# Create IAM policy for DynamoDB access
resource "aws_iam_policy" "chatgpt_dynamodb_access" {
  name        = "chatgpt-dynamodb-access-${random_id.suffix.hex}"
  description = "Allow ChatGPT Lambda to access DynamoDB"
  
  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Effect = "Allow"
        Action = [
          "dynamodb:PutItem",
          "dynamodb:UpdateItem",
          "dynamodb:GetItem",
          "dynamodb:Query"
        ]
        Resource = [
          aws_dynamodb_table.cv_analysis_results.arn,
          "${aws_dynamodb_table.cv_analysis_results.arn}/*"
        ]
      }
    ]
  })
}

# Get the Lambda function's execution role
data "aws_lambda_function" "chatgpt" {
  function_name = local.chatgpt_lambda_name
  
  depends_on = [module.chatgpt_analysis_api]
}

# Parse the role name more reliably
locals {
  # Extract role name from ARN: arn:aws:iam::123456789012:role/role-name
  lambda_role_arn_parts = split(":", data.aws_lambda_function.chatgpt.role)
  lambda_role_name_with_path = local.lambda_role_arn_parts[5]
  lambda_role_name = element(split("/", local.lambda_role_name_with_path), length(split("/", local.lambda_role_name_with_path)) - 1)
}


resource "aws_iam_role_policy_attachment" "chatgpt_dynamodb" {
  role       = "chatgpt-analysis-${random_id.suffix.hex}_lambda_role"
  policy_arn = aws_iam_policy.chatgpt_dynamodb_access.arn
  
  depends_on = [
    module.chatgpt_analysis_api,
    aws_iam_policy.chatgpt_dynamodb_access
  ]
}

# Output important values
output "dynamodb_table_name" {
  value = aws_dynamodb_table.cv_analysis_results.name
}

output "lambda_function_name" {
  value = local.chatgpt_lambda_name
}

output "lambda_role_name" {
  value = local.lambda_role_name
}

output "lambda_role_arn" {
  value = data.aws_lambda_function.chatgpt.role
}

output "iam_policy_arn" {
  value = aws_iam_policy.chatgpt_dynamodb_access.arn
}