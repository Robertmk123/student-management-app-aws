# AWS Deployment Guide – StudentDesk

## 1. Overview

This document tracks the deployment of the StudentDesk three-tier web application on Amazon Web Services (AWS).

The purpose of this deployment is to gain practical experience designing, provisioning, configuring, and testing a real-world AWS application architecture.

The deployment will use AWS services for frontend hosting, backend application hosting, database management, networking, security, and monitoring.

**Important:** This is a learning and portfolio project. AWS infrastructure will be provisioned temporarily for deployment, testing, and documentation. Billable resources will be deleted after the project has been verified and documented.

## 2. Deployment Information

| Setting | Planned Configuration |
|---|---|
| Project | StudentDesk |
| AWS Region | US West (Oregon) |
| Region Code | `us-west-2` |
| Availability Zones | Two |
| Architecture | Three-tier web application |
| Frontend | React + Vite |
| Backend | Node.js + Express |
| Database | Amazon RDS for MySQL |
| Infrastructure Management | AWS Management Console |
| Domain | No custom domain |
| Deployment Type | Temporary learning deployment |

### Deployment status

<badge color="warning">Not started</badge>

The architecture and deployment plan have been documented. AWS resources have not yet been provisioned.

## 3. Target AWS Architecture

The deployment will use the following AWS services:

| AWS Service | Purpose |
|---|---|
| Amazon VPC | Isolated network for application resources |
| Public and private subnets | Network separation across two Availability Zones |
| Internet Gateway | Internet connectivity for public subnets |
| NAT Gateway | Outbound internet access for private application instances |
| Amazon S3 | Stores the production React frontend build |
| Amazon CloudFront | Public HTTPS entry point and request routing |
| CloudFront OAC | Secure access from CloudFront to the private S3 bucket |
| Application Load Balancer | Distributes backend API requests |
| Amazon EC2 | Hosts the Node.js/Express backend |
| EC2 Auto Scaling Group | Manages backend EC2 instances |
| Amazon RDS MySQL | Hosts the application database |
| Systems Manager Parameter Store | Stores application configuration and database credentials |
| AWS IAM | Controls access to AWS resources |
| Amazon CloudWatch | Monitoring and application logging |

### Application request flow

1. Users access StudentDesk through the CloudFront distribution using HTTPS.
2. CloudFront retrieves React frontend files from the private S3 bucket using Origin Access Control (OAC).
3. Requests matching `/api/*` are forwarded to the Application Load Balancer.
4. The ALB forwards API requests to healthy EC2 instances.
5. The Node.js/Express backend communicates with Amazon RDS MySQL.
6. Application responses return to users through CloudFront.

### Connection security

| Connection | Planned Protocol |
|---|---|
| User → CloudFront | HTTPS |
| CloudFront → S3 | HTTPS |
| CloudFront → ALB | HTTP, port 80 |
| ALB → EC2 | HTTP, port 5001 inside the VPC |
| EC2 → RDS | MySQL, port 3306; TLS recommended |

The initial CloudFront-to-ALB connection will use HTTP because we are not using a custom domain or a matching public certificate for the ALB origin. This is a learning-project limitation and not a production end-to-end encryption design.

The ALB will be restricted to CloudFront origin-facing IP ranges, with an additional custom origin header check.

## 4. VPC and Network Configuration

### VPC

| Setting | Planned Value |
|---|---|
| Name | `StudentDesk-VPC` |
| CIDR | `10.0.0.0/16` |
| DNS Resolution | Enabled |
| DNS Hostnames | Enabled |
| Availability Zones | Two |

### Subnet design

Six subnets will be created across two Availability Zones.

#### Availability Zone A – us-west-2a

| Subnet | CIDR | Purpose |
|---|---|---|
| StudentDesk-Public-A | `10.0.1.0/24` | ALB and NAT Gateway |
| StudentDesk-App-Private-A | `10.0.11.0/24` | Backend EC2 instances |
| StudentDesk-DB-Private-A | `10.0.21.0/24` | RDS database subnet |

#### Availability Zone B – us-west-2b

| Subnet | CIDR | Purpose |
|---|---|---|
| StudentDesk-Public-B | `10.0.2.0/24` | ALB |
| StudentDesk-App-Private-B | `10.0.12.0/24` | Backend EC2 instances |
| StudentDesk-DB-Private-B | `10.0.22.0/24` | RDS database subnet |

### Internet Gateway

Planned resource: `StudentDesk-IGW`

The Internet Gateway will be attached to the VPC and used by public subnets.

### NAT Gateway

Planned resource: `StudentDesk-NAT-A`

- Located in Public Subnet A.
- Associated with an Elastic IP address.
- Used by both private application subnets for outbound internet access.
- One NAT Gateway is selected to reduce the cost of this temporary deployment.

