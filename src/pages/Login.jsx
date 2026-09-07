import { useState, useEffect, useRef } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth.jsx';

export default function Login() {
  const [step, setStep] = useState('login'); // login | otp | reset
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [otpToken, setOtpToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [syncCountdown, setSyncCountdown] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [idps, setIdps] = useState([]);
  const [passkeyLoading, setPasskeyLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const countdownRef = useRef(null);
  const otpRef = useRef(null);

  useEffect(() => () => clearInterval(countdownRef.current), []);
  useEffect(() => { if (step === 'otp') setTimeout(() => otpRef.current?.focus(), 60); }, [step]);

  // Handle OIDC exchange code redirect
  useEffect(() => {
    const exchange = searchParams.get('exchange');
    const idpError = searchParams.get('idp_error');
    if (idpError) { setError(decodeURIComponent(idpError)); return; }
    if (!exchange) return;
    fetch('/api/auth/exchange', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code: exchange }),
    }).then(r => r.json()).then(data => {
      if (data.token) { login(data.token, data.user); navigate('/mail'); }
      else setError(data.error || 'SSO failed');
    }).catch(() => setError('SSO exchange failed'));
  }, []);

  // Load enabled IDPs
  useEffect(() => {
    fetch('/api/auth/idp').then(r => r.ok ? r.json() : []).then(setIdps).catch(() => {});
  }, []);

  // ── WebAuthn helpers ──────────────────────────────────────────────────────
  function b64ToBuffer(b64url) {
    const b64 = b64url.replace(/-/g, '+').replace(/_/g, '/');
    const pad = b64.padEnd(b64.length + (4 - b64.length % 4) % 4, '=');
    return Uint8Array.from(atob(pad), c => c.charCodeAt(0)).buffer;
  }
  function bufferToB64(buf) {
    const bytes = new Uint8Array(buf);
    let s = '';
    for (const b of bytes) s += String.fromCharCode(b);
    return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '');
  }

  async function handlePasskeyLogin() {
    if (!window.PublicKeyCredential) return setError('Your browser does not support passkeys.');
    setError(''); setPasskeyLoading(true);
    try {
      const optRes = await fetch(`/api/auth/webauthn/login/options${email ? '?email=' + encodeURIComponent(email) : ''}`);
      const opts = await optRes.json();
      if (!optRes.ok) throw new Error(opts.error || 'Failed to get options');

      // Convert base64url challenge and credential IDs to ArrayBuffers
      opts.challenge = b64ToBuffer(opts.challenge);
      if (opts.allowCredentials) {
        opts.allowCredentials = opts.allowCredentials.map(c => ({ ...c, id: b64ToBuffer(c.id) }));
      }

      const assertion = await navigator.credentials.get({ publicKey: opts });

      const credential = {
        id: assertion.id,
        rawId: bufferToB64(assertion.rawId),
        type: assertion.type,
        response: {
          authenticatorData: bufferToB64(assertion.response.authenticatorData),
          clientDataJSON:     bufferToB64(assertion.response.clientDataJSON),
          signature:          bufferToB64(assertion.response.signature),
          userHandle:         assertion.response.userHandle ? bufferToB64(assertion.response.userHandle) : null,
        },
        clientExtensionResults: assertion.getClientExtensionResults?.() || {},
      };

      const verRes = await fetch('/api/auth/webauthn/login/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ credential, email }),
      });
      const data = await verRes.json();
      if (!verRes.ok) throw new Error(data.error || 'Passkey verification failed');

      login(data.token, data.user);
      navigate('/mail');
    } catch (e) {
      if (e.name === 'NotAllowedError') setError('Passkey cancelled.');
      else setError(e.message);
    } finally { setPasskeyLoading(false); }
  }

  async function handleLogin(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Sign in failed');

      if (data.otp_required) {
        setOtpToken(data.otp_token);
        setStep('otp');
        return;
      }
      if (data.must_reset) {
        setStep('reset');
        return;
      }
      localStorage.setItem('fdm_pass', password);
      login(data.token, data.user);
      navigate('/mail');
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleOtp(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await fetch('/api/auth/otp/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ otp_token: otpToken, otp_code: otpCode }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Invalid code');
      localStorage.setItem('fdm_pass', password);
      login(data.token, data.user);
      navigate('/mail');
    } catch (e) {
      setError(e.message);
      setOtpCode('');
    } finally {
      setLoading(false);
    }
  }

  async function handleReset(e) {
    e.preventDefault();
    setError('');
    if (newPassword !== confirmPassword) return setError('Passwords do not match');
    if (newPassword.length < 12) return setError('Minimum 12 characters');
    setLoading(true);
    try {
      const res = await fetch('/api/auth/change-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, current_password: password, new_password: newPassword }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Reset failed');
      localStorage.setItem('fdm_pass', newPassword);
      login(data.token, data.user);
      const delay = data.sync_delay_seconds || 25;
      setSyncCountdown(delay);
      await new Promise(resolve => {
        let remaining = delay;
        countdownRef.current = setInterval(() => {
          remaining -= 1;
          setSyncCountdown(remaining);
          if (remaining <= 0) { clearInterval(countdownRef.current); resolve(); }
        }, 1000);
      });
      navigate('/mail');
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={S.page}>
      <div style={S.left}>
        <div style={S.leftInner}>
          <BrandMark />
          <h2 style={S.tagline}>Your mail, your infrastructure.</h2>
          <p style={S.taglineSub}>End-to-end private email with active-active redundancy across nodes.</p>
        </div>
      </div>

      <div style={S.right}>
        <div style={S.card} className="fade-in">
          <div style={S.logoRow}>
            <LogoMark />
            <span style={S.logoName}>FaraDayMail</span>
          </div>

          {step === 'login' && (
            <>
              <h1 style={S.heading}>Welcome back</h1>
              <form onSubmit={handleLogin} style={S.form}>
                <Field label="Email">
                  <input style={S.input} type="email" value={email}
                    onChange={e => setEmail(e.target.value)} placeholder="you@domain.com" required autoFocus />
                </Field>
                <Field label="Password">
                  <input style={S.input} type="password" value={password}
                    onChange={e => setPassword(e.target.value)} placeholder="••••••••••••" required />
                </Field>
                {error && <Err msg={error} />}
                <button style={S.btn} type="submit" disabled={loading}>
                  {loading ? <><Spinner /> Signing in…</> : 'Sign in'}
                </button>
              </form>
              <button
                type="button"
                style={{ ...S.idpBtn, width: '100%', justifyContent: 'center', marginTop: 8, gap: 8 }}
                onClick={handlePasskeyLogin}
                disabled={passkeyLoading}
              >
                {passkeyLoading ? <Spinner /> : <PasskeyIcon />}
                <span>{passkeyLoading ? 'Waiting for passkey…' : 'Sign in with passkey'}</span>
              </button>
              {idps.length > 0 && (
                <div style={S.idpSection}>
                  <div style={S.idpDivider}>
                  <div style={{ flex: 1, height: 1, background: 'var(--border)' }} />
                  <span>or continue with</span>
                  <div style={{ flex: 1, height: 1, background: 'var(--border)' }} />
                </div>
                  <div style={S.idpButtons}>
                    {idps.map(idp => (
                      <a key={idp.id} href={`/api/auth/idp/${idp.id}/init`} style={S.idpBtn}>
                        <IdpIcon type={idp.provider_type} icon={idp.icon} />
                        <span>{idp.name}</span>
                      </a>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}

          {step === 'otp' && (
            <>
              <h1 style={S.heading}>Two-factor check</h1>
              <p style={S.stepSub}>Open your authenticator app and enter the 6-digit code.</p>
              <form onSubmit={handleOtp} style={S.form}>
                <Field label="Authenticator code">
                  <input
                    ref={otpRef}
                    style={{ ...S.input, ...S.otpInput }}
                    type="text"
                    inputMode="numeric"
                    pattern="\d{6}"
                    maxLength={6}
                    value={otpCode}
                    onChange={e => setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    placeholder="000000"
                    required
                    autoComplete="one-time-code"
                  />
                </Field>
                {error && <Err msg={error} />}
                <button style={S.btn} type="submit" disabled={loading || otpCode.length !== 6}>
                  {loading ? <><Spinner /> Verifying…</> : 'Verify'}
                </button>
                <button type="button" style={S.linkBtn} onClick={() => { setStep('login'); setError(''); setOtpCode(''); }}>
                  ← Back to sign in
                </button>
              </form>
            </>
          )}

          {step === 'reset' && (
            <>
              <h1 style={S.heading}>Set a new password</h1>
              <p style={S.stepSub}>Your account requires a password update before signing in.</p>
              <form onSubmit={handleReset} style={S.form}>
                <Field label="New password">
                  <input style={S.input} type="password" value={newPassword}
                    onChange={e => setNewPassword(e.target.value)} placeholder="12+ characters" required autoFocus />
                </Field>
                <Field label="Confirm password">
                  <input style={S.input} type="password" value={confirmPassword}
                    onChange={e => setConfirmPassword(e.target.value)} placeholder="Repeat password" required />
                </Field>
                {error && <Err msg={error} />}
                {syncCountdown !== null && (
                  <div style={S.syncBar}>
                    <SyncIcon />
                    Syncing to all servers — signing in in {syncCountdown}s
                  </div>
                )}
                <button style={S.btn} type="submit" disabled={loading || syncCountdown !== null}>
                  {loading ? <><Spinner /> Updating…</> : 'Update password'}
                </button>
              </form>
            </>
          )}

          <p style={S.footer}>FaraDayMail · private mail infrastructure</p>
        </div>
      </div>
    </div>
  );
}

function Field({ label, children }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
      <label style={S.label}>{label}</label>
      {children}
    </div>
  );
}

function Err({ msg }) {
  return (
    <div style={S.err}>
      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ flexShrink: 0, marginTop: 1 }}>
        <circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/>
      </svg>
      {msg}
    </div>
  );
}

function Spinner() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="spin" style={{ flexShrink: 0 }}>
      <path d="M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0z" strokeOpacity="0.25"/>
      <path d="M21 12a9 9 0 0 0-9-9"/>
    </svg>
  );
}

function SyncIcon() {
  return <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ flexShrink: 0 }}><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>;
}

