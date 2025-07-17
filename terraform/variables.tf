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

# API Configuration Variables
variable "internships_api_enabled" {
  description = "Enable/disable Internships API"
  type        = bool
  default     = false
}

variable "internships_api_use_mock" {
  description = "Use mock data for Internships API"
  type        = bool
  default     = true
}

variable "jsearch_api_enabled" {
  description = "Enable/disable JSearch API"
  type        = bool
  default     = false
}

variable "jsearch_api_use_mock" {
  description = "Use mock data for JSearch API"
  type        = bool
  default     = true
}

variable "reed_api_enabled" {
  description = "Enable/disable Reed API"
  type        = bool
  default     = false
}

variable "reed_api_use_mock" {
  description = "Use mock data for Reed API"
  type        = bool
  default     = true
}

variable "adzuna_api_enabled" {
  description = "Enable/disable Adzuna API"
  type        = bool
  default     = true
}

variable "adzuna_api_use_mock" {
  description = "Use mock data for Adzuna API"
  type        = bool
  default     = true
}

variable "linkedin_api_enabled" {
  description = "Enable/disable LinkedIn API"
  type        = bool
  default     = false
}

variable "linkedin_api_use_mock" {
  description = "Use mock data for LinkedIn API"
  type        = bool
  default     = true
}

# API Credentials (sensitive)
variable "internships_api_key" {
  description = "API key for Internships API"
  type        = string
  default     = ""
  sensitive   = true
}

variable "jsearch_api_key" {
  description = "API key for JSearch API"
  type        = string
  default     = ""
  sensitive   = true
}

variable "reed_api_key" {
  description = "API key for Reed API"
  type        = string
  default     = ""
  sensitive   = true
}

variable "adzuna_api_key" {
  description = "API key for Adzuna API"
  type        = string
  default     = ""
  sensitive   = true
}

variable "adzuna_app_id" {
  description = "App ID for Adzuna API"
  type        = string
  default     = ""
  sensitive   = true
}

variable "linkedin_api_key" {
  description = "API key for LinkedIn API"
  type        = string
  default     = ""
  sensitive   = true
}

variable "node_env" {
  description = "Node environment (development/production)"
  type        = string
  default     = "development"
}