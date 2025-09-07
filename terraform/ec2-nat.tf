# ec2-nat.tf - Simple EC2 NAT Instance for testing

# Security Group for NAT Instance
resource "aws_security_group" "nat_instance_sg" {
  count       = var.enable_nat_instance ? 1 : 0
  name        = "nat-instance-sg"
  description = "Security group for NAT instance"
  vpc_id      = aws_vpc.main.id

  # Allow all traffic from VPC CIDR
  ingress {
    from_port   = 0
    to_port     = 0
    protocol    = "-1"
    cidr_blocks = [var.vpc_cidr]
  }

  # Allow all outbound traffic
  egress {
    from_port   = 0
    to_port     = 0
    protocol    = "-1"
    cidr_blocks = ["0.0.0.0/0"]
  }

  tags = {
    Name = "nat-instance-sg"
  }
}

# Get the latest Amazon Linux 2 AMI (ARM64 for t4g.nano)
data "aws_ami" "amazon_linux_2" {
  count       = var.enable_nat_instance ? 1 : 0
  most_recent = true
  owners      = ["amazon"]

  filter {
    name   = "name"
    values = ["amzn2-ami-hvm-*-arm64-gp2"]
  }

  filter {
    name   = "virtualization-type"
    values = ["hvm"]
  }
}

# Elastic IP for NAT Instance
resource "aws_eip" "nat_instance_eip" {
  count  = var.enable_nat_instance ? 1 : 0
  domain = "vpc"
  
  tags = {
    Name = "nat-instance-eip"
  }
}

# EC2 NAT Instance
resource "aws_instance" "nat_instance" {
  count                  = var.enable_nat_instance ? 1 : 0
  ami                    = data.aws_ami.amazon_linux_2[0].id
  instance_type          = "t4g.nano"  # Cheapest instance ~$3/month
  subnet_id              = aws_subnet.public_subnet.id
  vpc_security_group_ids = [aws_security_group.nat_instance_sg[0].id]
  source_dest_check      = false  # CRITICAL for NAT functionality
  
  # User data to configure NAT
  user_data = <<-EOF
    #!/bin/bash
    # Enable IP forwarding
    echo "net.ipv4.ip_forward = 1" >> /etc/sysctl.conf
    sysctl -p
    
    # Configure iptables for NAT
    iptables -t nat -A POSTROUTING -o eth0 -j MASQUERADE
    iptables -F FORWARD
    
    # Save iptables rules to persist across reboots
    yum install -y iptables-services
    service iptables save
    systemctl enable iptables
  EOF

  tags = {
    Name = "nat-instance"
    Type = "NAT"
  }
}

# Associate Elastic IP with NAT Instance
resource "aws_eip_association" "nat_instance_eip_assoc" {
  count         = var.enable_nat_instance ? 1 : 0
  instance_id   = aws_instance.nat_instance[0].id
  allocation_id = aws_eip.nat_instance_eip[0].id
}

# Output for testing
output "nat_instance_id" {
  value       = var.enable_nat_instance ? aws_instance.nat_instance[0].id : null
  description = "ID of the NAT instance"
}

output "nat_instance_public_ip" {
  value       = var.enable_nat_instance ? aws_eip.nat_instance_eip[0].public_ip : null
  description = "Public IP of the NAT instance"
}