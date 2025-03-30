# modules/secrets-manager/main.tf

# Store the API key in Secrets Manager
resource "aws_secretsmanager_secret" "chatgpt_api_key" {
  name        = "${var.prefix}-chatgpt-api-key"
  description = "API key for ChatGPT used by Lambda functions"
  
  # Optional: Configure automatic rotation if needed
  # rotation_lambda_arn = aws_lambda_function.rotation_lambda.arn
  # rotation_rules {
  #   automatically_after_days = 30
  # }
}

# Note: We're NOT creating the secret version here
# You will populate the secret value manually in the AWS console

# IAM policy document that can be attached to Lambda roles
data "aws_iam_policy_document" "secrets_access" {
  statement {
    effect = "Allow"
    actions = [
      "secretsmanager:GetSecretValue",
      "secretsmanager:DescribeSecret"
    ]
    resources = [
      aws_secretsmanager_secret.chatgpt_api_key.arn
    ]
  }
}

# Create a policy that can be attached to Lambda roles
resource "aws_iam_policy" "secrets_access" {
  name        = "${var.prefix}-secrets-access-policy"
  description = "Policy for accessing ChatGPT API key in Secrets Manager"
  policy      = data.aws_iam_policy_document.secrets_access.json
}