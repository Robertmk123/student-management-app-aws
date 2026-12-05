# StudentDesk — Application Architecture

## 1. Overview

StudentDesk is a three-tier web application designed to manage student records.

The application separates the user interface, application logic, and data storage into three logical layers.

## 2. Technology Architecture

### Presentation Layer — Frontend

- Technology: React.js
- Build tool: Vite
- Purpose: Provides the user interface for managing student records.
- Main functionality: Display, add, edit, delete, and search student records.

### Application Layer — Backend

- Runtime: Node.js
- Framework: Express.js
- Database driver: mysql2
- Purpose: Handles API requests, validates input, and communicates with the database.

### Data Layer — Database

- Database engine: MySQL
- Database name: `student_management`
- Main table: `students`
- Purpose: Stores student information.

## 3. Application Request Flow

The application follows this request flow:

1. A user interacts with the React frontend.
2. The frontend sends an HTTP request to the Express REST API.
3. Express processes the request.
4. The backend uses the MySQL database connection pool to communicate with MySQL.
5. MySQL returns the requested result.
6. The backend sends a JSON response to the frontend.
7. React updates the user interface.

## 4. Local Development Environment

| Component | Local configuration |
|---|---|
| Frontend | `http://localhost:5173` |
| Backend API | `http://localhost:5001` |
| Database | MySQL on port `3306` |
| Database name | `student_management` |

## 5. Database

The application uses a MySQL database named `student_management` with a `students` table.

The initial database schema and sample records are maintained in:

`database/schema.sql`

## 6. Planned AWS Architecture

The target AWS deployment will use:

- Amazon CloudFront
- Amazon S3
- Amazon VPC
- Internet-facing Application Load Balancer
- Amazon EC2
- Amazon RDS for MySQL
- NAT Gateway
- Systems Manager Parameter Store
- Amazon CloudWatch

The target Region is US West (Oregon), `us-west-2`.

The AWS deployment architecture will be documented separately as infrastructure is created.

## 7. Architecture Status

- [x] Local three-tier application implemented
- [x] Frontend connected to backend
- [x] Backend connected to MySQL
- [ ] AWS infrastructure deployed
- [ ] Application deployed and tested on AWS