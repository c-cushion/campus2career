# modules/api-lambda/outputs.tf - API Lambda module outputs

output "api_url" {
  description = "The public API URL to call the Lambda via API Gateway"
  value       = "https://${aws_api_gateway_rest_api.api.id}.execute-api.${var.region}.amazonaws.com/${aws_api_gateway_stage.api_stage.stage_name}/${var.api_name}"
}

output "lambda_function_name" {
  description = "Name of the created Lambda function"
  value       = aws_lambda_function.lambda_function.function_name
}

output "api_gateway_id" {
  description = "ID of the created API Gateway"
  value       = aws_api_gateway_rest_api.api.id
}

output "lambda_security_group_id" {
  description = "ID of the security group attached to the Lambda function"
  value       = aws_security_group.lambda_sg.id
}