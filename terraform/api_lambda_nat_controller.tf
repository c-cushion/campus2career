# NAT Controller API
module "nat_controller_api" {
  source = "./modules/api-lambda"
  
  lambda_src_name       = "nat-controller"
  name_prefix           = "nat-controller-${random_id.suffix.hex}"
  vpc_id                = aws_vpc.main.id
  vpc_cidr              = var.vpc_cidr
  subnet_id             = aws_subnet.public_subnet.id
  cognito_user_pool_arn = aws_cognito_user_pool.main.arn
  cors_origin           = "http://localhost:3000"
  stage_name            = "prod"
  region                = var.region
  api_name              = "nat-controller"
  add_api               = true
  
  environment_variables = {
    PUBLIC_SUBNET_ID       = aws_subnet.public_subnet.id
    PRIVATE_ROUTE_TABLE_ID = aws_route_table.private_rt.id
  }
}

# NAT Controller Lambda permissions
resource "aws_iam_role_policy" "nat_controller_policy" {
  name = "nat-controller-policy"
  role = module.nat_controller_api.lambda_role_name
  
  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Effect = "Allow"
        Action = [
          "ec2:CreateNatGateway",
          "ec2:DeleteNatGateway",
          "ec2:DescribeNatGateways",
          "ec2:AllocateAddress",
          "ec2:ReleaseAddress",
          "ec2:CreateRoute",
          "ec2:DeleteRoute",
          "ec2:ReplaceRoute",
          "ec2:CreateTags",
          "ec2:DescribeAddresses",
          "ec2:DescribeRouteTables"
        ]
        Resource = "*"
      },
      {
        Effect = "Allow"
        Action = [
          "ssm:PutParameter",
          "ssm:GetParameter"
        ]
        Resource = "arn:aws:ssm:${var.region}:${data.aws_caller_identity.current.account_id}:parameter/terraform/nat-gateway-enabled"
      }
    ]
  })
}

# SSM Parameter for NAT state
resource "aws_ssm_parameter" "nat_enabled" {
  name  = "/terraform/nat-gateway-enabled"
  type  = "String"
  value = var.enable_nat_gateway ? "true" : "false"
  
  lifecycle {
    ignore_changes = [value]
  }
}

# Output the API URL
output "nat_controller_api_url" {
  description = "The API URL for NAT Gateway controller"
  value       = module.nat_controller_api.api_url
}

# Add this if not already present
data "aws_caller_identity" "current" {}