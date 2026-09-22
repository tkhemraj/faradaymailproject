import { useState, useEffect, useRef, useCallback } from 'react';
import ThemePicker from './ThemePicker.jsx';
import { loadSavedTheme } from '../themes.js';

export default function TopBar({ user, onLogout, search, onSearch }) {
  const [focused, setFocused] = useState(false);
  const [showThemes, setShowThemes] = useState(false);
  const [currentTheme, setCurrentTheme] = useState(loadSavedTheme);
  const [showAccount, setShowAccount] = useState(false);
  const [showPasskeys, setShowPasskeys] = useState(false);
  const dropRef = useRef();

  useEffect(() => {
    function onClickOutside(e) {
      if (dropRef.current && !dropRef.current.contains(e.target)) setShowAccount(false);
    }
    document.addEventListener('mousedown', onClickOutside);
    return () => document.removeEventListener('mousedown', onClickOutside);
  }, []);

  return (
    <>
    <header style={S.bar}>
      <div style={S.brand}>
        <LogoMark />
        <div style={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
          <span style={S.brandName}>FaraDayMail</span>
          <span style={S.brandBy}>by tkhemraj</span>
        </div>
      </div>

      {onSearch != null && (
        <div style={{ ...S.searchWrap, ...(focused ? S.searchWrapFocused : {}) }}>
          <svg style={S.searchIcon} width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/>
          </svg>
          <input
            style={S.searchInput}
            className="fdm-topbar-search"
            type="text"
            placeholder="Search mail…"
            value={search || ''}
            onChange={e => onSearch(e.target.value)}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
          />
          {search && (
            <button style={S.clearBtn} onClick={() => onSearch('')} title="Clear">
              <svg width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
              </svg>
            </button>
          )}
        </div>
      )}

      <div style={S.right}>
        <button style={S.iconBtn} title="Change Theme" onClick={() => setShowThemes(true)}>
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7">
            <circle cx="12" cy="12" r="10"/>
            <path d="M12 2a10 10 0 0 1 0 20"/>
            <circle cx="8" cy="9" r="1.5" fill="currentColor" stroke="none"/>
            <circle cx="15" cy="9" r="1.5" fill="currentColor" stroke="none"/>
            <circle cx="9" cy="15" r="1.5" fill="currentColor" stroke="none"/>
            <circle cx="15" cy="15" r="1.5" fill="currentColor" stroke="none"/>
          </svg>
        </button>

        <div style={{ position: 'relative' }} ref={dropRef}>
          <button
            style={S.avatar}
            title={user?.email}
            onClick={() => setShowAccount(v => !v)}
          >
            {user?.email?.[0]?.toUpperCase() || '?'}
          </button>
          {showAccount && (
            <div style={S.drop}>
              <div style={S.dropEmail}>{user?.email}</div>
              <div style={S.divider} />
              <button style={S.dropItem} onClick={() => { setShowAccount(false); setShowPasskeys(true); }}>
                <PasskeyIcon /> Manage passkeys
              </button>
              <div style={S.divider} />
              <button style={{ ...S.dropItem, color: 'var(--danger, #e53e3e)' }} onClick={() => { setShowAccount(false); onLogout?.(); }}>
                <LogoutIcon /> Sign out
              </button>
            </div>
          )}
        </div>
      </div>
    </header>

    {showThemes && (
      <ThemePicker
        currentId={currentTheme}
        onClose={() => setShowThemes(false)}
      />
    )}

    {showPasskeys && (
      <PasskeyModal onClose={() => setShowPasskeys(false)} />
    )}
    </>
  );
}

// ── Passkey management modal ────────────────────────────────────────────────────
function b64ToBuffer(b64url) {
  const b64 = b64url.replace(/-/g, '+').replace(/_/g, '/');
  const pad = b64.padEnd(b64.length + (4 - b64.length % 4) % 4, '=');
  return Uint8Array.from(atob(pad), c => c.charCodeAt(0)).buffer;
}
function bufferToB64(buf) {
  const bytes = new Uint8Array(buf);
  let s = ''; for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '');
}

