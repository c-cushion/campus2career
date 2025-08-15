output "instance_id" {
  value = aws_instance.adzuna_scraper.id
}

output "private_ip" {
  value = aws_instance.adzuna_scraper.private_ip
}

output "security_group_id" {
  value = aws_security_group.adzuna_scraper.id
}

output "scraper_endpoint" {
  value = "http://${aws_instance.adzuna_scraper.private_ip}:3000"
}