A single NAT Gateway introduces an Availability Zone dependency. A production high-availability design would generally consider a NAT Gateway in each Availability Zone.

### Route tables

Three route tables will be configured.

| Route Table | Associated Subnets | Default Route |
|---|---|---|
| StudentDesk-Public-RT | Public A and B | `0.0.0.0/0` → Internet Gateway |
| StudentDesk-App-Private-RT | App Private A and B | `0.0.0.0/0` → NAT Gateway |
| StudentDesk-DB-Private-RT | DB Private A and B | No internet default route |

No S3 Gateway Endpoint will be created in the initial deployment.

## 5. Security Groups

Three main Security Groups will control traffic between the application layers.

### ALB Security Group

Name: `StudentDesk-ALB-SG`

Planned inbound:
- TCP port 80 from CloudFront origin-facing IP ranges.

Planned outbound:
- TCP port 5001 to `StudentDesk-EC2-SG`.

The ALB listener will verify the expected custom origin header before forwarding requests.

### EC2 Security Group

Name: `StudentDesk-EC2-SG`

Planned inbound:
- TCP port 5001 from `StudentDesk-ALB-SG` only.

Planned outbound:
- TCP port 3306 to `StudentDesk-RDS-SG`.
- TCP port 443 to required AWS services and external destinations.

No public SSH access will be configured. Systems Manager Session Manager will be used for administrative access.

### RDS Security Group

Name: `StudentDesk-RDS-SG`

Planned inbound:
- TCP port 3306 from `StudentDesk-EC2-SG` only.

The RDS instance will not be publicly accessible.

## 6. Deployment Phases

The deployment will be completed in stages. Each stage must be verified before moving to the next.

### Phase 1 – AWS Account and Cost Preparation

Tasks:
- [ ] Sign in to the AWS Management Console.
- [ ] Confirm the selected AWS Region is US West (Oregon), `us-west-2`.
- [ ] Review available AWS credits and account pricing.
- [ ] Review AWS Billing and Cost Management.
- [ ] Set an appropriate budget and billing alerts.
- [ ] Review the expected costs of NAT Gateway, ALB, EC2, RDS, and public IPv4 addresses.

Verification:
- [ ] Confirm the AWS Region.
- [ ] Confirm budget and billing alert configuration.
- [ ] Record any available credits and relevant pricing information.

### Phase 2 – Create the VPC and Networking

Tasks:
- [ ] Create `StudentDesk-VPC`.
- [ ] Configure VPC CIDR `10.0.0.0/16`.
- [ ] Enable DNS resolution.
- [ ] Enable DNS hostnames.
- [ ] Create six subnets across two Availability Zones.
- [ ] Create and attach `StudentDesk-IGW`.
- [ ] Create `StudentDesk-NAT-A` and allocate an Elastic IP.
- [ ] Create three route tables.
- [ ] Associate the correct subnets with each route table.
- [ ] Verify the route destinations and targets.

Verification:
- [ ] Confirm all six subnets exist.
- [ ] Confirm public subnet routes point to the Internet Gateway.
- [ ] Confirm application private subnet routes point to the NAT Gateway.
- [ ] Confirm database private subnets have only the local route.
- [ ] Capture screenshots of the VPC, subnet, and route table configurations.

### Phase 3 – Create Security Groups

Tasks:
- [ ] Create `StudentDesk-ALB-SG`.
- [ ] Create `StudentDesk-EC2-SG`.
- [ ] Create `StudentDesk-RDS-SG`.
- [ ] Configure the inbound and outbound rules.
- [ ] Verify Security Group references and traffic restrictions.

Verification:
- [ ] Confirm EC2 accepts backend traffic only from the ALB Security Group.
- [ ] Confirm RDS accepts MySQL traffic only from the EC2 Security Group.
- [ ] Confirm no public SSH or database access is configured.
- [ ] Capture screenshots of all Security Group rules.

### Phase 4 – Create Amazon RDS MySQL

Tasks:
- [ ] Create the RDS DB subnet group.
- [ ] Include both private database subnets.
- [ ] Create an RDS MySQL database.
- [ ] Configure database name `student_management`.
- [ ] Configure database port 3306.
- [ ] Disable public accessibility.
- [ ] Enable storage encryption.
- [ ] Select an appropriate temporary learning instance size.
- [ ] Configure a short backup retention period after reviewing costs.
- [ ] Associate `StudentDesk-RDS-SG`.

Verification:
- [ ] Confirm RDS is available.
- [ ] Confirm the database is not publicly accessible.
- [ ] Confirm the DB subnet group contains both private database subnets.
- [ ] Confirm the RDS Security Group allows MySQL only from the EC2 Security Group.
- [ ] Record the RDS endpoint securely; do not commit credentials.

