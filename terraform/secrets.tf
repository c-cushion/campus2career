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

# Joberve scanner Slack webhook
module "joberve_slack_webhook" {
  source = "./modules/secrets-manager"

  prefix      = "genai-hub-joberve-scanner"
  secret_name = "slack-webhook"
  description = "Slack incoming webhook URL for Joberve contract scanner notifications"
}