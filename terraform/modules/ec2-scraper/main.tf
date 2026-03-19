# Security Group for EC2 Scraper
resource "aws_security_group" "adzuna_scraper" {
  name        = "adzuna-scraper-sgv2"
  description = "Security group for Adzuna scraper EC2 instance"
  vpc_id      = var.vpc_id

  # Allow traffic from Lambda security groups on port 3000
  ingress {
    from_port       = 3000
    to_port         = 3000
    protocol        = "tcp"
    security_groups = var.lambda_security_groups
  }

  # Allow all outbound traffic
  egress {
    from_port   = 0
    to_port     = 0
    protocol    = "-1"
    cidr_blocks = ["0.0.0.0/0"]
  }

  tags = {
    Name = "adzuna-scraper-sgv2"
  }
}

# IAM Role for EC2 (for SSM access)
resource "aws_iam_role" "adzuna_scraper_ssm" {
  name = "adzuna-scraper-ssm-rolev2"

  assume_role_policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Action = "sts:AssumeRole"
        Effect = "Allow"
        Principal = {
          Service = "ec2.amazonaws.com"
        }
      }
    ]
  })
}

# Attach SSM policy to role
resource "aws_iam_role_policy_attachment" "ssm_managed_instance_core" {
  policy_arn = "arn:aws:iam::aws:policy/AmazonSSMManagedInstanceCore"
  role       = aws_iam_role.adzuna_scraper_ssm.name
}

# Joberve scanner permissions (Bedrock, Secrets Manager, CloudWatch Logs)
resource "aws_iam_role_policy" "joberve_scanner" {
  name = "joberve-scanner-permissions"
  role = aws_iam_role.adzuna_scraper_ssm.id

  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Sid    = "BedrockInvoke"
        Effect = "Allow"
        Action = [
          "bedrock:InvokeModel",
          "bedrock:Converse"
        ]
        Resource = "*"
      },
      {
        Sid    = "SecretsManagerRead"
        Effect = "Allow"
        Action = [
          "secretsmanager:GetSecretValue"
        ]
        Resource = "arn:aws:secretsmanager:eu-west-2:688567268252:secret:genai-hub-joberve-scanner*"
      },
      {
        Sid    = "CloudWatchLogs"
        Effect = "Allow"
        Action = [
          "logs:CreateLogGroup",
          "logs:CreateLogStream",
          "logs:PutLogEvents"
        ]
        Resource = "arn:aws:logs:eu-west-2:688567268252:log-group:/genai-hub/joberve-scanner*"
      }
    ]
  })
}

# Instance profile
resource "aws_iam_instance_profile" "adzuna_scraper" {
  name = "adzuna-scraper-profile"
  role = aws_iam_role.adzuna_scraper_ssm.name
}

# Key pair (optional if using SSM)
resource "aws_key_pair" "adzuna_scraper" {
  count      = var.create_key_pair ? 1 : 0
  key_name   = "adzuna-scraper-keyv2"
  public_key = file(var.public_key_path)
}

# EC2 Instance
resource "aws_instance" "adzuna_scraper" {
  ami           = var.ami_id != "" ? var.ami_id : data.aws_ami.amazon_linux_2023.id
  instance_type = "t2.micro"
  subnet_id     = var.subnet_id
  
  vpc_security_group_ids = [aws_security_group.adzuna_scraper.id]
  iam_instance_profile   = aws_iam_instance_profile.adzuna_scraper.name
  
  key_name = var.create_key_pair ? aws_key_pair.adzuna_scraper[0].key_name : null
  
  # User data script to set up the scraper
  user_data = var.setup_script_path != "" ? file(var.setup_script_path) : file("${path.module}/setup.sh")
  
  # Enable detailed monitoring (optional)
  monitoring = false
  
  # Ensure IMDSv2 is required
  metadata_options {
    http_endpoint               = "enabled"
    http_tokens                 = "required"
    http_put_response_hop_limit = 1
  }
  
  root_block_device {
    volume_type = "gp3"
    volume_size = 8
    encrypted   = true
  }
  
  tags = {
    Name = "adzuna-scraperv2"
  }
}

# Data source for Amazon Linux 2023 AMI (FIXED!)
data "aws_ami" "amazon_linux_2023" {
  most_recent = true
  owners      = ["amazon"]
  
  filter {
    name   = "name"
    values = ["al2023-ami-*-kernel-*-x86_64"]  # Changed from amzn2 to al2023
  }
  
  filter {
    name   = "architecture"
    values = ["x86_64"]
  }
  
  filter {
    name   = "virtualization-type"
    values = ["hvm"]
  }
}