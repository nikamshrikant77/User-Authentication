i am# User Authentication

Starter folder structure for a React frontend and a backend organized around
Amazon Cognito authentication.

```text
user-authentication/
├── frontend/
│   └── src/
│       ├── components/   # Authentication form and starter components
│       ├── pages/        # Dashboard
│       ├── services/     # Amplify configuration and authentication
│       ├── context/      # Authentication session state
│       └── App.jsx
├── backend/
│   ├── app.js            # Express application
│   ├── config/           # Cognito configuration
│   ├── middleware/       # Authentication middleware
│   ├── routes/           # User routes
│   ├── controllers/      # User handlers
│   ├── test/             # API and token verification tests
│   └── server.js
└── README.md
```

The frontend connects to Amazon Cognito, and the dashboard calls a protected
backend endpoint that validates Cognito access tokens.

## Phase 1: Frontend UI

The frontend includes responsive sign-in, registration, and password recovery
forms. See [frontend/README.md](frontend/README.md) for setup and validation
instructions.

## Phase 2: Configure Amazon Cognito

The development pool `user-authentication-dev` and public app client
`user-authentication-web` have been created in `ap-south-1`. The pool uses the
Lite tier, email sign-in and verification, self-registration, verified-email
recovery, and the password policy described below. MFA is off for development.
The client has no secret, permits SRP and refresh-token flows, and has token
revocation and user-existence protection enabled. The pool ID and client ID
are saved in the ignored local environment files.
These settings were verified through AWS; email delivery still requires
testing with an inbox you control.

