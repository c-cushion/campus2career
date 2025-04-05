# modules/api-lambda/main.tf - API Gateway and Lambda module

# --- Security Group for Lambda ---
resource "aws_security_group" "lambda_sg" {
  name        = "${var.name_prefix}_lambda_sg"
  description = "Security group for ${var.name_prefix} Lambda function"
  vpc_id      = var.vpc_id

  ingress {
    from_port   = 0
    to_port     = 0
    protocol    = "-1"
    cidr_blocks = [var.vpc_cidr]
  }

  egress {
    from_port   = 0
    to_port     = 0
    protocol    = "-1"
    cidr_blocks = ["0.0.0.0/0"]  # Allow outbound internet access for Lambda
  }

  tags = {
    Name = "${var.name_prefix}_lambda_sg"
  }
}

# --- IAM Role for Lambda ---
resource "aws_iam_role" "lambda_role" {
  name = "${var.name_prefix}_lambda_role"
  assume_role_policy = <<EOF
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Action": "sts:AssumeRole",
      "Principal": {
        "Service": "lambda.amazonaws.com"
      },
      "Effect": "Allow",
      "Sid": ""
    }
  ]
}
EOF
}

# Basic Lambda execution role (CloudWatch logging)
resource "aws_iam_role_policy_attachment" "lambda_policy" {
  role       = aws_iam_role.lambda_role.name
  policy_arn = "arn:aws:iam::aws:policy/service-role/AWSLambdaBasicExecutionRole"
}

# VPC access permission (for Lambda in VPC)
resource "aws_iam_role_policy_attachment" "lambda_vpc_policy" {
  role       = aws_iam_role.lambda_role.name
  policy_arn = "arn:aws:iam::aws:policy/service-role/AWSLambdaVPCAccessExecutionRole"
}

# Additional inline policy
resource "aws_iam_role_policy" "lambda_additional_permissions" {
  name   = "${var.name_prefix}_lambda_additional_permissions"
  role   = aws_iam_role.lambda_role.name
  policy = <<EOF
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Action": [
        "ec2:CreateNetworkInterface",
        "ec2:DescribeNetworkInterfaces",
        "ec2:DeleteNetworkInterface",
        "ec2:AssignPrivateIpAddresses",
        "ec2:UnassignPrivateIpAddresses"
      ],
      "Resource": "*"
    }
  ]
}
EOF
}


data "archive_file" "lambda_zip" {
  type = "zip"
  source_dir  = "${path.root}/lambdacode/src/${var.lambda_src_name}"
  output_path = "${path.root}/lambdacode/compiled/${var.name_prefix}_lambda.zip"

}

# --- Lambda Function ---
resource "aws_lambda_function" "lambda_function" {
  function_name    = "${var.name_prefix}_lambda"
  role             = aws_iam_role.lambda_role.arn
  handler          = "index.handler"
  runtime          = "nodejs18.x"
  filename         = data.archive_file.lambda_zip.output_path
  source_code_hash = data.archive_file.lambda_zip.output_base64sha256
  timeout          = 30

  # Enable versioning
  publish = true

   # Add environment variables for secrets
    # Merge default and custom environment variables
  environment {
    variables = merge(
      # Default environment variables
      {
        CHATGPT_SECRET_NAME = var.chatgpt_secret_name
      },
      # Custom environment variables (from variable input)
      var.environment_variables
    )
  }

  # Attach Lambda to VPC
  vpc_config {
    subnet_ids         = [var.subnet_id]
    security_group_ids = [aws_security_group.lambda_sg.id]
  }
}

# --- API Gateway REST API with REGIONAL Endpoint ---
resource "aws_api_gateway_rest_api" "api" {
  count       = var.add_api ? 1 : 0
  name        = "${var.name_prefix}_api"
  description = "API Gateway for invoking ${var.name_prefix} Lambda function"
  endpoint_configuration {
    types = ["REGIONAL"]
  }
}

# --- API Gateway Resource ---
resource "aws_api_gateway_resource" "resource" {
  count       = var.add_api ? 1 : 0
  rest_api_id = aws_api_gateway_rest_api.api[0].id
  parent_id   = aws_api_gateway_rest_api.api[0].root_resource_id
  path_part   = var.api_name
}

# --- API Gateway Cognito Authorizer ---
resource "aws_api_gateway_authorizer" "cognito_auth" {
  count           = var.add_api ? 1 : 0
  name            = "${var.name_prefix}_cognito_authorizer"
  rest_api_id     = aws_api_gateway_rest_api.api[0].id
  identity_source = "method.request.header.Authorization"
  provider_arns   = [var.cognito_user_pool_arn]
  type            = "COGNITO_USER_POOLS"
}

