import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';

export default function Admin() {
  const [tab, setTab] = useState('health');
  const [users, setUsers] = useState([]);
  const [domains, setDomains] = useState([]);
  const [aliases, setAliases] = useState([]);
  const [idps, setIdps] = useState([]);
  const [modal, setModal] = useState(null);
  const navigate = useNavigate();

  const token = localStorage.getItem('fdm_token');
  const headers = { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' };

  async function load() {
    const [u, d, a, idpList] = await Promise.all([
      fetch('/api/admin/users', { headers }).then(r => r.json()),
      fetch('/api/admin/domains', { headers }).then(r => r.json()),
      fetch('/api/admin/aliases', { headers }).then(r => r.json()),
      fetch('/api/admin/idp', { headers }).then(r => r.ok ? r.json() : []),
    ]);
    setUsers(Array.isArray(u) ? u : []);
    setDomains(Array.isArray(d) ? d : []);
    setAliases(Array.isArray(a) ? a : []);
    setIdps(Array.isArray(idpList) ? idpList : []);
  }

  useEffect(() => { load(); }, []);

  const TABS = [
    { id: 'health', label: 'Node Health' },
    { id: 'users', label: 'Users' },
    { id: 'domains', label: 'Domains' },
    { id: 'aliases', label: 'Aliases' },
    { id: 'idp', label: 'Identity Providers' },
    { id: 'directory', label: 'Directory (LDAP)' },
    { id: 'importexport', label: 'Import / Export' },
  ];

  return (
    <div style={S.root}>
      <div style={S.sidebar}>
        <div style={S.sidebarHeader}>
          <div style={S.logo}>
            <LogoMark />
            <span style={S.logoText}>FaraDayMail</span>
          </div>
          <span style={S.adminBadge}>Admin</span>
        </div>

        <nav style={S.sideNav}>
          {TABS.map(t => (
            <button
              key={t.id}
              className={`fdm-folder-item${tab === t.id ? ' active' : ''}`}
              style={{ marginBottom: 2 }}
              onClick={() => setTab(t.id)}
            >
              <span style={{ display: 'flex', color: tab === t.id ? 'var(--brand)' : 'var(--text-3)' }}>
                {t.id === 'health' ? <PulseIcon /> : t.id === 'users' ? <UsersIcon /> :
                 t.id === 'domains' ? <GlobeIcon /> : t.id === 'aliases' ? <AtIcon /> :
                 t.id === 'idp' ? <IdpTabIcon /> : t.id === 'directory' ? <DirIcon /> : <UpDownIcon />}
              </span>
              {t.label}
            </button>
          ))}
        </nav>

        <button style={S.backBtn} onClick={() => navigate('/mail')}>
          <BackIcon /> Back to mail
        </button>
      </div>

      <div style={S.main}>
        <div style={S.topBar}>
          <h1 style={S.pageTitle}>{TABS.find(t => t.id === tab)?.label}</h1>
          {['users','domains','aliases','idp'].includes(tab) && (
            <button className="btn btn-primary" onClick={() => setModal({ type: `add_${tab === 'idp' ? 'idp' : tab.slice(0, -1)}` })}>
              + Add {tab === 'idp' ? 'Provider' : tab === 'users' ? 'User' : tab === 'domains' ? 'Domain' : 'Alias'}
            </button>
          )}
        </div>

        <div style={S.content}>
          {tab === 'users' && (
            <UsersTable
              users={users}
              headers={headers}
              onAction={() => { setModal(null); load(); }}
              onModal={setModal}
            />
          )}
          {tab === 'domains' && (
            <GenericTable
              data={domains}
              columns={[
                { key: 'domain', label: 'Domain' },
                { key: 'active', label: 'Active', render: v => <StatusPill active={!!v} /> },
                { key: 'created_at', label: 'Added', render: v => v?.slice(0, 10) },
              ]}
              onDelete={async id => {
                await fetch(`/api/admin/domains/${id}`, { method: 'DELETE', headers });
                load();
              }}
            />
          )}
          {tab === 'aliases' && (
            <GenericTable
              data={aliases}
              columns={[
                { key: 'source', label: 'Source' },
                { key: 'destination', label: 'Destination' },
                { key: 'active', label: 'Active', render: v => <StatusPill active={!!v} /> },
              ]}
              onDelete={async id => {
                await fetch(`/api/admin/aliases/${id}`, { method: 'DELETE', headers });
                load();
              }}
            />
          )}
          {tab === 'health' && (
            <NodeHealthPanel headers={headers} />
          )}
          {tab === 'idp' && (
            <IdpPanel idps={idps} headers={headers} onReload={load} />
          )}
          {tab === 'directory' && (
            <DirectoryPanel />
          )}
          {tab === 'importexport' && (
            <ImportExportPanel headers={headers} />
          )}
        </div>
      </div>

      {modal?.type === 'add_user' && (
        <AddUserModal headers={headers} onClose={() => setModal(null)} onDone={() => { setModal(null); load(); }} />
      )}
      {modal?.type === 'add_domain' && (
        <AddDomainModal headers={headers} onClose={() => setModal(null)} onDone={() => { setModal(null); load(); }} />
      )}
      {modal?.type === 'add_alias' && (
        <AddAliasModal headers={headers} onClose={() => setModal(null)} onDone={() => { setModal(null); load(); }} />
      )}
      {modal?.type === 'edit_user' && (
        <EditUserModal user={modal.user} headers={headers} onClose={() => setModal(null)} onDone={() => { setModal(null); load(); }} />
      )}
      {modal?.type === 'add_idp' && (
        <AddIdpModal headers={headers} onClose={() => setModal(null)} onDone={() => { setModal(null); load(); }} />
      )}
    </div>
  );
}

function StatusPill({ active }) {
  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center', gap: 4,
      fontSize: 11, fontWeight: 600, padding: '2px 8px', borderRadius: 'var(--radius-pill)',
      background: active ? 'rgba(22,163,74,0.1)' : 'rgba(220,38,38,0.08)',
      color: active ? '#16a34a' : '#dc2626',
    }}>
      <span style={{ width: 5, height: 5, borderRadius: '50%', background: 'currentColor', display: 'inline-block' }} />
      {active ? 'Active' : 'Inactive'}
    </span>
  );
}

function TotpBadge({ enabled }) {
  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center', gap: 4,
      fontSize: 11, fontWeight: 600, padding: '2px 8px', borderRadius: 'var(--radius-pill)',
      background: enabled ? 'rgba(15,122,229,0.1)' : 'rgba(0,0,0,0.05)',
      color: enabled ? 'var(--brand)' : 'var(--text-3)',
    }}>
      <ShieldIcon size={10} />
      {enabled ? '2FA on' : '2FA off'}
    </span>
  );
}

function UsersTable({ users, headers, onAction, onModal }) {
  return (
    <table style={S.table}>
      <thead>
        <tr>
          {['Email', 'Name', 'Quota', 'Role', '2FA', 'PST', 'Status', ''].map(h => (
            <th key={h} style={S.th}>{h}</th>
          ))}
        </tr>
      </thead>
      <tbody>
        {users.map(u => (
          <tr key={u.id} style={S.tr}>
            <td style={S.td}><span style={S.monoText}>{u.email}</span></td>
            <td style={S.td}>{u.display_name || '—'}</td>
            <td style={{ ...S.td, fontVariantNumeric: 'tabular-nums', color: 'var(--text-2)' }}>
              {((u.quota_bytes || 0) / (1024 ** 3)).toFixed(0)} GB
            </td>
            <td style={S.td}>{u.admin ? <span style={{ color: 'var(--brand)', fontWeight: 600, fontSize: 12 }}>Admin</span> : <span style={{ color: 'var(--text-3)', fontSize: 12 }}>User</span>}</td>
            <td style={S.td}><TotpBadge enabled={!!u.totp_enabled} /></td>
            <td style={S.td}>
              <button
                onClick={async () => {
                  await fetch(`/api/admin/users/${u.id}/pst`, {
                    method: 'PATCH', headers,
                    body: JSON.stringify({ enabled: !u.pst_enabled }),
                  });
                  onAction();
                }}
                style={{
                  fontSize: 11, fontWeight: 600, padding: '2px 8px', borderRadius: 'var(--radius-pill)',
                  background: u.pst_enabled ? 'rgba(22,163,74,0.1)' : 'rgba(0,0,0,0.05)',
                  color: u.pst_enabled ? '#16a34a' : 'var(--text-3)', cursor: 'pointer',
                }}>
                {u.pst_enabled ? 'On' : 'Off'}
              </button>
            </td>
            <td style={S.td}><StatusPill active={!!u.active} /></td>
            <td style={{ ...S.td, textAlign: 'right' }}>
              <div style={{ display: 'flex', gap: 4, justifyContent: 'flex-end' }}>
                <button className="btn btn-ghost" style={{ height: 26, padding: '0 10px', fontSize: 12 }}
                  onClick={() => onModal({ type: 'edit_user', user: u })}>
                  Edit
                </button>
                {u.totp_enabled && (
                  <button className="btn btn-ghost" style={{ height: 26, padding: '0 10px', fontSize: 12, color: 'var(--warn)' }}
                    onClick={async () => {
                      await fetch(`/api/admin/users/${u.id}/disable-2fa`, { method: 'POST', headers });
                      onAction();
                    }}>
                    Disable 2FA
                  </button>
                )}
                <button className="btn btn-ghost" style={{ height: 26, padding: '0 10px', fontSize: 12, color: 'var(--danger)' }}
                  onClick={async () => {
                    if (!confirm(`Deactivate ${u.email}?`)) return;
                    await fetch(`/api/admin/users/${u.id}`, { method: 'DELETE', headers });
                    onAction();
                  }}>
                  Remove
                </button>
              </div>
            </td>
          </tr>
        ))}
        {users.length === 0 && (
          <tr><td colSpan={7} style={{ ...S.td, textAlign: 'center', color: 'var(--text-3)', padding: 32 }}>No users</td></tr>
        )}
      </tbody>
    </table>
  );
}

