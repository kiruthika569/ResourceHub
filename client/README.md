# ResourceHub client

Responsive React frontend for campus resource discovery and booking. The client uses the existing ResourceHub Express API for authentication, resources, bookings, and role-specific dashboard statistics.

## Local setup

1. Start the backend with its existing local configuration and make sure it is available at `http://localhost:5000`.
2. From the repository root, copy `client/.env.example` to `client/.env.local` if the API is not at the default URL. Set `VITE_API_BASE_URL` to the backend API base, such as `http://localhost:5000/api`.
3. Run `npm --prefix client run dev` from the repository root and open the URL Vite prints.

No separate UI framework or test dependency is required. `npm --prefix client run test` uses Node's built-in test runner.

## Authentication and browser storage

The backend issues a one-hour JWT and has no refresh endpoint. The client stores the token in `localStorage` so it can restore a session through `/api/auth/me`; logout and invalid/expired-token responses clear it. This supports a persistent browser session, but any JavaScript running on the page can access the token, so a cross-site scripting flaw could expose it. The app renders user/backend-provided text as text rather than injecting HTML; keep dependencies and rendered markup trusted and review any future rich-text behavior carefully.

## Manual integration checklist

- Open the landing page at desktop and mobile widths; use keyboard navigation through the public navigation and links.
- Register a student and a faculty account; verify name, valid email, department, role, eight-character minimum password, confirm-password validation, loading and server error states. Confirm there is no public admin role.
- Sign in with each supported role, toggle password visibility, reload to verify `/api/auth/me` session restoration, sign out, and verify an expired/invalid token returns to the sign-in flow.
- Try visiting an admin route as a student/faculty user and a user route as an administrator; confirm role guards send each account to its own dashboard.
- Browse resources; try search, each resource type, minimum capacity, pagination, empty results and server/network errors. Open a resource and verify its details.
- Check a future available time and an occupied time. Submit a valid booking with and without attendee count; verify local date/time handling and pending status. Try a past start, an end before start, a blank purpose, an invalid attendee count, and a count above capacity. If another request takes the slot after availability was checked, verify the final 409 is shown without automatically repeating the booking request.
- Review personal booking history by status, open booking details, verify local-time display and rejection reason, and cancel a future pending/approved booking only after confirming. Check that started, rejected, or cancelled requests cannot be cancelled.
- As an administrator, confirm dashboard numbers match live API data. Create and edit a resource; verify unsupported fields such as `bookingVersion` are never sent. Deactivate a resource with no future pending/approved bookings and confirm it disappears from the active listing. Try deactivating one with such bookings and verify the backend's 409 message is shown.
- In the admin resource list, filter to inactive resources, edit one if needed, and activate it after confirming. Verify the list updates, the active-resource dashboard count refreshes, and a student/faculty account can see and request the reactivated resource. Try rapid repeated activation and confirm only one request is submitted; an already-active conflict should be clearly reported.
- Filter admin bookings by status, resource, and date range. Inspect requester/resource details; approve a pending future request, reject with a reason, and cancel a permitted future booking. Try stale/repeated decisions and confirm backend 409 state messages are displayed and the list refreshes.
- For any ambiguous 503 mutation outcome, do not click the mutation again until the corresponding list/details state has been refreshed and verified.
