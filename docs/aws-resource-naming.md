# StudentDesk – AWS Resource Naming Convention

## 1. Purpose

This document defines the naming convention for AWS resources used by the StudentDesk application.

Consistent naming makes resources easier to identify, manage, troubleshoot, and document.

**Naming prefix:** `StudentDesk`  
**Environment:** Learning  
**AWS Region:** US West (Oregon) – `us-west-2`

> Note: AWS services have different naming restrictions. Use the names below where supported. S3 bucket names must be globally unique and lowercase.

---

## 2. VPC and Subnets

### VPC

| Resource | Name | CIDR |
|---|---|---|
| VPC | `StudentDesk-VPC` | `10.0.0.0/16` |

### Subnets

The VPC uses six subnets across two Availability Zones.

| Subnet | Name | CIDR |
|---|---|---|
| Public Subnet A | `StudentDesk-Public-Subnet-A` | `10.0.1.0/24` |
| Public Subnet B | `StudentDesk-Public-Subnet-B` | `10.0.2.0/24` |
| Private App Subnet A | `StudentDesk-Private-App-Subnet-A` | `10.0.11.0/24` |
| Private App Subnet B | `StudentDesk-Private-App-Subnet-B` | `10.0.12.0/24` |
| Private DB Subnet A | `StudentDesk-Private-DB-Subnet-A` | `10.0.21.0/24` |
| Private DB Subnet B | `StudentDesk-Private-DB-Subnet-B` | `10.0.22.0/24` |

**Subnet purposes:**
- Public subnets: Internet-facing resources such as the Application Load Balancer and NAT Gateway.
- Private App subnets: Backend EC2 instances.
- Private DB subnets: RDS MySQL database.

Enable both DNS resolution and DNS hostnames in the VPC.

---

## 3. Security Groups

Create three Security Groups.

| Resource | Security Group name | Purpose |
|---|---|---|
| Application Load Balancer | `StudentDesk-ALB-SG` | Allows approved CloudFront-origin traffic |
| EC2 instances | `StudentDesk-EC2-SG` | Allows backend traffic from the ALB |
| RDS MySQL | `StudentDesk-RDS-SG` | Allows MySQL traffic from EC2 |

### Security Group rules

**StudentDesk-ALB-SG**
- Inbound: TCP 80 from approved CloudFront origin-facing IP ranges.
- Outbound: TCP 5001 to `StudentDesk-EC2-SG`.

**StudentDesk-EC2-SG**
- Inbound: TCP 5001 from `StudentDesk-ALB-SG`.
- Outbound: TCP 3306 to `StudentDesk-RDS-SG`.
- Outbound: TCP 443 where required for AWS services and external access.

**StudentDesk-RDS-SG**
- Inbound: TCP 3306 from `StudentDesk-EC2-SG`.
- No public database access.

**Security reminders:**
- Do not allow public SSH access (TCP 22).
- Do not allow public MySQL access (TCP 3306).
- Security Groups are attached to resources, not subnets.
- Review default outbound rules and restrict them where practical.

---

## 4. Route Tables

Create three route tables.

| Route table | Name | Associated subnets |
|---|---|---|
| Public | `StudentDesk-Public-RT` | Public Subnet A and B |
| Private App | `StudentDesk-Private-App-RT` | Private App Subnet A and B |
| Private DB | `StudentDesk-Private-DB-RT` | Private DB Subnet A and B |

### Route configuration

| Route table | Routes |
|---|---|
| Public RT | VPC local route and `0.0.0.0/0` to Internet Gateway |
| Private App RT | VPC local route and `0.0.0.0/0` to NAT Gateway |
| Private DB RT | VPC local route only |

**Important:** We are not creating an S3 Gateway Endpoint for this learning deployment.

---

## 5. Internet Gateway and NAT Gateway

| Resource | Name |
|---|---|
| Internet Gateway | `StudentDesk-IGW` |
| NAT Gateway | `StudentDesk-NAT-A` |
| NAT Gateway Elastic IP tag | `StudentDesk-NAT-EIP` |

The Internet Gateway is attached to the VPC.

The NAT Gateway is placed in Public Subnet A. Both private application subnets use it for outbound internet access.

We use one NAT Gateway to reduce learning-project costs. A production architecture may use one NAT Gateway per Availability Zone for improved availability.

---

## 6. S3 Bucket