function PasskeyModal({ onClose }) {
  const [keys, setKeys]       = useState([]);
  const [loading, setLoading] = useState(true);
  const [adding, setAdding]   = useState(false);
  const [newName, setNewName] = useState('');
  const [error, setError]     = useState('');
  const [success, setSuccess] = useState('');

  const token = () => localStorage.getItem('fdm_token');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const r = await fetch('/api/auth/webauthn/credentials', { headers: { Authorization: `Bearer ${token()}` } });
      if (r.ok) setKeys(await r.json());
    } catch {}
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  async function registerPasskey() {
    if (!window.PublicKeyCredential) return setError('Browser does not support passkeys.');
    setError(''); setAdding(true);
    try {
      const optRes = await fetch('/api/auth/webauthn/register/options', {
        method: 'GET', headers: { Authorization: `Bearer ${token()}` },
      });
      const opts = await optRes.json();
      if (!optRes.ok) throw new Error(opts.error || 'Failed to get options');

      opts.challenge = b64ToBuffer(opts.challenge);
      opts.user.id   = b64ToBuffer(opts.user.id);
      if (opts.excludeCredentials) {
        opts.excludeCredentials = opts.excludeCredentials.map(c => ({ ...c, id: b64ToBuffer(c.id) }));
      }

      const cred = await navigator.credentials.create({ publicKey: opts });
      const payload = {
        name: newName.trim() || undefined,
        credential: {
          id: cred.id,
          rawId: bufferToB64(cred.rawId),
          type: cred.type,
          response: {
            attestationObject: bufferToB64(cred.response.attestationObject),
            clientDataJSON:    bufferToB64(cred.response.clientDataJSON),
          },
          clientExtensionResults: cred.getClientExtensionResults?.() || {},
        },
      };

      const verRes = await fetch('/api/auth/webauthn/register/verify', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token()}`, 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await verRes.json();
      if (!verRes.ok) throw new Error(data.error || 'Registration failed');
      setSuccess('Passkey registered!');
      setNewName('');
      load();
    } catch (e) {
      if (e.name === 'NotAllowedError') setError('Cancelled.');
      else setError(e.message);
    }
    setAdding(false);
  }

  async function deleteKey(id) {
    if (!confirm('Remove this passkey?')) return;
    await fetch(`/api/auth/webauthn/credentials/${id}`, {
      method: 'DELETE', headers: { Authorization: `Bearer ${token()}` },
    });
    load();
  }

  async function rename(id, name) {
    await fetch(`/api/auth/webauthn/credentials/${id}`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${token()}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ name }),
    });
    load();
  }

  return (
    <div style={M.overlay} onClick={e => e.target === e.currentTarget && onClose()}>
      <div style={M.modal}>
        <div style={M.header}>
          <span style={M.title}><PasskeyIcon /> Passkeys</span>
          <button style={M.closeBtn} onClick={onClose}>✕</button>
        </div>

        {error   && <div style={M.error}>{error}</div>}
        {success && <div style={M.success}>{success}</div>}

        <div style={M.addRow}>
          <input
            style={M.input}
            placeholder="Key name (optional)"
            value={newName}
            onChange={e => setNewName(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && registerPasskey()}
          />
          <button style={M.addBtn} onClick={registerPasskey} disabled={adding}>
            {adding ? 'Waiting…' : '+ Add passkey'}
          </button>
        </div>

        {loading
          ? <div style={M.empty}>Loading…</div>
          : keys.length === 0
            ? <div style={M.empty}>No passkeys registered yet.</div>
            : keys.map(k => <KeyRow key={k.id} k={k} onDelete={deleteKey} onRename={rename} />)
        }

        <div style={M.footer}>
          Works with hardware keys, Touch ID, Face ID, and Windows Hello.
        </div>
      </div>
    </div>
  );
}

function KeyRow({ k, onDelete, onRename }) {
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(k.name || '');

  return (
    <div style={M.keyRow}>
      <PasskeyIcon />
      {editing
        ? (
          <input
            style={{ ...M.input, flex: 1 }}
            value={name}
            autoFocus
            onChange={e => setName(e.target.value)}
            onBlur={() => { onRename(k.id, name); setEditing(false); }}
            onKeyDown={e => { if (e.key === 'Enter') { onRename(k.id, name); setEditing(false); } if (e.key === 'Escape') setEditing(false); }}
          />
        )
        : (
          <span style={{ flex: 1, fontSize: 13, cursor: 'pointer' }} onClick={() => setEditing(true)} title="Click to rename">
            {k.name || 'Unnamed key'}
          </span>
        )
      }
      <span style={M.keyDate}>{new Date(k.created_at).toLocaleDateString()}</span>
      <button style={M.delBtn} onClick={() => onDelete(k.id)} title="Remove">✕</button>
    </div>
  );
}

// ── Icons ──────────────────────────────────────────────────────────────────────
function LogoMark() {
  return (
    <svg width="22" height="22" viewBox="0 0 32 32" fill="none">
      <rect x="6" y="9" width="20" height="14" rx="2.5" stroke="rgba(255,255,255,0.55)" strokeWidth="1.5" fill="none"/>
      <path d="M6 12l10 7 10-7" stroke="#fff" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
  );
}
function PasskeyIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="8" cy="8" r="4"/><path d="M14 8h6M17 5v6M20 12v4a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-1"/>
    </svg>
  );
}
function LogoutIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/>
    </svg>
  );
}

// ── Styles ─────────────────────────────────────────────────────────────────────
const S = {
  bar: {
    display: 'flex', alignItems: 'center', height: 'var(--topbar-h)',
    background: 'var(--brand)', boxShadow: '0 1px 4px rgba(0,0,0,0.20)',
    padding: '0 14px 0 0', gap: 10, flexShrink: 0, userSelect: 'none', zIndex: 10,
  },
  brand: {
    display: 'flex', alignItems: 'center', gap: 9, padding: '0 16px',
    width: 'calc(var(--nav-w) + var(--folder-w))', flexShrink: 0,
  },
  brandName: { fontFamily: 'var(--font-display)', fontSize: 14, fontWeight: 700, color: '#fff', letterSpacing: '-0.02em' },
  brandBy: { fontSize: 9, fontWeight: 500, color: 'rgba(255,255,255,0.32)', letterSpacing: '0.04em', lineHeight: 1 },
  searchWrap: {
    flex: 1, display: 'flex', alignItems: 'center', gap: 8,
    background: 'rgba(255,255,255,0.15)', border: '1px solid rgba(255,255,255,0.22)',
    borderRadius: 'var(--radius-pill)', padding: '0 12px', height: 32, maxWidth: 460, transition: 'background 0.15s, border-color 0.15s',
  },
  searchWrapFocused: { background: 'rgba(255,255,255,0.22)', borderColor: 'rgba(255,255,255,0.40)' },
  searchIcon: { color: 'rgba(255,255,255,0.65)', flexShrink: 0 },
  searchInput: { flex: 1, background: 'transparent', fontSize: 13, color: '#fff', letterSpacing: '-0.01em' },
  clearBtn: { display: 'flex', alignItems: 'center', justifyContent: 'center', width: 16, height: 16, borderRadius: '50%', background: 'rgba(255,255,255,0.3)', color: '#fff', flexShrink: 0, cursor: 'pointer' },
  right: { display: 'flex', alignItems: 'center', gap: 6, marginLeft: 'auto' },
  iconBtn: { display: 'flex', alignItems: 'center', justifyContent: 'center', width: 32, height: 32, borderRadius: 'var(--radius)', color: 'rgba(255,255,255,0.75)', cursor: 'pointer', transition: 'background 0.1s', background: 'transparent' },
  avatar: {
    width: 30, height: 30, borderRadius: '50%', background: 'rgba(255,255,255,0.22)', color: '#fff',
    display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, fontWeight: 700,
    fontFamily: 'var(--font-display)', cursor: 'pointer', flexShrink: 0, border: '1.5px solid rgba(255,255,255,0.35)', letterSpacing: 0,
  },
  drop: {
    position: 'absolute', right: 0, top: 'calc(100% + 6px)', width: 220,
    background: 'var(--surface)', border: '1px solid var(--border)',
    borderRadius: 10, boxShadow: '0 8px 32px rgba(0,0,0,0.14)', zIndex: 200,
    overflow: 'hidden',
  },
  dropEmail: { padding: '10px 14px', fontSize: 12, color: 'var(--text-secondary)', wordBreak: 'break-all' },
  divider: { height: 1, background: 'var(--border)' },
  dropItem: {
    display: 'flex', alignItems: 'center', gap: 8, width: '100%',
    padding: '10px 14px', fontSize: 13, color: 'var(--text)', cursor: 'pointer',
    background: 'none', border: 'none', textAlign: 'left',
  },
};

const M = {
  overlay: {
    position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.35)', display: 'flex',
    alignItems: 'center', justifyContent: 'center', zIndex: 500,
  },
  modal: {
    background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 12,
    width: 420, maxWidth: '95vw', maxHeight: '80vh', display: 'flex', flexDirection: 'column',
    boxShadow: '0 20px 60px rgba(0,0,0,0.18)', overflow: 'hidden',
  },
  header: {
    display: 'flex', alignItems: 'center', gap: 8, padding: '14px 16px',
    borderBottom: '1px solid var(--border)', flexShrink: 0,
  },
  title: { flex: 1, fontSize: 15, fontWeight: 600, color: 'var(--text)', display: 'flex', alignItems: 'center', gap: 6 },
  closeBtn: { background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-secondary)', fontSize: 14, padding: 4, borderRadius: 4 },
  error: { margin: '10px 16px 0', padding: '8px 12px', background: 'rgba(229,62,62,.1)', color: '#c53030', borderRadius: 6, fontSize: 13 },
  success: { margin: '10px 16px 0', padding: '8px 12px', background: 'rgba(72,187,120,.1)', color: '#276749', borderRadius: 6, fontSize: 13 },
  addRow: { display: 'flex', gap: 8, padding: '14px 16px', borderBottom: '1px solid var(--border)', flexShrink: 0 },
  input: {
    flex: 1, padding: '7px 10px', borderRadius: 6, border: '1px solid var(--border)',
    background: 'var(--input-bg, var(--surface))', color: 'var(--text)', fontSize: 13,
  },
  addBtn: { padding: '7px 14px', borderRadius: 6, background: 'var(--accent)', color: '#fff', border: 'none', fontSize: 13, cursor: 'pointer', fontWeight: 500, whiteSpace: 'nowrap' },
  empty: { padding: '24px 16px', textAlign: 'center', fontSize: 13, color: 'var(--text-secondary)' },
  keyRow: {
    display: 'flex', alignItems: 'center', gap: 10, padding: '10px 16px',
    borderBottom: '1px solid var(--border)', color: 'var(--text)',
  },
  keyDate: { fontSize: 11, color: 'var(--text-secondary)', whiteSpace: 'nowrap' },
  delBtn: { background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-secondary)', fontSize: 13, padding: '2px 6px', borderRadius: 4 },
  footer: { padding: '10px 16px', fontSize: 11, color: 'var(--text-secondary)', borderTop: '1px solid var(--border)' },
};
