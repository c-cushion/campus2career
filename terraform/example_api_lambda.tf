# --- Security Group for Lambda ---
resource "aws_security_group" "basicexample_lambda_sg" {
  name        = "basicexample_lambda_sg"
  description = "Security group for basicexample Lambda function"
  vpc_id      = aws_vpc.main.id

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
    Name = "basicexample_lambda_sg"
  }
}

# --- IAM Role for Lambda ---
resource "aws_iam_role" "basicexample_lambda_role" {
  name = "basicexample_lambda_role"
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
resource "aws_iam_role_policy_attachment" "basicexample_lambda_policy" {
  role       = aws_iam_role.basicexample_lambda_role.name
  policy_arn = "arn:aws:iam::aws:policy/service-role/AWSLambdaBasicExecutionRole"
}

# VPC access permission (for Lambda in VPC)
resource "aws_iam_role_policy_attachment" "basicexample_lambda_vpc_policy" {
  role       = aws_iam_role.basicexample_lambda_role.name
  policy_arn = "arn:aws:iam::aws:policy/service-role/AWSLambdaVPCAccessExecutionRole"
}

# Add additional inline policy if needed
resource "aws_iam_role_policy" "lambda_additional_permissions" {
  name   = "lambda_additional_permissions"
  role   = aws_iam_role.basicexample_lambda_role.name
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

# --- Inline Lambda Code Archive ---
data "archive_file" "lambda_zip" {
  type = "zip"

  source {
    content  = <<EOF
exports.handler = async (event) => {
  // Extract claims from the authorizer context if they exist
  const claims = event.requestContext && event.requestContext.authorizer 
    ? event.requestContext.authorizer.claims 
    : null;
  
  // Log the event for debugging
  console.log('Event:', JSON.stringify(event, null, 2));
  
  // CORS headers - always include these in the response
  const headers = {
    'Access-Control-Allow-Origin': 'http://localhost:3000',  // Specifically for your local dev environment
    'Access-Control-Allow-Headers': 'Content-Type,X-Amz-Date,Authorization,X-Api-Key,X-Amz-Security-Token',
    'Access-Control-Allow-Methods': 'GET,OPTIONS',
    'Access-Control-Allow-Credentials': true
  };
  
  // Handle OPTIONS request for CORS preflight
  if (event.httpMethod === 'OPTIONS') {
    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({ message: 'CORS preflight successful' })
    };
  }
  
  // Regular GET response
  let userData = '';
  if (claims) {
    userData = "User: " + (claims.email || claims.sub || 'authenticated user');
  }
  
  return {
    statusCode: 200,
    headers,
    body: JSON.stringify({ 
      message: "Hello from Lambda in VPC with REGIONAL API!",
      userInfo: userData
    }),
  };
};
EOF
    filename = "index.js"
  }

  output_path = "${path.module}/lambdacode/basicexample_lambda.zip"
}

# --- Lambda Function ---
resource "aws_lambda_function" "basicexample_lambda" {
  function_name    = "basicexample_lambda"
  role             = aws_iam_role.basicexample_lambda_role.arn
  handler          = "index.handler"
  runtime          = "nodejs16.x"
  filename         = data.archive_file.lambda_zip.output_path
  source_code_hash = data.archive_file.lambda_zip.output_base64sha256

  # Attach Lambda to your VPC (using your public subnet)
  vpc_config {
    subnet_ids         = [aws_subnet.public_subnet.id]
    security_group_ids = [aws_security_group.basicexample_lambda_sg.id]
  }
}

# --- API Gateway REST API with REGIONAL Endpoint ---
resource "aws_api_gateway_rest_api" "basicexample_api" {
  name        = "basicexample_api"
  description = "API Gateway for invoking basicexample Lambda function"
  endpoint_configuration {
    types = ["REGIONAL"]
  }
}

# --- API Gateway Resource ---
resource "aws_api_gateway_resource" "basicexample_resource" {
  rest_api_id = aws_api_gateway_rest_api.basicexample_api.id
  parent_id   = aws_api_gateway_rest_api.basicexample_api.root_resource_id
  path_part   = "basicexample"
}

# --- API Gateway Cognito Authorizer ---
resource "aws_api_gateway_authorizer" "cognito_auth" {
  name            = "cognito_authorizer"
  rest_api_id     = aws_api_gateway_rest_api.basicexample_api.id
  identity_source = "method.request.header.Authorization"
  provider_arns   = [aws_cognito_user_pool.main.arn]
  type            = "COGNITO_USER_POOLS"
}

# --- API Gateway Method (secured by Cognito) ---
resource "aws_api_gateway_method" "basicexample_get_method" {
  rest_api_id   = aws_api_gateway_rest_api.basicexample_api.id
  resource_id   = aws_api_gateway_resource.basicexample_resource.id
  http_method   = "GET"
  authorization = "COGNITO_USER_POOLS"
  authorizer_id = aws_api_gateway_authorizer.cognito_auth.id
  
  # Add method response for CORS headers
  request_parameters = {
    "method.request.header.Authorization" = true
  }
}

# --- Method Response for the GET method ---
resource "aws_api_gateway_method_response" "get_200" {
  rest_api_id = aws_api_gateway_rest_api.basicexample_api.id
  resource_id = aws_api_gateway_resource.basicexample_resource.id
  http_method = aws_api_gateway_method.basicexample_get_method.http_method
  status_code = "200"
  
  response_parameters = {
    "method.response.header.Access-Control-Allow-Origin"      = true,
    "method.response.header.Access-Control-Allow-Headers"     = true,
    "method.response.header.Access-Control-Allow-Methods"     = true,
    "method.response.header.Access-Control-Allow-Credentials" = true
  }
}

# --- API Gateway Integration with Lambda (AWS_PROXY) ---
resource "aws_api_gateway_integration" "basicexample_lambda_integration" {
  rest_api_id             = aws_api_gateway_rest_api.basicexample_api.id
  resource_id             = aws_api_gateway_resource.basicexample_resource.id
  http_method             = aws_api_gateway_method.basicexample_get_method.http_method
  integration_http_method = "POST"
  type                    = "AWS_PROXY"
  uri                     = aws_lambda_function.basicexample_lambda.invoke_arn
}

# --- Integration Response (not needed for AWS_PROXY, but included for clarity) ---
resource "aws_api_gateway_integration_response" "get_integration_response" {
  rest_api_id = aws_api_gateway_rest_api.basicexample_api.id
  resource_id = aws_api_gateway_resource.basicexample_resource.id
  http_method = aws_api_gateway_method.basicexample_get_method.http_method
  status_code = aws_api_gateway_method_response.get_200.status_code
  
  depends_on = [
    aws_api_gateway_integration.basicexample_lambda_integration
  ]
}

# --- ADD OPTIONS Method for CORS ---
resource "aws_api_gateway_method" "options_method" {
  rest_api_id   = aws_api_gateway_rest_api.basicexample_api.id
  resource_id   = aws_api_gateway_resource.basicexample_resource.id
  http_method   = "OPTIONS"
  authorization = "NONE"
}

# --- Method Response for OPTIONS method ---
resource "aws_api_gateway_method_response" "options_200" {
  rest_api_id = aws_api_gateway_rest_api.basicexample_api.id
  resource_id = aws_api_gateway_resource.basicexample_resource.id
  http_method = aws_api_gateway_method.options_method.http_method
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
  rest_api_id = aws_api_gateway_rest_api.basicexample_api.id
  resource_id = aws_api_gateway_resource.basicexample_resource.id
  http_method = aws_api_gateway_method.options_method.http_method
  type        = "MOCK"
  
  request_templates = {
    "application/json" = "{\"statusCode\": 200}"
  }
}

# --- Integration Response for OPTIONS method ---
resource "aws_api_gateway_integration_response" "options_integration_response" {
  rest_api_id = aws_api_gateway_rest_api.basicexample_api.id
  resource_id = aws_api_gateway_resource.basicexample_resource.id
  http_method = aws_api_gateway_method.options_method.http_method
  status_code = aws_api_gateway_method_response.options_200.status_code
  
  response_parameters = {
    "method.response.header.Access-Control-Allow-Origin"      = "'http://localhost:3000'",
    "method.response.header.Access-Control-Allow-Headers"     = "'Content-Type,X-Amz-Date,Authorization,X-Api-Key,X-Amz-Security-Token'",
    "method.response.header.Access-Control-Allow-Methods"     = "'GET,OPTIONS'",
    "method.response.header.Access-Control-Allow-Credentials" = "'true'"
  }
  
  depends_on = [
    aws_api_gateway_integration.options_integration
  ]
}

# --- CORS for Gateway Responses (including error responses) ---

# 1. Enable CORS for UNAUTHORIZED (401) responses - this is what's causing your issue
resource "aws_api_gateway_gateway_response" "unauthorized" {
  rest_api_id   = aws_api_gateway_rest_api.basicexample_api.id
  response_type = "UNAUTHORIZED"
  
  response_parameters = {
    "gatewayresponse.header.Access-Control-Allow-Origin"      = "'http://localhost:3000'",
    "gatewayresponse.header.Access-Control-Allow-Headers"     = "'Content-Type,X-Amz-Date,Authorization,X-Api-Key,X-Amz-Security-Token'",
    "gatewayresponse.header.Access-Control-Allow-Methods"     = "'GET,OPTIONS'",
    "gatewayresponse.header.Access-Control-Allow-Credentials" = "'true'"
  }
}

# 2. Enable CORS for ACCESS_DENIED (403) responses
resource "aws_api_gateway_gateway_response" "access_denied" {
  rest_api_id   = aws_api_gateway_rest_api.basicexample_api.id
  response_type = "ACCESS_DENIED"
  
  response_parameters = {
    "gatewayresponse.header.Access-Control-Allow-Origin"      = "'http://localhost:3000'",
    "gatewayresponse.header.Access-Control-Allow-Headers"     = "'Content-Type,X-Amz-Date,Authorization,X-Api-Key,X-Amz-Security-Token'",
    "gatewayresponse.header.Access-Control-Allow-Methods"     = "'GET,OPTIONS'",
    "gatewayresponse.header.Access-Control-Allow-Credentials" = "'true'"
  }
}

# 3. Enable CORS for DEFAULT_4XX responses (catches other 4XX errors)
resource "aws_api_gateway_gateway_response" "default_4xx" {
  rest_api_id   = aws_api_gateway_rest_api.basicexample_api.id
  response_type = "DEFAULT_4XX"
  
  response_parameters = {
    "gatewayresponse.header.Access-Control-Allow-Origin"      = "'http://localhost:3000'",
    "gatewayresponse.header.Access-Control-Allow-Headers"     = "'Content-Type,X-Amz-Date,Authorization,X-Api-Key,X-Amz-Security-Token'",
    "gatewayresponse.header.Access-Control-Allow-Methods"     = "'GET,OPTIONS'",
    "gatewayresponse.header.Access-Control-Allow-Credentials" = "'true'"
  }
}

# 4. Enable CORS for DEFAULT_5XX responses
resource "aws_api_gateway_gateway_response" "default_5xx" {
  rest_api_id   = aws_api_gateway_rest_api.basicexample_api.id
  response_type = "DEFAULT_5XX"
  
  response_parameters = {
    "gatewayresponse.header.Access-Control-Allow-Origin"      = "'http://localhost:3000'",
    "gatewayresponse.header.Access-Control-Allow-Headers"     = "'Content-Type,X-Amz-Date,Authorization,X-Api-Key,X-Amz-Security-Token'",
    "gatewayresponse.header.Access-Control-Allow-Methods"     = "'GET,OPTIONS'",
    "gatewayresponse.header.Access-Control-Allow-Credentials" = "'true'"
  }
}

# --- Lambda Permission for API Gateway Invocation ---
resource "aws_lambda_permission" "basicexample_apigw_lambda" {
  statement_id  = "AllowAPIGatewayInvoke"
  action        = "lambda:InvokeFunction"
  function_name = aws_lambda_function.basicexample_lambda.function_name
  principal     = "apigateway.amazonaws.com"
  source_arn    = "${aws_api_gateway_rest_api.basicexample_api.execution_arn}/*/*"
}

# --- API Gateway Deployment ---
resource "aws_api_gateway_deployment" "basicexample_api_deployment" {
  depends_on = [
    aws_api_gateway_integration.basicexample_lambda_integration,
    aws_api_gateway_integration.options_integration,
    aws_api_gateway_integration_response.options_integration_response,
    aws_api_gateway_method_response.get_200,
    aws_api_gateway_method_response.options_200,
    # Add dependencies on the gateway responses
    aws_api_gateway_gateway_response.unauthorized,
    aws_api_gateway_gateway_response.access_denied,
    aws_api_gateway_gateway_response.default_4xx,
    aws_api_gateway_gateway_response.default_5xx
  ]
  rest_api_id = aws_api_gateway_rest_api.basicexample_api.id
  stage_name  = "prod"
}

# --- Output the API URL ---
output "basicexample_api_url" {
  description = "The public API URL to call the Lambda via API Gateway"
  value       = "https://${aws_api_gateway_rest_api.basicexample_api.id}.execute-api.${var.region}.amazonaws.com/${aws_api_gateway_deployment.basicexample_api_deployment.stage_name}/basicexample"
}