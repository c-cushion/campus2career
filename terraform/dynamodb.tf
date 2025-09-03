# dynamodb.tf - Combined DynamoDB tables and permissions

# Get the Lambda function name from your module
locals {
  chatgpt_lambda_name = module.chatgpt_analysis_api.lambda_function_name
}

# ===== EXISTING CV ANALYSIS TABLE =====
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

  attribute {
    name = "cognitoUserId"
    type = "S"
  }
  
  # Add this Global Secondary Index
  global_secondary_index {
    name            = "cognitoUserId-index"
    hash_key        = "cognitoUserId"
    projection_type = "ALL"  # Include all attributes in the index
  }

  tags = {
    Name = "cv-analysis-results"
  }
}

# ===== NEW SAVED JOBS TABLE =====
resource "aws_dynamodb_table" "saved_jobs" {
  name           = "saved-jobs-${random_id.suffix.hex}"
  billing_mode   = "PAY_PER_REQUEST"
  hash_key       = "userId"
  range_key      = "jobId"

  attribute {
    name = "userId"
    type = "S"
  }

  attribute {
    name = "jobId"
    type = "S"
  }

  attribute {
    name = "score"
    type = "N"
  }

  attribute {
    name = "savedAt"
    type = "S"
  }

  # Global secondary index for getting jobs by score
  global_secondary_index {
    name            = "UserScoreIndex"
    hash_key        = "userId"
    range_key       = "score"
    projection_type = "ALL"
  }

  # Global secondary index for getting jobs by save date
  global_secondary_index {
    name            = "UserDateIndex"
    hash_key        = "userId"
    range_key       = "savedAt"
    projection_type = "ALL"
  }

  point_in_time_recovery {
    enabled = false
  }

  server_side_encryption {
    enabled = true
  }

  tags = {
    Name        = "saved-jobs-${random_id.suffix.hex}"
    Environment = "production"
  }
}

# ===== EXISTING CHATGPT DYNAMODB POLICY =====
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

# ===== NEW IAM POLICIES FOR SAVED JOBS LAMBDAS =====

# Policy for Save Job Lambda
resource "aws_iam_policy" "save_job_dynamodb" {
  name        = "save-job-dynamodb-${random_id.suffix.hex}"
  description = "Allow Save Job Lambda to write to DynamoDB"

  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Effect = "Allow"
        Action = [
          "dynamodb:PutItem",
          "dynamodb:UpdateItem",
          "dynamodb:GetItem"
        ]
        Resource = [
          aws_dynamodb_table.saved_jobs.arn,
          "${aws_dynamodb_table.saved_jobs.arn}/index/*"
        ]
      }
    ]
  })
}

# Policy for Delete Saved Job Lambda
resource "aws_iam_policy" "delete_saved_job_dynamodb" {
  name        = "delete-saved-job-dynamodb-${random_id.suffix.hex}"
  description = "Allow Delete Saved Job Lambda to delete from DynamoDB"

  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Effect = "Allow"
        Action = [
          "dynamodb:DeleteItem",
          "dynamodb:GetItem"
        ]
        Resource = aws_dynamodb_table.saved_jobs.arn
      }
    ]
  })
}

# Policy for Score CV Job Lambda - needs access to both tables
resource "aws_iam_policy" "score_cv_job_dynamodb" {
  name        = "score-cv-job-dynamodb-${random_id.suffix.hex}"
  description = "Allow Score CV Job Lambda to read/write DynamoDB"

  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Effect = "Allow"
        Action = [
          "dynamodb:GetItem",
          "dynamodb:UpdateItem",
          "dynamodb:PutItem"
        ]
        Resource = [
          aws_dynamodb_table.saved_jobs.arn,
          "${aws_dynamodb_table.saved_jobs.arn}/index/*"
        ]
      },
      {
        Effect = "Allow"
        Action = [
          "dynamodb:GetItem",
          "dynamodb:Query"
        ]
        Resource = [
          aws_dynamodb_table.cv_analysis_results.arn,
          "${aws_dynamodb_table.cv_analysis_results.arn}/index/*"
        ]
      }
    ]
  })
}

# Policy for Get Saved Jobs Lambda
resource "aws_iam_policy" "get_saved_jobs_dynamodb" {
  name        = "get-saved-jobs-dynamodb-${random_id.suffix.hex}"
  description = "Allow Get Saved Jobs Lambda to read from DynamoDB"

  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Effect = "Allow"
        Action = [
          "dynamodb:Query",
          "dynamodb:GetItem",
          "dynamodb:Scan"
        ]
        Resource = [
          aws_dynamodb_table.saved_jobs.arn,
          "${aws_dynamodb_table.saved_jobs.arn}/index/*"
        ]
      }
    ]
  })
}

