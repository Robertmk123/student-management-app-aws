# AWS Networking and Security – StudentDesk

## 1. Overview

This document describes the planned AWS networking and security architecture for the StudentDesk three-tier web application.

The architecture is designed to separate the frontend, application, and database layers while keeping backend resources private and controlling network access.

The deployment is intended for learning and portfolio demonstration purposes. AWS infrastructure will be provisioned temporarily for deployment, testing, and documentation.

### AWS Region

- Region: US West (Oregon)
- Region code: `us-west-2`
- Availability Zones: Two

## 2. Planned AWS Architecture

The application will use the following AWS services:

| AWS Service | Purpose |
|---|---|
| Amazon CloudFront | Public entry point, HTTPS delivery, and request routing |
| Amazon S3 | Stores the production React frontend files |
| Amazon VPC | Provides an isolated network environment |
| Internet Gateway | Provides internet connectivity to public subnets |
| NAT Gateway | Allows private application instances to access the internet outbound |
| Application Load Balancer | Distributes API requests to EC2 instances |
| Amazon EC2 | Hosts the Node.js and Express backend |
| EC2 Auto Scaling Group | Manages backend EC2 instances |
| Amazon RDS MySQL | Hosts the application database |
| AWS Systems Manager Parameter Store | Stores application configuration and database credentials |
| Amazon CloudWatch | Provides monitoring and logging |

### Application traffic flow

1. Users access the application through the CloudFront distribution using HTTPS.
2. CloudFront serves the React frontend files from the private S3 bucket using Origin Access Control (OAC).
3. API requests matching `/api/*` are forwarded to the Application Load Balancer.
4. The ALB forwards requests to healthy EC2 instances running the Node.js/Express backend.
5. The backend connects to Amazon RDS MySQL to retrieve or update student records.
6. Responses return through the application and CloudFront to the user.

## 3. Amazon VPC Configuration

### VPC details

| Setting | Planned Configuration |
|---|---|
| VPC Name | StudentDesk-VPC |
| IPv4 CIDR | `10.0.0.0/16` |
| Region | `us-west-2` |
| Availability Zones | Two |
| DNS Resolution | Enabled |
| DNS Hostnames | Enabled |

The VPC CIDR provides a private IP address range for the application infrastructure.

DNS resolution and DNS hostnames will both be enabled to support communication between AWS resources using DNS names.

## 4. Subnet Design

The VPC will contain six subnets distributed across two Availability Zones.

Each Availability Zone will contain:
- One public subnet
- One private application subnet
- One private database subnet

### Availability Zone A – us-west-2a

| Subnet | CIDR | Purpose |
|---|---|---|
| StudentDesk-Public-A | `10.0.1.0/24` | ALB and NAT Gateway |
| StudentDesk-App-Private-A | `10.0.11.0/24` | Backend EC2 instances |
| StudentDesk-DB-Private-A | `10.0.21.0/24` | RDS database subnet |

### Availability Zone B – us-west-2b

| Subnet | CIDR | Purpose |
|---|---|---|
| StudentDesk-Public-B | `10.0.2.0/24` | ALB |
| StudentDesk-App-Private-B | `10.0.12.0/24` | Backend EC2 instances |
| StudentDesk-DB-Private-B | `10.0.22.0/24` | RDS database subnet |

### Public subnets

Public subnets will host resources that need to receive or facilitate internet-facing traffic.

Planned resources:
- Application Load Balancer
- NAT Gateway

Public subnets will have a route to the Internet Gateway.

### Private application subnets

Private application subnets will host the EC2 instances running the Node.js and Express backend.

Security design:
- No public IPv4 addresses on EC2 instances.
- No direct inbound internet access.
- API traffic received through the ALB.
- Outbound internet access through the NAT Gateway when required.

### Private database subnets

Private database subnets will host Amazon RDS MySQL.

Security design:
- RDS will not be publicly accessible.
- Database traffic will only be accepted from the application EC2 security group.
- No direct internet route.

## 5. Internet Gateway and NAT Gateway

### Internet Gateway

An Internet Gateway named `StudentDesk-IGW` will be attached to the VPC.

Purpose:
- Provides internet connectivity to public subnets.
- Supports internet-facing ALB connectivity.
- Provides the internet route required by the NAT Gateway.

