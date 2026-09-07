import { useState, useRef, useEffect } from 'react';
import dayjs from 'dayjs';

function getSender(from) {
  if (!from) return { name: 'Unknown', address: '' };
  return { name: from.name || from.address || 'Unknown', address: from.address || '' };
}

function getInitial(from) {
  return getSender(from).name[0]?.toUpperCase() || '?';
}

const AVATAR_COLORS = [
  '#0F7AE5','#059669','#7C3AED','#EA580C','#0891B2',
  '#B45309','#9D174D','#065F46','#1D4ED8','#B91C1C',
];

function avatarColor(from) {
  const { name } = getSender(from);
  let h = 0;
  for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) & 0xffffffff;
  return AVATAR_COLORS[Math.abs(h) % AVATAR_COLORS.length];
}

export default function MessageView({ message, folders = [], activeFolder, pass, token, onDelete, onReply, onMove }) {
  const [showHeaders, setShowHeaders] = useState(false);
  const [moveOpen, setMoveOpen]       = useState(false);
  const moveRef = useRef(null);

  useEffect(() => {
    if (!moveOpen) return;
    function onClick(e) {
      if (moveRef.current && !moveRef.current.contains(e.target)) setMoveOpen(false);
    }
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, [moveOpen]);

  if (!message) {
    return (
      <div style={S.empty}>
        <EmptyPane />
        <span style={S.emptyText}>Select a message to read</span>
      </div>
    );
  }

  const { name: fromName, address: fromAddr } = getSender(message.from);
  const color  = avatarColor(message.from);
  const date   = dayjs(message.date).format('ddd, MMM D, YYYY [at] h:mm A');
  const toList = (message.to || []).map(t => t.name ? `${t.name} <${t.address}>` : t.address).join(', ');
  const body   = message.html || (message.text ? message.text.replace(/\n/g, '<br>') : '');

  const movableFolders = folders.filter(f => f.path !== activeFolder);

  async function handleArchive() {
    if (onMove) await onMove(message.uid, 'Archive');
  }

  async function handleMoveTo(toPath) {
    setMoveOpen(false);
    if (onMove) await onMove(message.uid, toPath);
  }

  return (
    <div style={S.root}>
      <div style={S.toolbar}>
        <button className="fdm-tool-btn" onClick={() => onReply(message)}>
          <ReplyIcon /><span>Reply</span>
        </button>
        <button className="fdm-tool-btn" onClick={() => onReply(message)}>
          <ReplyAllIcon /><span>Reply all</span>
        </button>
        <button className="fdm-tool-btn">
          <ForwardIcon /><span>Forward</span>
        </button>
        <div style={S.divider} />
        <button className="fdm-tool-btn danger" onClick={() => onDelete(message.uid)}>
          <DeleteIcon /><span>Delete</span>
        </button>
        <button className="fdm-tool-btn" onClick={handleArchive}>
          <ArchiveIcon /><span>Archive</span>
        </button>
        <button className="fdm-tool-btn">
          <FlagIcon /><span>Flag</span>
        </button>

        {/* Move to folder dropdown */}
        <div style={{ position: 'relative' }} ref={moveRef}>
          <button className="fdm-tool-btn" onClick={() => setMoveOpen(v => !v)}>
            <MoveIcon /><span>Move</span>
            <ChevronSmall open={moveOpen} />
          </button>
          {moveOpen && (
            <div style={S.moveMenu}>
              {movableFolders.length === 0
                ? <div style={S.moveEmpty}>No other folders</div>
                : movableFolders.map(f => (
                  <button key={f.path} style={S.moveItem} onClick={() => handleMoveTo(f.path)}>
                    <FolderSmIcon />
                    <span>{f.name === 'INBOX' ? 'Inbox' : f.name}</span>
                  </button>
                ))}
            </div>
          )}
        </div>

        <div style={{ flex: 1 }} />
        <button className="fdm-icon-btn">
          <MoreIcon />
        </button>
      </div>

      <div style={S.body}>
        <h2 style={S.subject}>{message.subject || '(no subject)'}</h2>

        <div style={S.meta}>
          <div style={{ ...S.avatar, background: color }}>{getInitial(message.from)}</div>
          <div style={S.metaText}>
            <div style={S.metaRow1}>
              <span style={S.fromName}>{fromName}</span>
              {fromAddr && fromAddr !== fromName && (
                <span style={S.fromAddr}>&lt;{fromAddr}&gt;</span>
              )}
              <span style={S.metaDate}>{date}</span>
            </div>
            <button style={S.toLine} onClick={() => setShowHeaders(v => !v)}>
              To: {toList || 'me'}
              <ChevronIcon open={showHeaders} />
            </button>
            {showHeaders && (
              <div style={S.headers}>
                {message.from?.address && <Row label="From" value={`${fromName} <${fromAddr}>`} />}
                {toList          && <Row label="To"   value={toList} />}
                {message.cc?.length > 0 && <Row label="CC" value={message.cc.map(c => c.address).join(', ')} />}
                {message.date    && <Row label="Date" value={date} />}
              </div>
            )}
          </div>
        </div>

        {message.attachments?.length > 0 && (
          <div style={S.attachments}>
            {message.attachments.map((att, i) => (
              <div key={i} style={S.attachment}>
                <PaperclipIcon />
                <span style={S.attName}>{att.filename || 'Attachment'}</span>
                {att.size && <span style={S.attSize}>{Math.round(att.size / 1024)}KB</span>}
              </div>
            ))}
          </div>
        )}

        <div style={S.separator} />

        {body ? (
          <div style={S.content} dangerouslySetInnerHTML={{ __html: sanitize(body) }} />
        ) : (
          <div style={{ ...S.content, color: 'var(--text-3)', fontStyle: 'italic', fontSize: 13 }}>
            (no content)
          </div>
        )}
      </div>
    </div>
  );
}

function sanitize(html) {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<style[\s\S]*?<\/style>/gi, '')
    .replace(/\son\w+="[^"]*"/gi, '')
    .replace(/\son\w+='[^']*'/gi, '')
    .replace(/javascript:/gi, '');
}

