# StudentDesk – Frontend Documentation

## 1. Overview

The StudentDesk frontend is the user-facing part of the application. It provides a dashboard where users can view, search, add, update, and delete student records.

The frontend is built using **React** and **Vite**. It communicates with the backend through REST API requests and displays the returned student data.

### Frontend technologies

| Technology | Purpose |
|---|---|
| React 18 | Builds the user interface using reusable components |
| JavaScript (ES Modules) | Application logic |
| Vite | Development server and production build tool |
| HTML5 | Application entry page |
| CSS3 | Styling and responsive layout |
| Fetch API | Communicates with the backend REST API |

## 2. Frontend Project Structure

```text
frontend/
├── index.html
├── package.json
├── package-lock.json
├── vite.config.js
└── src/
    ├── App.jsx
    ├── main.jsx
    └── styles.css
```

### File descriptions

- **index.html:** Main HTML page that provides the root element where React renders the application.
- **main.jsx:** Entry point of the React application. It initializes React and renders the App component.
- **App.jsx:** Main application component containing the dashboard, student form, student directory, search functionality, and CRUD operations.
- **styles.css:** Contains application styling, layout, colors, typography, and responsive design rules.
- **vite.config.js:** Configures Vite and the React plugin, including the development server port.
- **package.json:** Defines frontend dependencies and development/build scripts.
- **package-lock.json:** Records the installed dependency versions for consistent installations.

## 3. Application Initialization

The frontend starts from `index.html`.

The page contains a root HTML element:

```html
<div id="root"></div>
```

The `main.jsx` file uses React's `createRoot()` method to render the application inside this element.

React Strict Mode is enabled during development:

```jsx
<React.StrictMode>
  <App />
</React.StrictMode>
```

Strict Mode helps identify potential problems during development. It can also cause certain effects to run more than once in development mode.

## 4. Main Application Component – App.jsx

`App.jsx` contains the main StudentDesk user interface and application logic.

### Main features

1. **Dashboard**
   - Displays the total number of currently loaded student records.
   - Displays the number of courses represented in those records.
   - Shows an application status label.

2. **Add Student**
   - Provides a form to enter first name, last name, email, course, and enrollment date.
   - Sends a POST request to the backend API.

3. **View Students**
   - Retrieves student records from the backend.
   - Displays student information in a table.

4. **Edit Student**
   - Allows an existing student record to be selected and updated.
   - Sends a PUT request to the backend API.

5. **Delete Student**
   - Requests confirmation before deleting a student.
   - Sends a DELETE request to the backend API.

6. **Search Students**
   - Allows records to be searched by name, email, or course.
   - Sends the search term to the backend.

### React state management

The application uses React hooks to manage its interface and data:

| React Hook | Purpose |
|---|---|
| useState | Stores student records, search terms, form values, loading state, and messages |
| useEffect | Loads student records and responds to search changes |
| useMemo | Calculates dashboard statistics from the currently loaded records |

The application also uses a 250-millisecond debounce delay for search requests to reduce unnecessary API calls while typing.

## 5. Frontend and Backend Communication

The frontend communicates with the Express backend using the browser's Fetch API.

The API base URL is configured in `App.jsx`:

```javascript
const API_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5001/api";
```

This provides a default local development API address.

### API requests used by the frontend

| Operation | HTTP Method | Endpoint |
|---|---|---|
| Retrieve students | GET | `/students` |
| Search students | GET | `/students?search=term` |
| Add student | POST | `/students` |
| Update student | PUT | `/students/:id` |
| Delete student | DELETE | `/students/:id` |

The frontend sends JSON data when creating or updating student records.

The backend processes the requests, communicates with MySQL, and returns the results to the frontend.

## 6. Local Development Configuration

The frontend uses Vite as its development server.

The development server is configured in `vite.config.js` to use port `5173`.

### Local application addresses

| Component | Local address |
|---|---|
| React frontend | `http://localhost:5173` |
| Express backend | `http://localhost:5001` |
| MySQL database | `localhost:3306` |

### Install frontend dependencies

From the project root:

```bash
cd frontend
npm install
```

### Start the frontend development server

```bash
npm run dev
```

Open the following address in your browser:

```text
http://localhost:5173
```

### Create a production build

```bash
npm run build
```

Vite generates the production-ready frontend files in the `frontend/dist/` directory.

These static files can be hosted using Amazon S3 and delivered through Amazon CloudFront.

### Preview the production build locally

```bash
npm run preview
```

## 7. Frontend Configuration for AWS Deployment

The current frontend uses the local backend address during development:

```javascript
http://localhost:5001/api
```

For the planned AWS deployment, the frontend will use a relative API path:

```text
/api
```

The intended configuration is:

```env
VITE_API_URL=/api
```

This allows the CloudFront distribution to serve the React frontend from an S3 origin and route API requests to the Application Load Balancer.

### Planned AWS request flow

1. A user opens the StudentDesk application.
2. Amazon CloudFront receives the request.
3. CloudFront serves the frontend files from the private S3 bucket.
4. When the frontend makes an API request using `/api`, CloudFront routes that request to the Application Load Balancer.
5. The Application Load Balancer forwards the request to the backend running on EC2 instances.
6. The backend communicates with Amazon RDS for MySQL.

This keeps the frontend and API accessible through the same CloudFront domain.

## 8. Responsive Design

The frontend uses CSS media queries to support different screen sizes.

The stylesheet includes responsive breakpoints at:

- 900px – adjusts the main content layout.
- 600px – adjusts the layout for smaller mobile screens.

The layout includes responsive dashboard cards, forms, and student records.

## 9. Current Implementation and Testing Status

The following frontend functionality has been implemented and tested locally:

- [x] React application initialization
- [x] Dashboard interface
- [x] Display student records
- [x] Add student records
- [x] Edit student records
- [x] Delete student records
- [x] Search student records
- [x] Frontend-to-backend API communication
- [x] Local application testing
- [ ] AWS production build configuration
- [ ] S3 frontend hosting
- [ ] CloudFront distribution
- [ ] End-to-end testing after AWS deployment

## 10. Known Improvements

The following improvements may be considered as the project develops:

- Connect the dashboard system status label to the actual backend health endpoint.
- Improve search request handling to prevent older responses from replacing newer search results.
- Avoid duplicate initial student-loading requests.
- Improve accessibility with additional table labels and keyboard-focus styling.
- Consider separating the main application into smaller reusable React components as functionality grows.

## 11. AWS Deployment Target

The planned frontend hosting architecture uses:

| AWS Service | Purpose |
|---|---|
| Amazon S3 | Stores the built React frontend files |
| Amazon CloudFront | Delivers frontend content globally and routes API requests |
| Origin Access Control (OAC) | Allows CloudFront to access the private S3 bucket |

**Target AWS Region:** US West (Oregon) – `us-west-2`

The frontend deployment will be documented and tested separately once the AWS infrastructure is created.