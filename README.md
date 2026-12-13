# ResourceHub – Smart Resource Booking and Conflict Management System

ResourceHub is a full-stack MERN application designed to simplify campus resource management. It enables students and faculty to discover available resources, request bookings, track approval status, and avoid scheduling conflicts through a centralized platform.

Administrators can manage campus resources, review booking requests, monitor utilization statistics, and control resource availability.

Developed as part of the **Frigga Cloud Software Developer Intern Assessment**.

## 1. Problem Statement

Educational institutions often manage shared resources such as laboratories, seminar halls, classrooms, and meeting rooms through manual processes.

These processes can lead to:

- Duplicate bookings and scheduling conflicts.
- Lack of centralized resource availability information.
- Delays in booking approvals.
- Difficulty tracking resource utilization.
- Inefficient communication between students, faculty, and administrators.

ResourceHub addresses these challenges through a centralized, secure, and conflict-aware resource booking system.

## 2. Key Features

### Student and Faculty

- Secure registration and login.
- Personalized dashboard.
- Browse and search available campus resources.
- Filter resources by type and capacity.
- Check resource availability.
- Submit resource booking requests.
- Automatic booking conflict detection.
- Track booking approval status.
- View personal booking history.
- Cancel eligible bookings.

### Administrator

- Secure administrator authentication.
- Centralized administration dashboard.
- Create and update campus resources.
- Deactivate and reactivate resources.
- Review student and faculty booking requests.
- Approve or reject bookings.
- Provide rejection reasons.
- Cancel eligible bookings.
- Filter and monitor booking records.
- View resource and booking statistics.

### System Features

- Role-based access control.
- Transaction-safe booking creation.
- Concurrent booking conflict protection.
- Resource capacity validation.
- Soft deletion and resource reactivation.
- Responsive user interface.
- Centralized API error handling.
- Automated backend and frontend testing.

## 3. Technology Stack

| Category | Technologies |
|---|---|
| Frontend | React.js, Vite, Tailwind CSS |
| Backend | Node.js, Express.js |
| Database | MongoDB Atlas, Mongoose |
| Authentication | JSON Web Token (JWT), bcryptjs |
| API Communication | Axios, REST API |
| Routing | React Router DOM |
| Data Visualization | Recharts |
| Icons | Lucide React |
| Input Validation | Express Validator |
| Backend Testing | Vitest, Supertest |
| Frontend Testing | Node.js Test Runner |
| Code Quality | ESLint |
| Version Control | Git, GitHub |
| AI-Assisted Development | CodeZero VS Code Extension |

## 4. System Architecture

ResourceHub follows a layered client-server architecture that separates presentation, business logic, validation, and database operations.

```text
Students / Faculty / Administrators
                 |
                 v
        React Frontend
                 |
                 v
          REST API (Axios)
                 |
                 v
        Express.js Backend
                 |
                 v
     Authentication and RBAC
                 |
                 v
       Routes and Controllers
                 |
                 v
    Services and Business Logic
                 |
                 v
         Mongoose Models
                 |
                 v
          MongoDB Atlas
```

The backend separates controllers, services, routes, middleware, validators, and database models to improve maintainability, modularity, and testability.

## 5. Project Structure

```text
ResourceHub/
|
|-- client/
|   |-- src/
|   |   |-- api/
|   |   |-- components/
|   |   |-- context/
|   |   |-- pages/
|   |   |-- routes/
|   |   |-- utils/
|   |   |-- App.jsx
|   |   |-- index.css
|   |   |-- main.jsx
|   |-- .env.example
|   |-- package.json
|
|-- server/
|   |-- src/
|   |   |-- config/
|   |   |-- controllers/
|   |   |-- middleware/
|   |   |-- models/
|   |   |-- routes/
|   |   |-- scripts/
|   |   |-- services/
|   |   |-- validators/
|   |   |-- __tests__/
|   |   |-- app.js
|   |   |-- server.js
|   |-- .env.example
|   |-- package.json
|
|-- docs/
|   |-- screenshots/
|
|-- .gitignore
|-- README.md
```

## 6. Database Design

The application uses three primary MongoDB collections.

### Users

Stores user information, authentication credentials, department, account status, and role.

