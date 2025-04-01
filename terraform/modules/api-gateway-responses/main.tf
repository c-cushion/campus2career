# modules/api-gateway-responses/main.tf - Gateway responses module

# UNAUTHORIZED (401) responses
resource "aws_api_gateway_gateway_response" "unauthorized" {
  rest_api_id   = var.rest_api_id
  response_type = "UNAUTHORIZED"
  status_code   = "401"
  
  response_templates = {
    "application/json" = "{\"message\":$context.error.messageString}"
  }
  
  response_parameters = {
    "gatewayresponse.header.Access-Control-Allow-Origin"      = "'${var.cors_origin}'",
    "gatewayresponse.header.Access-Control-Allow-Headers"     = "'Content-Type,X-Amz-Date,Authorization,X-Api-Key,X-Amz-Security-Token'",
    "gatewayresponse.header.Access-Control-Allow-Methods"     = "'GET,POST,OPTIONS'",
    "gatewayresponse.header.Access-Control-Allow-Credentials" = "'true'"
  }
}

# ACCESS_DENIED (403) responses
resource "aws_api_gateway_gateway_response" "access_denied" {
  rest_api_id   = var.rest_api_id
  response_type = "ACCESS_DENIED"
  status_code   = "403"
  
  response_templates = {
    "application/json" = "{\"message\":$context.error.messageString}"
  }
  
  response_parameters = {
    "gatewayresponse.header.Access-Control-Allow-Origin"      = "'${var.cors_origin}'",
    "gatewayresponse.header.Access-Control-Allow-Headers"     = "'Content-Type,X-Amz-Date,Authorization,X-Api-Key,X-Amz-Security-Token'",
    "gatewayresponse.header.Access-Control-Allow-Methods"     = "'GET,POST,OPTIONS'",
    "gatewayresponse.header.Access-Control-Allow-Credentials" = "'true'"
  }
}

# DEFAULT_4XX responses
resource "aws_api_gateway_gateway_response" "default_4xx" {
  rest_api_id   = var.rest_api_id
  response_type = "DEFAULT_4XX"
  
  response_templates = {
    "application/json" = "{\"message\":$context.error.messageString}"
  }
  
  response_parameters = {
    "gatewayresponse.header.Access-Control-Allow-Origin"      = "'${var.cors_origin}'",
    "gatewayresponse.header.Access-Control-Allow-Headers"     = "'Content-Type,X-Amz-Date,Authorization,X-Api-Key,X-Amz-Security-Token'",
    "gatewayresponse.header.Access-Control-Allow-Methods"     = "'GET,POST,OPTIONS'",
    "gatewayresponse.header.Access-Control-Allow-Credentials" = "'true'"
  }
}

# DEFAULT_5XX responses
resource "aws_api_gateway_gateway_response" "default_5xx" {
  rest_api_id   = var.rest_api_id
  response_type = "DEFAULT_5XX"
  
  response_templates = {
    "application/json" = "{\"message\":$context.error.messageString}"
  }
  
  response_parameters = {
    "gatewayresponse.header.Access-Control-Allow-Origin"      = "'${var.cors_origin}'",
    "gatewayresponse.header.Access-Control-Allow-Headers"     = "'Content-Type,X-Amz-Date,Authorization,X-Api-Key,X-Amz-Security-Token'",
    "gatewayresponse.header.Access-Control-Allow-Methods"     = "'GET,POST,OPTIONS'",
    "gatewayresponse.header.Access-Control-Allow-Credentials" = "'true'"
  }
}