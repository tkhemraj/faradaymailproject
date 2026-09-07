import { useState, useEffect, useRef } from 'react';
import { useAuth } from '../hooks/useAuth.jsx';
import NavStrip from '../components/NavStrip.jsx';
import TopBar from '../components/TopBar.jsx';

export default function Files() {
  const { user, logout, token: authToken } = useAuth();
  const token = authToken || localStorage.getItem('fdm_token');
  const [files, setFiles] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(null);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [dragOver, setDragOver] = useState(false);
  const [editId, setEditId] = useState(null);
  const [editExpiry, setEditExpiry] = useState('');
  const [editMaxDl, setEditMaxDl] = useState('');
  const fileInput = useRef();

  useEffect(() => { loadFiles(); }, []);

  async function loadFiles() {
    try {
      const r = await fetch('/api/files', { headers: { Authorization: `Bearer ${token}` } });
      if (r.ok) setFiles(await r.json());
    } catch {}
  }

  async function upload(file) {
    setError(''); setSuccess(''); setUploading(true); setUploadProgress(0);
    const form = new FormData();
    form.append('file', file);
    try {
      const xhr = new XMLHttpRequest();
      xhr.upload.onprogress = e => { if (e.lengthComputable) setUploadProgress(Math.round(e.loaded / e.total * 100)); };
      const data = await new Promise((res, rej) => {
        xhr.onload = () => {
          try { res(JSON.parse(xhr.responseText)); } catch { rej(new Error('Upload failed')); }
        };
        xhr.onerror = () => rej(new Error('Upload failed'));
        xhr.open('POST', '/api/files/upload');
        xhr.setRequestHeader('Authorization', `Bearer ${token}`);
        xhr.send(form);
      });
      if (data.error) throw new Error(data.error);
      setSuccess(`Uploaded — share link copied to clipboard`);
      await navigator.clipboard.writeText(window.location.origin + data.share_url).catch(() => {});
      loadFiles();
    } catch (e) { setError(e.message); }
    finally { setUploading(false); setUploadProgress(null); }
  }

  async function deleteFile(id) {
    if (!confirm('Delete this file and its share link?')) return;
    await fetch(`/api/files/${id}`, { method: 'DELETE', headers: { Authorization: `Bearer ${token}` } });
    setFiles(f => f.filter(x => x.id !== id));
  }

  async function saveEdit(id) {
    await fetch(`/api/files/${id}`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        expires_in_days: editExpiry === '' ? undefined : Number(editExpiry),
        max_downloads:   editMaxDl  === '' ? undefined : Number(editMaxDl) || null,
      }),
    });
    setEditId(null);
    loadFiles();
  }

  function onDrop(e) {
    e.preventDefault(); setDragOver(false);
    const f = e.dataTransfer.files[0];
    if (f) upload(f);
  }

  function copyLink(token) {
    navigator.clipboard.writeText(window.location.origin + '/api/files/download/' + token)
      .then(() => { setSuccess('Link copied!'); setTimeout(() => setSuccess(''), 2000); })
      .catch(() => {});
  }

  function formatSize(bytes) {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / 1024 / 1024).toFixed(1) + ' MB';
  }

  function formatDate(iso) {
    if (!iso) return '—';
    return new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', background: 'var(--bg-shell)', overflow: 'hidden' }}>
      <TopBar user={user} onLogout={logout} />
      <div style={{ display: 'flex', flex: 1, overflow: 'hidden', minHeight: 0 }}>
        <NavStrip user={user} />
        <div style={{ flex: 1, overflow: 'auto' }}>
    <div style={S.page}>
      <div style={S.header}>
        <h2 style={S.title}>File Sharing</h2>
        <button style={S.uploadBtn} onClick={() => fileInput.current.click()} disabled={uploading}>
          <UploadIcon /> Upload file
        </button>
        <input ref={fileInput} type="file" hidden onChange={e => e.target.files[0] && upload(e.target.files[0])} />
      </div>

      {error && <div style={S.error}>{error}</div>}
      {success && <div style={S.success}>{success}</div>}

      {/* Drop zone */}
      <div
        style={{ ...S.dropZone, ...(dragOver ? S.dropOver : {}) }}
        onDragOver={e => { e.preventDefault(); setDragOver(true); }}
        onDragLeave={() => setDragOver(false)}
        onDrop={onDrop}
      >
        {uploading
          ? <><UploadIcon /><span>Uploading… {uploadProgress}%</span><div style={{ ...S.progressBar, width: uploadProgress + '%' }} /></>
          : <><UploadIcon /><span>Drop a file here or <b>click Upload</b></span></>
        }
      </div>

      {files.length === 0
        ? <div style={S.empty}>No files shared yet.</div>
        : (
          <div style={S.table}>
            <div style={S.tableHead}>
              <span>Name</span><span>Size</span><span>Expires</span><span>Downloads</span><span></span>
            </div>
            {files.map(f => (
              <div key={f.id} style={S.row}>
                <div style={S.nameCell}>
                  <FileIcon mime={f.mime_type} />
                  <span style={S.filename}>{f.original_name}</span>
                </div>
                <span style={S.cell}>{formatSize(f.size_bytes)}</span>
                <span style={S.cell}>{formatDate(f.expires_at)}</span>
                <span style={S.cell}>{f.download_count}{f.max_downloads ? ` / ${f.max_downloads}` : ''}</span>
                <div style={S.actions}>
                  <button style={S.iconBtn} title="Copy link" onClick={() => copyLink(f.token)}><CopyIcon /></button>
                  <button style={S.iconBtn} title="Edit limits" onClick={() => {
                    setEditId(f.id); setEditExpiry(''); setEditMaxDl(f.max_downloads ?? '');
                  }}><EditIcon /></button>
                  <button style={{ ...S.iconBtn, color: 'var(--danger, #e53e3e)' }} title="Delete" onClick={() => deleteFile(f.id)}><TrashIcon /></button>
                </div>

                {editId === f.id && (
                  <div style={S.editPanel}>
                    <label style={S.editLabel}>Expire in days (0 = never)</label>
                    <input style={S.editInput} type="number" min="0" value={editExpiry} onChange={e => setEditExpiry(e.target.value)} placeholder="e.g. 7" />
                    <label style={S.editLabel}>Max downloads (blank = unlimited)</label>
                    <input style={S.editInput} type="number" min="1" value={editMaxDl} onChange={e => setEditMaxDl(e.target.value)} placeholder="e.g. 10" />
                    <div style={{ display: 'flex', gap: 8, marginTop: 4 }}>
                      <button style={S.saveBtn} onClick={() => saveEdit(f.id)}>Save</button>
                      <button style={S.cancelBtn} onClick={() => setEditId(null)}>Cancel</button>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )
      }
    </div>
        </div>
      </div>
    </div>
  );
}

// ── Icons ──────────────────────────────────────────────────────────────────────
function UploadIcon() {
  return <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>;
}
function CopyIcon() {
  return <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>;
}
function EditIcon() {
  return <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>;
}
function TrashIcon() {
  return <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/></svg>;
}
function FileIcon({ mime = '' }) {
  const color = mime.startsWith('image/') ? '#48bb78' : mime.includes('pdf') ? '#e53e3e' : mime.includes('zip') || mime.includes('tar') ? '#ed8936' : '#667eea';
  return <svg width="16" height="16" viewBox="0 0 24 24" fill={color} opacity="0.8"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8" fill="white" stroke="white" strokeWidth="1"/></svg>;
}

// ── Styles ─────────────────────────────────────────────────────────────────────
const S = {
  page: { padding: '24px 28px', maxWidth: 860, margin: '0 auto' },
  header: { display: 'flex', alignItems: 'center', gap: 12, marginBottom: 20 },
  title: { margin: 0, fontSize: 20, fontWeight: 600, flex: 1, color: 'var(--text)' },
  uploadBtn: {
    display: 'flex', alignItems: 'center', gap: 6, padding: '8px 16px',
    background: 'var(--accent)', color: '#fff', border: 'none', borderRadius: 8,
    fontSize: 14, fontWeight: 500, cursor: 'pointer',
  },
  error: { background: 'rgba(229,62,62,.1)', color: '#c53030', border: '1px solid rgba(229,62,62,.25)', borderRadius: 8, padding: '10px 14px', marginBottom: 14, fontSize: 14 },
  success: { background: 'rgba(72,187,120,.1)', color: '#276749', border: '1px solid rgba(72,187,120,.25)', borderRadius: 8, padding: '10px 14px', marginBottom: 14, fontSize: 14 },
  dropZone: {
    border: '2px dashed var(--border)', borderRadius: 12, padding: '32px 24px',
    display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8,
    color: 'var(--text-secondary)', fontSize: 14, marginBottom: 20, cursor: 'pointer',
    transition: 'all .15s',
  },
  dropOver: { borderColor: 'var(--accent)', background: 'rgba(var(--accent-rgb, 49,130,206),.05)' },
  progressBar: { height: 3, background: 'var(--accent)', borderRadius: 2, transition: 'width .2s', alignSelf: 'flex-start' },
  empty: { textAlign: 'center', color: 'var(--text-secondary)', fontSize: 14, padding: '40px 0' },
  table: { border: '1px solid var(--border)', borderRadius: 10, overflow: 'hidden' },
  tableHead: {
    display: 'grid', gridTemplateColumns: '1fr 80px 110px 110px 100px',
    padding: '10px 16px', background: 'var(--surface-alt, rgba(0,0,0,.03))',
    fontSize: 12, fontWeight: 600, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '.04em',
  },
  row: {
    display: 'grid', gridTemplateColumns: '1fr 80px 110px 110px 100px',
    padding: '12px 16px', borderTop: '1px solid var(--border)',
    alignItems: 'center', flexWrap: 'wrap',
  },
  nameCell: { display: 'flex', alignItems: 'center', gap: 8, overflow: 'hidden' },
  filename: { fontSize: 14, fontWeight: 500, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', color: 'var(--text)' },
  cell: { fontSize: 13, color: 'var(--text-secondary)' },
  actions: { display: 'flex', gap: 4, justifyContent: 'flex-end' },
  iconBtn: { background: 'none', border: 'none', cursor: 'pointer', padding: 6, borderRadius: 6, color: 'var(--text-secondary)', display: 'flex', alignItems: 'center' },
  editPanel: {
    gridColumn: '1 / -1', background: 'var(--surface-alt, rgba(0,0,0,.03))',
    borderRadius: 8, padding: 12, marginTop: 8, display: 'flex', flexDirection: 'column', gap: 6,
  },
  editLabel: { fontSize: 12, fontWeight: 500, color: 'var(--text-secondary)' },
  editInput: {
    padding: '7px 10px', borderRadius: 6, border: '1px solid var(--border)',
    background: 'var(--input-bg, var(--surface))', color: 'var(--text)', fontSize: 13, width: 160,
  },
  saveBtn: { padding: '6px 14px', borderRadius: 6, border: 'none', background: 'var(--accent)', color: '#fff', fontSize: 13, cursor: 'pointer', fontWeight: 500 },
  cancelBtn: { padding: '6px 14px', borderRadius: 6, border: '1px solid var(--border)', background: 'none', color: 'var(--text)', fontSize: 13, cursor: 'pointer' },
};
