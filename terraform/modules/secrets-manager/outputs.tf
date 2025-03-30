# modules/secrets-manager/outputs.tf

output "secret_arn" {
  description = "ARN of the created secret"
  value       = aws_secretsmanager_secret.chatgpt_api_key.arn
}

output "secret_name" {
  description = "Name of the created secret"
  value       = aws_secretsmanager_secret.chatgpt_api_key.name
}

output "access_policy_arn" {
  description = "ARN of the IAM policy for accessing the secret"
  value       = aws_iam_policy.secrets_access.arn
}