import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../hooks/useAuth.jsx';
import NavStrip from '../components/NavStrip.jsx';
import TopBar from '../components/TopBar.jsx';

const FIELDS = [
  { value: 'from',           label: 'From' },
  { value: 'to',             label: 'To' },
  { value: 'subject',        label: 'Subject' },
  { value: 'has_attachment', label: 'Has attachment' },
];
const OPS_TEXT = [
  { value: 'contains',     label: 'contains' },
  { value: 'not_contains', label: 'does not contain' },
  { value: 'equals',       label: 'equals' },
  { value: 'starts_with',  label: 'starts with' },
  { value: 'ends_with',    label: 'ends with' },
];
const OPS_BOOL = [
  { value: 'is',    label: 'is true' },
  { value: 'is_not', label: 'is false' },
];
const ACTION_TYPES = [
  { value: 'mark_read',    label: 'Mark as read' },
  { value: 'mark_unread',  label: 'Mark as unread' },
  { value: 'mark_flagged', label: 'Mark as flagged' },
  { value: 'move_to',      label: 'Move to folder' },
  { value: 'delete',       label: 'Delete' },
];

const BLANK_RULE = { name: '', enabled: true, match_all: true, conditions: [], actions: [] };
const BLANK_COND = { field: 'from', op: 'contains', value: '' };
const BLANK_ACT  = { type: 'mark_read', folder: '' };

