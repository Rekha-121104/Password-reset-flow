const nodemailer = require('nodemailer');

/**
 * Create a reusable transporter using environment variables.
 * If SMTP credentials are not provided, this will log the reset link
 * to the console instead of sending a real email.
 */
function createTransporter() {
  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, SMTP_SECURE } = process.env;

  if (!SMTP_HOST || !SMTP_PORT || !SMTP_USER || !SMTP_PASS) {
    console.warn(
      'SMTP configuration not fully provided. Password reset links will be logged to the console instead of being sent via email.'
    );
    return null;
  }

  return nodemailer.createTransport({
    host: SMTP_HOST,
    port: Number(SMTP_PORT),
    secure: SMTP_SECURE === 'true',
    auth: {
      user: SMTP_USER,
      pass: SMTP_PASS
    }
  });
}

/**
 * Send a password reset email containing the reset link.
 * @param {string} toEmail - Recipient email
 * @param {string} resetLink - Full URL to the reset-password page with token
 * @param {Date} expiresAt - Expiry time of the link
 */
async function sendPasswordResetEmail(toEmail, resetLink, expiresAt) {
  const transporter = createTransporter();

  const subject = 'Password Reset Request';
  const text = [
    'You recently requested to reset your password.',
    '',
    `Please click the link below to reset it (valid until ${expiresAt.toLocaleString()}):`,
    resetLink,
    '',
    'If you did not request this, you can safely ignore this email.'
  ].join('\n');

  const html = `
    <p>You recently requested to reset your password.</p>
    <p>
      Please click the button below to create a new password.
      This link is valid until <strong>${expiresAt.toLocaleString()}</strong>.
    </p>
    <p style="margin: 24px 0;">
      <a href="${resetLink}" style="
          display: inline-block;
          padding: 10px 20px;
          color: #ffffff;
          background-color: #0d6efd;
          text-decoration: none;
          border-radius: 4px;
          font-weight: 600;
        ">
        Reset Password
      </a>
    </p>
    <p>If the button does not work, copy and paste this URL into your browser:</p>
    <p><a href="${resetLink}">${resetLink}</a></p>
    <p>If you did not request this, you can safely ignore this email.</p>
  `;

  if (!transporter) {
    console.log('--- Password Reset Email (Simulated) ---');
    console.log('To:', toEmail);
    console.log('Subject:', subject);
    console.log('Text:\n', text);
    console.log('HTML:\n', html);
    console.log('----------------------------------------');
    return;
  }

  await transporter.sendMail({
    from: process.env.SMTP_FROM || process.env.SMTP_USER,
    to: toEmail,
    subject,
    text,
    html
  });
}

module.exports = {
  sendPasswordResetEmail
};