- Name
- Email
- Password hash
- Role
- Department
- Active status
- Timestamps

### Resources

Stores campus resource information and availability.

- Resource name
- Resource type
- Location
- Capacity
- Description
- Active status
- Booking version
- Timestamps

### Bookings

Stores booking requests and approval information.

- Resource reference
- Requesting user reference
- Start time
- End time
- Purpose
- Attendee count
- Booking status
- Reviewer information
- Rejection reason
- Cancellation information
- Timestamps

### Relationships

```text
User (1) -------- (Many) Booking
Resource (1) ---- (Many) Booking
Admin (1) ------- (Many) Reviewed Bookings
```

## 7. Booking Workflow

```text
User Login
    |
    v
Browse Available Resources
    |
    v
Select Resource and Time Slot
    |
    v
Validate Booking Request
    |
    v
Check Availability and Conflicts
    |
    +---- Conflict Found ---> Reject Request
    |
    v
Create Pending Booking
    |
    v
Administrator Review
    |
    +---- Approve ---> Approved
    |
    +---- Reject ----> Rejected
```

Pending and approved bookings reserve their time slots. Rejected and cancelled bookings release their reserved slots.

## 8. Booking Conflict Detection

Booking conflict detection is a core functionality of ResourceHub.

Two bookings overlap when:

```javascript
existingStart < requestedEnd &&
existingEnd > requestedStart
```

The backend checks existing pending and approved bookings before creating a new booking.

For example:

| Existing Booking | Requested Booking | Result |
|---|---|---|
| 10:00 AM – 12:00 PM | 11:00 AM – 1:00 PM | Conflict |
| 10:00 AM – 12:00 PM | 12:00 PM – 1:00 PM | Allowed |
| 10:00 AM – 12:00 PM | 2:00 PM – 3:00 PM | Allowed |

Conflicting requests return HTTP 409 Conflict.

### Concurrent Booking Protection

A simple availability check alone cannot prevent simultaneous requests from creating duplicate bookings.

ResourceHub addresses this using:

- MongoDB transactions.
- Resource-level booking version updates.
- Transactional conflict checks and booking creation.
- Bounded retries for transient transaction failures.
- Coordination between booking creation and resource deactivation.

During independent live testing, two simultaneous requests for the same resource and time slot produced:

```text
Request 1: HTTP 201 Created
Request 2: HTTP 409 Conflict
```

This demonstrates successful conflict prevention in the tested concurrent scenario.

## 9. Resource Lifecycle Management

Administrators can create, edit, deactivate, and reactivate resources.

```text
Resource Creation
       |
       v
     Active
       |
   Deactivate
       |
       v
    Inactive
       |
    Activate
       |
       v
     Active
```

Resource deactivation is restricted when pending or approved bookings still reserve future or ongoing time slots.

Inactive resources are hidden from student and faculty resource listings.

Reactivation restores availability without deleting resource information or booking history. The activation operation atomically updates the resource status and booking version.

## 10. Installation and Setup

### Prerequisites

- A Node.js version compatible with the project dependencies.
- npm.
- Git.
- MongoDB Atlas account and cluster with transaction support.
- Visual Studio Code or another code editor.

### Step 1: Clone the Repository

```bash
git clone https://github.com/kiruthika569/ResourceHub.git
cd ResourceHub
```

### Step 2: Install Backend Dependencies

```bash
cd server
npm install
```

### Step 3: Configure Backend Environment Variables

Create a `.env` file inside the `server` directory using `.env.example` as a reference.

```env
MONGODB_URI=mongodb+srv://<username>:<password>@<cluster-url>/<database>?retryWrites=true&w=majority
PORT=5000
CLIENT_URL=http://localhost:5173
NODE_ENV=development
JWT_SECRET=replace-with-a-random-secret-at-least-32-characters
```

Replace the placeholder values with valid MongoDB Atlas credentials and a securely generated JWT secret.

Ensure the current IP address is authorized in the MongoDB Atlas IP access list.

Never commit actual environment credentials to GitHub.

### Step 4: Start the Backend

```bash
npm start
```

Backend URL:

```text
http://localhost:5000
```

Health check:

```text
http://localhost:5000/api/health
```

Expected response:

```json
{
  "status": "ok"
}
```