These steps create resources in your AWS account in **Asia Pacific (Mumbai)**,
`ap-south-1`. AWS may charge for Cognito and email usage; review the applicable
[Cognito pricing](https://aws.amazon.com/cognito/pricing/) before creating
resources. The instructions below are for development, not a production
security configuration. Console labels can change. They are provided for
recreating the setup; do not repeat them if you intend to use the pool above.

1. Sign in to the [Amazon Cognito console](https://console.aws.amazon.com/cognito/v2/idp/user-pools)
   and select **Asia Pacific (Mumbai), ap-south-1** in the region selector.
2. Select **Create user pool**. Under application type, choose **Single-page
   application**. Name the application, for example `user-authentication`.
3. Under sign-in identifiers, select **Email**. Require the email attribute.
   Review your choices carefully: some user pool settings cannot be changed
   after creation.
4. If the wizard requires a return URL, enter the local frontend URL, such as
   `http://localhost:5173/`. Our planned SDK-based email/password flow does
   not use managed login or this callback URL. Create the application and open
   the user pool overview.
5. In **Sign-up**, enable self-registration. In **Attribute verification and
   user account confirmation**, enable Cognito-assisted verification and
   confirmation and select **Send email message, verify email address**. Use
   a verification **code** so the future frontend can confirm registration.
6. In **Messaging**, use Cognito's default email delivery for development.
   This has limited email volume; production may require a configured Amazon
   SES identity and additional charges.
7. In **Sign-in** security settings, keep the standard password policy:
   minimum 8 characters, including uppercase, lowercase, a number, and a
   symbol. Set account recovery to verified email. MFA is off for this
   development example; assess MFA and other protections before production.
   The frontend validates the same password requirements.
8. Open **App clients** and select the created single-page application. Confirm
   it is a public client **without a client secret**. Under **App client
   information**, edit **App client flows** and enable username-password
   authentication with SRP (`ALLOW_USER_SRP_AUTH`) and refresh-token
   authentication (`ALLOW_REFRESH_TOKEN_AUTH`). Leave unrelated flows
   disabled unless needed. If refresh token rotation is enabled, review AWS's
   refresh-token flow requirements before configuring the client.
9. Record the **User pool ID** from the overview and **Client ID** from the
   app client page. These are configuration identifiers, not AWS credentials.
   Do not share AWS access keys, secret keys, passwords, tokens, or client
   secrets. No AWS credentials belong in the React application.
10. Verify the settings in the console: region, email sign-in, self-sign-up,
    email verification, password policy, app-client flows, and absence of a
    client secret.

For local configuration, copy `frontend/.env.example` to `frontend/.env.local`
and `backend/.env.example` to `backend/.env`, then fill in the same pool ID
and app client ID. These files are ignored by Git. The frontend reads its
configuration, and the backend reads its Cognito settings at startup. Frontend
values are public because Vite includes `VITE_` variables in browser code.

## Phase 3: Frontend authentication

The React app uses Amplify to register and confirm accounts, sign in and out,
restore sessions, and reset passwords. See [frontend/README.md](frontend/README.md)
for setup and a manual test checklist. Email delivery and password reset with
an inbox you control have not yet been tested.

## Phase 4: Backend API

The backend runs locally on `127.0.0.1:3001` by default. From the `backend`
directory, use Node.js 20.19 or newer:

```sh
npm install
npm start
```

The existing local `.env` contains the Cognito pool and public client IDs. For
a new checkout, copy `.env.example` to `.env` and set `AWS_REGION`,
`COGNITO_USER_POOL_ID`, and `COGNITO_CLIENT_ID` to match the frontend.
Optional `PORT` and `FRONTEND_ORIGIN` default to `3001` and
`http://localhost:5173`. If the browser frontend runs at a different origin,
set `FRONTEND_ORIGIN` to that exact origin and restart the API. The server
fails at startup if its configuration is invalid.

Endpoints:

- `GET /health` is public and returns `{ "status": "ok" }`.
- `GET /api/users/me` requires `Authorization: Bearer <access-token>` and
  returns `{ "user": { "sub": "...", "username": "..." } }`. `username` may
  be `null` if absent from the token. Use a Cognito **access token**, not an
  ID token. Missing, invalid, expired, wrong-pool, and wrong-client tokens
  receive `401`; an unavailable signing-key service receives `503`.

The server uses `aws-jwt-verify` to validate the signature, issuer, expiration,
token type, and client ID, and requires a subject and expiration. Run
`npm test` in `backend` for focused API tests with locally generated test
tokens. The dashboard calls this endpoint with the access token from Amplify.

**Revocation limitation:** JWT verification is offline after signing keys are
cached. A token revoked at logout can still be accepted by this API until it
expires; immediate revocation requires an additional server-side check or
session control. Use HTTPS and evaluate production authentication, CORS, and
rate-limiting requirements before deploying.

## Phase 5: Integration and testing

Start the backend and frontend in separate terminals as described above and
in [frontend/README.md](frontend/README.md). Open `http://localhost:5173`
so the browser origin matches the backend's default CORS configuration.
The dashboard loads the verified user ID from the protected API.

The backend tests cover valid and invalid signatures, missing and expired
tokens, ID tokens, wrong issuers and clients, and an unavailable key service.
Browser checks covered invalid sign-in, a live Cognito sign-in, a protected
API request, session restoration, ID-token rejection, and logout. The live
test used a temporary administrator-created user with email delivery
suppressed; that user was deleted afterward. Registration email delivery and
password-reset email delivery still need testing with an inbox you control.

For Postman, import [backend/postman_collection.json](backend/postman_collection.json)
and start the backend. Run the public, missing-token, and malformed-token
requests directly. For the other requests, use a valid Cognito access token,
an ID token, and an expired access token in private Postman variables named
`accessToken`, `idToken`, and `expiredAccessToken`. Do not save tokens in a
shared collection, sync them to a shared workspace, or paste them into chat.
The access token should return 200; ID, expired, missing, and malformed tokens
should return 401. In Chrome DevTools, the Network panel can confirm request
status and CORS; treat authorization headers and browser storage as sensitive.

AWS references: [create a user pool](https://docs.aws.amazon.com/cognito/latest/developerguide/getting-started-user-pools-application.html),
[email verification](https://docs.aws.amazon.com/cognito/latest/developerguide/signing-up-users-in-your-app.html),
and [app client authentication flows](https://docs.aws.amazon.com/cognito/latest/developerguide/authentication-implement.html).