# Policy for Get Job Details Lambda
resource "aws_iam_policy" "get_job_details_dynamodb" {
  name        = "get-job-details-dynamodb-${random_id.suffix.hex}"
  description = "Allow Get Job Details Lambda to read from DynamoDB"

  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Effect = "Allow"
        Action = [
          "dynamodb:GetItem"
        ]
        Resource = aws_dynamodb_table.saved_jobs.arn
      }
    ]
  })
}

# ===== EXISTING LAMBDA ROLE PARSING =====
data "aws_lambda_function" "chatgpt" {
  function_name = local.chatgpt_lambda_name
  
  depends_on = [module.chatgpt_analysis_api]
}

locals {
  # Extract role name from ARN: arn:aws:iam::123456789012:role/role-name
  lambda_role_arn_parts = split(":", data.aws_lambda_function.chatgpt.role)
  lambda_role_name_with_path = local.lambda_role_arn_parts[5]
  lambda_role_name = element(split("/", local.lambda_role_name_with_path), length(split("/", local.lambda_role_name_with_path)) - 1)
}

# ===== EXISTING ROLE ATTACHMENT =====
resource "aws_iam_role_policy_attachment" "chatgpt_dynamodb" {
  role       = "chatgpt-analysis-${random_id.suffix.hex}_lambda_role"
  policy_arn = aws_iam_policy.chatgpt_dynamodb_access.arn
  
  depends_on = [
    module.chatgpt_analysis_api,
    aws_iam_policy.chatgpt_dynamodb_access
  ]
}

# ===== OUTPUTS =====
# Existing outputs
output "cv_analysis_table_name" {
  value = aws_dynamodb_table.cv_analysis_results.name
  description = "Name of the CV analysis results DynamoDB table"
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

# New outputs for saved jobs
output "saved_jobs_table_name" {
  value       = aws_dynamodb_table.saved_jobs.name
  description = "Name of the saved jobs DynamoDB table"
}

output "saved_jobs_table_arn" {
  value       = aws_dynamodb_table.saved_jobs.arn
  description = "ARN of the saved jobs DynamoDB table"
}

# Output IAM policy ARNs for use in Lambda modules
output "save_job_policy_arn" {
  value       = aws_iam_policy.save_job_dynamodb.arn
  description = "IAM policy ARN for Save Job Lambda"
}

output "delete_saved_job_policy_arn" {
  value       = aws_iam_policy.delete_saved_job_dynamodb.arn
  description = "IAM policy ARN for Delete Saved Job Lambda"
}

output "score_cv_job_policy_arn" {
  value       = aws_iam_policy.score_cv_job_dynamodb.arn
  description = "IAM policy ARN for Score CV Job Lambda"
}

output "get_saved_jobs_policy_arn" {
  value       = aws_iam_policy.get_saved_jobs_dynamodb.arn
  description = "IAM policy ARN for Get Saved Jobs Lambda"
}

output "get_job_details_policy_arn" {
  value       = aws_iam_policy.get_job_details_dynamodb.arn
  description = "IAM policy ARN for Get Job Details Lambda"
}



# ===== NEW SCORED JOBS TABLE =====
resource "aws_dynamodb_table" "scored_jobs" {
  name           = "scored-jobs-${random_id.suffix.hex}"
  billing_mode   = "PAY_PER_REQUEST"
  hash_key       = "userId"
  range_key      = "jobId"

  attribute {
    name = "userId"
    type = "S"
  }

  attribute {
    name = "jobId"
    type = "S"
  }

  attribute {
    name = "score"
    type = "N"
  }

  attribute {
    name = "savedAt"
    type = "S"
  }

  attribute {
    name = "cognitoUserId"
    type = "S"
  }

  # Global secondary index for querying by cognitoUserId
  global_secondary_index {
    name            = "cognitoUserId-index"
    hash_key        = "cognitoUserId"
    projection_type = "ALL"
  }

  # Global secondary index for getting jobs by score
  global_secondary_index {
    name            = "UserScoreIndex"
    hash_key        = "userId"
    range_key       = "score"
    projection_type = "ALL"
  }

  # Global secondary index for getting jobs by save date
  global_secondary_index {
    name            = "UserDateIndex"
    hash_key        = "userId"
    range_key       = "savedAt"
    projection_type = "ALL"
  }

  point_in_time_recovery {
    enabled = false
  }

  server_side_encryption {
    enabled = true
  }

  tags = {
    Name        = "scored-jobs-${random_id.suffix.hex}"
    Environment = "production"
  }
}

# ===== NEW IAM POLICIES FOR SCORED JOBS LAMBDAS =====

# Policy for Save Scored Job Lambda
resource "aws_iam_policy" "save_scored_job_dynamodb" {
  name        = "save-scored-job-dynamodb-${random_id.suffix.hex}"
  description = "Allow Save Scored Job Lambda to write to DynamoDB"

  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Effect = "Allow"
        Action = [
          "dynamodb:PutItem",
          "dynamodb:UpdateItem",
          "dynamodb:GetItem"
        ]
        Resource = [
          aws_dynamodb_table.scored_jobs.arn,
          "${aws_dynamodb_table.scored_jobs.arn}/index/*"
        ]
      }
    ]
  })
}

