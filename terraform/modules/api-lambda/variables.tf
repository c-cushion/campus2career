# modules/api-lambda/variables.tf - API Lambda module variables

variable "name_prefix" {
  description = "Prefix to use for resource names (should be unique)"
  type        = string
}

variable "add_api" {
  type        = bool
  default     = true
}

variable "api_name" {
  description = "Name to use for the API path"
  type        = string
}

variable "vpc_id" {
  description = "ID of the VPC where resources will be created"
  type        = string
}

variable "vpc_cidr" {
  description = "CIDR block of the VPC"
  type        = string
}

variable "subnet_id" {
  description = "ID of the subnet where Lambda will be deployed"
  type        = string
}

variable "cognito_user_pool_arn" {
  description = "ARN of the Cognito user pool for API Gateway authorizer"
  type        = string
}

variable "cors_origin" {
  description = "Origin for CORS headers"
  type        = string
  default     = "http://localhost:3000"
}

variable "stage_name" {
  description = "API Gateway deployment stage name"
  type        = string
  default     = "prod"
}

variable "region" {
  description = "AWS region"
  type        = string
}


variable "chatgpt_secret_name" {
  description = "Name of the secret in Secrets Manager containing the ChatGPT API key"
  type        = string
  default     = ""
}

variable "chatgpt_secret_policy_arn" {
  description = "ARN of the IAM policy for accessing the ChatGPT secret"
  type        = string
  default     = ""
}

variable "is_chatgpt_lambda" {
  description = "Whether this Lambda is for ChatGPT functionality"
  type        = bool
  default     = false
}

variable "lambda_src_name" {
  type = string
}

variable "environment_variables" {
  description = "Environment variables for the Lambda function"
  type        = map(string)
  default     = {}
}

variable "timeout" {
  description = "Lambda function timeout in seconds"
  type        = number
  default     = 3
}

variable "enable_s3_read_access" {
  description = "Enable S3 read access for the Lambda function"
  type        = bool
  default     = false
}

variable "s3_bucket_arn" {
  description = "ARN of the S3 bucket to grant read access to"
  type        = string
  default     = ""
}