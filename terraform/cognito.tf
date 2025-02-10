# resource "aws_cognito_user_pool" "main" {
#   name = "c2c-pool"
  
#   alias_attributes = ["email"]
#   auto_verified_attributes = ["email"]

  # Enable self-service sign-up
#   admin_create_user_config {
#     allow_admin_create_user_only = false
#   }

  # Corrected password policy block
#   password_policy {
#     minimum_length                   = 8
#     require_lowercase                = true
#     require_uppercase                = true
#     require_numbers                  = true
#     require_symbols                  = false
#     temporary_password_validity_days = 7
#   }

  # Set email as the primary method for verification
#   verification_message_template {
#     default_email_option = "CONFIRM_WITH_CODE"
#   } 
# }

# resource "aws_cognito_user_pool_client" "app_client" {
#   name = "c2c-app-client"
#   user_pool_id = aws_cognito_user_pool.main.id

#   explicit_auth_flows = [
#     "ALLOW_USER_PASSWORD_AUTH", 
#     "ALLOW_REFRESH_TOKEN_AUTH", 
#     "ALLOW_USER_SRP_AUTH"
#   ]

#   generate_secret = false

  # Enable sign-up, sign-in, and token refresh
#   allowed_oauth_flows = ["code", "implicit"]
#   allowed_oauth_flows_user_pool_client = true
#   allowed_oauth_scopes = ["email", "openid", "profile"]

  # Localhost URLs for local development
#   callback_urls = ["http://localhost:3000/callback"]
#   logout_urls   = ["http://localhost:3000/logout"]

#   supported_identity_providers = ["COGNITO"]
# }