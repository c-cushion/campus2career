# modules/api-lambda/iam.tf - IAM resources for Lambda

# --- IAM Role for Lambda ---
resource "aws_iam_role" "lambda_role" {
  name = "${var.name_prefix}_lambda_role"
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
resource "aws_iam_role_policy_attachment" "lambda_policy" {
  role       = aws_iam_role.lambda_role.name
  policy_arn = "arn:aws:iam::aws:policy/service-role/AWSLambdaBasicExecutionRole"
}

# VPC access permission (for Lambda in VPC)
resource "aws_iam_role_policy_attachment" "lambda_vpc_policy" {
  role       = aws_iam_role.lambda_role.name
  policy_arn = "arn:aws:iam::aws:policy/service-role/AWSLambdaVPCAccessExecutionRole"
}

# Additional inline policy
resource "aws_iam_role_policy" "lambda_additional_permissions" {
  name   = "${var.name_prefix}_lambda_additional_permissions"
  role   = aws_iam_role.lambda_role.name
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

# Add this to modules/api-lambda/main.tf
resource "aws_iam_role_policy_attachment" "secrets_policy_attachment" {
  count      = var.is_chatgpt_lambda ? 1 : 0
  role       = aws_iam_role.lambda_role.name
  policy_arn = var.chatgpt_secret_policy_arn
}

# NEW ADDITION - S3 read policy (conditional)
resource "aws_iam_role_policy" "s3_read_policy" {
  count = var.enable_s3_read_access ? 1 : 0
  name  = "${var.name_prefix}_s3_read_policy"
  role  = aws_iam_role.lambda_role.id

  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Effect = "Allow"
        Action = [
          "s3:GetObject"
        ]
        Resource = "${var.s3_bucket_arn}/private/*"
      }
    ]
  })
}