### NAT Gateway

One NAT Gateway named `StudentDesk-NAT-A` will be created in Public Subnet A.

An Elastic IP address will be associated with the NAT Gateway.

Purpose:
- Allows private EC2 instances to initiate outbound internet connections.
- Allows private application instances to download required software updates and packages.
- Does not allow unsolicited inbound internet connections to private instances.

**Availability and cost consideration:**

One NAT Gateway is selected to reduce costs for this temporary learning deployment.

A production architecture would generally consider one NAT Gateway per Availability Zone to reduce cross-AZ dependency and improve availability. That design would increase costs.

Both private application subnets will initially use the single NAT Gateway in Public Subnet A.

No S3 Gateway Endpoint will be created in the initial deployment.

## 6. Route Table Design

Three route tables will be created.

### Public Route Table

Name: `StudentDesk-Public-RT`

Associated subnets:
- Public Subnet A
- Public Subnet B

| Destination | Target |
|---|---|
| `10.0.0.0/16` | Local |
| `0.0.0.0/0` | Internet Gateway |

Purpose:
- Allows internet routing for public subnet resources.

### Private Application Route Table

Name: `StudentDesk-App-Private-RT`

Associated subnets:
- Private App Subnet A
- Private App Subnet B

| Destination | Target |
|---|---|
| `10.0.0.0/16` | Local |
| `0.0.0.0/0` | NAT Gateway |

Purpose:
- Allows private EC2 instances to communicate within the VPC.
- Allows outbound internet access through the NAT Gateway.

### Private Database Route Table

Name: `StudentDesk-DB-Private-RT`

Associated subnets:
- Private DB Subnet A
- Private DB Subnet B

| Destination | Target |
|---|---|
| `10.0.0.0/16` | Local |

Purpose:
- Keeps database subnet routing private.
- Does not provide a direct internet route.

## 7. Security Group Design

Security Groups act as virtual firewalls controlling inbound and outbound traffic for AWS resources.

Three main Security Groups will be created.

### 7.1 Application Load Balancer Security Group

Name: `StudentDesk-ALB-SG`

Attached to:
- Application Load Balancer

Inbound rules:

| Type | Protocol | Port | Source | Purpose |
|---|---|---|---|---|
| Custom TCP | TCP | 80 | CloudFront origin-facing IP ranges | Allow CloudFront origin requests |

Outbound rules:

| Type | Protocol | Port | Destination | Purpose |
|---|---|---|---|---|
| Custom TCP | TCP | 5001 | StudentDesk-EC2-SG | Forward API traffic to backend |

The ALB will use an HTTP listener on port 80 for the initial CloudFront origin connection.

The inbound source will be restricted to CloudFront origin-facing IP ranges rather than allowing traffic from the entire internet.

These IP ranges are published by AWS and can change. They must be checked and maintained when configuring the security group.

An additional custom origin header will be configured in CloudFront. The ALB listener will forward requests only when the expected header is present; its default action will return HTTP 403.

This provides an additional check against requests that attempt to bypass CloudFront and access the ALB directly.

### 7.2 EC2 Security Group

Name: `StudentDesk-EC2-SG`

Attached to:
- Backend EC2 instances

Inbound rules:

| Type | Protocol | Port | Source | Purpose |
|---|---|---|---|---|
| Custom TCP | TCP | 5001 | StudentDesk-ALB-SG | Allow API traffic from ALB |

Outbound rules:

| Type | Protocol | Port | Destination | Purpose |
|---|---|---|---|---|
| MySQL/Aurora | TCP | 3306 | StudentDesk-RDS-SG | Database connectivity |
| HTTPS | TCP | 443 | Required external/AWS destinations | Secure outbound service access |

No public SSH access will be configured.

Systems Manager Session Manager will be preferred for administrative access, using an appropriate EC2 IAM role and Systems Manager permissions.

### 7.3 RDS Security Group

Name: `StudentDesk-RDS-SG`

Attached to:
- Amazon RDS MySQL

Inbound rules:

| Type | Protocol | Port | Source | Purpose |
|---|---|---|---|---|
| MySQL/Aurora | TCP | 3306 | StudentDesk-EC2-SG | Allow backend database connections |

Outbound rules:
- No additional outbound rules are required for the initial database use case beyond the security group's default behavior.

