# Backend Documentation

## 1. Overview

The StudentDesk backend is built using **Node.js and Express.js**. It provides REST API endpoints that allow the React frontend to communicate with the MySQL database.

The backend is responsible for:

- Handling HTTP requests from the frontend.
- Validating incoming student information.
- Performing CRUD (Create, Read, Update, Delete) operations.
- Searching student records.
- Communicating with MySQL.
- Returning JSON responses to the frontend.
- Handling errors and database exceptions.

## 2. Technologies Used

| Technology | Purpose |
|---|---|
| Node.js | JavaScript runtime environment |
| Express.js | Backend web framework |
| MySQL | Relational database |
| mysql2 | MySQL database connectivity |
| dotenv | Loading environment variables |
| cors | Managing cross-origin requests |

## 3. Backend Project Structure

```text
backend/
├── .env
├── .env.example
├── db.js
├── package.json
└── server.js
```

| File | Description |
|---|---|
| `.env` | Stores local environment variables and database credentials. Must not be committed to GitHub. |
| `.env.example` | Provides example environment variables without actual credentials. |
| `db.js` | Configures the MySQL connection pool. |
| `server.js` | Defines the Express server, API endpoints, validation, and error handling. |
| `package.json` | Defines backend dependencies and scripts. |

## 4. Server Configuration (`server.js`)

The Express server is initialized using Node.js and Express.

### Middleware

The backend uses the following middleware:

- **CORS:** Allows the frontend application to make requests to the backend.
- **express.json():** Parses incoming JSON request bodies.
- **dotenv:** Loads configuration values from environment variables.

The frontend origin is configured through the `FRONTEND_ORIGIN` environment variable.

### Environment Configuration

The backend uses environment variables instead of hardcoding configuration values.

The server port is configured as:

```javascript
const PORT = Number(process.env.PORT || 5000);
```

The application uses the port defined in the `.env` file. If no port is provided, it defaults to 5000.

For local development, StudentDesk currently runs on port **5001**.

## 5. Database Connection (`db.js`)

StudentDesk uses the `mysql2/promise` package to connect to its MySQL database.

The application uses a **database connection pool** to manage and reuse database connections instead of creating a new connection for every API request.

### Environment Variables

Database configuration is loaded using the `dotenv` package.

| Environment variable | Purpose |
|---|---|
| `DB_HOST` | MySQL server hostname |
| `DB_PORT` | MySQL server port (default: 3306) |
| `DB_USER` | Database username |
| `DB_PASSWORD` | Database password |
| `DB_NAME` | Database name |

### Connection Pool Configuration

The connection pool uses the following settings:

| Setting | Value | Purpose |
|---|---|---|
| `waitForConnections` | `true` | Requests wait when all connections are busy. |
| `connectionLimit` | `10` | Allows up to 10 connections in the pool. |
| `queueLimit` | `0` | No fixed limit on queued connection requests. |

### Why Use a Connection Pool?

A connection pool improves database connection management by:

- Reusing existing database connections.
- Reducing the overhead of repeatedly opening and closing connections.
- Supporting multiple database requests.
- Managing concurrent requests more efficiently.

### Database Credentials and Security

- Database credentials are stored in the local `.env` file.
- Credentials are accessed through environment variables.
- Actual passwords must never be hardcoded into application source code.
- The `.env` file must never be committed to GitHub.
- The `.env.example` file contains placeholder values for configuration reference.

### AWS Deployment Consideration

For the planned AWS deployment:

- The local MySQL server will be replaced by **Amazon RDS for MySQL**.
- `DB_HOST` will contain the RDS endpoint instead of `localhost`.
- The database port will remain 3306 unless configured differently.
- Database credentials will be retrieved securely using **AWS Systems Manager Parameter Store**.
- The database will remain in private subnets and will only accept connections from the application server's security group.

The existing environment-variable approach allows the database connection configuration to change without rewriting the application logic.

## 6. Input Cleaning and Validation

The backend uses two helper functions to process incoming student information.

### cleanStudent()

This function:

- Removes unnecessary spaces from submitted values.
- Converts email addresses to lowercase.
- Converts submitted values into strings.
- Standardizes student information before database operations.

### validateStudent()

This function checks that:

- First name is provided.
- Last name is provided.
- Email address follows a basic email format.
- Course is provided.
- Enrollment date follows the `YYYY-MM-DD` format.

If validation fails, the API returns an HTTP 400 response with validation errors.

**Note:** The current date validation checks the format but does not yet verify whether the date is a valid calendar date.

## 7. API Response Formatting

