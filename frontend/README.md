# Authentication frontend

## Setup

1. Copy `.env.example` to `.env.local` and fill in the Cognito user pool ID and
   public app client ID. Set `VITE_API_BASE_URL` to the backend origin; it
   defaults to `http://127.0.0.1:3001`. The development pool's identifiers
   were already saved locally when Phase 2 was completed.
2. Run:

   ```sh
   npm install
   npm run dev
   ```

3. Start the backend as described in the root README, then open
   `http://localhost:5173`. The backend's `FRONTEND_ORIGIN` must match this
   browser origin exactly. Restart Vite after changing `.env.local`.

The app supports email registration, email-code confirmation and resend,
sign-in, sign-out, and password reset with a code. Registration and password
reset require at least eight characters with uppercase, lowercase, a number,
and a symbol, matching the development pool policy. Signing in restores the
session after a page reload. Amplify's `fetchAuthSession` refreshes expired
tokens when a valid refresh token is available; `getAccessToken` in the auth
service supplies the access token to the protected API. The dashboard displays
the user ID returned by that API or an actionable error if it is unavailable.

The frontend uses Amplify's default browser storage for its session tokens.
Keep the application free of cross-site scripting vulnerabilities. Never place
AWS credentials, passwords, client secrets, or tokens in environment files:
Vite exposes `VITE_` variables to the browser. The pool and public client IDs
are configuration identifiers, not credentials.

Run `npm run lint` and `npm run build` to check the frontend. A real end-to-end
test of email delivery requires an email inbox you control: register, enter its
confirmation code, sign in, reload, sign out, and test password reset.
