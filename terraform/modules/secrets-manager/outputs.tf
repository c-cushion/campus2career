# modules/secrets-manager/outputs.tf

output "secret_arn" {
  description = "ARN of the created secret"
  value       = aws_secretsmanager_secret.this.arn
}

output "secret_id" {
  description = "ID of the created secret"
  value       = aws_secretsmanager_secret.this.id
}

output "secret_name" {
  description = "Name of the created secret"
  value       = aws_secretsmanager_secret.this.name
}

output "access_policy_arn" {
  description = "ARN of the IAM policy for accessing this secret"
  value       = aws_iam_policy.secret_access.arn
}

output "access_policy_name" {
  description = "Name of the IAM policy for accessing this secret"
  value       = aws_iam_policy.secret_access.name
}