The database uses snake_case column names, while the frontend uses camelCase property names.

The `toApiStudent()` helper function converts database records into the JSON format expected by the frontend.

Example:

| MySQL column | API property |
|---|---|
| `first_name` | `firstName` |
| `last_name` | `lastName` |
| `enrollment_date` | `enrollmentDate` |

This keeps the frontend and database naming conventions consistent with their respective technologies.

## 8. REST API Endpoints

The backend exposes the following REST API endpoints.

### Health Check

**GET `/api/health`**

Checks whether the backend can successfully communicate with the MySQL database.

Example response:

```json
{
  "status": "ok",
  "database": "connected"
}
```

### Get All Students

**GET `/api/students`**

Retrieves all student records from the database.

### Search Students

**GET `/api/students?search=value`**

Searches student records using:

- First name
- Last name
- Email address
- Course

### Get Student by ID

**GET `/api/students/:id`**

Retrieves an individual student record using its ID.

Returns HTTP 404 if the student does not exist.

### Add a Student

**POST `/api/students`**

Creates a new student record.

The backend validates the submitted information before inserting it into MySQL.

Returns HTTP 201 when a student is successfully created.

### Update a Student

**PUT `/api/students/:id`**

Updates an existing student record using its ID.

The backend validates the submitted information before updating the database.

Returns HTTP 404 if the student is not found.

### Delete a Student

**DELETE `/api/students/:id`**

Deletes a student record using its ID.

Returns HTTP 204 when deletion is successful.

## 9. Database Queries and SQL Injection Protection

The backend uses parameterized SQL queries through `pool.execute()`.

Example:

```javascript
await pool.execute(
  "SELECT * FROM students WHERE id = ?",
  [req.params.id]
);
```

The question mark (`?`) acts as a parameter placeholder.

This approach separates SQL instructions from user-supplied values and helps protect against SQL injection attacks.

## 10. Error Handling

The backend uses an asynchronous error-handling wrapper to forward errors from asynchronous API operations to centralized error-handling middleware.

The error handler:

- Logs server-side errors.
- Returns a generic HTTP 500 response for unexpected errors.
- Handles duplicate database entries.
- Returns HTTP 409 when a duplicate email address is submitted.

The application avoids exposing detailed internal database errors to the frontend.

## 11. HTTP Status Codes

| Status code | Meaning | Usage in StudentDesk |
|---|---|---|
| 200 | OK | Successful GET and PUT requests |
| 201 | Created | Student successfully added |
| 204 | No Content | Student successfully deleted |
| 400 | Bad Request | Invalid submitted information |
| 404 | Not Found | Student record does not exist |
| 409 | Conflict | Duplicate email address |
| 500 | Internal Server Error | Unexpected backend error |

## 12. Local Development Configuration

StudentDesk currently runs locally using the following configuration:

| Component | Local configuration |
|---|---|
| Frontend | `http://localhost:5173` |
| Backend | `http://localhost:5001` |
| MySQL | `localhost:3306` |
| Database | `student_management` |

The backend reads its configuration from `backend/.env`.

The `.env.example` file provides the corresponding placeholder configuration for other developers.

## 13. Security Considerations

The current backend includes several foundational security practices:

- Environment variables are used for database credentials.
- Parameterized SQL queries help prevent SQL injection.
- CORS restricts browser requests to the configured frontend origin.
- Input validation is performed before database operations.
- Internal error details are not returned to API clients.

### Future Security Improvements

Before production use, the backend should be enhanced with:

- User authentication and authorization.
- Stronger input validation.
- Rate limiting.
- HTTPS for application traffic.
- Secure database credentials management.
- Database connection encryption where appropriate.
- More comprehensive logging and monitoring.
- Improved error handling and automated tests.

**Important:** The current application is a learning and portfolio project. It is not yet designed for production use or for storing sensitive student information.

## 14. Current Backend Status

- [x] Express backend configured.
- [x] MySQL database connection configured.
- [x] Database connection pool implemented.
- [x] Environment variables configured.
- [x] REST API endpoints implemented.
- [x] Student CRUD operations implemented.
- [x] Student search functionality implemented.
- [x] Basic input validation implemented.
- [x] Centralized error handling implemented.
- [x] Local backend and database connectivity verified.
- [x] CRUD and search functionality tested.
- [ ] Additional validation improvements.
- [ ] Automated backend tests.
- [ ] AWS RDS integration.
- [ ] AWS deployment and security configuration.

---

**Backend status:** Local development is working with Node.js, Express, and MySQL. AWS deployment and production security improvements are planned next.