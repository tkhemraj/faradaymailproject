import { useState, useRef, useEffect } from 'react';
import { UNIFIED } from '../pages/Mail.jsx';

const FOLDER_ORDER = ['INBOX', 'Sent', 'Drafts', 'Archive', 'Junk', 'Trash'];

const FOLDER_ICONS = {
  INBOX:   <InboxIcon />,
  Sent:    <SentIcon />,
  Drafts:  <DraftIcon />,
  Archive: <ArchiveIcon />,
  Junk:    <JunkIcon />,
  Trash:   <TrashIcon />,
};

export default function FolderTree({ folders, activeFolder, onFolderChange, onCompose, token, pass }) {
  const [showImportExport, setShowImportExport] = useState(false);
  const [newFolderMode, setNewFolderMode] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');
  const [creating, setCreating]           = useState(false);
  const [renamingPath, setRenamingPath]   = useState(null);
  const [renameValue, setRenameValue]     = useState('');
  const renameRef = useRef(null);

  const sorted = [...folders].sort((a, b) => {
    const ai = FOLDER_ORDER.indexOf(a.name);
    const bi = FOLDER_ORDER.indexOf(b.name);
    if (ai === -1 && bi === -1) return a.name.localeCompare(b.name);
    if (ai === -1) return 1;
    if (bi === -1) return -1;
    return ai - bi;
  });

  const systemFolders = sorted.filter(f => FOLDER_ORDER.includes(f.name));
  const customFolders = sorted.filter(f => !FOLDER_ORDER.includes(f.name));
  const totalUnread   = folders.reduce((s, f) => s + (f.unread || 0), 0);

  async function handleCreateFolder() {
    const name = newFolderName.trim();
    if (!name) return;
    setCreating(true);
    try {
      await fetch('/api/mail/folders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ name, password: pass }),
      });
      setNewFolderMode(false);
      setNewFolderName('');
      window.location.reload();
    } catch { setCreating(false); }
  }

  async function handleDeleteFolder(folder) {
    if (!confirm(`Delete folder "${folder.name}"?`)) return;
    try {
      await fetch(`/api/mail/folders/${encodeURIComponent(folder.path)}?password=${encodeURIComponent(pass)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      window.location.reload();
    } catch {}
  }

  function startRename(folder) {
    setRenamingPath(folder.path);
    setRenameValue(folder.name);
    setTimeout(() => renameRef.current?.select(), 30);
  }

  async function commitRename(folder) {
    const name = renameValue.trim();
    setRenamingPath(null);
    if (!name || name === folder.name) return;
    try {
      await fetch(`/api/mail/folders/${encodeURIComponent(folder.path)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ new_name: name, password: pass }),
      });
      window.location.reload();
    } catch {}
  }

  function FolderItem({ folder }) {
    const active   = activeFolder === folder.path;
    const isCustom = !FOLDER_ORDER.includes(folder.name);
    const renaming = renamingPath === folder.path;

    return (
      <div className="fdm-folder-row">
        <button
          className={`fdm-folder-item${active ? ' active' : ''}`}
          onClick={() => !renaming && onFolderChange(folder.path)}
        >
          <span style={{ color: active ? 'var(--brand)' : 'var(--text-3)', flexShrink: 0, display: 'flex' }}>
            {FOLDER_ICONS[folder.name] || <FolderIcon />}
          </span>
          {renaming ? (
            <input
              ref={renameRef}
              autoFocus
              style={S.renameInput}
              value={renameValue}
              onChange={e => setRenameValue(e.target.value)}
              onClick={e => e.stopPropagation()}
              onKeyDown={e => {
                if (e.key === 'Enter')  { e.stopPropagation(); commitRename(folder); }
                if (e.key === 'Escape') { e.stopPropagation(); setRenamingPath(null); }
              }}
              onBlur={() => commitRename(folder)}
            />
          ) : (
            <span
              style={S.label}
              onDoubleClick={isCustom ? () => startRename(folder) : undefined}
              title={isCustom ? 'Double-click to rename' : undefined}
            >
              {folder.name === 'INBOX' ? 'Inbox' : folder.name}
            </span>
          )}
          {folder.unread > 0 && !renaming && (
            <span style={S.badge}>{folder.unread > 99 ? '99+' : folder.unread}</span>
          )}
        </button>
        {isCustom && !renaming && (
          <button
            className="fdm-icon-btn fdm-folder-action"
            title={`Delete ${folder.name}`}
            onClick={() => handleDeleteFolder(folder)}
          >
            <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
            </svg>
          </button>
        )}
      </div>
    );
  }

  return (
    <aside style={S.panel}>
      <div style={S.newMail}>
        <button style={S.newBtn} onClick={onCompose}>
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
            <path d="M12 5v14M5 12h14"/>
          </svg>
          New mail
        </button>
      </div>

      <nav style={S.nav}>
        {/* Unified / All Mail */}
        <button
          className={`fdm-folder-item${activeFolder === UNIFIED ? ' active' : ''}`}
          onClick={() => onFolderChange(UNIFIED)}
          style={{ marginBottom: 6 }}
        >
          <span style={{ color: activeFolder === UNIFIED ? 'var(--brand)' : 'var(--text-3)', flexShrink: 0, display: 'flex' }}>
            <AllMailIcon />
          </span>
          <span style={S.label}>All Mail</span>
          {totalUnread > 0 && (
            <span style={{ ...S.badge, background: 'var(--text-3)' }}>
              {totalUnread > 99 ? '99+' : totalUnread}
            </span>
          )}
        </button>

        <div style={S.sectionDivider} />

        {/* System folders */}
        {systemFolders.map(folder => <FolderItem key={folder.path} folder={folder} />)}

        {/* Custom folders */}
        {customFolders.length > 0 && (
          <>
            <div style={S.sectionLabel}>Folders</div>
            {customFolders.map(folder => <FolderItem key={folder.path} folder={folder} />)}
          </>
        )}

        <div style={S.folderFooter}>
          {newFolderMode ? (
            <div style={S.newFolderRow}>
              <FolderIcon />
              <input
                autoFocus
                style={S.newFolderInput}
                value={newFolderName}
                onChange={e => setNewFolderName(e.target.value)}
                placeholder="Folder name"
                onKeyDown={e => {
                  if (e.key === 'Enter')  handleCreateFolder();
                  if (e.key === 'Escape') { setNewFolderMode(false); setNewFolderName(''); }
                }}
              />
              <button style={S.newFolderOk} onClick={handleCreateFolder} disabled={creating || !newFolderName.trim()}>
                {creating ? '…' : '↵'}
              </button>
            </div>
          ) : (
            <button style={S.addFolderBtn} onClick={() => setNewFolderMode(true)}>
              <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
                <path d="M12 5v14M5 12h14"/>
              </svg>
              New folder
            </button>
          )}
        </div>

        {/* Import / Export quick link */}
        <div style={{ padding: '8px', borderTop: '1px solid var(--border-light)' }}>
          <button style={{ ...S.addFolderBtn, color: 'var(--text-3)' }} onClick={() => setShowImportExport(true)}>
            <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
              <path d="M7 16V4m0 0L3 8m4-4 4 4M17 8v12m0 0 4-4m-4 4-4-4"/>
            </svg>
            Import / Export
          </button>
        </div>
      </nav>

      {showImportExport && (
        <ImportExportModal token={token} pass={pass} folders={folders} onClose={() => setShowImportExport(false)} />
      )}
    </aside>
  );
}