function GenericTable({ data, columns, onDelete }) {
  return (
    <table style={S.table}>
      <thead>
        <tr>
          {columns.map(c => <th key={c.key} style={S.th}>{c.label}</th>)}
          <th style={S.th} />
        </tr>
      </thead>
      <tbody>
        {data.map(row => (
          <tr key={row.id} style={S.tr}>
            {columns.map(c => (
              <td key={c.key} style={S.td}>
                {c.render ? c.render(row[c.key]) : row[c.key]}
              </td>
            ))}
            <td style={{ ...S.td, textAlign: 'right' }}>
              <button className="btn btn-ghost" style={{ height: 26, padding: '0 10px', fontSize: 12, color: 'var(--danger)' }}
                onClick={() => onDelete(row.id)}>
                Remove
              </button>
            </td>
          </tr>
        ))}
        {data.length === 0 && (
          <tr><td colSpan={columns.length + 1} style={{ ...S.td, textAlign: 'center', color: 'var(--text-3)', padding: 32 }}>No records</td></tr>
        )}
      </tbody>
    </table>
  );
}

function AddUserModal({ headers, onClose, onDone }) {
  const [form, setForm] = useState({ email: '', password: '', display_name: '', quota_gb: 10, admin: false });
  const [err, setErr] = useState('');
  const f = k => e => setForm(p => ({ ...p, [k]: e.target.value }));

  async function submit(e) {
    e.preventDefault();
    const res = await fetch('/api/admin/users', { method: 'POST', headers, body: JSON.stringify(form) });
    const data = await res.json();
    if (!res.ok) return setErr(data.error);
    onDone();
  }

  return (
    <Modal title="Add user" onClose={onClose}>
      <form onSubmit={submit} style={S.form}>
        <FormField label="Email"><input type="email" value={form.email} onChange={f('email')} required style={S.input} /></FormField>
        <FormField label="Password"><input type="password" value={form.password} onChange={f('password')} required minLength={12} style={S.input} /></FormField>
        <FormField label="Display name"><input value={form.display_name} onChange={f('display_name')} style={S.input} /></FormField>
        <FormField label="Quota (GB)"><input type="number" value={form.quota_gb} onChange={f('quota_gb')} min={1} style={S.input} /></FormField>
        <label style={S.checkRow}>
          <input type="checkbox" checked={form.admin} onChange={e => setForm(p => ({ ...p, admin: e.target.checked }))} />
          Administrator
        </label>
        {err && <div style={S.formErr}>{err}</div>}
        <div style={S.formActions}>
          <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
          <button type="submit" className="btn btn-primary">Create user</button>
        </div>
      </form>
    </Modal>
  );
}

function EditUserModal({ user, headers, onClose, onDone }) {
  const [form, setForm] = useState({ display_name: user.display_name || '', quota_gb: Math.round((user.quota_bytes || 0) / (1024 ** 3)), active: !!user.active, admin: !!user.admin, password: '' });
  const [err, setErr] = useState('');
  const f = k => e => setForm(p => ({ ...p, [k]: e.target.value }));

  async function submit(e) {
    e.preventDefault();
    const body = { display_name: form.display_name, quota_gb: parseInt(form.quota_gb), active: form.active, admin: form.admin };
    if (form.password) body.password = form.password;
    const res = await fetch(`/api/admin/users/${user.id}`, { method: 'PATCH', headers, body: JSON.stringify(body) });
    const data = await res.json();
    if (!res.ok) return setErr(data.error);
    onDone();
  }

  return (
    <Modal title={`Edit — ${user.email}`} onClose={onClose}>
      <form onSubmit={submit} style={S.form}>
        <FormField label="Display name"><input value={form.display_name} onChange={f('display_name')} style={S.input} /></FormField>
        <FormField label="Quota (GB)"><input type="number" value={form.quota_gb} onChange={f('quota_gb')} min={1} style={S.input} /></FormField>
        <FormField label="New password"><input type="password" value={form.password} onChange={f('password')} placeholder="Leave blank to keep current" style={S.input} minLength={form.password ? 12 : 0} /></FormField>
        <div style={{ display: 'flex', gap: 16 }}>
          <label style={S.checkRow}><input type="checkbox" checked={form.admin} onChange={e => setForm(p => ({ ...p, admin: e.target.checked }))} /> Admin</label>
          <label style={S.checkRow}><input type="checkbox" checked={form.active} onChange={e => setForm(p => ({ ...p, active: e.target.checked }))} /> Active</label>
        </div>
        {err && <div style={S.formErr}>{err}</div>}
        <div style={S.formActions}>
          <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
          <button type="submit" className="btn btn-primary">Save</button>
        </div>
      </form>
    </Modal>
  );
}

function AddDomainModal({ headers, onClose, onDone }) {
  const [domain, setDomain] = useState('');
  const [err, setErr] = useState('');
  async function submit(e) {
    e.preventDefault();
    const res = await fetch('/api/admin/domains', { method: 'POST', headers, body: JSON.stringify({ domain }) });
    const data = await res.json();
    if (!res.ok) return setErr(data.error);
    onDone();
  }
  return (
    <Modal title="Add domain" onClose={onClose}>
      <form onSubmit={submit} style={S.form}>
        <FormField label="Domain"><input value={domain} onChange={e => setDomain(e.target.value)} placeholder="example.com" required style={S.input} /></FormField>
        {err && <div style={S.formErr}>{err}</div>}
        <div style={S.formActions}>
          <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
          <button type="submit" className="btn btn-primary">Add domain</button>
        </div>
      </form>
    </Modal>
  );
}

function AddAliasModal({ headers, onClose, onDone }) {
  const [form, setForm] = useState({ source: '', destination: '' });
  const [err, setErr] = useState('');
  const f = k => e => setForm(p => ({ ...p, [k]: e.target.value }));
  async function submit(e) {
    e.preventDefault();
    const res = await fetch('/api/admin/aliases', { method: 'POST', headers, body: JSON.stringify(form) });
    const data = await res.json();
    if (!res.ok) return setErr(data.error);
    onDone();
  }
  return (
    <Modal title="Add alias" onClose={onClose}>
      <form onSubmit={submit} style={S.form}>
        <FormField label="Source"><input value={form.source} onChange={f('source')} placeholder="alias@domain.com" required style={S.input} /></FormField>
        <FormField label="Destination"><input value={form.destination} onChange={f('destination')} placeholder="user@domain.com" required style={S.input} /></FormField>
        {err && <div style={S.formErr}>{err}</div>}
        <div style={S.formActions}>
          <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
          <button type="submit" className="btn btn-primary">Create alias</button>
        </div>
      </form>
    </Modal>
  );
}

function Modal({ title, onClose, children }) {
  return (
    <div style={S.overlay}>
      <div style={S.modalBox} className="slide-up">
        <div style={S.modalHeader}>
          <span style={S.modalTitle}>{title}</span>
          <button className="fdm-icon-btn" onClick={onClose}><CloseIcon /></button>
        </div>
        <div style={S.modalBody}>{children}</div>
      </div>
    </div>
  );
}

function FormField({ label, children }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
      <label style={S.fieldLabel}>{label}</label>
      {children}
    </div>
  );
}

// ── Icons ──────────────────────────────────────────────────────────────────────

