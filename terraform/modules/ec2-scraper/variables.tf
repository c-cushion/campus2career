variable "vpc_id" {
  description = "VPC ID where the EC2 instance will be created"
  type        = string
}

variable "subnet_id" {
  description = "Subnet ID where the EC2 instance will be created"
  type        = string
}

variable "lambda_security_groups" {
  description = "List of Lambda security group IDs that need access to the scraper"
  type        = list(string)
}

variable "ami_id" {
  description = "AMI ID for the EC2 instance (defaults to latest Amazon Linux 2023)"
  type        = string
  default     = ""
}

variable "create_key_pair" {
  description = "Whether to create a key pair for SSH access"
  type        = bool
  default     = false
}

variable "public_key_path" {
  description = "Path to public key file for SSH access"
  type        = string
  default     = ""
}

variable "setup_script_path" {
  description = "Path to the setup script"
  type        = string
  default     = ""
}