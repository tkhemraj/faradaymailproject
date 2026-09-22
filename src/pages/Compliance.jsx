// FaraDayShield — CMMC compliance posture, immutable audit log, forensics
import { useState, useEffect, useRef } from 'react';
import NavStrip from '../components/NavStrip.jsx';
import TopBar from '../components/TopBar.jsx';
import { useAuth } from '../hooks/useAuth.jsx';

const token = () => localStorage.getItem('fdm_token');
const hdrs  = () => ({ Authorization: `Bearer ${token()}` });

// civilian domain name overrides
const CIVIL_DOMAINS = {
  AC: 'Who Gets In', AU: 'Activity Logs', IA: 'Identity & Login',
  SC: 'Data Protection', CM: 'System Setup', MP: 'File Security', SI: 'Threat Defense',
};

const DOMAIN_COLORS = {
  AC: '#6366f1', AU: '#06b6d4', IA: '#8b5cf6',
  SC: '#10b981', CM: '#f59e0b', MP: '#ec4899', SI: '#ef4444',
};

const STATUS_META = {
  IMPLEMENTED:    { label: 'Implemented',     color: '#10b981', bg: 'rgba(16,185,129,0.12)' },
  PARTIAL:        { label: 'Partial',         color: '#f59e0b', bg: 'rgba(245,158,11,0.12)' },
  NOT_ASSESSED:   { label: 'Not Assessed',    color: '#6b7280', bg: 'rgba(107,114,128,0.12)' },
  NOT_CONFIGURED: { label: 'Not Configured',  color: '#ef4444', bg: 'rgba(239,68,68,0.12)' },
};

export default function Compliance() {
  const { user, logout } = useAuth();
  const [cmmc,    setCmmc]    = useState(null);
  const [chain,   setChain]   = useState(null);
  const [log,     setLog]     = useState([]);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [tab,     setTab]     = useState('posture');
  const [mode,    setMode]    = useState('dod'); // 'dod' = CMMC language | 'civil' = plain English
  const pollRef = useRef(null);

  useEffect(() => {
    loadAll();
    pollRef.current = setInterval(loadLog, 15000);
    return () => clearInterval(pollRef.current);
  }, []);

  async function loadAll() {
    setLoading(true);
    await Promise.all([loadCmmc(), loadChain(), loadLog()]);
    setLoading(false);
  }

  async function loadCmmc() {
    try {
      const r = await fetch('/api/audit/cmmc', { headers: hdrs() });
      if (r.ok) setCmmc(await r.json());
    } catch {}
  }

  async function loadChain() {
    try {
      const r = await fetch('/api/audit/verify', { headers: hdrs() });
      if (r.ok) setChain(await r.json());
    } catch {}
  }

  async function loadLog() {
    try {
      const r = await fetch('/api/audit/log?limit=40', { headers: hdrs() });
      if (r.ok) { const d = await r.json(); setLog(d.rows || []); }
    } catch {}
  }

  async function exportAudit(fmt) {
    setExporting(true);
    try {
      const r = await fetch(`/api/audit/export?fmt=${fmt}`, { headers: hdrs() });
      const blob = await r.blob();
      const url  = URL.createObjectURL(blob);
      const a    = document.createElement('a');
      a.href = url; a.download = `faraday-audit-${Date.now()}.${fmt}`;
      a.click(); URL.revokeObjectURL(url);
    } finally { setExporting(false); }
  }

  const pct     = cmmc?.summary?.compliance_pct ?? 0;
  const domains = cmmc ? groupByDomain(cmmc.controls) : {};

  return (
    <div style={L.root}>
      <NavStrip user={user} />
      <div style={L.main}>
        <TopBar user={user} onLogout={logout} title="FaraDayShield" />

        <div style={L.body}>
          {/* ── Header row ─────────────────────────────────── */}
          <div style={L.header}>
            <div>
              <div style={L.pageTitle}>Security Posture</div>
              <div style={L.pageSub}>{mode === 'dod' ? 'CMMC 2.0 · DoD/MSP language' : 'Plain English · Business mode'} · {cmmc?.generated_at ? new Date(cmmc.generated_at).toLocaleString() : '—'}</div>
            </div>
            <div style={L.headerActions}>
              <ModeToggle mode={mode} onChange={setMode} />
              <ChainBadge chain={chain} />
              <button style={{ ...L.exportBtn, opacity: exporting ? 0.5 : 1 }} onClick={() => exportAudit('json')} disabled={exporting}>
                <ExportIcon /> JSON
              </button>
              <button style={{ ...L.exportBtn, background: 'rgba(6,182,212,0.12)', color: '#06b6d4' }} onClick={() => exportAudit('csv')} disabled={exporting}>
                <ExportIcon /> CSV
              </button>
            </div>
          </div>

          {/* ── Tabs ───────────────────────────────────────── */}
          <div style={L.tabs}>
            {['posture', 'audit', 'verify'].map(t => (
              <button key={t} style={{ ...L.tab, ...(tab === t ? L.tabActive : {}) }} onClick={() => setTab(t)}>
                {t === 'posture' ? 'Compliance Posture' : t === 'audit' ? 'Audit Feed' : 'Chain Integrity'}
              </button>
            ))}
          </div>

          {loading ? (
            <div style={L.loading}><Spinner /></div>
          ) : tab === 'posture' ? (
            <PostureTab cmmc={cmmc} pct={pct} domains={domains} mode={mode} />
          ) : tab === 'audit' ? (
            <AuditTab log={log} onRefresh={loadLog} />
          ) : (
            <VerifyTab chain={chain} onVerify={loadChain} />
          )}
        </div>
      </div>
    </div>
  );
}

