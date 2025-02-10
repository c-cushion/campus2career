terraform {
  backend "s3" {
    bucket         = "uniproject-tf-statefiles"
    key            = "terraform/state.tfstate"
    region         = "eu-west-2"
    # dynamodb_table = "uniproject-tf-lock"  # Optional: for state locking
    encrypt        = true
  }
}

