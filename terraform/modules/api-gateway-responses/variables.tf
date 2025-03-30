# modules/api-gateway-responses/variables.tf - Gateway responses variables

variable "rest_api_id" {
  description = "ID of the API Gateway REST API"
  type        = string
}

variable "cors_origin" {
  description = "Origin for CORS headers"
  type        = string
  default     = "http://localhost:3000"
}