### Step 5: Install Frontend Dependencies

Open another terminal from the project root.

```bash
cd client
npm install
```

### Step 6: Configure Frontend Environment Variables

Create a `.env` file inside the `client` directory.

```env
VITE_API_BASE_URL=http://localhost:5000/api
```

### Step 7: Start the Frontend

```bash
npm run dev
```

Open:

```text
http://localhost:5173
```

## 11. Administrator Account Setup

Public registration is restricted to student and faculty accounts.

Administrator accounts are created using the dedicated backend script.

From the `server` directory, configure the following environment variables using secure values:

```env
ADMIN_NAME=Campus Administrator
ADMIN_EMAIL=admin@example.edu
ADMIN_PASSWORD=replace-with-a-secure-password
ADMIN_DEPARTMENT=Administration
```

Run:

```bash
node src/scripts/createAdmin.js
```

After successful creation, administrators can sign in using the application's common login page.

The application redirects authenticated users to their respective dashboards based on their assigned roles.

Remove temporary administrator creation credentials from the environment when they are no longer needed.

## 12. API Endpoints

Base URL: `http://localhost:5000/api`

### Authentication

| Method | Endpoint | Access |
|---|---|---|
| POST | `/auth/register` | Public – Student/Faculty |
| POST | `/auth/login` | Public |
| GET | `/auth/me` | Authenticated users |

### Resource Management

| Method | Endpoint | Access |
|---|---|---|
| GET | `/resources` | Authenticated users |
| GET | `/resources/:id` | Authenticated users |
| POST | `/resources` | Admin |
| PATCH | `/resources/:id` | Admin |
| DELETE | `/resources/:id` | Admin |
| PATCH | `/resources/:id/activate` | Admin |
| GET | `/resources/:id/availability` | Authenticated users |

### Booking Management

| Method | Endpoint | Access |
|---|---|---|
| POST | `/bookings` | Student/Faculty |
| GET | `/bookings/mine` | Student/Faculty |
| GET | `/bookings` | Admin |
| GET | `/bookings/:id` | Owner/Admin |
| PATCH | `/bookings/:id/decision` | Admin |
| PATCH | `/bookings/:id/cancel` | Owner/Admin |

### Dashboard and Health

| Method | Endpoint | Access |
|---|---|---|
| GET | `/dashboard` | Authenticated users |
| GET | `/health` | Public |

## 13. Security Implementation

ResourceHub implements several security measures:

- Password hashing using bcryptjs.
- JWT-based authentication.
- Role-based authorization.
- Restricted administrator account creation.
- Protected API endpoints.
- Request validation and sanitization.
- Booking ownership verification.
- Password hash exclusion from API responses.
- Environment-based secret management.
- Transaction-safe database operations.
- Centralized error handling.

Sensitive credentials are excluded from the public repository.

## 14. Testing and Verification

ResourceHub includes automated tests and manual integration verification.

### Automated Testing

| Test Category | Reported Passing Tests |
|---|---:|
| Backend | 65 |
| Frontend | 7 |
| Total | 72 |

The latest automated test totals were reported by CodeZero after the resource reactivation implementation.

### Run Backend Tests

From the project root:

```bash
npm --prefix server test
```

### Run Frontend Tests

```bash
npm --prefix client run test
```

### Production Build

```bash
npm --prefix client run build
```

### Code Quality Check

```bash
npm --prefix client run lint
```

### Manual Verification

Manual integration testing included:

- Student registration and authentication.
- Administrator authentication.
- Unauthorized administrator registration prevention.
- Resource creation and modification.
- Resource access restrictions.
- Resource deactivation and reactivation.
- Booking conflict detection.
- Booking approval and rejection.
- Concurrent booking requests.
- Concurrent booking and resource deactivation.

A live concurrency test identified an HTTP 500 response during simultaneous booking creation and resource deactivation. The implementation was improved with bounded transaction retries, and a subsequent live test returned HTTP 201 for booking creation and HTTP 409 for deactivation.

This demonstrates the importance of independent verification beyond automated tests.

## 15. Application Screenshots

### Landing Page

![ResourceHub Landing Page](docs/screenshots/landing.png)

### Student Dashboard

![Student Dashboard](docs/screenshots/student-dashboard.png)

### Student Booking

