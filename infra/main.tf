terraform {
    required_version = ">= 1.6"

    required_providers {
      aws = {
        source = "hashicorp/aws"
        version = ">= 6.0"
      }
    }
}

provider "aws" {
    region = "ap-southeast-2"
    profile = "questionapp"
}

resource "aws_ecr_repository" "api" {
    name = "questionapp-api"
    image_tag_mutability = "MUTABLE"
    force_delete = true

    image_scanning_configuration {
        scan_on_push = true
    }
}

output "ecr_repository_url" {
    value = aws_ecr_repository.api.repository_url
}

