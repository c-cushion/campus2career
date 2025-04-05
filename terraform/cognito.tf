resource "aws_cognito_user_pool" "main" {
  name = "c2c-pool"
  
  username_attributes = ["email"]  # Allow users to use their email as the username
  auto_verified_attributes = ["email"]

  email_verification_message = "Your verification code is {####}"
  email_verification_subject = "Your Campus2Career Verification Code"

  admin_create_user_config {
    allow_admin_create_user_only = false
    invite_message_template {
      email_message = "Your username is {username} and temporary password is {####}."
      email_subject = "Your temporary password"
      sms_message   = "Your username is {username} and temporary password is {####}."
    }
  }
  
  # Explicitly disable MFA
  mfa_configuration = "OFF"

  password_policy {
    minimum_length                   = 8
    require_lowercase                = true
    require_uppercase                = true
    require_numbers                  = true
    require_symbols                  = true
    temporary_password_validity_days = 7
  }

  verification_message_template {
    default_email_option = "CONFIRM_WITH_CODE"
  } 

  schema {
    attribute_data_type      = "String"
    name                     = "location"
    developer_only_attribute = false
    mutable                  = true
    required                 = false

    string_attribute_constraints {
      min_length = 1
      max_length = 256
    }
  }

  account_recovery_setting {
    recovery_mechanism {
      name     = "verified_email"
      priority = 1
    }
  }

 
}

resource "aws_cognito_user_pool_client" "app_client" {
  name = "c2c-app-client"
  user_pool_id = aws_cognito_user_pool.main.id

  explicit_auth_flows = [
    "ALLOW_USER_PASSWORD_AUTH", 
    "ALLOW_REFRESH_TOKEN_AUTH", 
    "ALLOW_USER_SRP_AUTH",
    "ALLOW_ADMIN_USER_PASSWORD_AUTH"  # Added to ensure admin operations work
  ]

  generate_secret = false

  allowed_oauth_flows = ["code"]
  allowed_oauth_flows_user_pool_client = true
  allowed_oauth_scopes = ["email", "openid", "profile"]

  callback_urls = ["http://localhost:3000/callback"]
  logout_urls   = ["http://localhost:3000/logout"]

  supported_identity_providers = ["COGNITO"]

  # Security settings
  prevent_user_existence_errors = "ENABLED"
  
  # Enable read/write for the required attributes
  write_attributes = [
    "email",
    "given_name",
    "family_name",
    "custom:location"
  ]
  
  read_attributes = [
    "email",
    "email_verified",
    "given_name",
    "family_name", 
    "custom:location"
  ]

  # Specify the default authentication flow
  auth_session_validity = 3  # Session valid for 3 minutes during auth flows
}

resource "aws_cognito_user_pool_domain" "main_domain" {
  domain       = "campus2careers"    
  user_pool_id = aws_cognito_user_pool.main.id
}