### Phase 5 – Configure Parameter Store and IAM

Tasks:
- [ ] Create the required Standard String parameters.
- [ ] Create the database password as a SecureString parameter.
- [ ] Create an EC2 IAM role.
- [ ] Attach the required Systems Manager permissions.
- [ ] Grant the role access only to the required Parameter Store parameters.
- [ ] Add CloudWatch permissions if logging is configured.

Planned parameter names:

| Parameter | Type |
|---|---|
| `/studentdesk/database/host` | String |
| `/studentdesk/database/port` | String |
| `/studentdesk/database/name` | String |
| `/studentdesk/database/username` | String |
| `/studentdesk/database/password` | SecureString |

Verification:
- [ ] Confirm the parameters exist.
- [ ] Confirm the password is stored as SecureString.
- [ ] Confirm the EC2 role has the required permissions.
- [ ] Confirm no passwords or credentials are stored in GitHub.

### Phase 6 – Deploy the Backend on EC2

Tasks:
- [ ] Create an EC2 launch template.
- [ ] Select Amazon Linux 2023, x86_64.
- [ ] Select an appropriate instance type after checking current pricing.
- [ ] Select a private application subnet configuration.
- [ ] Do not assign public IPv4 addresses.
- [ ] Attach `StudentDesk-EC2-SG`.
- [ ] Attach the EC2 IAM role.
- [ ] Install and configure Node.js.
- [ ] Deploy the StudentDesk backend.
- [ ] Configure the backend to listen on port 5001.
- [ ] Configure database access using Parameter Store.
- [ ] Configure the application to start automatically.
- [ ] Create an Auto Scaling Group using the launch template.
- [ ] Configure the group to use both private application subnets.

Verification:
- [ ] Confirm EC2 instances are healthy.
- [ ] Confirm instances have no public IPv4 addresses.
- [ ] Confirm Session Manager access works.
- [ ] Confirm the backend can connect to RDS.
- [ ] Confirm the `/api/health` endpoint responds successfully through the ALB.
- [ ] Capture relevant screenshots.

### Phase 7 – Create the Application Load Balancer

Tasks:
- [ ] Create an internet-facing Application Load Balancer.
- [ ] Select both public subnets.
- [ ] Attach `StudentDesk-ALB-SG`.
- [ ] Create a target group for EC2 instances.
- [ ] Configure target port 5001.
- [ ] Configure health check path `/api/health`.
- [ ] Register or automatically attach the EC2 Auto Scaling Group.
- [ ] Create an HTTP listener on port 80.
- [ ] Configure the custom origin header verification rule.
- [ ] Configure a default fixed response for requests that fail origin verification.

Verification:
- [ ] Confirm the ALB is active.
- [ ] Confirm the target group reports healthy EC2 targets.
- [ ] Confirm valid requests are forwarded.
- [ ] Confirm requests without the expected origin header are rejected.
- [ ] Capture screenshots of the ALB, listener, and target health.

### Phase 8 – Deploy the React Frontend to S3

Tasks:
- [ ] Create a private S3 bucket.
- [ ] Keep S3 Block Public Access enabled.
- [ ] Build the React frontend for production.
- [ ] Configure the frontend API URL to use the relative path `/api`.
- [ ] Run the production build.
- [ ] Upload the generated frontend build files to S3.
- [ ] Configure CloudFront Origin Access Control in the next phase.

Verification:
- [ ] Confirm the production build completes successfully.
- [ ] Confirm the required frontend files are uploaded.
- [ ] Confirm the bucket remains private.
- [ ] Confirm direct public S3 object access is blocked.

### Phase 9 – Configure CloudFront

Tasks:
- [ ] Create a CloudFront distribution.
- [ ] Configure the private S3 bucket as the frontend origin.
- [ ] Create and attach an Origin Access Control (OAC).
- [ ] Update the S3 bucket policy to allow the CloudFront distribution to read objects.
- [ ] Configure the ALB as the API origin.
- [ ] Configure `/api/*` to route to the ALB.
- [ ] Configure the default behavior to route to S3.
- [ ] Disable API response caching.
- [ ] Allow the required API HTTP methods.
- [ ] Configure required query strings and headers.
- [ ] Configure the custom origin header for ALB verification.
- [ ] Use the CloudFront default domain and HTTPS for visitors.
- [ ] Configure the default root object as `index.html`.

Verification:
- [ ] Confirm the distribution is deployed.
- [ ] Confirm the React frontend loads through CloudFront HTTPS.
- [ ] Confirm the S3 bucket is still private.
- [ ] Confirm API requests reach the ALB.
- [ ] Confirm the frontend can communicate with the backend.
- [ ] Confirm the application works through the CloudFront domain.

### Phase 10 – End-to-End Application Testing