// ── Posture tab ─────────────────────────────────────────────────────────────────
function PostureTab({ cmmc, pct, domains, mode }) {
  const isCivil = mode === 'civil';
  return (
    <div style={L.postureGrid}>
      {/* Ring + stats */}
      <div style={L.ringCol}>
        <ComplianceRing pct={pct} label={isCivil ? 'Score' : 'CMMC L2'} />
        <div style={L.statsGrid}>
          <StatTile label={isCivil ? 'Covered' : 'Implemented'} value={cmmc?.summary?.implemented ?? 0} color="#10b981" />
          <StatTile label="Partial"     value={cmmc?.summary?.partial ?? 0}     color="#f59e0b" />
          <StatTile label={isCivil ? 'Open Gaps' : 'Gaps'}   value={(cmmc?.summary?.not_assessed ?? 0) + (cmmc?.summary?.not_configured ?? 0)} color="#ef4444" />
          <StatTile label="Total"       value={cmmc?.summary?.total ?? 0}        color="#6366f1" />
        </div>
        {cmmc?.deployment && <DeploymentCard d={cmmc.deployment} isCivil={isCivil} />}
      </div>

      {/* Domain cards */}
      <div style={L.domainCol}>
        {Object.entries(domains).map(([domain, controls]) => (
          <DomainCard key={domain} domain={domain} controls={controls} isCivil={isCivil} />
        ))}
      </div>
    </div>
  );
}

