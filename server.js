const path = require('path');
const express = require('express');
const bodyParser = require('body-parser');
const cors = require('cors');
const dotenv = require('dotenv');

dotenv.config();

const { initDb, findUserByEmail, findUserByResetToken, updateUserResetToken, updateUserPassword } = require('./src/db');
const { sendPasswordResetEmail } = require('./src/email');

const app = express();
const PORT = process.env.PORT || 4000;

// How long a reset link is valid (in milliseconds)
const RESET_TOKEN_TTL_MS = 60 * 60 * 1000; // 1 hour

// Middleware
app.use(cors());
app.use(bodyParser.json());
app.use(express.static(path.join(__dirname, 'public')));

// Initialize DB on startup
// For MongoDB this is async; we don't await here to keep startup simple.
// The handlers will throw if DB is not ready yet.
initDb();

/**
 * Endpoint: POST /api/forgot-password
 * Body: { email }
 *
 * - Checks if user exists
 * - Generates a random token and expiry
 * - Stores token + expiry in DB
 * - Sends an email with a reset link containing the token
 */
app.post('/api/forgot-password', async (req, res) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({ success: false, message: 'Email is required.' });
    }

    const user = await findUserByEmail(email);
    if (!user) {
      // Task requirement: send error if user does not exist
      return res.status(404).json({ success: false, message: 'No user found with this email address.' });
    }

    // Generate random token and expiry
    const token = generateRandomToken();
    const expiresAt = Date.now() + RESET_TOKEN_TTL_MS;

    await updateUserResetToken(user._id, token, expiresAt);

    const resetLink = `${getAppBaseUrl(req)}/reset-password.html?token=${encodeURIComponent(token)}`;
    await sendPasswordResetEmail(user.email, resetLink, new Date(expiresAt));

    return res.json({
      success: true,
      message: 'Password reset email sent. Please check your inbox.'
    });
  } catch (err) {
    console.error('Error in /api/forgot-password', err);
    return res.status(500).json({ success: false, message: 'Internal server error.' });
  }
});

/**
 * Endpoint: GET /api/verify-reset-token?token=...
 *
 * - Validates that the token exists and is not expired
 */
app.get('/api/verify-reset-token', async (req, res) => {
  try {
    const { token } = req.query;

    if (!token) {
      return res.status(400).json({ success: false, message: 'Token is required.' });
    }

    const user = await findUserByResetToken(token);
    if (!user) {
      return res.status(400).json({ success: false, message: 'Invalid reset link.' });
    }

    if (!user.resetExpiresAt || user.resetExpiresAt < Date.now()) {
      return res.status(400).json({
        success: false,
        message: 'This password reset link has expired. Please request a new one.'
      });
    }

    return res.json({ success: true, message: 'Token is valid.' });
  } catch (err) {
    console.error('Error in /api/verify-reset-token', err);
    return res.status(500).json({ success: false, message: 'Internal server error.' });
  }
});

/**
 * Endpoint: POST /api/reset-password
 * Body: { token, password }
 *
 * - Validates token and expiry
 * - Updates user password
 * - Clears reset token and expiry
 */
app.post('/api/reset-password', async (req, res) => {
  try {
    const { token, password } = req.body;

    if (!token || !password) {
      return res.status(400).json({ success: false, message: 'Token and new password are required.' });
    }

    const user = await findUserByResetToken(token);
    if (!user) {
      return res.status(400).json({ success: false, message: 'Invalid reset link.' });
    }

    if (!user.resetExpiresAt || user.resetExpiresAt < Date.now()) {
      return res.status(400).json({
        success: false,
        message: 'This password reset link has expired. Please request a new one.'
      });
    }

    await updateUserPassword(user._id, password);

    return res.json({ success: true, message: 'Password has been updated successfully.' });
  } catch (err) {
    console.error('Error in /api/reset-password', err);
    return res.status(500).json({ success: false, message: 'Internal server error.' });
  }
});

// Fallback: serve main page
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, () => {
  console.log(`Server listening on http://localhost:${PORT}`);
});

/**
 * Utility: Generate a secure random token
 */
function generateRandomToken() {
  return require('crypto').randomBytes(32).toString('hex');
}

/**
 * Utility: Determine the base URL for links in emails.
 * Uses X-Forwarded-Proto/Host when behind a proxy, otherwise falls back to localhost.
 */
function getAppBaseUrl(req) {
  const forwardedProto = req.headers['x-forwarded-proto'];
  const forwardedHost = req.headers['x-forwarded-host'];

  if (forwardedProto && forwardedHost) {
    return `${forwardedProto}://${forwardedHost}`;
  }

  const host = req.headers.host || `localhost:${PORT}`;
  const protocol = process.env.APP_PROTOCOL || 'http';
  return `${protocol}://${host}`;
}

