resource "aws_s3_bucket" "user_files" {
  bucket = "campus2career"
  
  # Enable versioning for recovery options
  versioning {
    enabled = true
  }
  
  # Enable default encryption
  server_side_encryption_configuration {
    rule {
      apply_server_side_encryption_by_default {
        sse_algorithm = "aws:kms"
      }
    }
  }
}

resource "aws_s3_bucket_cors_configuration" "user_files" {
  bucket =  aws_s3_bucket.user_files.bucket

  cors_rule {
    allowed_headers = ["*"]
    allowed_methods = ["GET", "PUT", "POST", "DELETE", "HEAD"]
    allowed_origins = ["http://localhost:3000"] 
    expose_headers  = ["ETag"]
    max_age_seconds = 3000
  }
}


# The second API Gateway and Lambda (user_folder)
module "user_folder_lambda" {
  source = "./modules/api-lambda"
  
  lambda_src_name       = "user_folder"
  name_prefix           = "user_folder-${random_id.suffix.hex}"
  vpc_id                = aws_vpc.main.id
  vpc_cidr              = var.vpc_cidr
  subnet_id             = aws_subnet.private_subnet.id
  cognito_user_pool_arn = aws_cognito_user_pool.main.arn
  cors_origin           = "http://localhost:3000"
  region                = var.region
  api_name              = "user_folder"
  add_api               = false

  environment_variables = {
    USER_FILES_BUCKET = aws_s3_bucket.user_files.bucket
  }

}


resource "aws_iam_policy" "s3_user_folders_policy" {
  name        = "s3-user-folders-policy"
  description = "Policy for managing user folders in S3 bucket"
  
  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Action = [
          "s3:PutObject",
          "s3:GetObject",
          "s3:DeleteObject",
          "s3:ListBucket"
        ]
        Effect = "Allow"
        Resource = [
          "${aws_s3_bucket.user_files.arn}",
          "${aws_s3_bucket.user_files.arn}/*"
        ]
      },
      {
        Action = [
          "iam:CreatePolicy",
          "iam:ListPolicies"
        ]
        Effect = "Allow"
        Resource = "*"
      }
    ]
  })
}

# Fixed policy attachment using direct role name
resource "aws_iam_role_policy_attachment" "s3_user_folders_policy_attachment" {
  role       = module.user_folder_lambda.lambda_role_name
  policy_arn = aws_iam_policy.s3_user_folders_policy.arn
}

resource "aws_lambda_permission" "cognito_invoke" {
  statement_id  = "AllowCognitoInvoke"
  action        = "lambda:InvokeFunction"
  function_name = module.user_folder_lambda.lambda_function_name
  principal     = "cognito-idp.amazonaws.com"
  source_arn    = aws_cognito_user_pool.main.arn
}

resource "local_file" "lambda_config" {
  content = jsonencode({
    PostConfirmation = module.user_folder_lambda.lambda_arn
  })
  filename = "${path.module}/lambda_config.json"
}

resource "null_resource" "cognito_lambda_trigger" {
  triggers = {
    user_pool_id = aws_cognito_user_pool.main.id
    lambda_arn = module.user_folder_lambda.lambda_arn
    config_hash = local_file.lambda_config.content_md5
    time = timestamp()
  }

  # provisioner "local-exec" {
  #   interpreter = ["PowerShell", "-Command"]
  #   command = <<-EOT
  #     aws cognito-idp update-user-pool --user-pool-id "${aws_cognito_user_pool.main.id}" --lambda-config file://${path.module}/lambda_config.json
  #   EOT
  # }
  
  provisioner "local-exec" {
    interpreter = ["PowerShell", "-Command"]
    command = <<-EOT
      Write-Host "User Pool ID: ${aws_cognito_user_pool.main.id}"
      Write-Host "Lambda ARN: ${module.user_folder_lambda.lambda_arn}"
      Write-Host "Current directory: $(Get-Location)"
      Write-Host "File content: $(Get-Content ${path.module}/lambda_config.json)"
      aws cognito-idp update-user-pool --user-pool-id "${aws_cognito_user_pool.main.id}" --auto-verified-attributes email --lambda-config file://${path.module}/lambda_config.json
    EOT
  } 

  provisioner "local-exec" {
    interpreter = ["PowerShell", "-Command"]
    command = <<-EOT
      Write-Host "==== Verifying Cognito Configuration ===="
      $userPool = aws cognito-idp describe-user-pool --user-pool-id "${aws_cognito_user_pool.main.id}" | ConvertFrom-Json
      
      Write-Host "Lambda Configuration:"
      $userPool.UserPool.LambdaConfig | ConvertTo-Json
      
      Write-Host "Auto Verified Attributes:"
      $userPool.UserPool.AutoVerifiedAttributes | ConvertTo-Json
      
      # Validate the configuration
      $hasPostConfirmation = $userPool.UserPool.LambdaConfig.PostConfirmation -eq "${module.user_folder_lambda.lambda_arn}"
      $hasEmailVerification = $userPool.UserPool.AutoVerifiedAttributes -contains "email"
      
      Write-Host "Post Confirmation Lambda configured correctly: $hasPostConfirmation"
      Write-Host "Email verification configured correctly: $hasEmailVerification"
      
      if (-not $hasPostConfirmation -or -not $hasEmailVerification) {
        Write-Error "Configuration validation failed!"
        exit 1
      } else {
        Write-Host "Configuration validation successful!"
      }
    EOT
  }

  depends_on = [
    aws_cognito_user_pool.main,
    module.user_folder_lambda,
    aws_lambda_permission.cognito_invoke,
    local_file.lambda_config
  ]
}