function LogoMark() {
  return (
    <svg width="26" height="26" viewBox="0 0 32 32" fill="none">
      <rect width="32" height="32" rx="8" fill="#0F7AE5"/>
      <rect x="6" y="9" width="20" height="14" rx="2.5" stroke="rgba(255,255,255,0.45)" strokeWidth="1.5" fill="none"/>
      <path d="M6 12l10 7 10-7" stroke="#fff" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
  );
}

function PasskeyIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="8" cy="8" r="4"/>
      <path d="M14 8h6M17 5v6M20 12v4a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-1"/>
    </svg>
  );
}

function IdpIcon({ type, icon }) {
  const t = icon || type;
  if (t === 'google') return (
    <svg width="16" height="16" viewBox="0 0 24 24">
      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
      <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
      <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
    </svg>
  );
  if (t === 'microsoft') return (
    <svg width="16" height="16" viewBox="0 0 24 24">
      <path fill="#F25022" d="M1 1h10v10H1z"/>
      <path fill="#7FBA00" d="M13 1h10v10H13z"/>
      <path fill="#00A4EF" d="M1 13h10v10H1z"/>
      <path fill="#FFB900" d="M13 13h10v10H13z"/>
    </svg>
  );
  if (t === 'github') return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
      <path d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.531 1.032 1.531 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0 1 12 6.844a9.59 9.59 0 0 1 2.504.337c1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.02 10.02 0 0 0 22 12.017C22 6.484 17.522 2 12 2z"/>
    </svg>
  );
  if (t === 'apple') return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
      <path d="M17.05 20.28c-.98.95-2.05.8-3.08.35-1.09-.46-2.09-.48-3.24 0-1.44.62-2.2.44-3.06-.35C2.79 15.25 3.51 7.7 9.05 7.31c1.35.07 2.29.74 3.08.8 1.18-.24 2.31-.93 3.57-.84 1.51.12 2.65.72 3.4 1.8-3.12 1.87-2.38 5.98.48 7.13-.57 1.39-1.32 2.76-2.54 4.08zM13 3.5c.73-2.35 2.67-3.24 4.13-3.38.18 1.79-.53 3.6-2.35 4.84-.35-.87-1.03-1.97-1.78-1.46z"/>
    </svg>
  );
  if (t === 'ldap') return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M3 5v6a9 3 0 0 0 18 0V5"/><path d="M3 11v6a9 3 0 0 0 18 0v-6"/>
    </svg>
  );
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <circle cx="12" cy="8" r="4"/><path d="M20 21a8 8 0 1 0-16 0"/>
    </svg>
  );
}