| Resource | Recommended name |
|---|---|
| Frontend S3 bucket | `studentdesk-frontend-learning-usw2` |

S3 bucket names must be globally unique. If the suggested name is unavailable, add a few numbers to make it unique.

### Recommended configuration
- Block all public access: Enabled.
- Default encryption: Enabled.
- Versioning: Disabled initially.
- Bucket access: Private.
- CloudFront Origin Access Control (OAC): Used to provide CloudFront access.

The bucket stores the production build of the React frontend, including `index.html` and the generated Vite assets.

---

## 7. CloudFront

| Resource | Name |
|---|---|
| CloudFront distribution comment | `StudentDesk-Frontend-Distribution` |
| S3 origin ID | `StudentDesk-S3-Origin` |
| ALB origin ID | `StudentDesk-ALB-Origin` |
| Origin Access Control | `StudentDesk-S3-OAC` |
| API cache policy | `StudentDesk-API-Disabled-Cache-Policy` |

### CloudFront configuration

CloudFront will use two origins:

1. **S3 origin:** Serves the React frontend through OAC.
2. **ALB origin:** Receives API requests matching `/api/*`.

Default behavior:
- Path: `/*`
- Origin: S3
- Serves the frontend.

API behavior:
- Path: `/api/*`
- Origin: ALB
- API caching: Disabled.
- Allowed HTTP methods: GET, HEAD, OPTIONS, POST, PUT, PATCH, DELETE, as required.

### HTTPS design

- User to CloudFront: HTTPS.
- CloudFront to S3: HTTPS.
- CloudFront to ALB: HTTP on port 80 in the initial learning design.
- ALB to EC2: HTTP inside the private VPC on port 5001.
- EC2 to RDS: MySQL on port 3306, with TLS recommended.

The initial design uses the default CloudFront domain and does not require a custom domain. The CloudFront-to-ALB connection is not end-to-end encrypted in this initial design.

The ALB origin must be protected against direct bypass. Validate the CloudFront origin verification header and the ALB listener rules, and maintain the approved CloudFront origin-facing IP restrictions.

---

## 8. Application Load Balancer and EC2

| Resource | Name |
|---|---|
| Application Load Balancer | `StudentDesk-ALB` |
| Target Group | `StudentDesk-Backend-TG` |
| HTTP Listener | `StudentDesk-HTTP-Listener` |
| Auto Scaling Group | `StudentDesk-Backend-ASG` |
| Launch Template | `StudentDesk-Backend-LT` |
| EC2 instance Name tag | `StudentDesk-Backend-Instance` |

### EC2 configuration
- Operating system: Amazon Linux 2023.
- Architecture: x86_64.
- Application: Node.js and Express.
- Application port: 5001.
- Placement: Private App subnets.
- Public IPv4 address: Not required.
- IAM role: `StudentDesk-EC2-Role`.

### ALB health check
- Protocol: HTTP.
- Port: Traffic port.
- Path: `/api/health`.
- Expected success code: `200`.

The ALB forwards application traffic to healthy EC2 targets.

---

## 9. RDS MySQL

| Resource | Name |
|---|---|
| RDS DB instance identifier | `studentdesk-mysql-db` |
| DB Subnet Group | `StudentDesk-DB-Subnet-Group` |
| Database name | `student_management` |
| Custom Parameter Group (if created) | `StudentDesk-MySQL-Parameter-Group` |

### RDS configuration
- Engine: MySQL.
- Deployment: Single-AZ for the learning project.
- Public access: No.
- Subnet Group: Both private DB subnets.
- Security Group: `StudentDesk-RDS-SG`.
- Storage encryption: Enabled.
- Backup retention: Review cost and select the planned short retention period.

The database contains the StudentDesk application data and is accessible only from the backend EC2 instances through the RDS Security Group.

---

## 10. IAM Resources

| Resource | Name |
|---|---|
| EC2 IAM Role | `StudentDesk-EC2-Role` |
| EC2 Instance Profile | `StudentDesk-EC2-Instance-Profile` |
| Parameter Store read policy | `StudentDesk-SSM-Parameter-Read-Policy` |
| CloudWatch logging policy (if needed) | `StudentDesk-CloudWatch-Logs-Policy` |

The EC2 IAM role provides the backend with permission to retrieve its required configuration from Parameter Store and send logs to CloudWatch where configured.

Follow least-privilege permissions. Do not use AWS root credentials or hardcode access keys in application files.

