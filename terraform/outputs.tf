output "user_pool_id" {
  value       = aws_cognito_user_pool.main.id
  description = "Cognito User Pool ID"
}

output "app_client_id" {
  value       = aws_cognito_user_pool_client.app_client.id
  description = "Cognito App Client ID"
}

output "user_pool_arn" {
  value       = aws_cognito_user_pool.main.arn
  description = "Cognito User Pool ARN"
}

output "user_pool_endpoint" {
  value       = aws_cognito_user_pool.main.endpoint
  description = "Cognito User Pool Endpoint"
}

output "cognito_full_domain" {
  value       = "${aws_cognito_user_pool_domain.main_domain.domain}.auth.eu-west-2.amazoncognito.com"
  description = "The fully qualified domain for the Cognito hosted UI"
}

output "cognito_identity_pool_id" {
  description = "ID of the Cognito Identity Pool"
  value       = aws_cognito_identity_pool.main.id
}