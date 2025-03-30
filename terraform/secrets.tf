
# Add this to your main.tf file

# Create the secrets only once
module "secrets" {
  source = "./modules/secrets-manager"
  
  prefix          = "campus2career"  # Use a consistent prefix

}