export default function Rules() {
  const { user, logout } = useAuth();
  const [rules, setRules]     = useState([]);
  const [selected, setSelected] = useState(null); // id or 'new'
  const [draft, setDraft]     = useState(null);
  const [folders, setFolders] = useState([]);
  const [saving, setSaving]   = useState(false);
  const [runFolder, setRunFolder] = useState('INBOX');
  const [running, setRunning] = useState(false);
  const [runLog, setRunLog]   = useState(null);
  const [showRun, setShowRun] = useState(false);
  const [search, setSearch]   = useState('');

  const token = localStorage.getItem('fdm_token');
  const pass  = localStorage.getItem('fdm_pass');
  const hdrs  = { Authorization: `Bearer ${token}` };

  const loadRules = useCallback(async () => {
    const res = await fetch('/api/rules', { headers: hdrs });
    if (res.ok) setRules(await res.json());
  }, [token]);

  useEffect(() => { loadRules(); }, [loadRules]);

  useEffect(() => {
    if (!pass) return;
    fetch(`/api/mail/folders?password=${encodeURIComponent(pass)}`, { headers: hdrs })
      .then(r => r.json()).then(setFolders).catch(() => {});
  }, [pass, token]);

  function selectRule(rule) {
    setSelected(rule.id);
    setDraft({ ...rule, conditions: [...rule.conditions.map(c => ({ ...c }))], actions: [...rule.actions.map(a => ({ ...a }))] });
  }

  function newRule() {
    setSelected('new');
    setDraft({ ...BLANK_RULE });
  }

  function addCondition() {
    setDraft(d => ({ ...d, conditions: [...d.conditions, { ...BLANK_COND }] }));
  }

  function updateCondition(i, patch) {
    setDraft(d => {
      const conditions = d.conditions.map((c, idx) => idx === i ? { ...c, ...patch } : c);
      return { ...d, conditions };
    });
  }

  function removeCondition(i) {
    setDraft(d => ({ ...d, conditions: d.conditions.filter((_, idx) => idx !== i) }));
  }

  function addAction() {
    setDraft(d => ({ ...d, actions: [...d.actions, { ...BLANK_ACT }] }));
  }

  function updateAction(i, patch) {
    setDraft(d => {
      const actions = d.actions.map((a, idx) => idx === i ? { ...a, ...patch } : a);
      return { ...d, actions };
    });
  }

  function removeAction(i) {
    setDraft(d => ({ ...d, actions: d.actions.filter((_, idx) => idx !== i) }));
  }

  async function saveRule() {
    if (!draft.name.trim()) return;
    setSaving(true);
    try {
      if (selected === 'new') {
        await fetch('/api/rules', {
          method: 'POST',
          headers: { ...hdrs, 'Content-Type': 'application/json' },
          body: JSON.stringify(draft),
        });
      } else {
        await fetch(`/api/rules/${selected}`, {
          method: 'PUT',
          headers: { ...hdrs, 'Content-Type': 'application/json' },
          body: JSON.stringify(draft),
        });
      }
      await loadRules();
      setSelected(null);
      setDraft(null);
    } finally { setSaving(false); }
  }

  async function deleteRule(id) {
    if (!confirm('Delete this rule?')) return;
    await fetch(`/api/rules/${id}`, { method: 'DELETE', headers: hdrs });
    if (selected === id) { setSelected(null); setDraft(null); }
    loadRules();
  }

  async function toggleRule(rule) {
    await fetch(`/api/rules/${rule.id}`, {
      method: 'PUT',
      headers: { ...hdrs, 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...rule, enabled: !rule.enabled }),
    });
    loadRules();
  }

  async function runRules() {
    if (!pass) return;
    setRunning(true);
    setRunLog(null);
    try {
      const res = await fetch('/api/rules/apply', {
        method: 'POST',
        headers: { ...hdrs, 'Content-Type': 'application/json' },
        body: JSON.stringify({ folder: runFolder, password: pass }),
      });
      const data = await res.json();
      setRunLog(data);
    } finally { setRunning(false); }
  }

  return (
    <div style={S.shell}>
      <TopBar user={user} onLogout={logout} search={search} onSearch={setSearch} />
      <div style={S.main}>
        <NavStrip user={user} />

        {/* Rules list */}
        <aside style={S.sidebar}>
          <div style={S.sidebarHead}>
            <span style={S.sidebarTitle}>Rules</span>
            <div style={{ display: 'flex', gap: 6 }}>
              <button className="fdm-icon-btn" title="Run rules now" style={{ color: 'var(--brand)' }} onClick={() => setShowRun(true)}>
                <PlayIcon />
              </button>
              <button style={S.newBtn} onClick={newRule}>New rule</button>
            </div>
          </div>

          <div style={S.list}>
            {rules.length === 0 && (
              <div style={S.empty}>
                <FilterBigIcon />
                <span style={{ color: 'var(--text-3)', fontSize: 12, marginTop: 8 }}>No rules yet</span>
              </div>
            )}
            {rules.map(rule => (
              <div key={rule.id} style={{ ...S.ruleRow, ...(selected === rule.id ? S.ruleRowActive : {}) }}
                onClick={() => selectRule(rule)}>
                <button
                  style={{ ...S.toggle, background: rule.enabled ? 'var(--brand)' : 'var(--border)' }}
                  onClick={e => { e.stopPropagation(); toggleRule(rule); }}
                  title={rule.enabled ? 'Disable' : 'Enable'}
                >
                  <span style={{ ...S.toggleKnob, transform: rule.enabled ? 'translateX(14px)' : 'translateX(0)' }} />
                </button>
                <div style={S.ruleInfo}>
                  <span style={S.ruleName}>{rule.name}</span>
                  <span style={S.ruleSummary}>
                    {rule.conditions.length} condition{rule.conditions.length !== 1 ? 's' : ''} · {rule.actions.length} action{rule.actions.length !== 1 ? 's' : ''}
                  </span>
                </div>
                <button className="fdm-icon-btn" style={{ color: 'var(--text-3)', flexShrink: 0 }}
                  onClick={e => { e.stopPropagation(); deleteRule(rule.id); }} title="Delete rule">
                  <TrashIcon />
                </button>
              </div>
            ))}
          </div>
        </aside>

        {/* Editor */}
        <div style={S.editor}>
          {!draft ? (
            <div style={S.editorEmpty}>
              <FilterBigIcon size={48} />
              <div style={{ color: 'var(--text-1)', fontSize: 15, fontWeight: 600, marginTop: 16 }}>Rules Engine</div>
              <div style={{ color: 'var(--text-3)', fontSize: 13, marginTop: 6, maxWidth: 340, textAlign: 'center', lineHeight: 1.5 }}>
                Automatically filter, organize, and act on incoming messages. Select a rule to edit or create a new one.
              </div>
              <button style={{ ...S.newBtn, marginTop: 20, padding: '8px 20px' }} onClick={newRule}>
                Create first rule
              </button>
            </div>
          ) : (
            <div style={S.editorBody}>
              <div style={S.editorHeader}>
                <input
                  style={S.ruleNameInput}
                  value={draft.name}
                  placeholder="Rule name"
                  onChange={e => setDraft(d => ({ ...d, name: e.target.value }))}
                />
                <div style={{ display: 'flex', gap: 8 }}>
                  <button style={S.cancelBtn} onClick={() => { setSelected(null); setDraft(null); }}>Cancel</button>
                  <button style={S.saveBtn} onClick={saveRule} disabled={saving || !draft.name.trim()}>
                    {saving ? 'Saving…' : 'Save rule'}
                  </button>
                </div>
              </div>

              {/* Match mode */}
              <div style={S.section}>
                <div style={S.sectionLabel}>When</div>
                <div style={S.matchRow}>
                  <label style={S.radioLabel}>
                    <input type="radio" checked={draft.match_all} onChange={() => setDraft(d => ({ ...d, match_all: true }))} />
                    <span>ALL conditions match</span>
                  </label>
                  <label style={S.radioLabel}>
                    <input type="radio" checked={!draft.match_all} onChange={() => setDraft(d => ({ ...d, match_all: false }))} />
                    <span>ANY condition matches</span>
                  </label>
                </div>
              </div>

              {/* Conditions */}
              <div style={S.section}>
                <div style={S.sectionLabel}>Conditions</div>
                {draft.conditions.map((cond, i) => {
                  const isBool = cond.field === 'has_attachment';
                  return (
                    <div key={i} style={S.condRow}>
                      <select style={S.sel} value={cond.field} onChange={e => updateCondition(i, { field: e.target.value, op: 'contains', value: '' })}>
                        {FIELDS.map(f => <option key={f.value} value={f.value}>{f.label}</option>)}
                      </select>
                      <select style={S.sel} value={cond.op} onChange={e => updateCondition(i, { op: e.target.value })}>
                        {(isBool ? OPS_BOOL : OPS_TEXT).map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
                      </select>
                      {!isBool && (
                        <input style={S.condInput} value={cond.value} placeholder="value"
                          onChange={e => updateCondition(i, { value: e.target.value })} />
                      )}
                      <button className="fdm-icon-btn" onClick={() => removeCondition(i)} title="Remove">
                        <XIcon />
                      </button>
                    </div>
                  );
                })}
                <button style={S.addBtn} onClick={addCondition}>
                  <PlusIcon /> Add condition
                </button>
              </div>

              {/* Actions */}
              <div style={S.section}>
                <div style={S.sectionLabel}>Then do</div>
                {draft.actions.map((act, i) => (
                  <div key={i} style={S.condRow}>
                    <select style={S.sel} value={act.type} onChange={e => updateAction(i, { type: e.target.value, folder: '' })}>
                      {ACTION_TYPES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
                    </select>
                    {act.type === 'move_to' && (
                      <select style={S.sel} value={act.folder} onChange={e => updateAction(i, { folder: e.target.value })}>
                        <option value="">— pick folder —</option>
                        {folders.map(f => <option key={f.path} value={f.path}>{f.name === 'INBOX' ? 'Inbox' : f.name}</option>)}
                      </select>
                    )}
                    <button className="fdm-icon-btn" onClick={() => removeAction(i)} title="Remove">
                      <XIcon />
                    </button>
                  </div>
                ))}
                <button style={S.addBtn} onClick={addAction}>
                  <PlusIcon /> Add action
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Run modal */}
      {showRun && (
        <div style={S.overlay} onClick={() => !running && setShowRun(false)}>
          <div style={S.modal} onClick={e => e.stopPropagation()}>
            <div style={S.modalTitle}>Run Rules</div>
            <div style={S.modalBody}>
              <label style={S.modalLabel}>Apply rules to folder</label>
              <select style={{ ...S.sel, width: '100%', marginTop: 4 }} value={runFolder} onChange={e => setRunFolder(e.target.value)}>
                {folders.map(f => <option key={f.path} value={f.path}>{f.name === 'INBOX' ? 'Inbox' : f.name}</option>)}
              </select>
              {runLog && (
                <div style={S.runResult}>
                  <span style={{ color: 'var(--text-0)', fontWeight: 600 }}>{runLog.applied} action{runLog.applied !== 1 ? 's' : ''} applied</span>
                  {runLog.actions?.slice(0, 6).map((a, i) => (
                    <div key={i} style={{ fontSize: 12, color: 'var(--text-2)', marginTop: 3 }}>
                      UID {a.uid}: {a.action}{a.to ? ` → ${a.to}` : ''}{a.error ? ` (error: ${a.error})` : ''}
                    </div>
                  ))}
                  {(runLog.actions?.length || 0) > 6 && (
                    <div style={{ fontSize: 12, color: 'var(--text-3)', marginTop: 3 }}>…and {runLog.actions.length - 6} more</div>
                  )}
                </div>
              )}
            </div>
            <div style={S.modalFoot}>
              <button style={S.cancelBtn} onClick={() => { setShowRun(false); setRunLog(null); }}>Close</button>
              <button style={S.saveBtn} onClick={runRules} disabled={running}>
                {running ? 'Running…' : 'Run now'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function PlayIcon()      { return <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><polygon points="5 3 19 12 5 21 5 3"/></svg>; }
function FilterBigIcon({ size = 36 }) { return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="var(--border)" strokeWidth="1.5"><polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"/></svg>; }
function TrashIcon()     { return <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6M10 11v6M14 11v6"/><path d="M9 6V4h6v2"/></svg>; }
function PlusIcon()      { return <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><path d="M12 5v14M5 12h14"/></svg>; }
function XIcon()         { return <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>; }

const S = {
  shell:   { display: 'flex', flexDirection: 'column', height: '100%', background: 'var(--bg-shell)', overflow: 'hidden' },
  main:    { display: 'flex', flex: 1, overflow: 'hidden', minHeight: 0 },
  sidebar: { width: 280, display: 'flex', flexDirection: 'column', background: 'var(--bg-nav)', borderRight: '1px solid var(--border)', flexShrink: 0 },
  sidebarHead: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '14px 14px 10px', borderBottom: '1px solid var(--border)', flexShrink: 0 },
  sidebarTitle: { fontSize: 14, fontWeight: 700, color: 'var(--text-0)', fontFamily: 'var(--font-display)', letterSpacing: '-0.02em' },
  newBtn:  { background: 'var(--brand)', color: '#fff', padding: '5px 12px', borderRadius: 'var(--radius-pill)', fontSize: 12, fontWeight: 600, cursor: 'pointer', fontFamily: 'var(--font)' },
  list:    { flex: 1, overflowY: 'auto' },
  empty:   { display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '48px 20px' },
  ruleRow: { display: 'flex', alignItems: 'center', gap: 10, padding: '10px 14px', cursor: 'pointer', borderBottom: '1px solid var(--border-light)', transition: 'background 0.1s' },
  ruleRowActive: { background: 'rgba(15,122,229,0.06)' },
  toggle:  { width: 28, height: 16, borderRadius: 8, position: 'relative', flexShrink: 0, border: 'none', cursor: 'pointer', transition: 'background 0.2s', padding: 0 },
  toggleKnob: { position: 'absolute', top: 2, left: 2, width: 12, height: 12, borderRadius: '50%', background: '#fff', transition: 'transform 0.2s' },
  ruleInfo: { flex: 1, minWidth: 0 },
  ruleName: { fontSize: 13, fontWeight: 600, color: 'var(--text-0)', display: 'block', letterSpacing: '-0.01em', fontFamily: 'var(--font)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' },
  ruleSummary: { fontSize: 11, color: 'var(--text-3)', fontFamily: 'var(--font)' },
  editor:  { flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden', background: 'var(--bg-pane)' },
  editorEmpty: { flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: 40 },
  editorBody: { flex: 1, overflowY: 'auto', padding: '24px 32px', maxWidth: 680 },
  editorHeader: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 28, gap: 16 },
  ruleNameInput: { fontSize: 20, fontWeight: 700, color: 'var(--text-0)', background: 'transparent', border: 'none', outline: 'none', fontFamily: 'var(--font-display)', letterSpacing: '-0.03em', flex: 1, minWidth: 0 },
  section: { marginBottom: 28 },
  sectionLabel: { fontSize: 11, fontWeight: 700, color: 'var(--text-3)', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 10 },
  matchRow: { display: 'flex', gap: 20 },
  radioLabel: { display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, color: 'var(--text-1)', cursor: 'pointer', fontFamily: 'var(--font)' },
  condRow: { display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 },
  sel:     { fontSize: 12, color: 'var(--text-0)', background: 'var(--bg-nav)', border: '1px solid var(--border)', borderRadius: 'var(--radius)', padding: '5px 8px', fontFamily: 'var(--font)', cursor: 'pointer' },
  condInput: { flex: 1, fontSize: 12, color: 'var(--text-0)', background: 'var(--bg-nav)', border: '1px solid var(--border)', borderRadius: 'var(--radius)', padding: '5px 8px', fontFamily: 'var(--font)' },
  addBtn:  { display: 'flex', alignItems: 'center', gap: 5, fontSize: 12, color: 'var(--brand)', cursor: 'pointer', padding: '4px 0', fontFamily: 'var(--font)', fontWeight: 500 },
  saveBtn: { background: 'var(--brand)', color: '#fff', padding: '7px 16px', borderRadius: 'var(--radius-pill)', fontSize: 13, fontWeight: 600, cursor: 'pointer', fontFamily: 'var(--font)', opacity: 1 },
  cancelBtn: { background: 'transparent', color: 'var(--text-2)', padding: '7px 16px', borderRadius: 'var(--radius-pill)', fontSize: 13, fontWeight: 500, cursor: 'pointer', fontFamily: 'var(--font)', border: '1px solid var(--border)' },
  overlay: { position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.4)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 },
  modal:   { background: 'var(--bg-pane)', borderRadius: 12, width: 380, boxShadow: '0 20px 60px rgba(0,0,0,0.3)', overflow: 'hidden' },
  modalTitle: { fontSize: 15, fontWeight: 700, color: 'var(--text-0)', padding: '18px 20px 0', fontFamily: 'var(--font-display)' },
  modalBody: { padding: '14px 20px' },
  modalLabel: { fontSize: 12, color: 'var(--text-2)', fontFamily: 'var(--font)' },
  modalFoot: { display: 'flex', justifyContent: 'flex-end', gap: 8, padding: '0 20px 18px' },
  runResult: { marginTop: 14, padding: 12, background: 'var(--bg-nav)', borderRadius: 'var(--radius)', border: '1px solid var(--border-light)' },
};