---

## 11. Systems Manager Parameter Store

We chose Parameter Store Standard instead of Secrets Manager to keep the learning deployment cost-conscious.

Use these parameter names:

| Parameter | Type |
|---|---|
| `/studentdesk/database/host` | String |
| `/studentdesk/database/port` | String |
| `/studentdesk/database/name` | String |
| `/studentdesk/database/username` | String |
| `/studentdesk/database/password` | SecureString |

The database password must be stored as `SecureString`.

The EC2 IAM role should have permission to read only the required parameters. If using a customer-managed KMS key for SecureString, include the required decrypt permission.

Parameter Store does not automatically rotate the MySQL password.

---

## 12. CloudWatch

| Resource | Name |
|---|---|
| Backend Log Group | `/studentdesk/backend` |
| EC2 high CPU alarm (optional) | `StudentDesk-EC2-High-CPU` |
| ALB unhealthy host alarm (optional) | `StudentDesk-ALB-Unhealthy-Hosts` |

CloudWatch can be used to monitor backend logs, EC2 performance, and ALB target health.

Create optional alarms only when needed, and review CloudWatch usage and retention settings to avoid unnecessary charges.

---

## 13. Resource Naming Checklist

Use this checklist while creating AWS resources.

### VPC and networking
- [ ] StudentDesk-VPC
- [ ] StudentDesk-Public-Subnet-A
- [ ] StudentDesk-Public-Subnet-B
- [ ] StudentDesk-Private-App-Subnet-A
- [ ] StudentDesk-Private-App-Subnet-B
- [ ] StudentDesk-Private-DB-Subnet-A
- [ ] StudentDesk-Private-DB-Subnet-B
- [ ] StudentDesk-IGW
- [ ] StudentDesk-NAT-A
- [ ] StudentDesk-NAT-EIP

### Route tables
- [ ] StudentDesk-Public-RT
- [ ] StudentDesk-Private-App-RT
- [ ] StudentDesk-Private-DB-RT

### Security Groups
- [ ] StudentDesk-ALB-SG
- [ ] StudentDesk-EC2-SG
- [ ] StudentDesk-RDS-SG

### Application and compute
- [ ] StudentDesk-ALB
- [ ] StudentDesk-Backend-TG
- [ ] StudentDesk-HTTP-Listener
- [ ] StudentDesk-Backend-ASG
- [ ] StudentDesk-Backend-LT
- [ ] StudentDesk-Backend-Instance

### Frontend and CloudFront
- [ ] studentdesk-frontend-learning-usw2 (or globally unique alternative)
- [ ] StudentDesk-Frontend-Distribution
- [ ] StudentDesk-S3-Origin
- [ ] StudentDesk-ALB-Origin
- [ ] StudentDesk-S3-OAC
- [ ] StudentDesk-API-Disabled-Cache-Policy

### Database
- [ ] studentdesk-mysql-db
- [ ] StudentDesk-DB-Subnet-Group
- [ ] student_management

### IAM and configuration
- [ ] StudentDesk-EC2-Role
- [ ] StudentDesk-EC2-Instance-Profile
- [ ] StudentDesk-SSM-Parameter-Read-Policy
- [ ] StudentDesk-CloudWatch-Logs-Policy (if needed)
- [ ] Five Parameter Store parameters

### Monitoring
- [ ] /studentdesk/backend
- [ ] StudentDesk-EC2-High-CPU (optional)
- [ ] StudentDesk-ALB-Unhealthy-Hosts (optional)

---

## 14. Cost and Cleanup Reminder

This is a temporary learning deployment. AWS resources will be created only for deployment, testing, and documentation, then removed to avoid ongoing charges.

Before finishing the project, review and clean up:
- NAT Gateway and its Elastic IP.
- Application Load Balancer and target groups.
- EC2 instances, Auto Scaling Group, and Launch Template.
- RDS instance, automated backups, and snapshots.
- CloudFront distribution (disable, wait for deployment, then delete).
- S3 bucket and its objects.
- Unused Elastic IPs and public IPv4 addresses.
- EBS volumes and snapshots.
- Parameter Store parameters.
- CloudWatch log groups and other billable resources.
- Any remaining resources created during the deployment.

Stopping EC2 instances alone does not stop all AWS charges.

**Naming convention status:** Planned. Apply these names during the AWS deployment and update this document if actual resource names differ.