# --- API Gateway Method (secured by Cognito) ---
resource "aws_api_gateway_method" "get_method" {
  count         = var.add_api ? 1 : 0
  rest_api_id   = aws_api_gateway_rest_api.api[0].id
  resource_id   = aws_api_gateway_resource.resource[0].id
  http_method   = "GET"
  authorization = "COGNITO_USER_POOLS"
  authorizer_id = aws_api_gateway_authorizer.cognito_auth[0].id
  
  request_parameters = {
    "method.request.header.Authorization" = true
  }
}

# --- Method Response for the GET method ---
resource "aws_api_gateway_method_response" "get_200" {
  count       = var.add_api ? 1 : 0
  rest_api_id = aws_api_gateway_rest_api.api[0].id
  resource_id = aws_api_gateway_resource.resource[0].id
  http_method = aws_api_gateway_method.get_method[0].http_method
  status_code = "200"
  
  response_parameters = {
    "method.response.header.Access-Control-Allow-Origin"      = true,
    "method.response.header.Access-Control-Allow-Headers"     = true,
    "method.response.header.Access-Control-Allow-Methods"     = true,
    "method.response.header.Access-Control-Allow-Credentials" = true
  }
}

# --- API Gateway Integration with Lambda (AWS_PROXY) ---
resource "aws_api_gateway_integration" "lambda_integration" {
  count                   = var.add_api ? 1 : 0
  rest_api_id             = aws_api_gateway_rest_api.api[0].id
  resource_id             = aws_api_gateway_resource.resource[0].id
  http_method             = aws_api_gateway_method.get_method[0].http_method
  integration_http_method = "POST"
  type                    = "AWS_PROXY"
  uri                     = aws_lambda_function.lambda_function.invoke_arn
}

# --- Integration Response ---
resource "aws_api_gateway_integration_response" "get_integration_response" {
  count       = var.add_api ? 1 : 0
  rest_api_id = aws_api_gateway_rest_api.api[0].id
  resource_id = aws_api_gateway_resource.resource[0].id
  http_method = aws_api_gateway_method.get_method[0].http_method
  status_code = aws_api_gateway_method_response.get_200[0].status_code
  
  depends_on = [
    aws_api_gateway_integration.lambda_integration
  ]
}

# --- API Gateway POST Method (secured by Cognito) ---
resource "aws_api_gateway_method" "post_method" {
  count         = var.add_api ? 1 : 0
  rest_api_id   = aws_api_gateway_rest_api.api[0].id
  resource_id   = aws_api_gateway_resource.resource[0].id
  http_method   = "POST"
  authorization = "COGNITO_USER_POOLS"
  authorizer_id = aws_api_gateway_authorizer.cognito_auth[0].id
  
  request_parameters = {
    "method.request.header.Authorization" = true
  }
}

# --- Method Response for the POST method ---
resource "aws_api_gateway_method_response" "post_200" {
  count       = var.add_api ? 1 : 0
  rest_api_id = aws_api_gateway_rest_api.api[0].id
  resource_id = aws_api_gateway_resource.resource[0].id
  http_method = aws_api_gateway_method.post_method[0].http_method
  status_code = "200"
  
  response_parameters = {
    "method.response.header.Access-Control-Allow-Origin"      = true,
    "method.response.header.Access-Control-Allow-Headers"     = true,
    "method.response.header.Access-Control-Allow-Methods"     = true,
    "method.response.header.Access-Control-Allow-Credentials" = true
  }
}

# --- API Gateway Integration with Lambda for POST method (AWS_PROXY) ---
resource "aws_api_gateway_integration" "post_lambda_integration" {
  count                   = var.add_api ? 1 : 0
  rest_api_id             = aws_api_gateway_rest_api.api[0].id
  resource_id             = aws_api_gateway_resource.resource[0].id
  http_method             = aws_api_gateway_method.post_method[0].http_method
  integration_http_method = "POST"
  type                    = "AWS_PROXY"
  uri                     = aws_lambda_function.lambda_function.invoke_arn
}

# --- Integration Response for POST method ---
resource "aws_api_gateway_integration_response" "post_integration_response" {
  count       = var.add_api ? 1 : 0
  rest_api_id = aws_api_gateway_rest_api.api[0].id
  resource_id = aws_api_gateway_resource.resource[0].id
  http_method = aws_api_gateway_method.post_method[0].http_method
  status_code = aws_api_gateway_method_response.post_200[0].status_code
  
  depends_on = [
    aws_api_gateway_integration.post_lambda_integration
  ]
}

# --- OPTIONS Method for CORS ---
resource "aws_api_gateway_method" "options_method" {
  count         = var.add_api ? 1 : 0
  rest_api_id   = aws_api_gateway_rest_api.api[0].id
  resource_id   = aws_api_gateway_resource.resource[0].id
  http_method   = "OPTIONS"
  authorization = "NONE"
}

