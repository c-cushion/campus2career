# Create the EC2 scraper instance
module "ec2_scraper" {
  source = "./modules/ec2-scraper"
  
  vpc_id    = aws_vpc.main.id
  subnet_id = aws_subnet.private_subnet.id  # Using your private subnet
  ami_id = "ami-0cb226682278979e9" 
  # Pass all Lambda security groups that need access
  lambda_security_groups = [
    module.adzuna_job_fetcher.lambda_security_group_id,
    # Add other Lambda security groups as needed
  ]
  
  setup_script_path = "${path.module}/modules/ec2-scraper/files/setup.sh"
}


# Output the scraper details
output "scraper_private_ip" {
  value = module.ec2_scraper.private_ip
}

output "scraper_endpoint" {
  value = module.ec2_scraper.scraper_endpoint
}