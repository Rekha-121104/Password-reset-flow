## Password Reset Flow Demo

This project implements a complete **password reset flow with email verification and token expiry** using:

- **Front-end**: React (UMD) + **Bootstrap 5** + Bootstrap Icons, fully responsive
- **Back-end**: Node.js + Express
- **Database**: MongoDB
- **Email**: Nodemailer (SMTP or console fallback)

### Features

- Forget password page where the user enters their email.
- Checks if the user exists in the database.
- Generates a **secure random token** and **expiry time** for the reset link.
- Sends an email containing a reset URL with the token.
- Stores token and expiry in the DB for later verification.
- When the user opens the link:
  - Token is verified against DB and checked for expiry.
  - If valid, a **Reset Password** form is shown.
  - If invalid or expired, a clear error message is displayed.
- New password is saved in the DB and the token is cleared.
- Responsive UI with clear feedback and icons.

> Note: For simplicity, passwords here are stored as plain text. In a real production system you **must** hash passwords (e.g. with `bcrypt`).

### Getting Started

1. **Install dependencies**

```bash
npm install
```

2. **Configure environment (MongoDB + optional SMTP)**

Edit `.env` to point to your MongoDB instance and (optionally) SMTP server:

```bash
MONGODB_URI=mongodb://127.0.0.1:27017
MONGODB_DB=password_reset_demo
```

If SMTP is not configured, the app will log the reset link to the **server console** instead of sending an email.

3. **Run the server**

```bash
npm start
```

The app will be available at `http://localhost:4000`.

### Demo User

On first run, the app seeds a demo user:

- **Email**: `demo@example.com`
- **Password**: `Password123!`

Use this email on the **Forgot Password** page to test the flow quickly.

### How the Flow Works

1. **Forgot Password (`/`)**
   - User enters their email.
   - Backend (`POST /api/forgot-password`):
     - Looks up user in `users` table.
     - If user not found → returns error.
     - If found → generates a random token and sets an expiry time (1 hour by default).
     - Stores `reset_token` and `reset_expires_at` in the DB.
     - Sends an email with a reset link: `http://host/reset-password.html?token=<token>`.

2. **Open Reset Link (`/reset-password.html?token=...`)**
   - Front-end calls `GET /api/verify-reset-token?token=...`.
   - Backend:
     - Verifies that the token exists and belongs to a user.
     - Checks that `reset_expires_at` is still in the future.
     - If invalid/expired → returns an error message that the UI displays.
     - If valid → UI shows **Reset Password** form.

3. **Submit New Password**
   - Front-end sends `POST /api/reset-password` with `{ token, password }`.
   - Backend:
     - Validates token & expiry again.
     - Updates the user password in DB.
     - Clears `reset_token` and `reset_expires_at` so the link can&apos;t be reused.
     - Returns success message that is shown to the user.

### Security / Behaviour Notes

- **Token expiry**: Configured in `server.js` via `RESET_TOKEN_TTL_MS` (default is 1 hour).
- When the link is expired and the user attempts to reset:
  - The API responds with a clear error message.
  - The UI shows an alert instructing the user to request a new link.
- For a production-ready version you should:
  - Hash passwords (e.g. `bcrypt`).
  - Use HTTPS.
  - Avoid leaking account existence through error messages if desired.

