variable "region" {
    default = "eu-west-2"
}

variable "vpc_cidr" {
    default = "10.0.0.0/16"
}

variable "chatgpt_api_key" {
  description = "API key for ChatGPT"
  type        = string
  sensitive   = true
  default     = ""
  # Do not provide a default value for sensitive values
}

variable "enable_nat_gateway" {
 description = "Enable NAT Gateway for external API calls"
 type        = bool
 default     = true
}