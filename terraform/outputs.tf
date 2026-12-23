# Outputs for the backend deployment example.
#
# These outputs let you verify the deployment and wire secrets into the
# service. Secret values themselves are never output; only the ARNs/names
# of the SSM parameters that hold them.

output "cluster_name" {
  description = "Name of the ECS cluster running the backend."
  value       = aws_ecs_cluster.backend.name
}

output "cluster_arn" {
  description = "ARN of the ECS cluster running the backend."
  value       = aws_ecs_cluster.backend.arn
}

output "service_name" {
  description = "Name of the ECS service running the backend."
  value       = aws_ecs_service.backend.name
}

output "service_arn" {
  description = "ARN of the ECS service running the backend."
  value       = aws_ecs_service.backend.id
}

output "task_definition_arn" {
  description = "ARN of the active task definition for the backend."
  value       = aws_ecs_task_definition.backend.arn
}

output "task_definition_family" {
  description = "Family name of the backend task definition."
  value       = aws_ecs_task_definition.backend.family
}

output "task_definition_revision" {
  description = "Revision of the active backend task definition."
  value       = aws_ecs_task_definition.backend.revision
}

output "log_group_name" {
  description = "CloudWatch log group receiving backend container logs."
  value       = aws_cloudwatch_log_group.backend.name
}

output "log_group_arn" {
  description = "ARN of the CloudWatch log group receiving backend container logs."
  value       = aws_cloudwatch_log_group.backend.arn
}

output "execution_role_arn" {
  description = "ARN of the IAM role used by ECS to pull images and read secrets."
  value       = aws_iam_role.execution.arn
}

output "task_role_arn" {
  description = "ARN of the IAM role assumed by the backend container at runtime."
  value       = aws_iam_role.task.arn
}

output "ssm_parameter_names" {
  description = "Names of the SSM SecureString parameters holding backend secrets."
  value       = { for key, param in aws_ssm_parameter.secret : key => param.name }
}

output "ssm_parameter_arns" {
  description = "ARNs of the SSM SecureString parameters holding backend secrets."
  value       = { for key, param in aws_ssm_parameter.secret : key => param.arn }
}

output "secret_parameter_arns" {
  description = "ARNs of the SSM parameters referenced by the task definition's `secrets` block."
  value       = [for s in var.secrets : aws_ssm_parameter.secret[s.env_name].arn]
}

output "security_group_id" {
  description = "ID of the security group attached to the backend service."
  value       = aws_security_group.backend.id
}

output "service_url" {
  description = "Public URL for the backend service, if a load balancer is enabled."
  value       = var.enable_load_balancer ? "http://${aws_lb.backend[0].dns_name}" : null
}

output "load_balancer_dns_name" {
  description = "DNS name of the load balancer fronting the backend, if enabled."
  value       = var.enable_load_balancer ? aws_lb.backend[0].dns_name : null
}

output "vpc_id" {
  description = "ID of the VPC the backend is deployed into."
  value       = aws_vpc.backend.id
}

output "subnet_ids" {
  description = "IDs of the subnets the backend service runs in."
  value       = aws_subnet.backend[*].id
}