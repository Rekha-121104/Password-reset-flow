const { useState, useEffect } = React;

/**
 * Helper: parse query parameters from the current URL.
 */
function useQuery() {
  const [query] = useState(() => new URLSearchParams(window.location.search));
  return query;
}

/**
 * Shared Alert component
 */
function FeedbackAlert({ type = 'info', message, icon }) {
  if (!message) return null;
  const iconClass =
    icon ||
    (type === 'success'
      ? 'bi-check-circle-fill'
      : type === 'danger'
      ? 'bi-exclamation-triangle-fill'
      : 'bi-info-circle-fill');

  return (
    <div className={`alert alert-${type} d-flex align-items-center`} role="alert">
      <i className={`bi ${iconClass} me-2`}></i>
      <div>{message}</div>
    </div>
  );
}

/**
 * Forget Password page: user enters email to request reset link.
 */
function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState({ type: '', message: '' });

  async function handleSubmit(e) {
    e.preventDefault();
    setFeedback({ type: '', message: '' });

    if (!email) {
      setFeedback({ type: 'danger', message: 'Please enter your email address.' });
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email })
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        setFeedback({
          type: 'danger',
          message: data.message || 'Unable to send password reset email.'
        });
      } else {
        setFeedback({
          type: 'success',
          message: 'If this email exists, a reset link has been sent to your inbox.'
        });
      }
    } catch (err) {
      console.error(err);
      setFeedback({
        type: 'danger',
        message: 'An unexpected error occurred. Please try again in a moment.'
      });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="container py-5">
      <div className="row justify-content-center">
        <div className="col-12 col-md-10 col-lg-8">
          <div className="card auth-card overflow-hidden">
            <div className="row g-0">
              <div className="col-md-5 auth-illustration d-flex flex-column justify-content-between p-4">
                <div>
                  <span className="badge bg-light text-dark brand-badge mb-3">
                    <i className="bi bi-shield-lock-fill me-1"></i>
                    Secure Auth
                  </span>
                  <h2 className="fw-semibold mb-3">Forgot your password?</h2>
                  <p className="mb-4 text-light">
                    No worries. Enter your registered email address and we&apos;ll send you a secure
                    link to reset your password.
                  </p>
                </div>
                <div className="small text-light-50">
                  <i className="bi bi-check-circle me-1"></i>
                  Encrypted &amp; time-bound reset links
                </div>
              </div>
              <div className="col-md-7 bg-white d-flex align-items-center">
                <div className="p-4 p-md-5 w-100">
                  <h5 className="fw-semibold mb-3">Reset your password</h5>
                  <p className="text-muted small mb-4">
                    We&apos;ll send a password reset link to your email address if it&apos;s
                    associated with an account.
                  </p>

                  <FeedbackAlert type={feedback.type} message={feedback.message} />

                  <form onSubmit={handleSubmit} noValidate>
                    <div className="mb-3">
                      <label htmlFor="email" className="form-label">
                        Email address
                      </label>
                      <div className="input-group">
                        <span className="input-group-text">
                          <i className="bi bi-envelope"></i>
                        </span>
                        <input
                          type="email"
                          className="form-control"
                          id="email"
                          placeholder="you@example.com"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          required
                        />
                      </div>
                    </div>

                    <button
                      type="submit"
                      className="btn btn-primary w-100 d-flex align-items-center justify-content-center"
                      disabled={submitting}
                    >
                      {submitting ? (
                        <>
                          <span
                            className="spinner-border spinner-border-sm me-2"
                            role="status"
                            aria-hidden="true"
                          ></span>
                          Sending link...
                        </>
                      ) : (
                        <>
                          <i className="bi bi-send-fill me-2"></i>
                          Send reset link
                        </>
                      )}
                    </button>
                  </form>

                  <p className="mt-4 mb-0 text-muted small">
                    Remembered your password? <a href="#">Back to sign in</a>
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * Reset Password page: verifies token, then lets user set a new password.
 */
function ResetPasswordPage() {
  const query = useQuery();
  const token = query.get('token');

  const [isVerifying, setIsVerifying] = useState(true);
  const [isValidToken, setIsValidToken] = useState(false);
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState({ type: '', message: '' });

  useEffect(() => {
    async function verifyToken() {
      if (!token) {
        setFeedback({
          type: 'danger',
          message: 'Invalid password reset link. Missing token.'
        });
        setIsVerifying(false);
        setIsValidToken(false);
        return;
      }

      try {
        const res = await fetch(`/api/verify-reset-token?token=${encodeURIComponent(token)}`);
        const data = await res.json();
        if (!res.ok || !data.success) {
          setFeedback({
            type: 'danger',
            message: data.message || 'This password reset link is not valid.'
          });
          setIsValidToken(false);
        } else {
          setIsValidToken(true);
        }
      } catch (err) {
        console.error(err);
        setFeedback({
          type: 'danger',
          message: 'Unable to verify reset link. Please try again later.'
        });
        setIsValidToken(false);
      } finally {
        setIsVerifying(false);
      }
    }

    verifyToken();
  }, [token]);

  async function handleSubmit(e) {
    e.preventDefault();
    setFeedback({ type: '', message: '' });

    if (!password || !confirmPassword) {
      setFeedback({ type: 'danger', message: 'Please fill in all password fields.' });
      return;
    }

    if (password !== confirmPassword) {
      setFeedback({ type: 'danger', message: 'Passwords do not match.' });
      return;
    }

    if (password.length < 8) {
      setFeedback({
        type: 'danger',
        message: 'Password should be at least 8 characters long.'
      });
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, password })
      });
      const data = await res.json();

      if (!res.ok || !data.success) {
        setFeedback({
          type: 'danger',
          message:
            data.message ||
            'Could not reset your password. The link may have expired. Please request a new one.'
        });
      } else {
        setFeedback({
          type: 'success',
          message: 'Your password has been updated successfully. You can now sign in.'
        });
        setPassword('');
        setConfirmPassword('');
      }
    } catch (err) {
      console.error(err);
      setFeedback({
        type: 'danger',
        message: 'Unexpected error while resetting password. Please try again.'
      });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="container py-5">
      <div className="row justify-content-center">
        <div className="col-12 col-md-10 col-lg-8">
          <div className="card auth-card overflow-hidden">
            <div className="row g-0">
              <div className="col-md-5 auth-illustration d-flex flex-column justify-content-between p-4">
                <div>
                  <span className="badge bg-light text-dark brand-badge mb-3">
                    <i className="bi bi-shield-check me-1"></i>
                    Secure Reset
                  </span>
                  <h2 className="fw-semibold mb-3">Create a new password</h2>
                  <p className="mb-4 text-light">
                    Choose a strong, unique password to keep your account protected.
                  </p>
                </div>
                <div className="small text-light-50">
                  <i className="bi bi-clock-history me-1"></i>
                  This reset link is time-bound for your security.
                </div>
              </div>
              <div className="col-md-7 bg-white d-flex align-items-center">
                <div className="p-4 p-md-5 w-100">
                  <h5 className="fw-semibold mb-3">Set your new password</h5>

                  {isVerifying && (
                    <div className="d-flex align-items-center mb-3">
                      <span
                        className="spinner-border spinner-border-sm me-2"
                        role="status"
                        aria-hidden="true"
                      ></span>
                      <span className="text-muted small">Verifying your reset link...</span>
                    </div>
                  )}

                  <FeedbackAlert type={feedback.type} message={feedback.message} />

                  {!isVerifying && isValidToken && (
                    <form onSubmit={handleSubmit} noValidate>
                      <div className="mb-3">
                        <label htmlFor="password" className="form-label">
                          New password
                        </label>
                        <div className="input-group">
                          <span className="input-group-text">
                            <i className="bi bi-lock-fill"></i>
                          </span>
                          <input
                            type="password"
                            className="form-control"
                            id="password"
                            placeholder="Enter a strong password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            required
                          />
                        </div>
                        <div className="form-text small">
                          Use at least 8 characters, including numbers and symbols.
                        </div>
                      </div>

                      <div className="mb-4">
                        <label htmlFor="confirmPassword" className="form-label">
                          Confirm new password
                        </label>
                        <div className="input-group">
                          <span className="input-group-text">
                            <i className="bi bi-lock"></i>
                          </span>
                          <input
                            type="password"
                            className="form-control"
                            id="confirmPassword"
                            placeholder="Re-enter your new password"
                            value={confirmPassword}
                            onChange={(e) => setConfirmPassword(e.target.value)}
                            required
                          />
                        </div>
                      </div>

                      <button
                        type="submit"
                        className="btn btn-primary w-100 d-flex align-items-center justify-content-center"
                        disabled={submitting}
                      >
                        {submitting ? (
                          <>
                            <span
                              className="spinner-border spinner-border-sm me-2"
                              role="status"
                              aria-hidden="true"
                            ></span>
                            Updating...
                          </>
                        ) : (
                          <>
                            <i className="bi bi-arrow-repeat me-2"></i>
                            Update password
                          </>
                        )}
                      </button>
                    </form>
                  )}

                  {!isVerifying && !isValidToken && (
                    <p className="text-muted small mb-0">
                      If your link has expired, please request a new reset link from the{' '}
                      <a href="/">forgot password</a> page.
                    </p>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * Root App component: chooses which page to render based on current path.
 */
function App() {
  const [path] = useState(() => window.location.pathname);

  if (path.includes('reset-password')) {
    return <ResetPasswordPage />;
  }

  return <ForgotPasswordPage />;
}

const rootEl = document.getElementById('root');
const root = ReactDOM.createRoot(rootEl);
root.render(<App />);