// ── Audit tab ───────────────────────────────────────────────────────────────────
function AuditTab({ log, onRefresh }) {
  return (
    <div style={L.auditWrap}>
      <div style={L.auditHeader}>
        <span style={{ color: 'var(--text-2)', fontSize: 13 }}>{log.length} recent events</span>
        <button style={L.refreshBtn} onClick={onRefresh}><RefreshIcon /> Refresh</button>
      </div>
      <div style={L.auditTable}>
        <div style={L.auditHead}>
          <span>Time</span><span>User</span><span>Action</span><span>IP</span><span style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: 10 }}>Chain Hash</span>
        </div>
        {log.length === 0 ? (
          <div style={L.auditEmpty}>No audit events yet. Events are recorded on every auth, admin, and file operation.</div>
        ) : log.map(r => (
          <div key={r.id} style={L.auditRow}>
            <span style={L.auditTs}>{new Date(r.ts).toLocaleTimeString()}</span>
            <span style={L.auditEmail} title={r.email}>{r.email ? r.email.split('@')[0] : '—'}</span>
            <span style={L.auditAction}>
              <span style={L.actionChip}>{r.action}</span>
            </span>
            <span style={{ color: 'var(--text-3)', fontSize: 12 }}>{r.ip || '—'}</span>
            <span style={L.auditHash} title={r.chain_hash}>{r.chain_hash ? r.chain_hash.slice(0,16) + '…' : '—'}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

// ── Verify tab ──────────────────────────────────────────────────────────────────
function VerifyTab({ chain, onVerify }) {
  if (!chain) return <div style={L.loading}><Spinner /></div>;
  return (
    <div style={L.verifyWrap}>
      <div style={{ ...L.verifyHero, borderColor: chain.ok ? '#10b981' : '#ef4444' }}>
        {chain.ok ? <ShieldCheck /> : <ShieldAlert />}
        <div>
          <div style={{ fontSize: 20, fontWeight: 700, color: chain.ok ? '#10b981' : '#ef4444' }}>
            {chain.ok ? 'Chain Intact' : `${chain.tampered} Tampered Record${chain.tampered !== 1 ? 's' : ''}`}
          </div>
          <div style={{ fontSize: 13, color: 'var(--text-2)', marginTop: 4 }}>
            {chain.verified} / {chain.total} records verified · SHA-256 hash chain
          </div>
        </div>
        <button style={L.refreshBtn} onClick={onVerify}><RefreshIcon /> Re-verify</button>
      </div>

      {chain.broken?.length > 0 && (
        <div style={L.brokenList}>
          <div style={{ fontWeight: 600, color: '#ef4444', marginBottom: 8 }}>Tampered records:</div>
          {chain.broken.map(b => (
            <div key={b.id} style={L.brokenRow}>
              <span style={{ color: '#ef4444', fontWeight: 700 }}>#{b.id}</span>
              <span style={{ color: 'var(--text-2)' }}>{b.ts}</span>
              <span>{b.action}</span>
              <span style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: 11, color: 'var(--text-3)' }}>
                expected: {b.expected?.slice(0,16)}… got: {b.got?.slice(0,16)}…
              </span>
            </div>
          ))}
        </div>
      )}

      <div style={L.chainExplain}>
        <LockIcon />
        <div>
          <div style={{ fontWeight: 600, marginBottom: 4 }}>How the Third Eye works</div>
          <div style={{ color: 'var(--text-2)', fontSize: 13, lineHeight: 1.6 }}>
            Every audit event is cryptographically chained to the previous one via SHA-256:
            <code style={L.codeBlock}>chain_hash = SHA256(prev_hash | timestamp | action | detail | user_id)</code>
            Deleting, editing, or inserting any record breaks the chain. The verify endpoint replays every entry from genesis and reports exactly which records were altered.
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Sub-components ──────────────────────────────────────────────────────────────
function ComplianceRing({ pct, label = 'CMMC L2' }) {
  const r = 72, cx = 88, cy = 88;
  const circumference = 2 * Math.PI * r;
  const offset = circumference - (pct / 100) * circumference;
  const color = pct >= 80 ? '#10b981' : pct >= 60 ? '#f59e0b' : '#ef4444';

  return (
    <div style={L.ringWrap}>
      <svg width="176" height="176" viewBox="0 0 176 176">
        <circle cx={cx} cy={cy} r={r} fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="10" />
        <circle cx={cx} cy={cy} r={r} fill="none" stroke={color} strokeWidth="10"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
          transform={`rotate(-90 ${cx} ${cy})`}
          style={{ transition: 'stroke-dashoffset 1.2s cubic-bezier(.4,0,.2,1)' }}
        />
        <text x={cx} y={cy - 8} textAnchor="middle" fill="#fff" fontSize="30" fontWeight="700" fontFamily="Space Grotesk, sans-serif">{pct}%</text>
        <text x={cx} y={cy + 14} textAnchor="middle" fill="rgba(255,255,255,0.4)" fontSize="11" fontFamily="Inter, sans-serif">{label}</text>
      </svg>
    </div>
  );
}

function ModeToggle({ mode, onChange }) {
  return (
    <div style={L.modeToggle}>
      <button
        style={{ ...L.modeBtn, ...(mode === 'dod' ? L.modeBtnActive : {}) }}
        onClick={() => onChange('dod')}
        title="CMMC 2.0 language — for DoD contractors and MSPs"
      >
        DoD / MSP
      </button>
      <button
        style={{ ...L.modeBtn, ...(mode === 'civil' ? L.modeBtnActive : {}) }}
        onClick={() => onChange('civil')}
        title="Plain English — no acronyms, no jargon"
      >
        Business
      </button>
    </div>
  );
}

function DomainCard({ domain, controls, isCivil }) {
  const implemented = controls.filter(c => c.status === 'IMPLEMENTED').length;
  const pct = Math.round((implemented / controls.length) * 100);
  const color = DOMAIN_COLORS[domain] || '#6b7280';
  const [open, setOpen] = useState(false);
  const title = isCivil ? (CIVIL_DOMAINS[domain] || domainName(domain)) : domainName(domain);

  return (
    <div style={L.domainCard}>
      <div style={L.domainHeader} onClick={() => setOpen(v => !v)}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{ ...L.domainDot, background: color }} />
          <div>
            <span style={{ fontWeight: 700, fontSize: 14 }}>{title}</span>
            {!isCivil && <span style={{ ...L.domainTag, background: color + '22', color }}>{domain}</span>}
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={L.domainBar}>
            <div style={{ ...L.domainBarFill, width: `${pct}%`, background: color }} />
          </div>
          <span style={{ fontSize: 13, fontWeight: 600, color, minWidth: 36, textAlign: 'right' }}>{pct}%</span>
          <ChevronIcon open={open} />
        </div>
      </div>
      {open && (
        <div style={L.controlList}>
          {controls.map(c => {
            const meta = STATUS_META[c.status] || STATUS_META.NOT_ASSESSED;
            const name = isCivil ? (c.civil_name || c.name) : c.name;
            const evidence = isCivil ? (c.civil_evidence || c.evidence) : c.evidence;
            const noteText = isCivil && c.notes
              ? c.notes.replace(/CMMC/g, 'compliance').replace(/AC\.L\S+/g, '').replace(/IA\.L\S+/g,'').trim()
              : c.notes;
            return (
              <div key={c.id} style={L.controlRow}>
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10, flex: 1 }}>
                  <span style={{ ...L.statusChip, background: meta.bg, color: meta.color }}>{meta.label}</span>
                  <div>
                    <div style={{ fontSize: 13, fontWeight: 600 }}>
                      {!isCivil && <span style={{ color: 'var(--text-3)', marginRight: 6 }}>{c.id}</span>}
                      {name}
                    </div>
                    <div style={{ fontSize: 12, color: 'var(--text-2)', marginTop: 2 }}>{evidence}</div>
                    {noteText && <div style={{ fontSize: 11, color: '#f59e0b', marginTop: 3 }}>⚠ {noteText}</div>}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function StatTile({ label, value, color }) {
  return (
    <div style={L.statTile}>
      <div style={{ fontSize: 26, fontWeight: 800, color, fontFamily: 'Space Grotesk, sans-serif', lineHeight: 1 }}>{value}</div>
      <div style={{ fontSize: 11, color: 'var(--text-3)', marginTop: 4, textTransform: 'uppercase', letterSpacing: '.06em' }}>{label}</div>
    </div>
  );
}

function DeploymentCard({ d }) {
  return (
    <div style={L.deployCard}>
      <div style={{ fontSize: 11, color: 'var(--text-3)', textTransform: 'uppercase', letterSpacing: '.06em', marginBottom: 8 }}>Deployment Metrics</div>
      {[
        ['Users', d.users],
        ['MFA Enrolled', `${d.mfa_enrolled} (${d.mfa_rate_pct}%)`],
        ['SIP Trunks', d.sip_trunks],
        ['IdP Providers', d.idp_providers],
        ['Audit Events', d.audit_events],
      ].map(([k, v]) => (
        <div key={k} style={L.deployRow}>
          <span style={{ color: 'var(--text-2)', fontSize: 12 }}>{k}</span>
          <span style={{ fontWeight: 600, fontSize: 13 }}>{v}</span>
        </div>
      ))}
    </div>
  );
}

function ChainBadge({ chain }) {
  if (!chain) return null;
  const ok = chain.ok;
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '6px 12px', borderRadius: 8,
      background: ok ? 'rgba(16,185,129,0.1)' : 'rgba(239,68,68,0.1)',
      border: `1px solid ${ok ? 'rgba(16,185,129,0.3)' : 'rgba(239,68,68,0.3)'}`,
      fontSize: 12, fontWeight: 600, color: ok ? '#10b981' : '#ef4444' }}>
      {ok ? <ShieldCheck size={14} /> : <ShieldAlert size={14} />}
      Third Eye {ok ? 'Intact' : 'BROKEN'}
    </div>
  );
}

// ── Helpers ─────────────────────────────────────────────────────────────────────
function groupByDomain(controls) {
  return controls.reduce((acc, c) => {
    acc[c.domain] = acc[c.domain] || [];
    acc[c.domain].push(c);
    return acc;
  }, {});
}

function domainName(d) {
  return { AC:'Access Control', AU:'Audit & Accountability', IA:'Identity & Auth', SC:'System Protection', CM:'Config Management', MP:'Media Protection', SI:'System Integrity' }[d] || d;
}

// ── Icons ────────────────────────────────────────────────────────────────────────
const sv = (d, s = 16) => <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">{d}</svg>;

function ShieldCheck({ size = 20 }) { return sv(<><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><polyline points="9 12 11 14 15 10"/></>, size); }
function ShieldAlert({ size = 20 }) { return sv(<><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></>, size); }
function ExportIcon() { return sv(<><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></>); }
function RefreshIcon() { return sv(<><polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/></>); }
function LockIcon() { return sv(<><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></>, 20); }
function ChevronIcon({ open }) { return sv(<polyline points={open ? '18 15 12 9 6 15' : '6 9 12 15 18 9'} />, 14); }
function Spinner() { return <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="spin"><path d="M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0z" strokeOpacity="0.3"/><path d="M21 12a9 9 0 0 0-9-9"/></svg>; }

// ── Layout ────────────────────────────────────────────────────────────────────────
const L = {
  root:    { display: 'flex', height: '100%', overflow: 'hidden', background: 'var(--bg)' },
  main:    { flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' },
  body:    { flex: 1, overflow: 'auto', padding: '24px 28px' },

  header:  { display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 20, flexWrap: 'wrap', gap: 12 },
  pageTitle: { fontSize: 22, fontWeight: 700, color: 'var(--text)', letterSpacing: '-.02em' },
  pageSub:   { fontSize: 12, color: 'var(--text-3)', marginTop: 3 },
  headerActions: { display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' },

  tabs:     { display: 'flex', gap: 4, marginBottom: 20, borderBottom: '1px solid var(--border)', paddingBottom: 0 },
  tab:      { padding: '8px 16px', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-2)', fontSize: 13, fontWeight: 500, borderBottom: '2px solid transparent', marginBottom: -1, borderRadius: '4px 4px 0 0', transition: 'all .15s' },
  tabActive:{ color: '#6366f1', borderBottomColor: '#6366f1', background: 'rgba(99,102,241,0.06)' },

  loading: { display: 'flex', alignItems: 'center', justifyContent: 'center', height: 200, color: 'var(--text-2)' },

  // Posture tab
  postureGrid: { display: 'grid', gridTemplateColumns: '260px 1fr', gap: 20, alignItems: 'start' },
  ringCol:  { display: 'flex', flexDirection: 'column', gap: 16 },
  ringWrap: { display: 'flex', justifyContent: 'center', padding: '12px 0' },

  statsGrid: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 },
  statTile:  { background: 'var(--bg-2)', border: '1px solid var(--border)', borderRadius: 10, padding: '14px 16px', textAlign: 'center' },

  deployCard: { background: 'var(--bg-2)', border: '1px solid var(--border)', borderRadius: 10, padding: '14px 16px' },
  deployRow:  { display: 'flex', justifyContent: 'space-between', padding: '5px 0', borderBottom: '1px solid var(--border)' },

  domainCol: { display: 'flex', flexDirection: 'column', gap: 8 },
  domainCard:{ background: 'var(--bg-2)', border: '1px solid var(--border)', borderRadius: 12, overflow: 'hidden' },
  domainHeader: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '14px 16px', cursor: 'pointer', userSelect: 'none' },
  domainDot: { width: 10, height: 10, borderRadius: '50%', flexShrink: 0 },
  domainTag: { display: 'inline-block', padding: '2px 7px', borderRadius: 5, fontSize: 10, fontWeight: 700, letterSpacing: '.06em', marginLeft: 8 },
  domainBar: { width: 80, height: 4, background: 'rgba(255,255,255,0.08)', borderRadius: 2, overflow: 'hidden' },
  domainBarFill: { height: '100%', borderRadius: 2, transition: 'width .6s ease' },

  controlList:{ borderTop: '1px solid var(--border)', padding: '8px 0' },
  controlRow: { display: 'flex', padding: '8px 16px', gap: 8 },
  statusChip: { padding: '3px 8px', borderRadius: 6, fontSize: 11, fontWeight: 600, whiteSpace: 'nowrap', flexShrink: 0, marginTop: 2 },

  // Audit tab
  auditWrap:   { background: 'var(--bg-2)', border: '1px solid var(--border)', borderRadius: 12, overflow: 'hidden' },
  auditHeader: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 16px', borderBottom: '1px solid var(--border)' },
  auditTable:  { overflow: 'auto' },
  auditHead:   { display: 'grid', gridTemplateColumns: '120px 120px 1fr 100px 160px', padding: '8px 16px', fontSize: 11, fontWeight: 600, color: 'var(--text-3)', textTransform: 'uppercase', letterSpacing: '.06em', borderBottom: '1px solid var(--border)' },
  auditRow:    { display: 'grid', gridTemplateColumns: '120px 120px 1fr 100px 160px', padding: '9px 16px', fontSize: 12, borderBottom: '1px solid rgba(255,255,255,0.04)', alignItems: 'center' },
  auditEmpty:  { padding: '40px 20px', textAlign: 'center', color: 'var(--text-3)', fontSize: 13 },
  auditTs:     { color: 'var(--text-3)', fontVariantNumeric: 'tabular-nums' },
  auditEmail:  { color: 'var(--text-2)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' },
  auditAction: { },
  actionChip:  { background: 'rgba(99,102,241,0.1)', color: '#818cf8', padding: '2px 7px', borderRadius: 5, fontSize: 11, fontWeight: 500, whiteSpace: 'nowrap', display: 'inline-block', maxWidth: 220, overflow: 'hidden', textOverflow: 'ellipsis' },
  auditHash:   { fontFamily: 'JetBrains Mono, monospace', fontSize: 11, color: 'var(--text-3)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' },

  // Verify tab
  verifyWrap:  { display: 'flex', flexDirection: 'column', gap: 16 },
  verifyHero:  { display: 'flex', alignItems: 'center', gap: 16, padding: '24px', background: 'var(--bg-2)', border: '1px solid', borderRadius: 14 },
  brokenList:  { background: 'var(--bg-2)', border: '1px solid rgba(239,68,68,0.3)', borderRadius: 12, padding: 16 },
  brokenRow:   { display: 'grid', gridTemplateColumns: '40px 160px 1fr 1fr', gap: 12, padding: '6px 0', fontSize: 12, borderBottom: '1px solid var(--border)' },
  chainExplain:{ display: 'flex', gap: 16, padding: '20px 24px', background: 'var(--bg-2)', border: '1px solid var(--border)', borderRadius: 12, color: 'var(--text)' },
  codeBlock:   { display: 'block', margin: '8px 0 0', padding: '8px 12px', background: 'rgba(0,0,0,0.4)', borderRadius: 6, fontFamily: 'JetBrains Mono, monospace', fontSize: 11, color: '#06b6d4', wordBreak: 'break-all' },

  // Shared
  exportBtn:   { display: 'flex', alignItems: 'center', gap: 6, padding: '6px 14px', borderRadius: 8, border: 'none', cursor: 'pointer', fontSize: 12, fontWeight: 600, background: 'rgba(99,102,241,0.12)', color: '#818cf8' },
  refreshBtn:  { display: 'flex', alignItems: 'center', gap: 6, padding: '6px 12px', borderRadius: 8, border: '1px solid var(--border)', cursor: 'pointer', fontSize: 12, fontWeight: 500, background: 'none', color: 'var(--text-2)' },

  // Mode toggle
  modeToggle:    { display: 'flex', background: 'var(--bg-2)', border: '1px solid var(--border)', borderRadius: 8, padding: 3, gap: 2 },
  modeBtn:       { padding: '5px 14px', borderRadius: 6, border: 'none', cursor: 'pointer', fontSize: 12, fontWeight: 600, background: 'none', color: 'var(--text-3)', transition: 'all .15s' },
  modeBtnActive: { background: '#6366f1', color: '#fff', boxShadow: '0 1px 4px rgba(99,102,241,0.4)' },
};