function LogoMark() {
  return <svg width="20" height="20" viewBox="0 0 32 32" fill="none"><rect width="32" height="32" rx="8" fill="#0F7AE5"/><rect x="6" y="9" width="20" height="14" rx="2.5" stroke="rgba(255,255,255,0.45)" strokeWidth="1.5" fill="none"/><path d="M6 12l10 7 10-7" stroke="#fff" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"/></svg>;
}
function UsersIcon()  { return <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><circle cx="12" cy="8" r="4"/><path d="M4 20c0-4 3.6-7 8-7s8 3 8 7"/></svg>; }
function GlobeIcon()  { return <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><circle cx="12" cy="12" r="10"/><path d="M2 12h20M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>; }
function AtIcon()     { return <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><circle cx="12" cy="12" r="4"/><path d="M16 8v5a3 3 0 0 0 6 0v-1a10 10 0 1 0-3.92 7.94"/></svg>; }
function BackIcon()   { return <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="15 18 9 12 15 6"/></svg>; }
function CloseIcon()  { return <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>; }
function ShieldIcon({ size = 12 }) { return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>; }
function PulseIcon()   { return <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></svg>; }
function IdpTabIcon() { return <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>; }
function DirIcon()    { return <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M3 5v6a9 3 0 0 0 18 0V5"/><path d="M3 11v6a9 3 0 0 0 18 0v-6"/></svg>; }
function UpDownIcon() { return <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M7 16V4m0 0L3 8m4-4 4 4M17 8v12m0 0 4-4m-4 4-4-4"/></svg>; }

const S = {
  root: { display: 'flex', height: '100%', background: 'var(--bg-shell)', overflow: 'hidden' },
  sidebar: {
    width: 220, display: 'flex', flexDirection: 'column',
    background: 'var(--bg-nav)', borderRight: '1px solid var(--border)',
    flexShrink: 0,
  },
  sidebarHeader: {
    padding: '16px 14px 12px', borderBottom: '1px solid var(--border)',
    display: 'flex', alignItems: 'center', justifyContent: 'space-between',
  },
  logo: { display: 'flex', alignItems: 'center', gap: 8 },
  logoText: {
    fontFamily: 'var(--font-display)', fontSize: 13, fontWeight: 700,
    color: 'var(--text-0)', letterSpacing: '-0.02em',
  },
  adminBadge: {
    fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em',
    background: 'var(--brand-light)', color: 'var(--brand)', padding: '2px 7px',
    borderRadius: 'var(--radius-pill)',
  },
  sideNav: { flex: 1, overflowY: 'auto', padding: '8px' },
  backBtn: {
    display: 'flex', alignItems: 'center', gap: 6, padding: '10px 14px',
    fontFamily: 'var(--font)', fontSize: 12, color: 'var(--text-3)', cursor: 'pointer',
    borderTop: '1px solid var(--border)',
    transition: 'color 0.1s',
    flexShrink: 0,
  },
  main: { flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' },
  topBar: {
    display: 'flex', alignItems: 'center', justifyContent: 'space-between',
    padding: '14px 24px', borderBottom: '1px solid var(--border)',
    background: 'var(--bg-shell)', flexShrink: 0,
  },
  pageTitle: {
    fontFamily: 'var(--font-display)', fontSize: 18, fontWeight: 700,
    color: 'var(--text-0)', letterSpacing: '-0.03em',
  },
  content: { flex: 1, overflowY: 'auto', padding: '16px 24px' },
  table: { width: '100%', borderCollapse: 'collapse', fontFamily: 'var(--font)' },
  th: {
    padding: '8px 12px', textAlign: 'left',
    fontFamily: 'var(--font)', fontSize: 11, fontWeight: 600, color: 'var(--text-3)',
    textTransform: 'uppercase', letterSpacing: '0.06em',
    borderBottom: '1px solid var(--border)',
    background: 'var(--bg-nav)',
  },
  tr: { borderBottom: '1px solid var(--border-light)' },
  td: {
    padding: '10px 12px', fontFamily: 'var(--font)',
    fontSize: 13, color: 'var(--text-1)', verticalAlign: 'middle',
  },
  monoText: { fontVariantNumeric: 'tabular-nums', fontSize: 12, color: 'var(--text-0)' },
  overlay: {
    position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)',
    display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 200,
  },
  modalBox: {
    background: 'var(--bg-pane)', border: '1px solid var(--border)',
    borderRadius: 'var(--radius-lg)', width: 420, boxShadow: 'var(--shadow-lg)',
    overflow: 'hidden',
  },
  modalHeader: {
    display: 'flex', alignItems: 'center', justifyContent: 'space-between',
    padding: '14px 18px', borderBottom: '1px solid var(--border)',
    background: 'var(--bg-nav)',
  },
  modalTitle: { fontFamily: 'var(--font)', fontSize: 14, fontWeight: 600, color: 'var(--text-0)', letterSpacing: '-0.01em' },
  modalBody: { padding: '18px' },
  form: { display: 'flex', flexDirection: 'column', gap: 14 },
  fieldLabel: {
    fontFamily: 'var(--font)', fontSize: 11, fontWeight: 600,
    color: 'var(--text-2)', textTransform: 'uppercase', letterSpacing: '0.06em',
  },
  input: {
    width: '100%', padding: '7px 10px',
    background: 'var(--bg-nav)', border: '1px solid var(--border)',
    borderRadius: 'var(--radius)', fontFamily: 'var(--font)',
    fontSize: 13, color: 'var(--text-0)',
    transition: 'border-color 0.12s',
  },
  checkRow: {
    display: 'flex', alignItems: 'center', gap: 8,
    fontFamily: 'var(--font)', fontSize: 13, color: 'var(--text-1)', cursor: 'pointer',
  },
  formErr: {
    fontFamily: 'var(--font)', fontSize: 12, color: 'var(--danger)',
    background: 'var(--danger-dim)', padding: '7px 10px', borderRadius: 'var(--radius)',
  },
  formActions: { display: 'flex', gap: 8, justifyContent: 'flex-end', paddingTop: 4 },
};

// ── Identity Providers ─────────────────────────────────────────────────────────

function IdpPanel({ idps, headers, onReload }) {
  const [links, setLinks] = useState({});

  async function toggleEnabled(idp) {
    await fetch(`/api/admin/idp/${idp.id}`, {
      method: 'PATCH', headers,
      body: JSON.stringify({ enabled: !idp.enabled }),
    });
    onReload();
  }

  async function deleteIdp(idp) {
    if (!confirm(`Delete provider "${idp.name}"? Linked accounts will lose SSO access.`)) return;
    await fetch(`/api/admin/idp/${idp.id}`, { method: 'DELETE', headers });
    onReload();
  }

  async function loadLinks(id) {
    const data = await fetch(`/api/admin/idp/${id}/links`, { headers }).then(r => r.json());
    setLinks(prev => ({ ...prev, [id]: data }));
  }

  if (idps.length === 0) {
    return (
      <div style={{ padding: '40px 0', textAlign: 'center', color: 'var(--text-3)', fontFamily: 'var(--font)', fontSize: 13 }}>
        No identity providers configured yet. Click <strong>+ Add Provider</strong> to set one up.
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      {idps.map(idp => (
        <div key={idp.id} style={{
          background: 'var(--bg-pane)', border: '1px solid var(--border)',
          borderRadius: 'var(--radius-lg)', overflow: 'hidden',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '14px 18px' }}>
            <IdpBadge type={idp.provider_type} />
            <div style={{ flex: 1 }}>
              <div style={{ fontFamily: 'var(--font)', fontWeight: 600, fontSize: 13, color: 'var(--text-0)' }}>{idp.name}</div>
              <div style={{ fontFamily: 'var(--font)', fontSize: 11, color: 'var(--text-3)', marginTop: 2 }}>
                {idp.provider_type.toUpperCase()}
                {idp.config?.client_id && <> · client_id: <code style={{ fontSize: 11 }}>{idp.config.client_id}</code></>}
              </div>
            </div>
            <StatusPill active={idp.enabled} />
            <div style={{ display: 'flex', gap: 6 }}>
              <button className="btn btn-ghost" style={{ height: 26, padding: '0 10px', fontSize: 12 }}
                onClick={() => toggleEnabled(idp)}>
                {idp.enabled ? 'Disable' : 'Enable'}
              </button>
              <button className="btn btn-ghost" style={{ height: 26, padding: '0 10px', fontSize: 12 }}
                onClick={() => loadLinks(idp.id) }>
                Links
              </button>
              <button className="btn btn-ghost" style={{ height: 26, padding: '0 10px', fontSize: 12, color: 'var(--danger)' }}
                onClick={() => deleteIdp(idp)}>
                Delete
              </button>
            </div>
          </div>

          {/* Callback URL hint */}
          <div style={{ padding: '0 18px 12px', fontFamily: 'var(--font)', fontSize: 11, color: 'var(--text-2)' }}>
            Callback URL:&nbsp;
            <code style={{ background: 'var(--bg-nav)', padding: '2px 6px', borderRadius: 4, fontSize: 11 }}>
              {window.location.origin}/api/auth/idp/{idp.id}/callback
            </code>
          </div>

          {/* Linked accounts */}
          {links[idp.id] && (
            <div style={{ borderTop: '1px solid var(--border)', padding: '12px 18px' }}>
              <div style={{ fontFamily: 'var(--font)', fontSize: 11, fontWeight: 600, color: 'var(--text-3)', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 8 }}>
                Linked Accounts ({links[idp.id].length})
              </div>
              {links[idp.id].length === 0 ? (
                <div style={{ fontFamily: 'var(--font)', fontSize: 12, color: 'var(--text-3)' }}>No accounts linked yet.</div>
              ) : (
                <table style={{ ...S.table, width: 'auto' }}>
                  <thead><tr>
                    {['Email', 'External ID', 'Linked'].map(h => <th key={h} style={S.th}>{h}</th>)}
                  </tr></thead>
                  <tbody>
                    {links[idp.id].map(l => (
                      <tr key={l.id} style={S.tr}>
                        <td style={S.td}>{l.email}</td>
                        <td style={{ ...S.td, ...S.monoText }}>{l.external_id}</td>
                        <td style={{ ...S.td, color: 'var(--text-3)', fontSize: 12 }}>{l.created_at?.slice(0, 10)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

function IdpBadge({ type }) {
  const colors = { oidc: '#0F7AE5', github: '#24292e', ldap: '#7C3AED' };
  const labels = { oidc: 'OIDC', github: 'GitHub', ldap: 'LDAP' };
  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
      width: 36, height: 36, borderRadius: 8,
      background: colors[type] || '#6B7280', color: '#fff',
      fontFamily: 'var(--font)', fontSize: 10, fontWeight: 700, letterSpacing: '0.04em',
      flexShrink: 0,
    }}>
      {labels[type] || type.slice(0, 4).toUpperCase()}
    </span>
  );
}

function AddIdpModal({ headers, onClose, onDone }) {
  const [type, setType] = useState('oidc');
  const [name, setName] = useState('');
  const [clientId, setClientId] = useState('');
  const [clientSecret, setClientSecret] = useState('');
  const [discoveryUrl, setDiscoveryUrl] = useState('');
  const [scope, setScope] = useState('openid email profile');
  const [ldapUrl, setLdapUrl] = useState('ldap://localhost:389');
  const [ldapBindDn, setLdapBindDn] = useState('');
  const [ldapBindPw, setLdapBindPw] = useState('');
  const [ldapBaseDn, setLdapBaseDn] = useState('');
  const [ldapFilter, setLdapFilter] = useState('(mail=%u)');
  const [err, setErr] = useState('');
  const [saving, setSaving] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setErr('');
    if (!name.trim()) return setErr('Name required');
    const config = type === 'ldap'
      ? { url: ldapUrl, bind_dn: ldapBindDn, bind_password: ldapBindPw, base_dn: ldapBaseDn, filter: ldapFilter }
      : type === 'github'
      ? { client_id: clientId, client_secret: clientSecret, scope }
      : { client_id: clientId, client_secret: clientSecret, discovery_url: discoveryUrl, scope };

    setSaving(true);
    const r = await fetch('/api/admin/idp', {
      method: 'POST', headers,
      body: JSON.stringify({ name: name.trim(), provider_type: type, config }),
    });
    setSaving(false);
    if (!r.ok) { const e2 = await r.json(); return setErr(e2.error || 'Failed'); }
    onDone();
  }

  return (
    <Modal title="Add Identity Provider" onClose={onClose}>
      <form style={S.form} onSubmit={submit}>
        <FormField label="Provider Type">
          <select style={S.input} value={type} onChange={e => setType(e.target.value)}>
            <option value="oidc">Generic OIDC</option>
            <option value="github">GitHub OAuth2</option>
            <option value="ldap">External LDAP / Keycloak</option>
          </select>
        </FormField>
        <FormField label="Display Name">
          <input style={S.input} value={name} onChange={e => setName(e.target.value)} placeholder="e.g. Company SSO" />
        </FormField>
        {type !== 'ldap' && <>
          <FormField label="Client ID">
            <input style={S.input} value={clientId} onChange={e => setClientId(e.target.value)} autoComplete="off" />
          </FormField>
          <FormField label="Client Secret">
            <input style={S.input} type="password" value={clientSecret} onChange={e => setClientSecret(e.target.value)} autoComplete="new-password" />
          </FormField>
          {type === 'oidc' && (
            <FormField label="Discovery URL">
              <input style={S.input} value={discoveryUrl} onChange={e => setDiscoveryUrl(e.target.value)}
                placeholder="https://accounts.google.com" />
            </FormField>
          )}
          <FormField label="Scope">
            <input style={S.input} value={scope} onChange={e => setScope(e.target.value)} />
          </FormField>
        </>}
        {type === 'ldap' && <>
          <FormField label="LDAP URL">
            <input style={S.input} value={ldapUrl} onChange={e => setLdapUrl(e.target.value)} placeholder="ldap://host:389" />
          </FormField>
          <FormField label="Bind DN">
            <input style={S.input} value={ldapBindDn} onChange={e => setLdapBindDn(e.target.value)} placeholder="cn=service,dc=example,dc=com" />
          </FormField>
          <FormField label="Bind Password">
            <input style={S.input} type="password" value={ldapBindPw} onChange={e => setLdapBindPw(e.target.value)} autoComplete="new-password" />
          </FormField>
          <FormField label="Base DN">
            <input style={S.input} value={ldapBaseDn} onChange={e => setLdapBaseDn(e.target.value)} placeholder="ou=People,dc=example,dc=com" />
          </FormField>
          <FormField label="User Filter">
            <input style={S.input} value={ldapFilter} onChange={e => setLdapFilter(e.target.value)} placeholder="(mail=%u)" />
          </FormField>
        </>}
        {err && <div style={S.formErr}>{err}</div>}
        <div style={S.formActions}>
          <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
          <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving…' : 'Add Provider'}</button>
        </div>
      </form>
    </Modal>
  );
}

// ── Directory Panel ────────────────────────────────────────────────────────────

const DIR_TABS = ['Status', 'Provision', 'FSMO', 'Sync', 'Join Script', 'Federation'];

function DirectoryPanel() {
  const [tab, setTab] = useState('Status');
  const [status, setStatus] = useState(null);
  const [fsmo, setFsmo] = useState(null);
  const [sync, setSync] = useState(null);
  const [loading, setLoading] = useState(true);
  const token = localStorage.getItem('fdm_token');
  const h = { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' };

  async function fetchAll() {
    setLoading(true);
    const [s, f, sy] = await Promise.all([
      fetch('/api/directory/status', { headers: h }).then(r => r.json()).catch(() => null),
      fetch('/api/directory/fsmo', { headers: h }).then(r => r.json()).catch(() => null),
      fetch('/api/directory/sync-status', { headers: h }).then(r => r.json()).catch(() => null),
    ]);
    setStatus(s); setFsmo(f); setSync(sy);
    setLoading(false);
  }

  useEffect(() => { fetchAll(); }, []);

  const ds = { maxWidth: 760 };
  const tabBar = {
    display: 'flex', gap: 2, marginBottom: 20, borderBottom: '1px solid var(--border)',
    overflowX: 'auto',
  };

  return (
    <div style={ds}>
      <div style={tabBar}>
        {DIR_TABS.map(t => (
          <button key={t} onClick={() => setTab(t)} style={{
            padding: '7px 14px', background: 'none', border: 'none',
            borderBottom: tab === t ? '2px solid var(--brand)' : '2px solid transparent',
            fontFamily: 'var(--font)', fontSize: 12, fontWeight: tab === t ? 600 : 400,
            color: tab === t ? 'var(--brand)' : 'var(--text-3)', cursor: 'pointer',
            whiteSpace: 'nowrap', marginBottom: -1,
          }}>
            {t}
          </button>
        ))}
      </div>

      {loading && <div style={{ color: 'var(--text-3)', fontSize: 13 }}>Loading…</div>}

      {!loading && tab === 'Status' && <DirStatus status={status} onRefresh={fetchAll} />}
      {!loading && tab === 'Provision' && <DirProvision headers={h} status={status} onDone={fetchAll} />}
      {!loading && tab === 'FSMO' && <DirFsmo fsmo={fsmo} headers={h} onDone={fetchAll} />}
      {!loading && tab === 'Sync' && <DirSync sync={sync} />}
      {!loading && tab === 'Join Script' && <DirJoinScript status={status} />}
      {!loading && tab === 'Federation' && <DirFederation status={status} />}
    </div>
  );
}

function DirStatus({ status, onRefresh }) {
  if (!status) return <DirError msg="Could not reach /api/directory/status" />;

  const s = status;
  const dot = (up) => (
    <span style={{
      display: 'inline-block', width: 8, height: 8, borderRadius: '50%', marginRight: 6,
      background: up ? '#16a34a' : '#dc2626',
      boxShadow: up ? '0 0 5px rgba(22,163,74,0.5)' : 'none',
    }} />
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* Main status card */}
      <div style={DC.card}>
        <div style={DC.cardHeader}>
          <span style={{ fontFamily: 'var(--font)', fontWeight: 700, fontSize: 14, color: 'var(--text-0)' }}>
            {dot(s.samba_running)}
            Active Directory DC — {s.provisioned ? 'Provisioned' : 'Not provisioned'}
          </span>
          <button className="btn btn-ghost" style={{ height: 28, fontSize: 12 }} onClick={onRefresh}>Refresh</button>
        </div>
        <div style={DC.grid}>
          <DirKV label="Mode" value={s.mode || '—'} />
          <DirKV label="Samba running" value={s.samba_running ? 'Yes' : 'No'} ok={s.samba_running} />
          <DirKV label="Provisioned" value={s.provisioned ? 'Yes' : 'No'} ok={s.provisioned} />
          {s.domain?.raw && <DirKV label="Domain level" value={s.domain.raw} />}
          {s.join_script_url && <DirKV label="Join script" value={s.join_script_url} code />}
        </div>
      </div>

      {/* Integrations */}
      <div style={DC.card}>
        <div style={DC.sectionTitle}>Integrations</div>
        <div style={DC.grid}>
          {Object.entries(s.integrations || {}).map(([k, v]) => (
            <DirKV key={k} label={k.replace(/_/g, ' ')} value={v ? 'Available' : 'Unavailable'} ok={v} />
          ))}
        </div>
      </div>

      {!s.provisioned && (
        <div style={{ ...DC.card, borderColor: 'rgba(245,158,11,0.4)', background: 'rgba(245,158,11,0.04)' }}>
          <div style={{ fontFamily: 'var(--font)', fontSize: 13, color: 'var(--text-1)', lineHeight: 1.6 }}>
            <strong style={{ color: 'var(--warn)' }}>No domain provisioned.</strong>{' '}
            Switch to the <strong>Provision</strong> tab to create a Samba 4 Active Directory domain on this server.
            Once provisioned, Windows, Mac, and Linux machines can join via Kerberos/LDAP.
          </div>
        </div>
      )}
    </div>
  );
}

function DirProvision({ headers, status, onDone }) {
  const [form, setForm] = useState({
    domain: 'faradaymail.online',
    realm: 'FARADAYMAIL',
    admin_password: '',
    dns_backend: 'SAMBA_INTERNAL',
    bind_ip: '',
  });
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const f = k => e => setForm(p => ({ ...p, [k]: e.target.value }));

  async function submit(e) {
    e.preventDefault();
    if (!confirm('Provision a new Samba AD domain? This is a one-time operation.')) return;
    setLoading(true); setResult(null);
    const body = { ...form };
    if (!body.bind_ip) delete body.bind_ip;
    const r = await fetch('/api/directory/provision', {
      method: 'POST', headers,
      body: JSON.stringify(body),
    });
    const data = await r.json();
    setResult({ ok: r.ok, data });
    setLoading(false);
    if (r.ok && data.ok) onDone();
  }

  const alreadyProvisioned = status?.provisioned;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {alreadyProvisioned && (
        <div style={{ ...DC.card, borderColor: 'rgba(22,163,74,0.3)' }}>
          <div style={{ fontFamily: 'var(--font)', fontSize: 13, color: '#16a34a' }}>
            Domain already provisioned. Re-provisioning will overwrite the existing domain configuration.
          </div>
        </div>
      )}

      <div style={DC.card}>
        <div style={DC.sectionTitle}>Provision Samba 4 Active Directory</div>
        <form onSubmit={submit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
            <div style={DC.field}>
              <label style={DC.label}>AD Domain (FQDN)</label>
              <input style={S.input} value={form.domain} onChange={f('domain')} placeholder="corp.example.com" required />
              <span style={DC.hint}>The full DNS name for the domain</span>
            </div>
            <div style={DC.field}>
              <label style={DC.label}>NetBIOS Realm</label>
              <input style={S.input} value={form.realm} onChange={f('realm')} placeholder="CORP"
                required pattern="[A-Z0-9-]{1,15}" title="1–15 uppercase letters/digits/hyphens"
                onInput={e => e.target.value = e.target.value.toUpperCase()} />
              <span style={DC.hint}>Short Windows workgroup name, max 15 chars</span>
            </div>
            <div style={DC.field}>
              <label style={DC.label}>Administrator Password</label>
              <input style={S.input} type="password" value={form.admin_password} onChange={f('admin_password')}
                required minLength={14} autoComplete="new-password" />
              <span style={DC.hint}>Min 14 chars — used for domain Administrator account</span>
            </div>
            <div style={DC.field}>
              <label style={DC.label}>DNS Backend</label>
              <select style={S.input} value={form.dns_backend} onChange={f('dns_backend')}>
                <option value="SAMBA_INTERNAL">SAMBA_INTERNAL (recommended)</option>
                <option value="BIND9_DLZ">BIND9_DLZ (external BIND)</option>
              </select>
              <span style={DC.hint}>SAMBA_INTERNAL embeds a DNS server</span>
            </div>
            <div style={DC.field}>
              <label style={DC.label}>Bind IP (optional)</label>
              <input style={S.input} value={form.bind_ip} onChange={f('bind_ip')} placeholder="0.0.0.0" />
              <span style={DC.hint}>Leave blank to bind all interfaces</span>
            </div>
          </div>

          <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', paddingTop: 4 }}>
            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading ? 'Provisioning…' : 'Provision Domain'}
            </button>
          </div>
        </form>
      </div>

      {result && (
        <div style={{ ...DC.card, borderColor: result.ok && result.data.ok ? 'rgba(22,163,74,0.4)' : 'rgba(245,158,11,0.4)' }}>
          <div style={DC.sectionTitle}>{result.ok && result.data.ok ? 'Provisioned' : result.data.reason === 'not_root' ? 'Manual execution required' : 'Error'}</div>
          {result.data.message && (
            <pre style={{ fontFamily: 'monospace', fontSize: 12, color: 'var(--text-1)', background: 'var(--bg-nav)', padding: 12, borderRadius: 'var(--radius)', overflowX: 'auto', margin: '8px 0 0', lineHeight: 1.5 }}>
              {result.data.message}
            </pre>
          )}
          {result.data.manual_command && (
            <div style={{ marginTop: 12 }}>
              <div style={DC.label}>Run this on the server as root:</div>
              <code style={{ display: 'block', fontFamily: 'monospace', fontSize: 12, background: 'var(--bg-nav)', padding: '8px 12px', borderRadius: 'var(--radius)', marginTop: 6, color: 'var(--text-0)', userSelect: 'all' }}>
                {result.data.manual_command}
              </code>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function DirFsmo({ fsmo, headers, onDone }) {
  const [transferForm, setTransferForm] = useState(null);
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState('');

  const ROLES = [
    { key: 'pdc_emulator', label: 'PDC Emulator', desc: 'Time sync, password changes, Group Policy' },
    { key: 'rid_master', label: 'RID Master', desc: 'Allocates security ID pools' },
    { key: 'infrastructure_master', label: 'Infrastructure Master', desc: 'Cross-domain object references' },
    { key: 'schema_master', label: 'Schema Master', desc: 'AD schema changes (forest-wide)' },
    { key: 'domain_naming_master', label: 'Domain Naming Master', desc: 'Add/remove domains (forest-wide)' },
  ];

  const roleMap = { pdc_emulator: 'pdc', rid_master: 'rid', infrastructure_master: 'infrastructure', schema_master: 'schema', domain_naming_master: 'naming' };

  async function doTransfer(e) {
    e.preventDefault();
    setLoading(true); setMsg('');
    const r = await fetch('/api/directory/fsmo/transfer', {
      method: 'POST', headers,
      body: JSON.stringify({ role: roleMap[transferForm.key], target_dc: transferForm.target }),
    });
    const data = await r.json();
    setMsg(r.ok ? `✓ Transferred ${transferForm.label} to ${transferForm.target}` : (data.error || 'Transfer failed'));
    setLoading(false);
    if (r.ok) { setTransferForm(null); onDone(); }
  }

  const roles = fsmo?.roles || {};
  const notConfigured = Object.values(roles).every(v => v === 'not_configured' || !v);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {fsmo?.error && (
        <div style={{ ...DC.card, borderColor: 'rgba(220,38,38,0.3)' }}>
          <div style={{ fontFamily: 'var(--font)', fontSize: 13, color: 'var(--danger)' }}>
            {fsmo.error}
          </div>
        </div>
      )}

      {notConfigured && !fsmo?.error && (
        <div style={{ ...DC.card, borderColor: 'rgba(245,158,11,0.3)' }}>
          <div style={{ fontFamily: 'var(--font)', fontSize: 13, color: 'var(--text-2)' }}>
            Samba not provisioned — FSMO roles are unavailable. Provision a domain first.
          </div>
        </div>
      )}

      <div style={DC.card}>
        <div style={DC.sectionTitle}>FSMO Role Holders</div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          {ROLES.map(role => {
            const holder = roles[role.key];
            const isConfigured = holder && holder !== 'not_configured';
            return (
              <div key={role.key} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '10px 0', borderBottom: '1px solid var(--border-light)' }}>
                <div style={{ flex: 1 }}>
                  <div style={{ fontFamily: 'var(--font)', fontSize: 13, fontWeight: 600, color: 'var(--text-0)' }}>{role.label}</div>
                  <div style={{ fontFamily: 'var(--font)', fontSize: 11, color: 'var(--text-3)', marginTop: 1 }}>{role.desc}</div>
                </div>
                <div style={{ fontFamily: 'monospace', fontSize: 12, color: isConfigured ? 'var(--text-0)' : 'var(--text-3)', minWidth: 140, textAlign: 'right' }}>
                  {isConfigured ? holder : '—'}
                </div>
                {isConfigured && (
                  <button className="btn btn-ghost" style={{ height: 26, fontSize: 11, padding: '0 10px' }}
                    onClick={() => setTransferForm({ key: role.key, label: role.label, target: '' })}>
                    Transfer
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {transferForm && (
        <div style={DC.card}>
          <div style={DC.sectionTitle}>Transfer: {transferForm.label}</div>
          <form onSubmit={doTransfer} style={{ display: 'flex', gap: 10, alignItems: 'flex-end' }}>
            <div style={{ flex: 1, ...DC.field }}>
              <label style={DC.label}>Target DC hostname or IP</label>
              <input style={S.input} value={transferForm.target}
                onChange={e => setTransferForm(p => ({ ...p, target: e.target.value }))}
                placeholder="dc2.faradaymail.online" required />
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              <button type="button" className="btn btn-ghost" onClick={() => setTransferForm(null)}>Cancel</button>
              <button type="submit" className="btn btn-primary" disabled={loading}>{loading ? 'Transferring…' : 'Transfer'}</button>
            </div>
          </form>
          {msg && <div style={{ marginTop: 10, fontFamily: 'var(--font)', fontSize: 12, color: msg.startsWith('✓') ? '#16a34a' : 'var(--danger)' }}>{msg}</div>}
        </div>
      )}
    </div>
  );
}

function DirSync({ sync }) {
  if (!sync) return <DirError msg="Could not reach /api/directory/sync-status" />;

  const sources = sync.by_source || {};

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div style={DC.card}>
        <div style={DC.sectionTitle}>User Population</div>
        <div style={{ display: 'flex', gap: 24, flexWrap: 'wrap', marginBottom: 16 }}>
          <BigStat label="Total active" value={sync.total_users ?? '—'} />
          <BigStat label="Local accounts" value={sources.local ?? 0} />
          <BigStat label="LDAP / AD" value={sources.ldap_ad ?? 0} />
          <BigStat label="OIDC" value={sources.oidc ?? 0} />
          <BigStat label="SCIM" value={sources.scim ?? 0} />
        </div>
      </div>

      <div style={DC.card}>
        <div style={DC.sectionTitle}>Connection Modes</div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {Object.entries(sync.directory_modes || {}).map(([k, v]) => (
            <div key={k} style={{ display: 'flex', gap: 12, padding: '7px 0', borderBottom: '1px solid var(--border-light)' }}>
              <span style={{ fontFamily: 'var(--font)', fontSize: 12, color: 'var(--text-3)', width: 120, flexShrink: 0 }}>{k.replace(/_/g, ' ')}</span>
              <span style={{ fontFamily: 'var(--font)', fontSize: 12, color: 'var(--text-1)' }}>{v}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function DirJoinScript({ status }) {
  const [script, setScript] = useState(null);
  const [loading, setLoading] = useState(false);
  const token = localStorage.getItem('fdm_token');

  async function fetchScript() {
    setLoading(true);
    const r = await fetch('/api/directory/join-script', {
      headers: { Authorization: `Bearer ${token}` },
    });
    const text = await r.text();
    setScript(text);
    setLoading(false);
  }

  function copyScript() {
    navigator.clipboard.writeText(script).catch(() => {});
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div style={DC.card}>
        <div style={DC.sectionTitle}>Linux Domain Join Script</div>
        <div style={{ fontFamily: 'var(--font)', fontSize: 13, color: 'var(--text-2)', marginBottom: 14, lineHeight: 1.6 }}>
          Fetches and runs the FaraDayMail domain join script on any Ubuntu, Debian, RHEL, or Arch Linux machine.
          Installs SSSD + realm, configures Kerberos, and joins the machine to the AD domain.
        </div>
        {!status?.provisioned && (
          <div style={{ fontFamily: 'var(--font)', fontSize: 12, color: 'var(--warn)', marginBottom: 12 }}>
            Domain not yet provisioned — join script will reference the configured domain but may not connect.
          </div>
        )}
        <div style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
          <button className="btn btn-primary" onClick={fetchScript} disabled={loading}>
            {loading ? 'Fetching…' : 'Fetch Script'}
          </button>
          {script && (
            <button className="btn btn-ghost" onClick={copyScript}>Copy to clipboard</button>
          )}
        </div>
        <div style={{ fontFamily: 'var(--font)', fontSize: 12, color: 'var(--text-3)', marginTop: 8, lineHeight: 1.6 }}>
          Or run directly on the target machine:
          <code style={{ display: 'block', marginTop: 6, fontFamily: 'monospace', fontSize: 12, background: 'var(--bg-nav)', padding: '8px 12px', borderRadius: 'var(--radius)', color: 'var(--text-0)', userSelect: 'all' }}>
            curl -sf {window.location.origin}/api/directory/join-script | sudo bash
          </code>
        </div>
      </div>

      {script && (
        <div style={DC.card}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
            <div style={DC.sectionTitle}>Script Preview</div>
            <button className="btn btn-ghost" style={{ height: 26, fontSize: 11 }} onClick={copyScript}>Copy</button>
          </div>
          <pre style={{
            fontFamily: 'monospace', fontSize: 11, color: 'var(--text-1)',
            background: 'var(--bg-nav)', padding: 14, borderRadius: 'var(--radius)',
            overflowX: 'auto', maxHeight: 400, overflowY: 'auto', lineHeight: 1.55,
            margin: 0,
          }}>
            {script}
          </pre>
        </div>
      )}
    </div>
  );
}

function DirFederation({ status }) {
  const domain = status?.domain?.provisioned ? 'faradaymail.online' : 'faradaymail.online';
  const dc = Object.assign({ parts: domain.split('.') }, {});
  const baseDn = domain.split('.').map(p => `dc=${p}`).join(',');
  const adminDn = `cn=Administrator,cn=Users,${baseDn}`;
  const usersDn = `cn=Users,${baseDn}`;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div style={DC.card}>
        <div style={DC.sectionTitle}>LDAP / AD Connection Details</div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 0 }}>
          {[
            ['Base DN', baseDn],
            ['Admin DN', adminDn],
            ['Users DN', usersDn],
            ['Groups DN', `cn=Groups,${baseDn}`],
            ['LDAP port', '389 (plain / STARTTLS)'],
            ['LDAPS port', '636 (TLS)'],
            ['Kerberos realm', domain.toUpperCase()],
            ['User filter', '(objectClass=person)'],
            ['Username attr', 'sAMAccountName'],
            ['Email attr', 'mail'],
            ['Display name', 'displayName'],
          ].map(([k, v]) => (
            <div key={k} style={{ display: 'flex', gap: 12, padding: '8px 0', borderBottom: '1px solid var(--border-light)' }}>
              <span style={{ fontFamily: 'var(--font)', fontSize: 12, color: 'var(--text-3)', width: 150, flexShrink: 0 }}>{k}</span>
              <code style={{ fontFamily: 'monospace', fontSize: 12, color: 'var(--text-0)', wordBreak: 'break-all' }}>{v}</code>
            </div>
          ))}
        </div>
      </div>

      <div style={DC.card}>
        <div style={DC.sectionTitle}>App Integration Guides</div>
        {[
          { name: 'Nextcloud', color: '#0082c9', steps: [
            'Settings → Administration → LDAP / AD integration',
            `Server: ${window.location.hostname}:389  Base DN: ${baseDn}`,
            `Bind DN: ${adminDn}  — use your AD Administrator password`,
            'User filter: (objectClass=person)',
            'Username attr: sAMAccountName  Display: displayName  Email: mail',
          ]},
          { name: 'Gitea', color: '#609926', steps: [
            'Admin → Authentication Sources → Add LDAP (via BindDN)',
            `Host: ${window.location.hostname}  Port: 389  Base DN: ${baseDn}`,
            `Bind DN: ${adminDn}`,
            'User search: (sAMAccountName=%s)',
            'Username: sAMAccountName  Email: mail  Display: displayName',
          ]},
          { name: 'Keycloak', color: '#4D4D4D', steps: [
            'User Federation → Add provider → Active Directory',
            `Connection URL: ldap://${window.location.hostname}:389`,
            `Bind DN: ${adminDn}  Users DN: ${usersDn}`,
            'Username attr: sAMAccountName  RDN: cn  UUID: objectGUID',
            'User object classes: person, organizationalPerson, user',
          ]},
          { name: 'Jenkins', color: '#D33833', steps: [
            'Manage Jenkins → Configure Security → LDAP',
            `Server: ${window.location.hostname}:389  Root DN: ${baseDn}`,
            `Manager DN: ${adminDn}`,
            'User search: sAMAccountName={0}  Group base: cn=Groups',
          ]},
          { name: 'Grafana', color: '#F46800', steps: [
            '[auth.ldap] enabled = true  host = ' + window.location.hostname,
            `base_dn = ${baseDn}  bind_dn = ${adminDn}`,
            'search_filter = (sAMAccountName=%s)  search_base_dns = [' + usersDn + ']',
            'username = sAMAccountName  name = displayName  email = mail',
          ]},
          { name: 'GitLab', color: '#FC6D26', steps: [
            'Admin Area → Settings → General → Sign-in restrictions → LDAP',
            `host: ${window.location.hostname}  port: 389  base: ${baseDn}`,
            `bind_dn: ${adminDn}`,
            'uid: sAMAccountName  encryption: plain  verify_certificates: false',
          ]},
        ].map(app => <FedApp key={app.name} {...app} />)}
      </div>
    </div>
  );
}

function FedApp({ name, color, steps }) {
  const [open, setOpen] = useState(false);
  return (
    <div style={{ marginBottom: 6 }}>
      <button type="button" onClick={() => setOpen(o => !o)} style={{
        display: 'flex', alignItems: 'center', gap: 10, width: '100%',
        background: 'var(--bg-nav)', border: '1px solid var(--border)',
        borderRadius: 'var(--radius)', padding: '9px 14px', cursor: 'pointer',
        fontFamily: 'var(--font)', fontSize: 13, fontWeight: 500, color: 'var(--text-0)',
      }}>
        <span style={{ width: 9, height: 9, borderRadius: '50%', background: color, flexShrink: 0 }} />
        {name}
        <span style={{ marginLeft: 'auto', color: 'var(--text-3)', fontSize: 11 }}>{open ? '▲' : '▼'}</span>
      </button>
      {open && (
        <div style={{ border: '1px solid var(--border)', borderTop: 'none', borderRadius: '0 0 var(--radius) var(--radius)', padding: '10px 14px', background: 'var(--bg-pane)' }}>
          <ol style={{ margin: 0, padding: '0 0 0 20px', fontFamily: 'monospace', fontSize: 12, color: 'var(--text-1)', lineHeight: 1.8 }}>
            {steps.map((s, i) => <li key={i}>{s}</li>)}
          </ol>
        </div>
      )}
    </div>
  );
}

function DirKV({ label, value, ok, code }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
      <span style={{ fontFamily: 'var(--font)', fontSize: 10, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--text-3)' }}>{label}</span>
      {code
        ? <code style={{ fontFamily: 'monospace', fontSize: 11, color: 'var(--text-0)', wordBreak: 'break-all' }}>{value}</code>
        : <span style={{ fontFamily: 'var(--font)', fontSize: 13, color: ok === true ? '#16a34a' : ok === false ? '#dc2626' : 'var(--text-0)', fontWeight: 500 }}>{value}</span>
      }
    </div>
  );
}

function BigStat({ label, value }) {
  return (
    <div>
      <div style={{ fontFamily: 'monospace', fontSize: 28, fontWeight: 500, color: 'var(--text-0)', lineHeight: 1, fontVariantNumeric: 'tabular-nums' }}>{value}</div>
      <div style={{ fontFamily: 'var(--font)', fontSize: 11, color: 'var(--text-3)', marginTop: 4 }}>{label}</div>
    </div>
  );
}

function DirError({ msg }) {
  return (
    <div style={{ ...DC.card, borderColor: 'rgba(220,38,38,0.3)' }}>
      <div style={{ fontFamily: 'var(--font)', fontSize: 13, color: 'var(--danger)' }}>{msg}</div>
    </div>
  );
}

const DC = {
  card: {
    background: 'var(--bg-pane)', border: '1px solid var(--border)',
    borderRadius: 'var(--radius-lg)', padding: '18px 20px',
  },
  cardHeader: {
    display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14,
  },
  sectionTitle: {
    fontFamily: 'var(--font)', fontSize: 11, fontWeight: 700,
    textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--text-3)', marginBottom: 12,
  },
  grid: {
    display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '14px 20px',
  },
  field: { display: 'flex', flexDirection: 'column', gap: 4 },
  label: {
    fontFamily: 'var(--font)', fontSize: 11, fontWeight: 600,
    textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--text-2)',
  },
  hint: { fontFamily: 'var(--font)', fontSize: 11, color: 'var(--text-3)', marginTop: 2 },
};

// ── Import / Export Panel ──────────────────────────────────────────────────────

// ── Node Health Dashboard ──────────────────────────────────────────────────────

const NODES = [
  { label: 'DE (Frankfurt)', url: null },    // current node — fetched via relative URL
  { label: 'LA (Los Angeles)', url: 'https://mail.mesatoshoreauto.com' }, // second node
];

function NodeHealthPanel({ headers }) {
  const [nodes, setNodes] = useState(NODES.map(n => ({ ...n, data: null, error: null, loading: true })));
  const intervalRef = useRef(null);

  async function fetchAll() {
    const updated = await Promise.all(NODES.map(async (n, i) => {
      try {
        const base = n.url || '';
        const r = await fetch(`${base}/api/admin/node-health`, { headers });
        const data = await r.json();
        return { ...n, data, error: null, loading: false };
      } catch (e) {
        return { ...n, data: null, error: e.message, loading: false };
      }
    }));
    setNodes(updated);
  }

  useEffect(() => {
    fetchAll();
    intervalRef.current = setInterval(fetchAll, 10000);
    return () => clearInterval(intervalRef.current);
  }, []);

  return (
    <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', alignItems: 'flex-start' }}>
      {nodes.map((n, i) => <NodeCard key={i} node={n} />)}
    </div>
  );
}

function NodeCard({ node }) {
  const d = node.data;

  function pct(used, total) {
    if (!total) return 0;
    return Math.round(100 * used / total);
  }

  function fmtBytes(b) {
    if (!b) return '—';
    if (b >= 1e9) return (b / 1e9).toFixed(1) + ' GB';
    if (b >= 1e6) return (b / 1e6).toFixed(1) + ' MB';
    return (b / 1e3).toFixed(0) + ' KB';
  }

  function fmtUptime(s) {
    if (!s) return '—';
    const d = Math.floor(s / 86400);
    const h = Math.floor((s % 86400) / 3600);
    const m = Math.floor((s % 3600) / 60);
    return d > 0 ? `${d}d ${h}h` : h > 0 ? `${h}h ${m}m` : `${m}m`;
  }

  const cardStyle = {
    background: 'var(--bg-pane)', border: '1px solid var(--border)',
    borderRadius: 'var(--radius-lg)', padding: '18px 20px', flex: '1 1 340px', minWidth: 300,
  };

  if (node.loading) return (
    <div style={cardStyle}>
      <NodeCardTitle label={node.label} online={null} />
      <div style={{ color: 'var(--text-3)', fontSize: 13, marginTop: 12 }}>Loading…</div>
    </div>
  );

  if (node.error || !d) return (
    <div style={{ ...cardStyle, borderColor: 'rgba(220,38,38,0.3)' }}>
      <NodeCardTitle label={node.label} online={false} />
      <div style={{ color: '#dc2626', fontSize: 12, marginTop: 8 }}>{node.error || 'No data'}</div>
    </div>
  );

  const memPct  = pct(d.mem?.used, d.mem?.total);
  const diskPct = pct(d.disk?.used, d.disk?.total);
  const dataPct = d.dataDisk ? pct(d.dataDisk?.used, d.dataDisk?.total) : null;

  return (
    <div style={cardStyle}>
      <NodeCardTitle label={node.label} online={true} hostname={d.hostname} />

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px 16px', marginTop: 14 }}>
        <Stat label="Uptime"    value={fmtUptime(d.uptime)} />
        <Stat label="CPU cores" value={d.cpu?.count} />
        <Stat label="Load 1m"   value={d.cpu?.load?.l1} />
        <Stat label="Load 5m"   value={d.cpu?.load?.l5} />
      </div>

      <div style={{ marginTop: 14, display: 'flex', flexDirection: 'column', gap: 10 }}>
        <MeterRow label="RAM" pct={memPct}
          detail={`${fmtBytes(d.mem?.used)} / ${fmtBytes(d.mem?.total)}`}
          color={memPct > 85 ? '#dc2626' : memPct > 65 ? '#f59e0b' : '#16a34a'} />
        <MeterRow label="Disk /" pct={diskPct}
          detail={`${fmtBytes(d.disk?.used)} / ${fmtBytes(d.disk?.total)}`}
          color={diskPct > 85 ? '#dc2626' : diskPct > 65 ? '#f59e0b' : '#16a34a'} />
        {dataPct !== null && (
          <MeterRow label="Data" pct={dataPct}
            detail={`${fmtBytes(d.dataDisk?.used)} / ${fmtBytes(d.dataDisk?.total)}`}
            color={dataPct > 85 ? '#dc2626' : dataPct > 65 ? '#f59e0b' : '#16a34a'} />
        )}
      </div>

      {d.containers?.length > 0 && (
        <div style={{ marginTop: 14 }}>
          <div style={{ fontFamily: 'var(--font)', fontSize: 10, fontWeight: 700, color: 'var(--text-3)', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 8 }}>
            Containers ({d.containers.filter(c => c.up).length}/{d.containers.length} up)
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            {d.containers.map(c => (
              <div key={c.name} style={{ display: 'flex', alignItems: 'center', gap: 8, fontFamily: 'var(--font)', fontSize: 12 }}>
                <span style={{ width: 7, height: 7, borderRadius: '50%', flexShrink: 0,
                  background: c.up ? '#16a34a' : '#dc2626', boxShadow: c.up ? '0 0 4px rgba(22,163,74,0.5)' : 'none' }} />
                <span style={{ flex: 1, color: 'var(--text-0)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {c.name.replace(/^faradaymail-|-\d+$/g, '')}
                </span>
                <span style={{ color: 'var(--text-3)', fontSize: 11 }}>{c.status?.slice(0, 20)}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      <div style={{ marginTop: 12, fontFamily: 'var(--font)', fontSize: 10, color: 'var(--text-3)' }}>
        Updated {d.timestamp ? new Date(d.timestamp).toLocaleTimeString() : '—'}
      </div>
    </div>
  );
}

function NodeCardTitle({ label, online, hostname }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
      {online !== null && (
        <span style={{ width: 8, height: 8, borderRadius: '50%', flexShrink: 0,
          background: online ? '#16a34a' : '#dc2626',
          boxShadow: online ? '0 0 6px rgba(22,163,74,0.6)' : 'none' }} />
      )}
      <span style={{ fontFamily: 'var(--font)', fontWeight: 700, fontSize: 14, color: 'var(--text-0)' }}>{label}</span>
      {hostname && <span style={{ fontFamily: 'monospace', fontSize: 11, color: 'var(--text-3)' }}>{hostname}</span>}
    </div>
  );
}

function Stat({ label, value }) {
  return (
    <div>
      <div style={{ fontFamily: 'var(--font)', fontSize: 10, fontWeight: 600, color: 'var(--text-3)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>{label}</div>
      <div style={{ fontFamily: 'monospace', fontSize: 14, color: 'var(--text-0)', fontVariantNumeric: 'tabular-nums', marginTop: 2 }}>{value ?? '—'}</div>
    </div>
  );
}

function MeterRow({ label, pct, detail, color }) {
  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
        <span style={{ fontFamily: 'var(--font)', fontSize: 11, fontWeight: 600, color: 'var(--text-2)' }}>{label}</span>
        <span style={{ fontFamily: 'monospace', fontSize: 11, color: 'var(--text-3)', fontVariantNumeric: 'tabular-nums' }}>
          {pct}% · {detail}
        </span>
      </div>
      <div style={{ height: 5, borderRadius: 3, background: 'var(--border)', overflow: 'hidden' }}>
        <div style={{ height: '100%', width: `${Math.min(pct, 100)}%`, background: color, borderRadius: 3,
          transition: 'width 0.4s ease' }} />
      </div>
    </div>
  );
}

function ImportExportPanel({ headers }) {
  const pass = localStorage.getItem('fdm_pass') || '';
  const mailHeaders = { ...headers, 'X-Mail-Password': pass };

  const [folders, setFolders] = useState([]);
  const [exportFolder, setExportFolder] = useState('INBOX');
  const [importFolder, setImportFolder] = useState('INBOX');
  const [importing, setImporting] = useState(false);
  const [status, setStatus] = useState('');

  useEffect(() => {
    if (!pass) return;
    fetch('/api/mail/export/folders', { headers: mailHeaders })
      .then(r => r.ok ? r.json() : [])
      .then(f => setFolders(Array.isArray(f) ? f : []));
  }, []);

  function doExport(format = 'mbox') {
    if (!pass) return setStatus('Not logged in with a mail password. Please log out and log back in.');
    const safe   = exportFolder.replace(/\//g, '_');
    const fParam = encodeURIComponent(exportFolder);
    const urlMap = { mbox: `/api/mail/export?folder=${fParam}`, zip: `/api/mail/export/zip?folder=${fParam}`, pst: `/api/mail/export/pst?folder=${fParam}` };
    const nameMap = { mbox: `${safe}.mbox`, zip: `${safe}_mail.zip`, pst: `${safe}.pst` };
    const url = urlMap[format]; if (!url) return;
    setStatus('Exporting…');
    fetch(url, { headers: mailHeaders }).then(async r => {
      if (!r.ok) return setStatus('Export failed: ' + (await r.json().then(j => j.error).catch(() => r.status)));
      const blob = await r.blob();
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = nameMap[format];
      document.body.appendChild(a); a.click(); a.remove();
      URL.revokeObjectURL(a.href);
      setStatus(`Downloaded ${a.download}.`);
    }).catch(() => setStatus('Export failed.'));
  }

  async function doImportMbox(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setImporting(true);
    setStatus(`Importing ${file.name}…`);
    try {
      const text = await file.text();
      const r = await fetch(`/api/mail/import?folder=${encodeURIComponent(importFolder)}`, {
        method: 'POST',
        headers: { ...mailHeaders, 'Content-Type': 'text/plain' },
        body: text,
      });
      const j = await r.json().catch(() => ({}));
      setStatus(r.ok ? `✓ Imported ${j.imported ?? '?'} messages (${j.errors ?? 0} errors).` : (j.error || 'Import failed.'));
    } catch (err) { setStatus('Error: ' + err.message); }
    setImporting(false);
    e.target.value = '';
  }

  async function doImportPst(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setImporting(true);
    setStatus(`Parsing ${file.name} (${(file.size / 1e6).toFixed(1)} MB)…`);
    try {
      const buf = await file.arrayBuffer();
      const r = await fetch(`/api/mail/import/pst?folder=${encodeURIComponent(importFolder)}`, {
        method: 'POST',
        headers: { ...mailHeaders, 'Content-Type': 'application/octet-stream' },
        body: buf,
      });
      const j = await r.json().catch(() => ({}));
      if (r.status === 403) {
        setStatus('PST import is not enabled for your account. An admin needs to enable it in Users → PST column.');
      } else {
        setStatus(r.ok
          ? `✓ PST imported: ${j.imported ?? '?'} messages across folders (${j.errors ?? 0} errors).`
          : (j.error || 'PST import failed.'));
      }
    } catch (err) { setStatus('Error: ' + err.message); }
    setImporting(false);
    e.target.value = '';
  }

  const card = { background: 'var(--bg-pane)', border: '1px solid var(--border)', borderRadius: 'var(--radius-lg)', padding: '20px 24px' };
  const title = { fontFamily: 'var(--font)', fontSize: 14, fontWeight: 600, color: 'var(--text-0)', marginBottom: 14 };
  const hint  = { fontFamily: 'var(--font)', fontSize: 11, color: 'var(--text-3)', marginTop: 10, lineHeight: 1.6 };

  const FolderSelect = ({ value, onChange }) => (
    <select style={{ ...S.input, marginTop: 5 }} value={value} onChange={e => onChange(e.target.value)}>
      {folders.length ? folders.map(f => <option key={f} value={f}>{f}</option>) : <option value="INBOX">INBOX</option>}
    </select>
  );

  return (
    <div style={{ maxWidth: 640, display: 'flex', flexDirection: 'column', gap: 20 }}>

      {/* Export */}
      <div style={card}>
        <div style={title}>Export mailbox folder</div>
        <div style={{ display: 'flex', gap: 10, alignItems: 'flex-end', flexWrap: 'wrap' }}>
          <div style={{ flex: 1, minWidth: 160 }}>
            <label style={S.fieldLabel}>Folder to export</label>
            <FolderSelect value={exportFolder} onChange={setExportFolder} />
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button className="btn btn-ghost" onClick={() => doExport('mbox')} style={{ height: 36 }}
              title="Standard mbox format — works with Thunderbird, Apple Mail, mutt">
              .mbox
            </button>
            <button className="btn btn-ghost" onClick={() => doExport('zip')} style={{ height: 36 }}
              title="ZIP of .eml files — drag individual files into Outlook or Thunderbird">
              .eml ZIP
            </button>
            <button className="btn btn-primary" onClick={() => doExport('pst')} style={{ height: 36 }}
              title="Native Microsoft PST file — opens directly in Outlook via File → Open">
              .pst (Outlook native)
            </button>
          </div>
        </div>
        <div style={hint}>
          <strong>.mbox</strong> — Thunderbird, Apple Mail, Evolution, Gmail import. One file, all messages.<br/>
          <strong>.eml ZIP</strong> — Individual emails in a ZIP with folder structure. In Outlook: extract ZIP → drag .eml
          files into any Outlook folder, or use File → Open → Email Message. In Thunderbird: ImportExportTools NG
          → Import all .eml files from directory.
        </div>
      </div>

      {/* Import mbox / eml */}
      <div style={card}>
        <div style={title}>Import — mbox / .eml (Apple Mail, Thunderbird, Gmail takeout)</div>
        <div style={{ display: 'flex', gap: 10, alignItems: 'flex-end', flexWrap: 'wrap' }}>
          <div style={{ flex: 1, minWidth: 160 }}>
            <label style={S.fieldLabel}>Destination folder</label>
            <FolderSelect value={importFolder} onChange={setImportFolder} />
          </div>
          <label className="btn btn-ghost" style={{ height: 36, cursor: 'pointer', display: 'inline-flex', alignItems: 'center' }}>
            {importing ? 'Importing…' : 'Choose .mbox / .eml'}
            <input type="file" accept=".mbox,.eml,.txt,message/rfc822" style={{ display: 'none' }} disabled={importing} onChange={doImportMbox} />
          </label>
        </div>
        <div style={hint}>
          <strong>Apple Mail:</strong> File → Export Mailbox → choose .mbox ·
          <strong> Thunderbird:</strong> ImportExportTools NG → Export folder ·
          <strong> Gmail:</strong> Google Takeout → select Mail → .mbox
        </div>
      </div>

      {/* Import PST */}
      <div style={{ ...card, borderColor: 'rgba(124,58,237,0.25)' }}>
        <div style={title}>Import — .pst (Outlook / Exchange)</div>
        <div style={{ display: 'flex', gap: 10, alignItems: 'flex-end', flexWrap: 'wrap' }}>
          <div style={{ flex: 1, minWidth: 160 }}>
            <label style={S.fieldLabel}>Default destination folder</label>
            <FolderSelect value={importFolder} onChange={setImportFolder} />
          </div>
          <label className="btn btn-ghost" style={{ height: 36, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', borderColor: 'rgba(124,58,237,0.4)', color: '#7C3AED' }}>
            {importing ? 'Importing…' : 'Choose .pst'}
            <input type="file" accept=".pst" style={{ display: 'none' }} disabled={importing} onChange={doImportPst} />
          </label>
        </div>
        <div style={hint}>
          PST folders (Sent Items, Drafts, etc.) are mapped automatically to the correct IMAP folder.
          Large PSTs may take a minute. <strong>PST import must be enabled per-user by an admin</strong> (Users tab → PST column).
        </div>
      </div>

      {status && (
        <div style={{ fontFamily: 'var(--font)', fontSize: 13, color: 'var(--text-0)', background: 'var(--bg-nav)', border: '1px solid var(--border)', borderRadius: 'var(--radius)', padding: '10px 14px' }}>
          {status}
        </div>
      )}
    </div>
  );
}