function BrandMark() {
  return (
    <svg width="64" height="64" viewBox="0 0 32 32" fill="none" style={{ marginBottom: 24 }}>
      <rect width="32" height="32" rx="10" fill="rgba(15,122,229,0.15)"/>
      <rect x="6" y="9" width="20" height="14" rx="2.5" stroke="rgba(15,122,229,0.5)" strokeWidth="1.5" fill="none"/>
      <path d="M6 12l10 7 10-7" stroke="#0F7AE5" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
  );
}

const S = {
  page: {
    height: '100%', display: 'flex',
    background: 'var(--bg-shell)',
    fontFamily: 'var(--font)',
  },
  left: {
    flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center',
    background: 'var(--bg-nav)', borderRight: '1px solid var(--border)',
    padding: 48,
  },
  leftInner: {
    maxWidth: 360,
  },
  tagline: {
    fontFamily: 'var(--font-display)',
    fontSize: 28, fontWeight: 700, color: 'var(--text-0)',
    letterSpacing: '-0.04em', lineHeight: 1.2, marginBottom: 14,
    textWrap: 'balance',
  },
  taglineSub: {
    fontFamily: 'var(--font)',
    fontSize: 14, color: 'var(--text-2)', lineHeight: 1.6,
  },
  right: {
    width: 480, display: 'flex', alignItems: 'center', justifyContent: 'center',
    padding: 40, flexShrink: 0,
  },
  card: {
    width: '100%', maxWidth: 380,
  },
  logoRow: {
    display: 'flex', alignItems: 'center', gap: 10, marginBottom: 32,
  },
  logoName: {
    fontFamily: 'var(--font-display)', fontSize: 15, fontWeight: 700,
    color: 'var(--text-0)', letterSpacing: '-0.02em',
  },
  heading: {
    fontFamily: 'var(--font-display)',
    fontSize: 26, fontWeight: 700, color: 'var(--text-0)',
    letterSpacing: '-0.04em', marginBottom: 24, lineHeight: 1.15,
  },
  stepSub: {
    fontFamily: 'var(--font)',
    fontSize: 13, color: 'var(--text-2)', marginBottom: 20, lineHeight: 1.5,
    marginTop: -16,
  },
  form: { display: 'flex', flexDirection: 'column', gap: 16 },
  label: {
    fontFamily: 'var(--font)',
    fontSize: 12, fontWeight: 600, color: 'var(--text-2)', letterSpacing: '-0.01em',
  },
  input: {
    padding: '9px 12px',
    fontFamily: 'var(--font)',
    fontSize: 14, color: 'var(--text-0)',
    background: 'var(--bg-pane)', border: '1px solid var(--border)',
    borderRadius: 'var(--radius)', width: '100%',
    transition: 'border-color 0.15s, box-shadow 0.15s',
    letterSpacing: '-0.01em',
  },
  otpInput: {
    fontSize: 22, letterSpacing: '0.35em',
    textAlign: 'center', fontVariantNumeric: 'tabular-nums',
    fontFamily: 'var(--font-display)',
  },
  btn: {
    display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
    fontFamily: 'var(--font)',
    background: 'var(--brand)', color: '#fff',
    borderRadius: 'var(--radius-pill)',
    fontSize: 14, fontWeight: 600,
    padding: '10px 20px', cursor: 'pointer', height: 40, width: '100%',
    boxShadow: '0 1px 4px rgba(15,122,229,0.28)',
    transition: 'background 0.12s, box-shadow 0.12s, opacity 0.12s',
    letterSpacing: '-0.01em', marginTop: 4,
  },
  linkBtn: {
    fontFamily: 'var(--font)',
    fontSize: 13, color: 'var(--text-3)', cursor: 'pointer',
    textAlign: 'center', padding: '4px 0', letterSpacing: '-0.01em',
    transition: 'color 0.1s',
  },
  err: {
    display: 'flex', alignItems: 'flex-start', gap: 8,
    padding: '8px 12px', borderRadius: 'var(--radius)',
    background: 'var(--danger-dim)', border: '1px solid rgba(220,38,38,0.2)',
    fontFamily: 'var(--font)',
    fontSize: 13, color: 'var(--danger)', lineHeight: 1.4,
  },
  syncBar: {
    display: 'flex', alignItems: 'center', gap: 8,
    padding: '8px 12px', borderRadius: 'var(--radius)',
    background: 'var(--brand-dim)', border: '1px solid var(--brand-light)',
    fontFamily: 'var(--font)',
    fontSize: 13, color: 'var(--brand)', fontVariantNumeric: 'tabular-nums',
  },
  footer: {
    fontFamily: 'var(--font)',
    fontSize: 11, color: 'var(--text-3)', textAlign: 'center', marginTop: 32,
  },
  idpSection: { marginTop: 20 },
  idpDivider: {
    display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14,
    fontSize: 11, color: 'var(--text-3)', fontFamily: 'var(--font)',
  },
  idpButtons: { display: 'flex', flexDirection: 'column', gap: 8 },
  idpBtn: {
    display: 'flex', alignItems: 'center', gap: 10, padding: '9px 14px',
    background: 'var(--bg-pane)', border: '1px solid var(--border)',
    borderRadius: 'var(--radius)', cursor: 'pointer', textDecoration: 'none',
    fontSize: 13, fontWeight: 500, color: 'var(--text-0)', fontFamily: 'var(--font)',
    transition: 'border-color .15s, background .15s',
  },
};
