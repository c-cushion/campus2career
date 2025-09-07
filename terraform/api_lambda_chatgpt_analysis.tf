# The second API Gateway and Lambda (ChatGPT)
module "chatgpt_analysis_api" {
  source = "./modules/api-lambda"
  
  lambda_src_name       = "chatgpt_analysis"
  name_prefix           = "chatgpt-analysis-${random_id.suffix.hex}"
  vpc_id                = aws_vpc.main.id
  vpc_cidr              = var.vpc_cidr
  subnet_id             = aws_subnet.private_subnet.id  # This ensures it's in the private subnet
  cognito_user_pool_arn = aws_cognito_user_pool.main.arn
  cors_origin           = "*"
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
  
  # Environment variables including ChatGPT configuration
  environment_variables = {
    S3_BUCKET_NAME = aws_s3_bucket.user_files.id
    CV_ANALYSIS_TABLE_NAME = aws_dynamodb_table.cv_analysis_results.name
    SCORED_JOBS_TABLE_NAME = aws_dynamodb_table.scored_jobs.name
    SAVED_JOBS_TABLE_NAME  = aws_dynamodb_table.saved_jobs.name
    
    # ChatGPT Configuration
    CHATGPT_MODEL = "gpt-4o-mini"
    CHATGPT_TEMPERATURE = "0.3"
    CHATGPT_MAX_TOKENS = "1000"
    
    # Default prompts (can be overridden in request)
    CHATGPT_SYSTEM_PROMPT = <<-EOT
You are an expert CV/Resume analyst and career adviser based in the UK. Analyse the provided CV content and provide specific, actionable feedback using British English spelling and grammar throughout your response.

Focus on:
1. Structure and formatting
2. Content quality and impact
3. Keywords and ATS (Applicant Tracking System) optimisation
4. Overall effectiveness for UK job market

IMPORTANT: Use British English spelling (e.g., organisation not organization, optimise not optimize, analyse not analyze, colour not color, centre not center, programme not program, specialise not specialize, etc.)

Provide your response in EXACTLY this format:

STRUCTURE: [2-3 sentences about the CV's organisation, layout, sections, and visual hierarchy. Consider UK CV conventions.]

CONTENT: [2-3 sentences about work experience descriptions, achievements, quantifiable results, and skills presentation. Reference UK job market expectations.]

KEYWORDS: [2-3 sentences about industry-relevant keywords, ATS optimisation, missing key terms, and technical skills. Consider UK terminology and spellings.]

SCORE: [A number from 0-100 representing overall CV quality]

Be specific and constructive in your feedback. Reference actual content from the CV when possible. Ensure all feedback uses British spelling and terminology appropriate for the UK job market.
EOT
    
    CHATGPT_USER_PROMPT_TEMPLATE = "Please analyse this CV:\n\nFilename: {fileName}\n\nContent:\n{cvContent}"
  }
}

# Apply gateway responses to the second API Gateway
module "chatgpt_analysis_gateway_responses" {
  source = "./modules/api-gateway-responses"
  
  rest_api_id = module.chatgpt_analysis_api.api_gateway_id
  cors_origin = "*"
}

output "chatgpt_analysis_api_url" {
  description = "The public API URL for ChatGPT"
  value       = module.chatgpt_analysis_api.api_url
}

# Add policy for ChatGPT Lambda to access the scored_jobs table
resource "aws_iam_policy" "chatgpt_scored_jobs_access" {
  name        = "chatgpt-scored-jobs-access-${random_id.suffix.hex}"
  description = "Allow ChatGPT Lambda to access scored jobs DynamoDB table"
  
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

# Attach the policy to the ChatGPT Lambda role
resource "aws_iam_role_policy_attachment" "chatgpt_scored_jobs" {
  role       = "chatgpt-analysis-${random_id.suffix.hex}_lambda_role"
  policy_arn = aws_iam_policy.chatgpt_scored_jobs_access.arn
  
  depends_on = [
    module.chatgpt_analysis_api,
    aws_iam_policy.chatgpt_scored_jobs_access
  ]
}