# Policy for Delete Scored Job Lambda
resource "aws_iam_policy" "delete_scored_job_dynamodb" {
  name        = "delete-scored-job-dynamodb-${random_id.suffix.hex}"
  description = "Allow Delete Scored Job Lambda to delete from DynamoDB"

  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Effect = "Allow"
        Action = [
          "dynamodb:DeleteItem",
          "dynamodb:GetItem"
        ]
        Resource = aws_dynamodb_table.scored_jobs.arn
      }
    ]
  })
}

# Policy for Score CV Scored Job Lambda - needs access to both tables
resource "aws_iam_policy" "score_cv_scored_job_dynamodb" {
  name        = "score-cv-scored-job-dynamodb-${random_id.suffix.hex}"
  description = "Allow Score CV Scored Job Lambda to read/write DynamoDB"

  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Effect = "Allow"
        Action = [
          "dynamodb:GetItem",
          "dynamodb:UpdateItem",
          "dynamodb:PutItem"
        ]
        Resource = [
          aws_dynamodb_table.scored_jobs.arn,
          "${aws_dynamodb_table.scored_jobs.arn}/index/*"
        ]
      },
      {
        Effect = "Allow"
        Action = [
          "dynamodb:GetItem",
          "dynamodb:Query"
        ]
        Resource = [
          aws_dynamodb_table.cv_analysis_results.arn,
          "${aws_dynamodb_table.cv_analysis_results.arn}/index/*"
        ]
      }
    ]
  })
}

# Policy for Get Scored Jobs Lambda
resource "aws_iam_policy" "get_scored_jobs_dynamodb" {
  name        = "get-scored-jobs-dynamodb-${random_id.suffix.hex}"
  description = "Allow Get Scored Jobs Lambda to read from DynamoDB"

  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Effect = "Allow"
        Action = [
          "dynamodb:Query",
          "dynamodb:GetItem",
          "dynamodb:Scan"
        ]
        Resource = [
          aws_dynamodb_table.scored_jobs.arn,
          "${aws_dynamodb_table.scored_jobs.arn}/index/*"
        ]
      }
    ]
  })
}

# Policy for Get Scored Job Details Lambda
resource "aws_iam_policy" "get_scored_job_details_dynamodb" {
  name        = "get-scored-job-details-dynamodb-${random_id.suffix.hex}"
  description = "Allow Get Scored Job Details Lambda to read from DynamoDB"

  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Effect = "Allow"
        Action = [
          "dynamodb:GetItem"
        ]
        Resource = aws_dynamodb_table.scored_jobs.arn
      }
    ]
  })
}

# ===== OUTPUTS FOR SCORED JOBS =====

# New outputs for scored jobs
output "scored_jobs_table_name" {
  value       = aws_dynamodb_table.scored_jobs.name
  description = "Name of the scored jobs DynamoDB table"
}

output "scored_jobs_table_arn" {
  value       = aws_dynamodb_table.scored_jobs.arn
  description = "ARN of the scored jobs DynamoDB table"
}

# Output IAM policy ARNs for use in Lambda modules
output "save_scored_job_policy_arn" {
  value       = aws_iam_policy.save_scored_job_dynamodb.arn
  description = "IAM policy ARN for Save Scored Job Lambda"
}

output "delete_scored_job_policy_arn" {
  value       = aws_iam_policy.delete_scored_job_dynamodb.arn
  description = "IAM policy ARN for Delete Scored Job Lambda"
}

output "score_cv_scored_job_policy_arn" {
  value       = aws_iam_policy.score_cv_scored_job_dynamodb.arn
  description = "IAM policy ARN for Score CV Scored Job Lambda"
}

output "get_scored_jobs_policy_arn" {
  value       = aws_iam_policy.get_scored_jobs_dynamodb.arn
  description = "IAM policy ARN for Get Scored Jobs Lambda"
}

output "get_scored_job_details_policy_arn" {
  value       = aws_iam_policy.get_scored_job_details_dynamodb.arn
  description = "IAM policy ARN for Get Scored Job Details Lambda"
}