![Student Booking](docs/screenshots/student-booking.png)

### Administrator Dashboard

![Administrator Dashboard](docs/screenshots/admin-dashboard.png)

### Administrator Booking Management

![Administrator Booking Management](docs/screenshots/admin-bookings.png)

## 16. CodeZero Integration

The CodeZero VS Code extension was used throughout the development process to assist with architecture planning, implementation, testing, and debugging.

Five major documented activities include:

1. Project architecture and implementation planning.
2. Backend foundation and database model development.
3. Authentication and role-based access control.
4. Resource management and transaction-safe deactivation.
5. Booking conflict management, dashboards, and concurrency bug resolution.

AI-generated implementations were reviewed and independently tested using automated tests, live API requests, MongoDB Atlas integration, and browser-based verification.

## 17. Known Limitations

- The application is designed for a single-campus environment.
- Email and SMS notifications are not implemented.
- Authentication uses expiring JWTs without a refresh-token workflow.
- Resource capacity reductions do not currently revalidate existing booking attendee counts.
- Application-specific maximum lengths for booking purposes and rejection reasons are not enforced.
- Automated concurrency tests use mocked database operations; live concurrency scenarios were also tested separately.
- Comprehensive production load testing has not been performed.

## 18. Future Enhancements

- Email and SMS booking notifications.
- Calendar integration.
- Recurring resource bookings.
- Multi-campus support.
- Advanced resource utilization analytics.
- Waiting-list management.
- Refresh-token authentication.
- Production deployment and performance monitoring.

## 19. Developer

**Kiruthika Loganathan**

B.Tech – Artificial Intelligence and Data Science  
KPR Institute of Engineering and Technology

