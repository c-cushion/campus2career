# The second API Gateway and Lambda (ChatGPT)
module "chatgpt_api" {
  source = "./modules/api-lambda"
  
  lambda_src_name       = "chatgpt"
  name_prefix           = "chatgpt-${random_id.suffix.hex}"
  vpc_id                = aws_vpc.main.id
  vpc_cidr              = var.vpc_cidr
  subnet_id             = aws_subnet.private_subnet.id
  cognito_user_pool_arn = aws_cognito_user_pool.main.arn
  cors_origin           = "http://localhost:3000"
  stage_name            = "prod"
  region                = var.region
  api_name              = "chatgpt"

   # Pass the secrets information
  is_chatgpt_lambda         = true  # Add this line
  chatgpt_secret_name       = module.secrets.secret_name
  chatgpt_secret_policy_arn = module.secrets.access_policy_arn

}

# Apply gateway responses to the second API Gateway
module "chatgpt_gateway_responses" {
  source = "./modules/api-gateway-responses"
  
  rest_api_id = module.chatgpt_api.api_gateway_id
  cors_origin = "http://localhost:3000"
}

output "chatgpt_api_url" {
  description = "The public API URL for ChatGPT"
  value       = module.chatgpt_api.api_url
}