# --- Method Response for OPTIONS method ---
resource "aws_api_gateway_method_response" "options_200" {
  count       = var.add_api ? 1 : 0
  rest_api_id = aws_api_gateway_rest_api.api[0].id
  resource_id = aws_api_gateway_resource.resource[0].id
  http_method = aws_api_gateway_method.options_method[0].http_method
  status_code = "200"
  
  response_parameters = {
    "method.response.header.Access-Control-Allow-Origin"      = true,
    "method.response.header.Access-Control-Allow-Headers"     = true,
    "method.response.header.Access-Control-Allow-Methods"     = true,
    "method.response.header.Access-Control-Allow-Credentials" = true
  }
}

# --- Mock Integration for OPTIONS method ---
resource "aws_api_gateway_integration" "options_integration" {
  count       = var.add_api ? 1 : 0
  rest_api_id = aws_api_gateway_rest_api.api[0].id
  resource_id = aws_api_gateway_resource.resource[0].id
  http_method = aws_api_gateway_method.options_method[0].http_method
  type        = "MOCK"
  
  request_templates = {
    "application/json" = "{\"statusCode\": 200}"
  }
}

# --- Integration Response for OPTIONS method ---
resource "aws_api_gateway_integration_response" "options_integration_response" {
  count       = var.add_api ? 1 : 0
  rest_api_id = aws_api_gateway_rest_api.api[0].id
  resource_id = aws_api_gateway_resource.resource[0].id
  http_method = aws_api_gateway_method.options_method[0].http_method
  status_code = aws_api_gateway_method_response.options_200[0].status_code
  
  response_parameters = {
    "method.response.header.Access-Control-Allow-Origin"      = "'${var.cors_origin}'",
    "method.response.header.Access-Control-Allow-Headers"     = "'Content-Type,X-Amz-Date,Authorization,X-Api-Key,X-Amz-Security-Token'",
    "method.response.header.Access-Control-Allow-Methods"     = "'GET,POST,OPTIONS'",
    "method.response.header.Access-Control-Allow-Credentials" = "'true'"
  }
  
  depends_on = [
    aws_api_gateway_integration.options_integration
  ]
}

# --- Lambda Permission for API Gateway Invocation ---
resource "aws_lambda_permission" "apigw_lambda" {
  count         = var.add_api ? 1 : 0
  statement_id  = "AllowAPIGatewayInvoke"
  action        = "lambda:InvokeFunction"
  function_name = aws_lambda_function.lambda_function.function_name
  principal     = "apigateway.amazonaws.com"
  source_arn    = "${aws_api_gateway_rest_api.api[0].execution_arn}/*/*"
}

# --- API Gateway Deployment ---
resource "aws_api_gateway_deployment" "api_deployment" {
  count      = var.add_api ? 1 : 0
  depends_on = [
    aws_api_gateway_integration.lambda_integration,
    aws_api_gateway_integration.post_lambda_integration,
    aws_api_gateway_integration.options_integration,
    aws_api_gateway_integration_response.options_integration_response,
    aws_api_gateway_method_response.get_200,
    aws_api_gateway_method_response.post_200,
    aws_api_gateway_method_response.options_200
  ]
  rest_api_id = aws_api_gateway_rest_api.api[0].id

  # Add a trigger to force a new deployment when methods change
  triggers = {
    # This will cause a new deployment to be created whenever you apply changes
    redeployment = sha1(jsonencode([
      aws_api_gateway_method.get_method[0],
      aws_api_gateway_method.post_method[0],
      aws_api_gateway_method.options_method[0],
      aws_api_gateway_integration.lambda_integration[0],
      aws_api_gateway_integration.post_lambda_integration[0],
      aws_api_gateway_integration.options_integration[0],
    ]))
  }

  # Add this lifecycle block to create before destroy
  lifecycle {
    create_before_destroy = true
  }
}

# --- API Gateway Stage (explicit stage replaces deprecated stage_name) ---
resource "aws_api_gateway_stage" "api_stage" {
  count         = var.add_api ? 1 : 0
  deployment_id = aws_api_gateway_deployment.api_deployment[0].id
  rest_api_id   = aws_api_gateway_rest_api.api[0].id
  stage_name    = var.stage_name
}

# Add this to modules/api-lambda/main.tf
resource "aws_iam_role_policy_attachment" "secrets_policy_attachment" {
  count      = var.chatgpt_secret_policy_arn != "" ? 1 : 0
  role       = aws_iam_role.lambda_role.name
  policy_arn = var.chatgpt_secret_policy_arn
}