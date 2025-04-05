# modules/api-lambda/outputs.tf - API Lambda module outputs

output "api_url" {
  description = "The public API URL to call the Lambda via API Gateway"
  value       = var.add_api ? "https://${aws_api_gateway_rest_api.api[0].id}.execute-api.${var.region}.amazonaws.com/${aws_api_gateway_stage.api_stage[0].stage_name}/${var.api_name}" : null
}

output "api_gateway_id" {
  description = "ID of the created API Gateway"
  value       = var.add_api ? aws_api_gateway_rest_api.api[0].id : null
}

output "lambda_function_name" {
  description = "Name of the created Lambda function"
  value       = aws_lambda_function.lambda_function.function_name
}



output "lambda_security_group_id" {
  description = "ID of the security group attached to the Lambda function"
  value       = aws_security_group.lambda_sg.id
}

# Add this to your modules/api-lambda/outputs.tf file

output "lambda_role_name" {
  description = "Name of the IAM role for the Lambda function"
  value       = aws_iam_role.lambda_role.name
}

output "lambda_arn" {
  description = "ARN of the Lambda function"
  value       = aws_lambda_function.lambda_function.arn
}