The database will not accept connections from public IP addresses or directly from the internet.

### Security Group traffic summary

| Source | Destination | Port | Purpose |
|---|---|---|---|
| CloudFront origin-facing IPs | ALB | 80 | CloudFront origin requests |
| ALB | EC2 | 5001 | Backend API traffic |
| EC2 | RDS | 3306 | MySQL database access |

Security Groups will reference other Security Groups wherever possible instead of relying on broad CIDR ranges for internal application communication.

## 8. CloudFront and S3 Configuration

### Amazon S3

The React frontend production build will be stored in an S3 bucket.

The bucket will:
- Store static frontend files.
- Remain private.
- Use CloudFront Origin Access Control (OAC) to allow CloudFront to retrieve objects.
- Block public access.
- Avoid exposing the bucket directly to public users.

### Amazon CloudFront

CloudFront will act as the public entry point for the application.

It will use two origins:

| Origin | Purpose |
|---|---|
| Private S3 bucket | React frontend files |
| Application Load Balancer | Backend API requests |

CloudFront behavior configuration:

| Path pattern | Origin | Purpose |
|---|---|---|
| `/api/*` | Application Load Balancer | Forward backend API requests |
| Default `/*` | Private S3 bucket | Serve React frontend |

The `/api/*` behavior will:
- Disable caching for API responses.
- Forward the HTTP methods required by the application, including GET, HEAD, OPTIONS, POST, PUT, PATCH, and DELETE.
- Forward required headers and query strings.
- Use the custom origin header configured for ALB origin verification.

The default frontend behavior will use the S3 origin with OAC.

### HTTPS configuration

CloudFront will use its default `cloudfront.net` domain and the CloudFront-provided certificate to support HTTPS for visitors.

A custom domain is not required for the initial deployment.

**Important origin connection detail:**

Because the project will not use a custom domain, the initial design will use HTTP between CloudFront and the ALB on port 80.

The planned connection flow is:

| Connection | Protocol |
|---|---|
| User to CloudFront | HTTPS |
| CloudFront to ALB | HTTP |
| ALB to EC2 | HTTP inside the VPC |
| EC2 to RDS | MySQL, with TLS recommended |

This means the visitor-facing connection is encrypted, but the entire connection path is not encrypted end to end.

This is a documented limitation of the initial learning setup, not a production security recommendation.

A future version can introduce a domain and matching TLS certificate for the ALB origin, or use a suitable private origin design.

## 9. EC2 and Application Configuration

The backend will run on Amazon EC2 instances inside the private application subnets.

Planned configuration:
- Operating System: Amazon Linux 2023
- Architecture: x86_64
- Application: Node.js and Express
- Backend port: 5001
- Deployment: EC2 Auto Scaling Group
- Load balancing: Application Load Balancer
- Health check path: `/api/health`

The ALB target group will use port 5001 and the `/api/health` endpoint to check backend instance health.

The application will connect to RDS using the database configuration retrieved from Parameter Store.

## 10. Amazon RDS MySQL Configuration

The application database will use Amazon RDS for MySQL.

Planned configuration:

| Setting | Planned Value |
|---|---|
| Database Engine | MySQL |
| Database Name | `student_management` |
| Port | 3306 |
| Public Access | No |
| Subnet Group | Private DB Subnets |
| Availability | Single-AZ for initial learning deployment |
| Encryption | Enabled |
| Security Group | StudentDesk-RDS-SG |

The RDS DB subnet group will include private database subnets in both Availability Zones.

Automated backups will be configured with a short retention period appropriate for the temporary deployment, after checking the associated storage and backup costs.

## 11. AWS Systems Manager Parameter Store

Parameter Store will store application configuration and database credentials.

Planned parameter names:

| Parameter Name | Type |
|---|---|
| `/studentdesk/database/host` | String |
| `/studentdesk/database/port` | String |
| `/studentdesk/database/name` | String |
| `/studentdesk/database/username` | String |
| `/studentdesk/database/password` | SecureString |

The database password will use SecureString encryption.

An IAM role attached to the EC2 instances will provide the required permissions to retrieve these parameters.

The application will not store database passwords directly in source code or GitHub.

Standard Parameter Store is selected to reduce costs for this learning project. It does not provide automatic database password rotation.

