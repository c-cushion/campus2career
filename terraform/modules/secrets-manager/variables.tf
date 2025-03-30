# modules/secrets-manager/variables.tf

variable "prefix" {
  description = "Prefix to use for resource names"
  type        = string
  default     = "app"
}

# We no longer need the chatgpt_api_key variable since we'll populate the secret manually