function Row({ label, value }) {
  return (
    <div style={{ display: 'flex', gap: 8, fontSize: 12 }}>
      <span style={{ color: 'var(--text-3)', minWidth: 36, flexShrink: 0 }}>{label}:</span>
      <span style={{ color: 'var(--text-1)' }}>{value}</span>
    </div>
  );
}

function ChevronIcon({ open }) {
  return (
    <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"
      style={{ transform: open ? 'rotate(180deg)' : 'none', transition: 'transform 0.15s', flexShrink: 0 }}>
      <polyline points="6 9 12 15 18 9"/>
    </svg>
  );
}

function ChevronSmall({ open }) {
  return (
    <svg width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"
      style={{ transform: open ? 'rotate(180deg)' : 'none', transition: 'transform 0.15s', flexShrink: 0, marginLeft: 2 }}>
      <polyline points="6 9 12 15 18 9"/>
    </svg>
  );
}

function ReplyIcon()    { return <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="9 17 4 12 9 7"/><path d="M20 18v-2a4 4 0 0 0-4-4H4"/></svg>; }
function ReplyAllIcon() { return <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="7 17 2 12 7 7"/><polyline points="12 17 7 12 12 7"/><path d="M22 18v-2a4 4 0 0 0-4-4H7"/></svg>; }
function ForwardIcon()  { return <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="15 17 20 12 15 7"/><path d="M4 18v-2a4 4 0 0 1 4-4h12"/></svg>; }
function DeleteIcon()   { return <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6M10 11v6M14 11v6"/><path d="M9 6V4h6v2"/></svg>; }
function ArchiveIcon()  { return <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="21 8 21 21 3 21 3 8"/><rect x="1" y="3" width="22" height="5"/><line x1="10" y1="12" x2="14" y2="12"/></svg>; }
function FlagIcon()     { return <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/><line x1="4" y1="22" x2="4" y2="15"/></svg>; }
function MoveIcon()     { return <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="5 9 2 12 5 15"/><polyline points="9 5 12 2 15 5"/><line x1="2" y1="12" x2="22" y2="12"/><line x1="12" y1="2" x2="12" y2="22"/></svg>; }
function MoreIcon()     { return <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/><circle cx="5" cy="12" r="1"/></svg>; }
function PaperclipIcon(){ return <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="m21.44 11.05-9.19 9.19a6 6 0 0 1-8.49-8.49l8.57-8.57A4 4 0 1 1 18 8.84l-8.59 8.57a2 2 0 0 1-2.83-2.83l8.49-8.48"/></svg>; }
function EmptyPane()    { return <svg width="52" height="52" viewBox="0 0 24 24" fill="none" stroke="var(--border)" strokeWidth="1"><rect x="2" y="4" width="20" height="16" rx="2.5"/><path d="m22 7-10 7L2 7"/></svg>; }
function FolderSmIcon() { return <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/></svg>; }

const S = {
  root:   { flex: 1, display: 'flex', flexDirection: 'column', background: 'var(--bg-pane)', overflow: 'hidden', minWidth: 0 },
  empty:  { flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', background: 'var(--bg-pane)' },
  emptyText: { color: 'var(--text-3)', fontSize: 13, marginTop: 12, fontFamily: 'var(--font)' },
  toolbar: {
    display: 'flex', alignItems: 'center', gap: 1, padding: '6px 14px',
    borderBottom: '1px solid var(--border)', flexShrink: 0, background: 'var(--bg-pane)',
    position: 'relative',
  },
  divider: { width: 1, height: 18, background: 'var(--border)', margin: '0 6px', flexShrink: 0 },
  moveMenu: {
    position: 'absolute', top: '100%', left: 0, zIndex: 200,
    background: 'var(--bg-pane)', border: '1px solid var(--border)',
    borderRadius: 'var(--radius-lg)', boxShadow: 'var(--shadow-md)',
    minWidth: 160, maxHeight: 280, overflowY: 'auto',
    padding: '4px 0',
  },
  moveItem: {
    display: 'flex', alignItems: 'center', gap: 8, width: '100%', textAlign: 'left',
    padding: '7px 14px', fontFamily: 'var(--font)', fontSize: 13, color: 'var(--text-1)',
    cursor: 'pointer', transition: 'background 0.08s',
  },
  moveEmpty: { padding: '10px 14px', fontSize: 12, color: 'var(--text-3)', fontFamily: 'var(--font)' },
  body: { flex: 1, overflowY: 'auto', overflowX: 'hidden', padding: '28px 36px' },
  subject: {
    fontFamily: 'var(--font-display)', fontSize: 22, fontWeight: 700, color: 'var(--text-0)',
    marginBottom: 22, lineHeight: 1.25, letterSpacing: '-0.03em', textWrap: 'balance',
  },
  meta:   { display: 'flex', gap: 14, marginBottom: 6 },
  avatar: {
    width: 42, height: 42, borderRadius: '50%', color: '#fff',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    fontSize: 16, fontWeight: 700, fontFamily: 'var(--font-display)', flexShrink: 0, letterSpacing: 0,
  },
  metaText: { flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 3 },
  metaRow1: { display: 'flex', alignItems: 'baseline', gap: 6, flexWrap: 'wrap' },
  fromName: { fontFamily: 'var(--font)', fontSize: 14, fontWeight: 600, color: 'var(--text-0)', letterSpacing: '-0.01em' },
  fromAddr: { fontFamily: 'var(--font)', fontSize: 12, color: 'var(--text-3)' },
  metaDate: { fontFamily: 'var(--font)', fontSize: 12, color: 'var(--text-3)', marginLeft: 'auto', fontVariantNumeric: 'tabular-nums', flexShrink: 0 },
  toLine:  { display: 'flex', alignItems: 'center', gap: 5, fontFamily: 'var(--font)', fontSize: 12, color: 'var(--text-3)', cursor: 'pointer', textAlign: 'left', padding: 0 },
  headers: { display: 'flex', flexDirection: 'column', gap: 4, marginTop: 8, padding: '10px 14px', background: 'var(--bg-list)', borderRadius: 'var(--radius)', border: '1px solid var(--border-light)' },
  separator: { height: 1, background: 'var(--border-light)', margin: '20px 0' },
  attachments: { display: 'flex', flexWrap: 'wrap', gap: 8, margin: '12px 0 4px' },
  attachment: {
    display: 'flex', alignItems: 'center', gap: 6, padding: '5px 12px',
    background: 'var(--bg-list)', border: '1px solid var(--border)', borderRadius: 'var(--radius)',
    fontFamily: 'var(--font)', fontSize: 12, color: 'var(--text-1)', cursor: 'pointer', transition: 'background 0.1s',
  },
  attName: { fontWeight: 500, letterSpacing: '-0.01em' },
  attSize: { color: 'var(--text-3)', marginLeft: 2 },
  content: { fontFamily: 'var(--font)', fontSize: 14, lineHeight: 1.65, color: 'var(--text-1)', wordBreak: 'break-word' },
};