function ImportExportModal({ token, pass, folders, onClose }) {
  const headers = { Authorization: `Bearer ${token}` };
  const mailHeaders = { ...headers, 'X-Mail-Password': pass || '' };
  const [exportFolder, setExportFolder] = useState('INBOX');
  const [importFolder, setImportFolder] = useState('INBOX');
  const [importing, setImporting] = useState(false);
  const [status, setStatus] = useState('');

  function doExport(format) {
    const safe = exportFolder.replace(/\//g, '_');
    const fParam = encodeURIComponent(exportFolder);
    const urlMap = {
      mbox: `/api/mail/export?folder=${fParam}`,
      zip:  `/api/mail/export/zip?folder=${fParam}`,
      pst:  `/api/mail/export/pst?folder=${fParam}`,
    };
    const extMap = { mbox: 'mbox', zip: 'zip', pst: 'pst' };
    const nameMap = { mbox: `${safe}.mbox`, zip: `${safe}_mail.zip`, pst: `${safe}.pst` };
    const url = urlMap[format];
    if (!url) return;
    setStatus('Exporting…');
    fetch(url, { headers: mailHeaders }).then(async r => {
      if (!r.ok) { setStatus('Export failed.'); return; }
      const blob = await r.blob();
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = nameMap[format];
      document.body.appendChild(a); a.click(); a.remove();
      URL.revokeObjectURL(a.href);
      setStatus(`Downloaded ${nameMap[format]}`);
    }).catch(() => setStatus('Export failed.'));
  }

  async function doImportMbox(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setImporting(true); setStatus(`Importing ${file.name}…`);
    const text = await file.text();
    const r = await fetch(`/api/mail/import?folder=${encodeURIComponent(importFolder)}`, {
      method: 'POST', headers: { ...mailHeaders, 'Content-Type': 'text/plain' }, body: text,
    });
    const j = await r.json().catch(() => ({}));
    setStatus(r.ok ? `✓ Imported ${j.imported ?? '?'} messages.` : (j.error || 'Failed.'));
    setImporting(false); e.target.value = '';
  }

  async function doImportPst(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setImporting(true); setStatus(`Parsing ${file.name} (${(file.size/1e6).toFixed(1)} MB)…`);
    const buf = await file.arrayBuffer();
    const r = await fetch(`/api/mail/import/pst?folder=${encodeURIComponent(importFolder)}`, {
      method: 'POST', headers: { ...mailHeaders, 'Content-Type': 'application/octet-stream' }, body: buf,
    });
    const j = await r.json().catch(() => ({}));
    if (r.status === 403) {
      setStatus('PST import not enabled for your account — ask an admin.');
    } else {
      setStatus(r.ok ? `✓ PST: ${j.imported ?? '?'} messages imported.` : (j.error || 'Failed.'));
    }
    setImporting(false); e.target.value = '';
  }

  const input = {
    width: '100%', padding: '6px 10px', background: 'var(--bg-shell)',
    border: '1px solid var(--border)', borderRadius: 6, fontFamily: 'inherit',
    fontSize: 13, color: 'var(--text-0)',
  };

  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', zIndex: 300, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ background: 'var(--bg-pane)', border: '1px solid var(--border)', borderRadius: 12, width: 440, boxShadow: 'var(--shadow-lg)' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '14px 18px', borderBottom: '1px solid var(--border)', background: 'var(--bg-nav)' }}>
          <span style={{ fontFamily: 'var(--font)', fontSize: 14, fontWeight: 600 }}>Import / Export</span>
          <button style={{ cursor: 'pointer', color: 'var(--text-3)', fontSize: 18, lineHeight: 1 }} onClick={onClose}>×</button>
        </div>
        <div style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 16 }}>

          {/* Export */}
          <div>
            <div style={{ fontFamily: 'var(--font)', fontSize: 12, fontWeight: 600, color: 'var(--text-2)', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 8 }}>Export folder</div>
            <select style={{ ...input, marginBottom: 8 }} value={exportFolder} onChange={e => setExportFolder(e.target.value)}>
              {folders.length ? folders.map(f => <option key={f.path} value={f.path}>{f.name}</option>) : <option value="INBOX">INBOX</option>}
            </select>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              <button className="btn btn-ghost" style={{ flex: 1, height: 32, fontSize: 12 }} onClick={() => doExport('mbox')}
                title="Standard mbox format">
                .mbox
              </button>
              <button className="btn btn-ghost" style={{ flex: 1, height: 32, fontSize: 12 }} onClick={() => doExport('zip')}
                title="ZIP of .eml files — drag into Outlook or Thunderbird">
                .eml zip
              </button>
              <button className="btn btn-primary" style={{ flex: 1, height: 32, fontSize: 12 }} onClick={() => doExport('pst')}
                title="Native Outlook PST file — opens directly in Outlook">
                .pst (Outlook)
              </button>
            </div>
          </div>

          {/* Import */}
          <div>
            <div style={{ fontFamily: 'var(--font)', fontSize: 12, fontWeight: 600, color: 'var(--text-2)', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 8 }}>Import into folder</div>
            <select style={{ ...input, marginBottom: 8 }} value={importFolder} onChange={e => setImportFolder(e.target.value)}>
              {folders.length ? folders.map(f => <option key={f.path} value={f.path}>{f.name}</option>) : <option value="INBOX">INBOX</option>}
            </select>
            <div style={{ display: 'flex', gap: 8 }}>
              <label className="btn btn-ghost" style={{ flex: 1, height: 34, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: 13 }}>
                {importing ? '…' : '.mbox / .eml'}
                <input type="file" accept=".mbox,.eml,.txt" style={{ display: 'none' }} disabled={importing} onChange={doImportMbox} />
              </label>
              <label className="btn btn-ghost" style={{ flex: 1, height: 34, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: 13, color: '#7C3AED' }}>
                {importing ? '…' : '.pst (Outlook)'}
                <input type="file" accept=".pst" style={{ display: 'none' }} disabled={importing} onChange={doImportPst} />
              </label>
            </div>
          </div>

          {status && (
            <div style={{ fontFamily: 'var(--font)', fontSize: 12, background: 'var(--bg-nav)', border: '1px solid var(--border)', borderRadius: 6, padding: '8px 12px', color: 'var(--text-0)' }}>
              {status}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function InboxIcon()   { return <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M22 12h-6l-2 3h-4l-2-3H2"/><path d="M5.45 5.11L2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/></svg>; }
function SentIcon()    { return <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>; }
function DraftIcon()   { return <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>; }
function ArchiveIcon() { return <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><polyline points="21 8 21 21 3 21 3 8"/><rect x="1" y="3" width="22" height="5"/><line x1="10" y1="12" x2="14" y2="12"/></svg>; }
function JunkIcon()    { return <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><circle cx="12" cy="12" r="10"/><line x1="4.93" y1="4.93" x2="19.07" y2="19.07"/></svg>; }
function TrashIcon()   { return <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6M10 11v6M14 11v6"/><path d="M9 6V4h6v2"/></svg>; }
function FolderIcon()  { return <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/></svg>; }
function AllMailIcon() { return <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><rect x="2" y="4" width="20" height="16" rx="2.5"/><path d="m22 7-10 7L2 7"/><path d="M2 17l5-4M22 17l-5-4"/></svg>; }

const S = {
  panel: {
    width: 'var(--folder-w)', display: 'flex', flexDirection: 'column',
    background: 'var(--bg-nav)', borderRight: '1px solid var(--border)',
    overflow: 'hidden', flexShrink: 0,
  },
  newMail: { padding: '14px 12px 10px', flexShrink: 0 },
  newBtn: {
    display: 'flex', alignItems: 'center', gap: 7, padding: '7px 16px',
    background: 'var(--brand)', color: '#fff', borderRadius: 'var(--radius-pill)',
    fontFamily: 'var(--font)', fontSize: 13, fontWeight: 600, cursor: 'pointer',
    width: '100%', justifyContent: 'center', height: 34,
    boxShadow: '0 1px 4px rgba(15,122,229,0.28)',
    transition: 'background 0.12s, box-shadow 0.12s', letterSpacing: '-0.01em',
  },
  nav: { flex: 1, overflowY: 'auto', overflowX: 'hidden', padding: '4px 8px 8px' },
  sectionDivider: { height: 1, background: 'var(--border-light)', margin: '4px 6px 8px' },
  sectionLabel: {
    fontSize: 10, fontWeight: 600, color: 'var(--text-3)', textTransform: 'uppercase',
    letterSpacing: '0.06em', padding: '14px 10px 4px',
  },
  label: { flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', letterSpacing: '-0.01em' },
  badge: {
    fontSize: 10, fontWeight: 700, background: 'var(--brand)', color: '#fff',
    borderRadius: 'var(--radius-pill)', padding: '1px 6px', flexShrink: 0, fontVariantNumeric: 'tabular-nums',
  },
  folderFooter: { paddingTop: 8, borderTop: '1px solid var(--border-light)', marginTop: 4 },
  addFolderBtn: {
    display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, color: 'var(--text-3)',
    cursor: 'pointer', padding: '6px 10px', width: '100%', borderRadius: 'var(--radius)',
    transition: 'color 0.1s, background 0.1s', letterSpacing: '-0.01em',
  },
  newFolderRow: {
    display: 'flex', alignItems: 'center', gap: 6, padding: '4px 8px',
    background: 'var(--bg-pane)', borderRadius: 'var(--radius)', border: '1px solid var(--border-focus)',
  },
  newFolderInput: { flex: 1, fontSize: 12, background: 'transparent', color: 'var(--text-0)', padding: 0 },
  newFolderOk:   { fontSize: 13, color: 'var(--brand)', cursor: 'pointer', fontWeight: 600, padding: '0 2px' },
  renameInput: {
    flex: 1, fontSize: 13, background: 'transparent', color: 'var(--text-0)',
    border: 'none', outline: 'none', padding: 0, minWidth: 0, letterSpacing: '-0.01em',
  },
};