## 12. IAM and Administrative Access

An IAM instance role will be attached to the EC2 instances.

It will provide only the permissions needed for:
- Systems Manager Session Manager access.
- Reading the required Parameter Store parameters.
- Accessing other explicitly required AWS services, such as CloudWatch Logs if configured.

Administrative access will use Systems Manager Session Manager rather than opening SSH port 22 to the internet.

IAM permissions will follow the principle of least privilege.

## 13. Network Security Principles

The architecture follows these security principles:

1. Keep EC2 instances in private application subnets.
2. Keep RDS in private database subnets.
3. Do not assign public IPv4 addresses to EC2 instances.
4. Do not make RDS publicly accessible.
5. Allow application traffic to EC2 only through the ALB.
6. Allow database traffic only from the EC2 Security Group.
7. Keep the S3 frontend bucket private and use CloudFront OAC.
8. Use CloudFront HTTPS for public visitors.
9. Use Parameter Store SecureString for the database password.
10. Use IAM roles instead of hardcoded AWS credentials.
11. Use Systems Manager for administrative access.
12. Avoid unrestricted inbound rules such as `0.0.0.0/0` for backend and database ports.

## 14. Planned AWS Implementation Sequence

The infrastructure will be created in stages.

1. Create the VPC.
2. Create the six subnets across two Availability Zones.
3. Create and attach the Internet Gateway.
4. Create the public, application-private, and database-private route tables.
5. Create the NAT Gateway and associate its Elastic IP.
6. Configure the Security Groups.
7. Create the RDS DB subnet group and RDS MySQL instance.
8. Create the required Parameter Store parameters.
9. Create the EC2 IAM role.
10. Create the EC2 launch template and Auto Scaling Group.
11. Create the ALB, target group, and listener.
12. Deploy the backend application.
13. Build the React frontend and upload the production files to S3.
14. Configure the private S3 bucket and CloudFront OAC.
15. Create the CloudFront distribution with frontend and API origins.
16. Configure and verify API routing, health checks, and application functionality.
17. Test and verify the complete application.

Each stage will be checked before proceeding to the next.

## 15. Cost Considerations

The design intentionally uses one NAT Gateway to reduce costs during the learning deployment.

Potential billable resources include:
- NAT Gateway and its Elastic IP/public IPv4 address.
- Application Load Balancer and associated usage.
- EC2 instances and EBS storage.
- RDS instance, storage, and backups.
- CloudFront data transfer and requests.
- S3 storage and requests.
- CloudWatch logs and monitoring, depending on usage.

The VPC, subnets, route tables, and Security Groups do not have separate hourly charges, but associated resources and data transfer can incur charges.

AWS pricing and available credits will be checked before provisioning resources.

## 16. Resource Cleanup Plan

The infrastructure will only remain active long enough to deploy, test, and document the application.

After testing, billable resources will be removed.

Cleanup will include checking:
- CloudFront distribution (disable, wait for deployment, then delete).
- S3 bucket and stored objects.
- Application Load Balancer.
- Target groups.
- EC2 Auto Scaling Group and instances.
- Launch templates, where no longer required.
- NAT Gateway.
- Elastic IP addresses.
- RDS database and associated backups or snapshots, according to the cleanup decision.
- EBS volumes and snapshots.
- CloudWatch log groups and other retained resources.
- Parameter Store parameters.
- Security Groups, route tables, subnets, Internet Gateway, and VPC after dependent resources have been removed.

Stopping EC2 instances alone is not sufficient to stop all AWS charges.

The AWS Billing console will be checked after cleanup to identify any remaining resources or charges.

## 17. Architecture Status

| Component | Status |
|---|---|
| VPC and CIDR design | Planned |
| Six-subnet design | Planned |
| Route table design | Planned |
| Internet Gateway | Planned |
| NAT Gateway | Planned |
| Security Groups | Planned |
| CloudFront and S3 | Planned |
| Application Load Balancer | Planned |
| EC2 Auto Scaling Group | Planned |
| RDS MySQL | Planned |
| Parameter Store | Planned |
| IAM role and permissions | Planned |
| AWS deployment and testing | Not yet completed |

This document describes the intended architecture. Actual AWS resource configurations and implementation details will be verified during deployment.