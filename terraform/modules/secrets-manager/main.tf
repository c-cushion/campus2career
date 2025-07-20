# Generic secret resource
resource "aws_secretsmanager_secret" "this" {
  name        = "${var.prefix}-${var.secret_name}"
  description = var.description
  
  tags = merge(
    var.tags,
    {
      Name = "${var.prefix}-${var.secret_name}"
    }
  )
}

# IAM policy document for accessing this specific secret
data "aws_iam_policy_document" "secret_access" {
  statement {
    effect = "Allow"
    actions = [
      "secretsmanager:GetSecretValue",
      "secretsmanager:DescribeSecret"
    ]
    resources = [
      aws_secretsmanager_secret.this.arn
    ]
  }
}

# Create a policy that can be attached to Lambda roles
resource "aws_iam_policy" "secret_access" {
  name        = "${var.prefix}-${var.secret_name}-access-policy"
  description = "Policy for accessing ${var.secret_name} in Secrets Manager"
  policy      = data.aws_iam_policy_document.secret_access.json
  
  tags = var.tags
}
