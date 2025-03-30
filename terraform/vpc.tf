resource "aws_vpc" "main" {
    cidr_block = var.vpc_cidr
    enable_dns_support = true
    enable_dns_hostnames = true
    tags = { Name = "custom-vpc" }
}


resource "aws_vpc_endpoint" "secretsmanager" {
  vpc_id              = aws_vpc.main.id
  service_name        = "com.amazonaws.${var.region}.secretsmanager"
  vpc_endpoint_type   = "Interface"
  subnet_ids          = [aws_subnet.public_subnet.id]
  private_dns_enabled = true
  
  security_group_ids = [
    module.chatgpt_api.lambda_security_group_id
  ]
}

resource "random_id" "suffix" {
  byte_length = 4
}