# Create multiple secrets using the generic module
module "chatgpt_secret" {
  source = "./modules/secrets-manager"
  
  prefix      = "campus2career"
  secret_name = "chatgpt-api-keyV2"
  description = "API key for ChatGPT used by Lambda functions"
}

module "reed_api_secret" {
  source = "./modules/secrets-manager"
  
  prefix      = "campus2career"
  secret_name = "reed-api-key"
  description = "API key for Reed job search API"
}

module "adzuna_api_secret" {
  source = "./modules/secrets-manager"
  
  prefix      = "campus2career"
  secret_name = "adzuna-api-credentials"
  description = "API credentials for Adzuna job search API"
}