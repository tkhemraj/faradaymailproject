import { useNavigate, useLocation } from 'react-router-dom';

export default function NavStrip({ user }) {
  const navigate  = useNavigate();
  const { pathname } = useLocation();
  const active = (p) => pathname.startsWith(p);

  return (
    <nav style={S.strip}>
      <NavItem icon={<MailIcon />}     label="Mail"     active={active('/mail')}     onClick={() => navigate('/mail')} />
      <NavItem icon={<CalendarIcon />} label="Calendar" active={active('/calendar')} onClick={() => navigate('/calendar')} />
      <NavItem icon={<RulesIcon />}    label="Rules"    active={active('/rules')}    onClick={() => navigate('/rules')} />
      <NavItem icon={<FilesIcon />}    label="Files"    active={active('/files')}    onClick={() => navigate('/files')} />
      <NavItem icon={<TeamsIcon />}    label="Teams"    active={active('/teams')}    onClick={() => navigate('/teams')} />
      <div style={{ flex: 1 }} />
      {user?.admin && (
        <NavItem icon={<ShieldIcon />}  label="Security" active={active('/compliance')} onClick={() => navigate('/compliance')} />
      )}
      {user?.admin && (
        <NavItem icon={<AdminIcon />} label="Admin" active={active('/admin')} onClick={() => navigate('/admin')} />
      )}
      <div style={S.copyright} title="© 2026 Tarique Khemraj">tk</div>
    </nav>
  );
}

function NavItem({ icon, label, active, onClick }) {
  return (
    <button
      className={`fdm-nav-item${active ? ' active' : ''}`}
      style={{ color: active ? '#fff' : 'rgba(255,255,255,0.5)' }}
      title={label}
      onClick={onClick}
    >
      {icon}
    </button>
  );
}

function MailIcon() {
  return <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="4" width="20" height="16" rx="2.5"/><path d="m22 7-10 7L2 7"/></svg>;
}
function CalendarIcon() {
  return <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/></svg>;
}
function RulesIcon() {
  return <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M3 6h18M3 12h12M3 18h8"/><path d="m16 16 3 3 3-3"/><line x1="19" y1="12" x2="19" y2="19"/></svg>;
}
function FilesIcon() {
  return <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>;
}
function TeamsIcon() {
  return <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>;
}
function AdminIcon() {
  return <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="8" r="4"/><path d="M4 20c0-4 3.6-7 8-7s8 3 8 7"/></svg>;
}
function ShieldIcon() {
  return <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>;
}

const S = {
  strip: {
    width: 'var(--nav-w)', display: 'flex', flexDirection: 'column', alignItems: 'center',
    padding: '10px 0 8px', background: 'var(--bg-nav-2)', borderRight: '1px solid var(--border)',
    gap: 4, flexShrink: 0,
  },
  copyright: {
    fontSize: 9, fontWeight: 700, color: 'rgba(255,255,255,0.18)', letterSpacing: '0.08em',
    textTransform: 'uppercase', marginTop: 4, userSelect: 'none', cursor: 'default',
  },
};
