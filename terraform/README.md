two stage apply 

terraform apply -target=module.chatgpt_secret

manually set the secret 

apikey   =    value


then 

terraform apply

# enable/diable nat gateway
terraform apply -var="enable_nat_gateway=false"

terraform apply -var="enable_nat_gateway=true"

Make listings percentage dynamic rather than static