Tasks:
- [ ] Test frontend loading.
- [ ] Test API health.
- [ ] Test student listing.
- [ ] Test student creation.
- [ ] Test student editing.
- [ ] Test student deletion.
- [ ] Test student search.
- [ ] Verify backend-to-database connectivity.
- [ ] Review CloudWatch logs if configured.
- [ ] Check for unexpected errors.

Verification:
- [ ] All required application functions work through CloudFront.
- [ ] No database or backend service is directly exposed to the internet.
- [ ] API requests are routed correctly.
- [ ] The application behaves as expected.

Detailed test cases and results will also be recorded in `docs/testing.md`.

### Phase 11 – Cost Review and AWS Cleanup

Tasks:
- [ ] Record the deployment and testing results.
- [ ] Review AWS Billing and Cost Management.
- [ ] Disable the CloudFront distribution and wait for the change to deploy.
- [ ] Delete the CloudFront distribution.
- [ ] Empty and delete the S3 bucket if it is no longer required.
- [ ] Delete the Auto Scaling Group and terminate its EC2 instances.
- [ ] Delete the ALB and target groups.
- [ ] Delete the NAT Gateway.
- [ ] Release the NAT Gateway Elastic IP.
- [ ] Delete the RDS instance and associated retained backups or snapshots according to the cleanup decision.
- [ ] Remove unused EBS volumes and snapshots.
- [ ] Delete unused launch templates.
- [ ] Remove Parameter Store parameters.
- [ ] Remove unnecessary CloudWatch log groups.
- [ ] Remove unused IAM roles and policies created for the project.
- [ ] Remove Security Groups, route tables, subnets, and Internet Gateway after dependent resources are removed.
- [ ] Delete the VPC once it is empty.
- [ ] Review the AWS account for remaining billable resources.

Verification:
- [ ] Confirm no unwanted billable infrastructure remains.
- [ ] Confirm the AWS Billing console does not show unexpected resource usage.
- [ ] Record any remaining charges or delayed billing items.

**Important:** Stopping EC2 instances does not stop all AWS charges. NAT Gateways, load balancers, RDS storage, public IPv4 addresses, snapshots, and other resources may continue to incur charges.

## 7. Deployment Progress Tracker

This table records the actual implementation status.

| Phase | Description | Status |
|---|---|---|
| 1 | AWS account and cost preparation | Not started |
| 2 | VPC and networking | Not started |
| 3 | Security Groups | Not started |
| 4 | RDS MySQL | Not started |
| 5 | Parameter Store and IAM | Not started |
| 6 | Backend EC2 deployment | Not started |
| 7 | Application Load Balancer | Not started |
| 8 | React frontend deployment to S3 | Not started |
| 9 | CloudFront configuration | Not started |
| 10 | End-to-end application testing | Not started |
| 11 | Cost review and cleanup | Not started |

Statuses will use the following meanings:

- **Not started:** Work has not begun.
- **In progress:** Resource creation or configuration is underway.
- **Completed:** Resource has been created and verified.
- **Blocked:** Work cannot continue until an issue is resolved.
- **Cleaned up:** Temporary AWS resource has been removed.

## 8. Deployment Evidence and Screenshots

Screenshots will be added as deployment stages are completed.

Suggested folder:

`docs/screenshots/aws/`

Suggested screenshot categories:

- VPC and subnet configuration.
- Route tables and route associations.
- Internet Gateway and NAT Gateway.
- Security Group rules.
- RDS configuration.
- Parameter Store configuration, without revealing secret values.
- EC2 instance and Auto Scaling Group.
- ALB listener and target group health.
- S3 bucket configuration.
- CloudFront distribution and origin settings.
- Successful application running through CloudFront.
- Cleanup verification.

Screenshots must not expose passwords, access keys, secret values, private credentials, or other sensitive information.

## 9. Deployment Notes and Troubleshooting

Use this section to record issues encountered during deployment and how they were resolved.

| Date | Phase | Issue | Resolution |
|---|---|---|---|
| TBD | TBD | TBD | TBD |

Additional implementation notes:

- Record any differences between the planned design and the actual AWS configuration.
- Document important troubleshooting steps.
- Record relevant AWS errors and their resolutions.
- Update the architecture documentation if implementation decisions change.

## 10. Final Deployment Summary

This section will be completed after deployment and testing.

### Final implementation results

- AWS Region:
- Deployment date:
- CloudFront distribution status:
- Frontend deployment result:
- Backend deployment result:
- Database connectivity result:
- CRUD and search test results:
- Security verification:
- Cleanup completion:
- Lessons learned:

### Project outcome

The final summary will describe the AWS services used, the architecture implemented, the deployment challenges encountered, the verification results, and the key technical lessons learned.

This document will be updated throughout the project. Planned configurations will only be marked as completed after they have been implemented and verified in AWS.