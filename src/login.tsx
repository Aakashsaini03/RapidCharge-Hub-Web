import { useRef, useState, type FormEvent } from 'react';
import './login.css';
import { useNavigate, Link } from 'react-router-dom';

const API_URL = import.meta?.env?.VITE_API_URL || 'http://localhost:3000';

export const ROLES = {
  DRIVER: 'DRIVER',
  OWNER: 'OWNER',
  ADMIN: 'ADMIN',
};

interface AuthData {
  accessToken?: string;
  refreshToken?: string;
  user?: { role?: string };
}

function Login() {
  const navigate = useNavigate();

  // Primary Login State
  const [role, setRole] = useState(ROLES.DRIVER);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // MFA Challenge State
  const [mfaRequired, setMfaRequired] = useState(false);
  const [mfaSetupRequired, setMfaSetupRequired] = useState(false);
  const [mfaSessionToken, setMfaSessionToken] = useState('');
  const [qrCodeDataUrl, setQrCodeDataUrl] = useState('');
  const [manualSecret, setManualSecret] = useState('');
  const [mfaCode, setMfaCode] = useState('');

  // UI Feedback State
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Forgot Password State
  const [otpDigits, setOtpDigits] = useState<string[]>(['', '', '', '', '', '']);
  const [resetSessionToken, setResetSessionToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showResetPassword, setShowResetPassword] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);
  const otpRefs = useRef<Array<HTMLInputElement | null>>([]);

  // -------------------------------------------------------------
  // STEP 1: Role, Email & Password Submission
  // -------------------------------------------------------------
  const handleLoginSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const response = await fetch(`${API_URL}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          role,
          email: email.trim(),
          password,
        }),
      });

      const result = await response.json().catch(() => ({}));

      if (result?.resp && result.resp.statusCode >= 400) {
        throw new Error(result.resp.message || 'Invalid email or password.');
      }

      if (!response.ok || (result?.statusCode && result.statusCode >= 400)) {
        const msg = Array.isArray(result?.message)
          ? result.message.join(', ')
          : result?.message || 'Login failed. Please try again.';
        throw new Error(msg);
      }

      const payload = result?.data ?? result;

      // Branch A: MFA Challenge or First-Time QR Setup
      if (payload?.mfaRequired) {
        const sessionToken = payload.mfaSessionToken;
        if (!sessionToken) {
          throw new Error('Server did not return an MFA session token.');
        }

        if (payload.mfaSetupRequired) {
          await fetchMfaQrCode(sessionToken);
          setMfaSetupRequired(true);
        } else {
          setMfaSetupRequired(false);
        }

        setMfaSessionToken(sessionToken);
        setMfaRequired(true);
        return;
      }

      // Branch B: Direct Login (if MFA is bypassed)
      completeAuthentication(payload);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to connect to the server.');
    } finally {
      setLoading(false);
    }
  };

  // -------------------------------------------------------------
  // STEP 2A: Fetch QR Code for First-Time 2FA Enrollment
  // -------------------------------------------------------------
  const fetchMfaQrCode = async (sessionToken: string) => {
    const response = await fetch(`${API_URL}/auth/mfa/generate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mfaSessionToken: sessionToken }),
    });

    const result = await response.json().catch(() => ({}));

    if (!response.ok || (result?.statusCode && result.statusCode >= 400)) {
      const msg = Array.isArray(result?.message)
        ? result.message.join(', ')
        : result?.message || 'Failed to generate 2FA QR code.';
      throw new Error(msg);
    }

    const qrPayload = result?.data ?? result;
    setQrCodeDataUrl(qrPayload?.qrCodeDataUrl || '');
    setManualSecret(qrPayload?.secret || '');
  };

  // -------------------------------------------------------------
  // STEP 2B: 6-Digit TOTP Verification
  // -------------------------------------------------------------
  const handleMfaSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError('');

    if (!/^\d{6}$/.test(mfaCode.trim())) {
      setError('Please enter a valid 6-digit authenticator code.');
      return;
    }

    setLoading(true);
    const endpoint = mfaSetupRequired ? '/auth/mfa/enable' : '/auth/mfa/verify-login';

    try {
      const response = await fetch(`${API_URL}${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mfaSessionToken,
          code: mfaCode.trim(),
        }),
      });

      const result = await response.json().catch(() => ({}));

      if (!response.ok || (result?.statusCode && result.statusCode >= 400)) {
        const msg = Array.isArray(result?.message)
          ? result.message.join(', ')
          : result?.message || 'Invalid or expired MFA code.';
        throw new Error(msg);
      }

      const authPayload = result?.data ?? result;
      completeAuthentication(authPayload);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'MFA verification failed.');
    } finally {
      setLoading(false);
    }
  };

  // -------------------------------------------------------------
  // HELPER: Store Session & Redirect by Role
  // -------------------------------------------------------------
  const completeAuthentication = (authData: AuthData) => {
    if (!authData?.accessToken) {
      setError('Authentication response missing access token.');
      return;
    }

    localStorage.setItem('accessToken', authData.accessToken);
    if (authData.refreshToken) {
      localStorage.setItem('refreshToken', authData.refreshToken);
    }
    if (authData.user) {
      localStorage.setItem('user', JSON.stringify(authData.user));
    }

    const userRole = authData.user?.role || role;
    if (userRole === ROLES.ADMIN) {
      navigate('/admin/dashboard');
    } else if (userRole === ROLES.OWNER) {
      navigate('/owner/stations');
    } else {
      navigate('/dashboard');
    }
  };

  const resetToCredentials = () => {
    setMfaRequired(false);
    setMfaSetupRequired(false);
    setMfaSessionToken('');
    setQrCodeDataUrl('');
    setManualSecret('');
    setMfaCode('');
    setError('');
  };

  return (
    <div className="page">
      <div className="card">
        <div className="header">
          <div className="logoBadge">⚡ RapidCharge Hub</div>
          <h2 className="title">
            {mfaRequired ? 'Two-Factor Verification' : 'Welcome Back'}
          </h2>
          <p className="subtitle">
            {mfaRequired
              ? mfaSetupRequired
                ? `Scan the QR code below with your authenticator app for ${email}`
                : `Enter the 6-digit code from your authenticator app for ${email}`
              : 'Sign in to manage EV charging sessions and stations'}
          </p>
        </div>

        {error && (
          <div role="alert" className="errorBox">
            {error}
          </div>
        )}

        {!mfaRequired ? (
          <form onSubmit={handleLoginSubmit} className="form">
            <div className="fieldGroup">
              <label htmlFor="role" className="label">
                Role
              </label>
              <select
                id="role"
                value={role}
                onChange={(e) => setRole(e.target.value)}
                className="input selectInput"
                disabled={loading}
              >
                <option value={ROLES.DRIVER}>EV Driver</option>
                <option value={ROLES.OWNER}>Station Owner</option>
                <option value={ROLES.ADMIN}>Admin</option>
              </select>
            </div>

            <div className="fieldGroup">
              <label htmlFor="email" className="label">
                Email Address
              </label>
              <input
                id="email"
                type="email"
                required
                autoComplete="email"
                placeholder="driver@rapidcharge.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="input"
                disabled={loading}
              />
            </div>

            <div className="fieldGroup">
              <div className="labelRow">
                <label htmlFor="password" className="label">
                  Password
                </label>
                <Link to="/forgot-password" className="link">
                  Forgot password?
                </Link>
              </div>
              <div className="passwordWrapper">
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoComplete="current-password"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="input"
                  style={{ paddingRight: '4.5rem' }}
                  disabled={loading}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="toggleBtn"
                >
                  {showPassword ? 'Hide' : 'Show'}
                </button>
              </div>
            </div>

            <button type="submit" disabled={loading} className="submitBtn">
              {loading ? 'Signing in...' : 'Sign In'}
            </button>

            <p className="footerText">
              Don&apos;t have an account?{' '}
              <Link to="/signup" className="link">
                Create one
              </Link>
            </p>
          </form>
        ) : (
          <form onSubmit={handleMfaSubmit} className="form">
            {mfaSetupRequired && qrCodeDataUrl && (
              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: '0.75rem',
                  marginBottom: '1rem',
                  padding: '1rem',
                  backgroundColor: '#0f172a',
                  borderRadius: '10px',
                  border: '1px solid #334155',
                }}
              >
                <img
                  src={qrCodeDataUrl}
                  alt="Scan 2FA QR Code"
                  style={{
                    width: '180px',
                    height: '180px',
                    borderRadius: '8px',
                    backgroundColor: '#ffffff',
                    padding: '6px',
                  }}
                />
                {manualSecret && (
                  <p
                    style={{
                      margin: 0,
                      fontSize: '0.78rem',
                      color: '#94a3b8',
                      textAlign: 'center',
                      wordBreak: 'break-all',
                    }}
                  >
                    Manual setup key:{' '}
                    <strong style={{ color: '#34d399', letterSpacing: '0.08em' }}>
                      {manualSecret}
                    </strong>
                  </p>
                )}
              </div>
            )}

            <div className="fieldGroup">
              <label htmlFor="mfaCode" className="label">
                6-Digit Authenticator Code
              </label>
              <input
                id="mfaCode"
                type="text"
                inputMode="numeric"
                pattern="\d{6}"
                maxLength={6}
                required
                autoFocus
                placeholder="000000"
                value={mfaCode}
                onChange={(e) => setMfaCode(e.target.value.replace(/\D/g, ''))}
                className="input"
                style={{
                  textAlign: 'center',
                  letterSpacing: '0.4em',
                  fontSize: '1.25rem',
                  fontWeight: 600,
                }}
                disabled={loading}
              />
            </div>

            <button type="submit" disabled={loading} className="submitBtn">
              {loading
                ? 'Verifying...'
                : mfaSetupRequired
                ? 'Activate 2FA & Sign In'
                : 'Verify & Continue'}
            </button>

            <button
              type="button"
              onClick={resetToCredentials}
              disabled={loading}
              className="secondaryBtn"
            >
              ← Back to Login
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

export default Login;