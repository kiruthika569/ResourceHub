# ResourceHub – Testing and Verification

## 1. Testing Objective

The objective of testing ResourceHub is to verify functional correctness, authentication security, role-based authorization, resource management, booking conflict prevention, concurrency handling, and frontend reliability.

## 2. Testing Tools

| Tool | Purpose |
|---|---|
| Vitest | Backend automated testing |
| Supertest | REST API testing |
| Node.js Test Runner | Frontend utility testing |
| ESLint | Frontend code quality |
| Vite | Production build verification |
| PowerShell | Live API and concurrency testing |
| MongoDB Atlas | Database integration verification |
| Web Browser | Manual interface testing |

## 3. Automated Testing

The automated test suites cover:

- Database model validation.
- Application initialization and health checks.
- Authentication and authorization.
- Resource management.
- Booking validation and conflict detection.
- Dashboard functionality.
- Transaction retry handling.
- Resource reactivation.
- Frontend utility functions.

### Latest Reported Results

| Testing Category | Passing Tests |
|---|---:|
| Backend | 65 |
| Frontend | 7 |
| Total | 72 |

These are the latest results reported by CodeZero. The final independent execution results have not yet been recorded in this document.

An earlier independently executed backend test suite confirmed 55 passing tests across six test files.

## 4. Functional Test Cases

| Test ID | Test Scenario | Expected Result | Verification |
|---|---|---|---|
| TC01 | Student registration | Account created | Passed |
| TC02 | Valid student login | Authentication successful | Passed |
| TC03 | Admin login | Admin authenticated | Passed |
| TC04 | Public admin registration | Registration rejected | Passed |
| TC05 | Protected API without token | Authentication required | Passed |
| TC06 | Admin creates resource | Resource created | Passed |
| TC07 | Admin updates resource | Resource updated | Passed |
| TC08 | Student attempts resource creation | Permission denied | Passed |
| TC09 | Student views active resources | Resources displayed | Passed |
| TC10 | Resource deactivation | Resource becomes inactive | Passed |
| TC11 | Resource reactivation | Resource becomes active | Passed |
| TC12 | Valid booking request | Booking created | Passed |
| TC13 | Overlapping booking request | Conflict detected | Passed |
| TC14 | Adjacent time-slot booking | Booking permitted | Passed |
| TC15 | Admin approves booking | Status becomes approved | Passed |
| TC16 | Admin rejects booking | Status becomes rejected | Passed |
| TC17 | Booking cancellation | Status becomes cancelled | Passed |
| TC18 | Availability after cancellation | Time slot becomes available | Passed |
| TC19 | Deactivation with approved future booking | HTTP 409 Conflict | Passed |
| TC20 | Simultaneous overlapping bookings | One success and one conflict | Passed |
| TC21 | Concurrent booking and deactivation | Controlled conflict response | Passed after correction |
| TC22 | Faculty end-to-end workflow | Faculty features operate correctly | Not independently recorded |
| TC23 | Mobile responsive interface | Interface adapts to screen size | Not independently recorded |

## 5. Booking Conflict Testing

ResourceHub detects overlapping bookings using the following condition:

```javascript
existingStart < requestedEnd &&
existingEnd > requestedStart
```

Pending and approved bookings reserve their respective time slots.

### Conflict Scenarios

| Existing Time Slot | Requested Time Slot | Expected Result |
|---|---|---|
| 10:00–12:00 | 11:00–13:00 | Conflict |
| 10:00–12:00 | 10:00–12:00 | Conflict |
| 10:00–12:00 | 09:00–13:00 | Conflict |
| 10:00–12:00 | 12:00–13:00 | Allowed |
| 10:00–12:00 | 14:00–15:00 | Allowed |

An independently tested overlapping booking returned:

```json
{
  "message": "Resource is not available for this time slot"
}
```

## 6. Concurrency Testing

### Test 1: Simultaneous Booking Requests

Two simultaneous booking requests were submitted for the same resource and time slot using PowerShell background jobs.

Observed results:

```text
Request 1: HTTP 201
Request 2: HTTP 409
```

One booking was created successfully while the conflicting request was rejected.

### Test 2: Concurrent Booking and Resource Deactivation

A booking creation request and resource deactivation request were submitted simultaneously.

Initial observed results:

```text
Booking: HTTP 201
Deactivation: HTTP 500
```

The booking was preserved and the resource remained active. However, the unexpected HTTP 500 response indicated insufficient transaction conflict handling.

### Corrective Action

CodeZero assisted in investigating and improving the implementation through:

- Bounded transaction retries.
- Resource and booking state revalidation.
- Controlled conflict responses.
- Ambiguous transaction commit handling.
- Additional regression tests.
- Database session cleanup.

Missing transient transaction retry handling was identified as the likely cause. The exact original MongoDB exception was not captured.

### Retesting Results

The concurrency scenario was repeated using a fresh resource.

```text
Booking: HTTP 201
Deactivation: HTTP 409
```

The corrected implementation returned an appropriate conflict response instead of the previously observed HTTP 500 error.

## 7. Security Testing

Security verification included:

- Password hashing.
- JWT authentication.
- Protected API endpoints.
- Administrator-only resource management.
- Restricted public registration.
- Booking ownership controls.
- Input validation.
- Sensitive environment file exclusion from Git.

## 8. Resource Reactivation Testing

Resource reactivation was manually verified through the administrator interface.

The administrator successfully activated an inactive resource using the Activate button.

The implementation uses an atomic resource status update and increments the booking version while preserving resource information and booking history.

## 9. Running the Tests

Execute the following commands from the ResourceHub project root.

### Backend Tests

```bash
npm --prefix server test
```

### Frontend Tests

```bash
npm --prefix client run test
```

### Production Build

```bash
npm --prefix client run build
```

### Lint Check

```bash
npm --prefix client run lint
```

### Backend Health Check

```text
GET http://localhost:5000/api/health
```

Expected response:

```json
{
  "status": "ok"
}
```

## 10. Testing Limitations

- Automated transaction tests use mocked database operations.
- Live concurrency tests cover specific scenarios rather than every possible execution order.
- Comprehensive production load testing has not been performed.
- Final independent automated test totals require confirmation.
- Complete faculty and mobile verification results have not been recorded.

## 11. Conclusion

ResourceHub was evaluated using automated testing, live API verification, MongoDB Atlas integration, browser-based testing, and concurrency testing.

Independent verification identified a transaction error-handling issue that was subsequently corrected with CodeZero assistance and successfully retested.

The testing process demonstrates the importance of combining AI-assisted implementation with independent developer verification.