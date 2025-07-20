# modules/secrets-manager/variables.tf

variable "prefix" {
  description = "Prefix to use for resource names"
  type        = string
  default     = "app"
}

variable "secret_name" {
  description = "Name of the secret (will be prefixed)"
  type        = string
}

variable "description" {
  description = "Description of the secret"
  type        = string
  default     = ""
}

variable "enable_rotation" {
  description = "Enable automatic rotation for the secret"
  type        = bool
  default     = false
}

variable "rotation_days" {
  description = "Number of days between automatic secret rotations"
  type        = number
  default     = 30
}

variable "tags" {
  description = "Additional tags to apply to resources"
  type        = map(string)
  default     = {}
}