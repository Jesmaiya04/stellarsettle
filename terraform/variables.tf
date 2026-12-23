variable "aws_region" {
  description = "AWS region to deploy the backend into."
  type        = string
  default     = "us-east-1"
}

variable "app_name" {
  description = "Name prefix used for all resources created by this example."
  type        = string
  default     = "backend"
}

variable "image" {
  description = "Container image (repository:tag) to run on ECS. Example: 123456789012.dkr.ecr.us-east-1.amazonaws.com/backend:latest"
  type        = string
}

variable "desired_count" {
  description = "Number of ECS tasks to run."
  type        = number
  default     = 1

  validation {
    condition     = var.desired_count >= 0 && floor(var.desired_count) == var.desired_count
    error_message = "desired_count must be a non-negative integer."
  }
}

variable "cpu" {
  description = "Fargate task CPU units (e.g. 256, 512, 1024)."
  type        = number
  default     = 256
}

variable "memory" {
  description = "Fargate task memory in MiB (e.g. 512, 1024, 2048)."
  type        = number
  default     = 512
}

variable "container_port" {
  description = "Port the backend container listens on."
  type        = number
  default     = 8080
}

variable "vpc_cidr" {
  description = "CIDR block for the example VPC."
  type        = string
  default     = "10.0.0.0/16"
}

variable "use_secrets_manager" {
  description = "When true, secrets are read from AWS Secrets Manager at task start instead of being passed directly as task environment variables."
  type        = bool
  default     = false
}

# ---------------------------------------------------------------------------
# Sensitive variables
#
# These have NO defaults on purpose. Supply them at plan/apply time via
# environment variables (TF_VAR_metadata_api_key, TF_VAR_stellar_contract_id,
# ...) or, when use_secrets_manager = true, by pre-populating the Secrets
# Manager secret named "<app_name>/backend" with the same keys.
# ---------------------------------------------------------------------------

variable "metadata_api_key" {
  description = "API key for the metadata service. Supply via TF_VAR_metadata_api_key or Secrets Manager; never commit a value."
  type        = string
  sensitive   = true
}

variable "stellar_contract_id" {
  description = "Stellar contract ID used by the backend. Supply via TF_VAR_stellar_contract_id or Secrets Manager."
  type        = string
  sensitive   = true
}

variable "database_url" {
  description = "Connection string for the backend database. Supply via TF_VAR_database_url or Secrets Manager."
  type        = string
  sensitive   = true
}

variable "jwt_secret" {
  description = "Signing secret for backend-issued tokens. Supply via TF_VAR_jwt_secret or Secrets Manager."
  type        = string
  sensitive   = true
}

variable "extra_secrets" {
  description = "Additional sensitive environment variables to inject into the container. Supply via TF_VAR_extra_secrets (JSON) or Secrets Manager."
  type        = map(string)
  sensitive   = true
  default     = {}
}