GitHub: [kiruthika569](https://github.com/kiruthika569)

## 20. Conclusion

ResourceHub provides a centralized solution for managing shared campus resources efficiently. By combining secure authentication, role-based authorization, automated conflict detection, transaction-safe booking operations, and an intuitive user interface, the application improves resource accessibility and reduces scheduling conflicts.

The project demonstrates full-stack MERN development, REST API design, database management, software testing, concurrency handling, and responsible AI-assisted software development.# ResourceHub – Smart Resource Booking and Conflict Management System

ResourceHub is a full-stack MERN application designed to simplify campus resource management. It enables students and faculty to discover available resources, request bookings, track approval status, and avoid scheduling conflicts through a centralized platform.

Administrators can manage campus resources, review booking requests, monitor utilization statistics, and control resource availability.

Developed as part of the **Frigga Cloud Software Developer Intern Assessment**.

## 1. Problem Statement

Educational institutions often manage shared resources such as laboratories, seminar halls, classrooms, and meeting rooms through manual processes.

These processes can lead to:

- Duplicate bookings and scheduling conflicts.
- Lack of centralized resource availability information.
- Delays in booking approvals.
- Difficulty tracking resource utilization.
- Inefficient communication between students, faculty, and administrators.

ResourceHub addresses these challenges through a centralized, secure, and conflict-aware resource booking system.

## 2. Key Features

### Student and Faculty

- Secure registration and login.
- Personalized dashboard.
- Browse and search available campus resources.
- Filter resources by type and capacity.
- Check resource availability.
- Submit resource booking requests.
- Automatic booking conflict detection.
- Track booking approval status.
- View personal booking history.
- Cancel eligible bookings.

### Administrator

- Secure administrator authentication.
- Centralized administration dashboard.
- Create and update campus resources.
- Deactivate and reactivate resources.
- Review student and faculty booking requests.
- Approve or reject bookings.
- Provide rejection reasons.
- Cancel eligible bookings.
- Filter and monitor booking records.
- View resource and booking statistics.

### System Features

- Role-based access control.
- Transaction-safe booking creation.
- Concurrent booking conflict protection.
- Resource capacity validation.
- Soft deletion and resource reactivation.
- Responsive user interface.
- Centralized API error handling.
- Automated backend and frontend testing.

## 3. Technology Stack

| Category | Technologies |
|---|---|
| Frontend | React.js, Vite, Tailwind CSS |
| Backend | Node.js, Express.js |
| Database | MongoDB Atlas, Mongoose |
| Authentication | JSON Web Token (JWT), bcryptjs |
| API Communication | Axios, REST API |
| Routing | React Router DOM |
| Data Visualization | Recharts |
| Icons | Lucide React |
| Input Validation | Express Validator |
| Backend Testing | Vitest, Supertest |
| Frontend Testing | Node.js Test Runner |
| Code Quality | ESLint |
| Version Control | Git, GitHub |
| AI-Assisted Development | CodeZero VS Code Extension |

## 4. System Architecture

ResourceHub follows a layered client-server architecture that separates presentation, business logic, validation, and database operations.

```text
Students / Faculty / Administrators
                 |
                 v
        React Frontend
                 |
                 v
          REST API (Axios)
                 |
                 v
        Express.js Backend
                 |
                 v
     Authentication and RBAC
                 |
                 v
       Routes and Controllers
                 |
                 v
    Services and Business Logic
                 |
                 v
         Mongoose Models
                 |
                 v
          MongoDB Atlas
```

The backend separates controllers, services, routes, middleware, validators, and database models to improve maintainability, modularity, and testability.

## 5. Project Structure

```text
ResourceHub/
|
|-- client/
|   |-- src/
|   |   |-- api/
|   |   |-- components/
|   |   |-- context/
|   |   |-- pages/
|   |   |-- routes/
|   |   |-- utils/
|   |   |-- App.jsx
|   |   |-- index.css
|   |   |-- main.jsx
|   |-- .env.example
|   |-- package.json
|
|-- server/
|   |-- src/
|   |   |-- config/
|   |   |-- controllers/
|   |   |-- middleware/
|   |   |-- models/
|   |   |-- routes/
|   |   |-- scripts/
|   |   |-- services/
|   |   |-- validators/
|   |   |-- __tests__/
|   |   |-- app.js
|   |   |-- server.js
|   |-- .env.example
|   |-- package.json
|
|-- docs/
|   |-- screenshots/
|
|-- .gitignore
|-- README.md
```

## 6. Database Design

The application uses three primary MongoDB collections.

### Users

Stores user information, authentication credentials, department, account status, and role.

- Name
- Email
- Password hash
- Role
- Department
- Active status
- Timestamps

### Resources

Stores campus resource information and availability.

- Resource name
- Resource type
- Location
- Capacity
- Description
- Active status
- Booking version
- Timestamps

### Bookings

Stores booking requests and approval information.

- Resource reference
- Requesting user reference
- Start time
- End time
- Purpose
- Attendee count
- Booking status
- Reviewer information
- Rejection reason
- Cancellation information
- Timestamps

### Relationships

```text
User (1) -------- (Many) Booking
Resource (1) ---- (Many) Booking
Admin (1) ------- (Many) Reviewed Bookings
```

## 7. Booking Workflow

```text
User Login
    |
    v
Browse Available Resources
    |
    v
Select Resource and Time Slot
    |
    v
Validate Booking Request
    |
    v
Check Availability and Conflicts
    |
    +---- Conflict Found ---> Reject Request
    |
    v
Create Pending Booking
    |
    v
Administrator Review
    |
    +---- Approve ---> Approved
    |
    +---- Reject ----> Rejected
```

Pending and approved bookings reserve their time slots. Rejected and cancelled bookings release their reserved slots.

## 8. Booking Conflict Detection

Booking conflict detection is a core functionality of ResourceHub.

Two bookings overlap when:

```javascript
existingStart < requestedEnd &&
existingEnd > requestedStart
```

The backend checks existing pending and approved bookings before creating a new booking.

For example:

| Existing Booking | Requested Booking | Result |
|---|---|---|
| 10:00 AM – 12:00 PM | 11:00 AM – 1:00 PM | Conflict |
| 10:00 AM – 12:00 PM | 12:00 PM – 1:00 PM | Allowed |
| 10:00 AM – 12:00 PM | 2:00 PM – 3:00 PM | Allowed |

Conflicting requests return HTTP 409 Conflict.

### Concurrent Booking Protection

A simple availability check alone cannot prevent simultaneous requests from creating duplicate bookings.

ResourceHub addresses this using:

- MongoDB transactions.
- Resource-level booking version updates.
- Transactional conflict checks and booking creation.
- Bounded retries for transient transaction failures.
- Coordination between booking creation and resource deactivation.

During independent live testing, two simultaneous requests for the same resource and time slot produced:

```text
Request 1: HTTP 201 Created
Request 2: HTTP 409 Conflict
```

This demonstrates successful conflict prevention in the tested concurrent scenario.

## 9. Resource Lifecycle Management

Administrators can create, edit, deactivate, and reactivate resources.

```text
Resource Creation
       |
       v
     Active
       |
   Deactivate
       |
       v
    Inactive
       |
    Activate
       |
       v
     Active
```

Resource deactivation is restricted when pending or approved bookings still reserve future or ongoing time slots.

Inactive resources are hidden from student and faculty resource listings.

Reactivation restores availability without deleting resource information or booking history. The activation operation atomically updates the resource status and booking version.

## 10. Installation and Setup

### Prerequisites

- A Node.js version compatible with the project dependencies.
- npm.
- Git.
- MongoDB Atlas account and cluster with transaction support.
- Visual Studio Code or another code editor.

### Step 1: Clone the Repository

```bash
git clone https://github.com/kiruthika569/ResourceHub.git
cd ResourceHub
```

### Step 2: Install Backend Dependencies

```bash
cd server
npm install
```

### Step 3: Configure Backend Environment Variables

Create a `.env` file inside the `server` directory using `.env.example` as a reference.

```env
MONGODB_URI=mongodb+srv://<username>:<password>@<cluster-url>/<database>?retryWrites=true&w=majority
PORT=5000
CLIENT_URL=http://localhost:5173
NODE_ENV=development
JWT_SECRET=replace-with-a-random-secret-at-least-32-characters
```

Replace the placeholder values with valid MongoDB Atlas credentials and a securely generated JWT secret.

Ensure the current IP address is authorized in the MongoDB Atlas IP access list.

Never commit actual environment credentials to GitHub.

### Step 4: Start the Backend

```bash
npm start
```

Backend URL:

```text
http://localhost:5000
```

Health check:

```text
http://localhost:5000/api/health
```

Expected response:

```json
{
  "status": "ok"
}
```

### Step 5: Install Frontend Dependencies

Open another terminal from the project root.

```bash
cd client
npm install
```

### Step 6: Configure Frontend Environment Variables

Create a `.env` file inside the `client` directory.

```env
VITE_API_BASE_URL=http://localhost:5000/api
```

### Step 7: Start the Frontend

```bash
npm run dev
```

Open:

```text
http://localhost:5173
```

## 11. Administrator Account Setup

Public registration is restricted to student and faculty accounts.

Administrator accounts are created using the dedicated backend script.

From the `server` directory, configure the following environment variables using secure values:

```env
ADMIN_NAME=Campus Administrator
ADMIN_EMAIL=admin@example.edu
ADMIN_PASSWORD=replace-with-a-secure-password
ADMIN_DEPARTMENT=Administration
```

Run:

```bash
node src/scripts/createAdmin.js
```

After successful creation, administrators can sign in using the application's common login page.

The application redirects authenticated users to their respective dashboards based on their assigned roles.

Remove temporary administrator creation credentials from the environment when they are no longer needed.

## 12. API Endpoints

Base URL: `http://localhost:5000/api`

### Authentication

| Method | Endpoint | Access |
|---|---|---|
| POST | `/auth/register` | Public – Student/Faculty |
| POST | `/auth/login` | Public |
| GET | `/auth/me` | Authenticated users |

### Resource Management

| Method | Endpoint | Access |
|---|---|---|
| GET | `/resources` | Authenticated users |
| GET | `/resources/:id` | Authenticated users |
| POST | `/resources` | Admin |
| PATCH | `/resources/:id` | Admin |
| DELETE | `/resources/:id` | Admin |
| PATCH | `/resources/:id/activate` | Admin |
| GET | `/resources/:id/availability` | Authenticated users |

### Booking Management

| Method | Endpoint | Access |
|---|---|---|
| POST | `/bookings` | Student/Faculty |
| GET | `/bookings/mine` | Student/Faculty |
| GET | `/bookings` | Admin |
| GET | `/bookings/:id` | Owner/Admin |
| PATCH | `/bookings/:id/decision` | Admin |
| PATCH | `/bookings/:id/cancel` | Owner/Admin |

### Dashboard and Health

| Method | Endpoint | Access |
|---|---|---|
| GET | `/dashboard` | Authenticated users |
| GET | `/health` | Public |

## 13. Security Implementation

ResourceHub implements several security measures:

- Password hashing using bcryptjs.
- JWT-based authentication.
- Role-based authorization.
- Restricted administrator account creation.
- Protected API endpoints.
- Request validation and sanitization.
- Booking ownership verification.
- Password hash exclusion from API responses.
- Environment-based secret management.
- Transaction-safe database operations.
- Centralized error handling.

Sensitive credentials are excluded from the public repository.

## 14. Testing and Verification

ResourceHub includes automated tests and manual integration verification.

### Automated Testing

| Test Category | Reported Passing Tests |
|---|---:|
| Backend | 65 |
| Frontend | 7 |
| Total | 72 |

The latest automated test totals were reported by CodeZero after the resource reactivation implementation.

### Run Backend Tests

From the project root:

```bash
npm --prefix server test
```

### Run Frontend Tests

```bash
npm --prefix client run test
```

### Production Build

```bash
npm --prefix client run build
```

### Code Quality Check

```bash
npm --prefix client run lint
```

### Manual Verification

Manual integration testing included:

- Student registration and authentication.
- Administrator authentication.
- Unauthorized administrator registration prevention.
- Resource creation and modification.
- Resource access restrictions.
- Resource deactivation and reactivation.
- Booking conflict detection.
- Booking approval and rejection.
- Concurrent booking requests.
- Concurrent booking and resource deactivation.

A live concurrency test identified an HTTP 500 response during simultaneous booking creation and resource deactivation. The implementation was improved with bounded transaction retries, and a subsequent live test returned HTTP 201 for booking creation and HTTP 409 for deactivation.

This demonstrates the importance of independent verification beyond automated tests.

## 15. Application Screenshots

### Landing Page

![ResourceHub Landing Page](docs/screenshots/landing.png)

### Student Dashboard

![Student Dashboard](docs/screenshots/student-dashboard.png)

### Student Booking

![Student Booking](docs/screenshots/student-booking.png)

### Administrator Dashboard

![Administrator Dashboard](docs/screenshots/admin-dashboard.png)

### Administrator Booking Management

![Administrator Booking Management](docs/screenshots/admin-bookings.png)

## 16. CodeZero Integration

The CodeZero VS Code extension was used throughout the development process to assist with architecture planning, implementation, testing, and debugging.

Five major documented activities include:

1. Project architecture and implementation planning.
2. Backend foundation and database model development.
3. Authentication and role-based access control.
4. Resource management and transaction-safe deactivation.
5. Booking conflict management, dashboards, and concurrency bug resolution.

AI-generated implementations were reviewed and independently tested using automated tests, live API requests, MongoDB Atlas integration, and browser-based verification.

## 17. Known Limitations

- The application is designed for a single-campus environment.
- Email and SMS notifications are not implemented.
- Authentication uses expiring JWTs without a refresh-token workflow.
- Resource capacity reductions do not currently revalidate existing booking attendee counts.
- Application-specific maximum lengths for booking purposes and rejection reasons are not enforced.
- Automated concurrency tests use mocked database operations; live concurrency scenarios were also tested separately.
- Comprehensive production load testing has not been performed.

## 18. Future Enhancements

- Email and SMS booking notifications.
- Calendar integration.
- Recurring resource bookings.
- Multi-campus support.
- Advanced resource utilization analytics.
- Waiting-list management.
- Refresh-token authentication.
- Production deployment and performance monitoring.

## 19. Developer

**Kiruthika Loganathan**

B.Tech – Artificial Intelligence and Data Science  
KPR Institute of Engineering and Technology

GitHub: [kiruthika569](https://github.com/kiruthika569)

## 20. Conclusion

ResourceHub provides a centralized solution for managing shared campus resources efficiently. By combining secure authentication, role-based authorization, automated conflict detection, transaction-safe booking operations, and an intuitive user interface, the application improves resource accessibility and reduces scheduling conflicts.

The project demonstrates full-stack MERN development, REST API design, database management, software testing, concurrency handling, and responsible AI-assisted software development.