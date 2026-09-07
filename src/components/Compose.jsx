import { useState, useRef, useEffect } from 'react';

export default function Compose({ replyTo, user, pass, token, onClose, onSent }) {
  const [to, setTo]           = useState('');
  const [cc, setCc]           = useState('');
  const [bcc, setBcc]         = useState('');
  const [subject, setSubject] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError]     = useState('');
  const [showCc, setShowCc]   = useState(false);
  const [minimized, setMinimized] = useState(false);

  const toRef   = useRef(null);
  const bodyRef = useRef(null);

  useEffect(() => {
    if (replyTo) {
      setTo(replyTo.from?.address || '');
      const subj = replyTo.subject || '';
      setSubject(subj.startsWith('Re:') ? subj : `Re: ${subj}`);
      setShowCc(!!replyTo.cc?.length);

      if (bodyRef.current) {
        const d    = new Date(replyTo.date).toLocaleString();
        const from = replyTo.from?.name || replyTo.from?.address || '';
        const q    = replyTo.html || (replyTo.text ? replyTo.text.replace(/\n/g, '<br>') : '');
        bodyRef.current.innerHTML =
          `<p><br></p>` +
          `<div style="border-left:3px solid var(--border);padding-left:12px;margin:12px 0;color:var(--text-2)">` +
          `<p style="font-size:12px;margin-bottom:6px">On ${d}, <strong>${from}</strong> wrote:</p>` +
          `${q}` +
          `</div>`;
        // Put cursor at top
        const first = bodyRef.current.firstChild;
        if (first) {
          const range = document.createRange();
          range.setStart(first, 0);
          range.collapse(true);
          window.getSelection().removeAllRanges();
          window.getSelection().addRange(range);
        }
      }
    }
    setTimeout(() => {
      if (replyTo) bodyRef.current?.focus();
      else toRef.current?.focus();
    }, 60);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  function fmt(cmd, value = null) {
    bodyRef.current?.focus();
    document.execCommand(cmd, false, value);
  }

  function insertLink() {
    const url = window.prompt('URL:');
    if (url) fmt('createLink', url.startsWith('http') ? url : `https://${url}`);
  }

  async function handleSend() {
    if (!to.trim())      { setError('To is required'); return; }
    if (!subject.trim()) { setError('Subject is required'); return; }
    const html = bodyRef.current?.innerHTML || '';
    const text = bodyRef.current?.innerText || '';
    setSending(true); setError('');
    try {
      const res = await fetch('/api/mail/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ to, cc, bcc, subject, text, html, password: pass }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Send failed');
      onSent();
    } catch (e) {
      setError(e.message);
    } finally {
      setSending(false);
    }
  }

  function handleBodyKeyDown(e) {
    if (e.ctrlKey || e.metaKey) {
      if (e.key === 'b') { e.preventDefault(); fmt('bold'); }
      if (e.key === 'i') { e.preventDefault(); fmt('italic'); }
      if (e.key === 'u') { e.preventDefault(); fmt('underline'); }
      if (e.key === 'Enter') { e.preventDefault(); handleSend(); }
    }
  }

  return (
    <div style={{ ...S.window, ...(minimized ? S.minimized : {}) }} className="slide-up">
      <div style={S.titleBar}>
        <span style={S.title}>{replyTo ? 'Reply' : 'New message'}</span>
        <div style={S.titleActions}>
          <button className="fdm-icon-btn" style={S.titleBtn} title="Minimize" onClick={() => setMinimized(v => !v)}>
            <MinimizeIcon />
          </button>
          <button className="fdm-icon-btn" style={S.titleBtn} title="Close" onClick={onClose}>
            <CloseIcon />
          </button>
        </div>
      </div>

      {!minimized && (
        <>
          <div style={S.fields}>
            <Field label="To">
              <input ref={toRef} style={S.finput} value={to}
                onChange={e => setTo(e.target.value)} placeholder="Recipients" />
            </Field>
            {showCc ? (
              <>
                <Field label="Cc">
                  <input style={S.finput} value={cc}
                    onChange={e => setCc(e.target.value)} placeholder="Cc" />
                </Field>
                <Field label="Bcc">
                  <input style={S.finput} value={bcc}
                    onChange={e => setBcc(e.target.value)} placeholder="Bcc" />
                </Field>
              </>
            ) : (
              <button style={S.ccToggle} onClick={() => setShowCc(true)}>Cc / Bcc</button>
            )}
            <Field label="Subject">
              <input style={S.finput} value={subject}
                onChange={e => setSubject(e.target.value)} placeholder="Subject" />
            </Field>
          </div>

          {/* Formatting toolbar */}
          <div style={S.fmtBar}>
            <FmtBtn title="Bold (Ctrl+B)"    onClick={() => fmt('bold')}><BoldIcon /></FmtBtn>
            <FmtBtn title="Italic (Ctrl+I)"  onClick={() => fmt('italic')}><ItalicIcon /></FmtBtn>
            <FmtBtn title="Underline (Ctrl+U)" onClick={() => fmt('underline')}><UnderlineIcon /></FmtBtn>
            <div style={S.fmtDivider} />
            <FmtBtn title="Bullet list"      onClick={() => fmt('insertUnorderedList')}><ULIcon /></FmtBtn>
            <FmtBtn title="Numbered list"    onClick={() => fmt('insertOrderedList')}><OLIcon /></FmtBtn>
            <div style={S.fmtDivider} />
            <FmtBtn title="Insert link"      onClick={insertLink}><LinkIcon /></FmtBtn>
            <FmtBtn title="Clear formatting" onClick={() => fmt('removeFormat')}><ClearFmtIcon /></FmtBtn>
          </div>

          {/* Rich text body */}
          <div
            ref={bodyRef}
            contentEditable
            spellCheck
            suppressContentEditableWarning
            className="fdm-compose-body"
            style={S.body}
            onKeyDown={handleBodyKeyDown}
            data-placeholder="Write your message…"
          />

          {error && <div style={S.error}><ErrorIcon />{error}</div>}

          <div style={S.footer}>
            <button style={S.sendBtn} onClick={handleSend} disabled={sending}>
              {sending
                ? <><Spinner /> Sending…</>
                : <><SendIcon /> Send</>}
            </button>
            <button className="fdm-icon-btn" style={S.attachBtn} title="Attach file">
              <PaperclipIcon />
            </button>
            <div style={{ flex: 1 }} />
            <button className="fdm-icon-btn" style={S.discardBtn} title="Discard" onClick={onClose}>
              <TrashIcon />
            </button>
          </div>
        </>
      )}
    </div>
  );
}

function Field({ label, children }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', borderBottom: '1px solid var(--border-light)' }}>
      <span style={S.fieldLabel}>{label}</span>
      {children}
    </div>
  );
}

function FmtBtn({ title, onClick, children }) {
  return (
    <button style={S.fmtBtn} title={title} onClick={onClick}
      onMouseDown={e => e.preventDefault()}>
      {children}
    </button>
  );
}

function Spinner()      { return <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="spin" style={{ display:'inline',flexShrink:0 }}><path d="M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0z" strokeOpacity="0.25"/><path d="M21 12a9 9 0 0 0-9-9"/></svg>; }
function SendIcon()     { return <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>; }
function MinimizeIcon() { return <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="5" y1="12" x2="19" y2="12"/></svg>; }
function CloseIcon()    { return <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>; }
function TrashIcon()    { return <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6M10 11v6M14 11v6"/><path d="M9 6V4h6v2"/></svg>; }
function PaperclipIcon(){ return <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="m21.44 11.05-9.19 9.19a6 6 0 0 1-8.49-8.49l8.57-8.57A4 4 0 1 1 18 8.84l-8.59 8.57a2 2 0 0 1-2.83-2.83l8.49-8.48"/></svg>; }
function ErrorIcon()    { return <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ flexShrink:0 }}><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>; }
function BoldIcon()     { return <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M6 4h8a4 4 0 0 1 4 4 4 4 0 0 1-4 4H6z"/><path d="M6 12h9a4 4 0 0 1 4 4 4 4 0 0 1-4 4H6z"/></svg>; }
function ItalicIcon()   { return <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="19" y1="4" x2="10" y2="4"/><line x1="14" y1="20" x2="5" y2="20"/><line x1="15" y1="4" x2="9" y2="20"/></svg>; }
function UnderlineIcon(){ return <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M6 3v7a6 6 0 0 0 6 6 6 6 0 0 0 6-6V3"/><line x1="4" y1="21" x2="20" y2="21"/></svg>; }
function ULIcon()       { return <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/></svg>; }
function OLIcon()       { return <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="10" y1="6" x2="21" y2="6"/><line x1="10" y1="12" x2="21" y2="12"/><line x1="10" y1="18" x2="21" y2="18"/><path d="M4 6h1v4"/><path d="M4 10h2"/><path d="M6 18H4c0-1 2-2 2-3s-1-1.5-2-1"/></svg>; }
function LinkIcon()     { return <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>; }
function ClearFmtIcon() { return <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M4 7l16-4"/><path d="M5 12l8 8"/><line x1="3" y1="21" x2="21" y2="3"/></svg>; }

const S = {
  window: {
    position: 'fixed', bottom: 0, right: 28,
    width: 524, maxHeight: 600,
    display: 'flex', flexDirection: 'column',
    background: 'var(--bg-pane)',
    borderRadius: '12px 12px 0 0',
    boxShadow: 'var(--shadow-compose)',
    border: '1px solid var(--border)', borderBottom: 'none',
    zIndex: 1000, overflow: 'hidden',
  },
  minimized: { maxHeight: 44 },
  titleBar: {
    display: 'flex', alignItems: 'center', justifyContent: 'space-between',
    padding: '10px 14px',
    background: 'var(--bg-nav)', borderBottom: '1px solid var(--border)',
    flexShrink: 0, userSelect: 'none',
  },
  title: { fontFamily: 'var(--font)', fontSize: 13, fontWeight: 600, color: 'var(--text-0)', letterSpacing: '-0.01em' },
  titleActions: { display: 'flex', gap: 2 },
  titleBtn: { width: 22, height: 22 },
  fields: { flexShrink: 0 },
  fieldLabel: {
    fontFamily: 'var(--font)', fontSize: 12, color: 'var(--text-3)',
    padding: '0 12px', width: 56, flexShrink: 0, letterSpacing: '-0.01em',
  },
  finput: {
    flex: 1, background: 'transparent', border: 'none', outline: 'none',
    fontFamily: 'var(--font)', fontSize: 13, color: 'var(--text-0)',
    padding: '9px 12px 9px 0', width: '100%', letterSpacing: '-0.01em',
  },
  ccToggle: {
    fontFamily: 'var(--font)', fontSize: 11, color: 'var(--brand)', cursor: 'pointer',
    padding: '4px 12px 4px 68px', textAlign: 'left',
    borderBottom: '1px solid var(--border-light)', width: '100%',
  },
  fmtBar: {
    display: 'flex', alignItems: 'center', gap: 1,
    padding: '4px 10px', borderBottom: '1px solid var(--border-light)',
    background: 'var(--bg-shell)', flexShrink: 0,
  },
  fmtBtn: {
    width: 26, height: 26, display: 'flex', alignItems: 'center', justifyContent: 'center',
    borderRadius: 'var(--radius)', color: 'var(--text-2)', cursor: 'pointer',
    transition: 'background 0.1s, color 0.1s', flexShrink: 0,
  },
  fmtDivider: { width: 1, height: 14, background: 'var(--border)', margin: '0 4px' },
  body: {
    flex: 1, outline: 'none',
    fontFamily: 'var(--font)', fontSize: 14, color: 'var(--text-1)',
    padding: '14px 18px', lineHeight: 1.65, minHeight: 180, maxHeight: 340,
    overflowY: 'auto', wordBreak: 'break-word', letterSpacing: '-0.01em',
  },
  error: {
    padding: '7px 18px', fontFamily: 'var(--font)', fontSize: 12, color: 'var(--danger)',
    background: 'var(--danger-dim)', display: 'flex', alignItems: 'center', gap: 7, flexShrink: 0,
  },
  footer: {
    display: 'flex', alignItems: 'center', padding: '8px 12px',
    borderTop: '1px solid var(--border)', gap: 6, flexShrink: 0, background: 'var(--bg-shell)',
  },
  sendBtn: {
    background: 'var(--brand)', color: '#fff', borderRadius: 'var(--radius-pill)',
    fontFamily: 'var(--font)', fontSize: 13, fontWeight: 600,
    padding: '0 20px', cursor: 'pointer', height: 32,
    boxShadow: '0 1px 4px rgba(15,122,229,0.28)',
    transition: 'background 0.12s, box-shadow 0.12s',
    display: 'flex', alignItems: 'center', gap: 6, letterSpacing: '-0.01em',
  },
  attachBtn: { width: 32, height: 32 },
  discardBtn: { width: 30, height: 30, color: 'var(--text-3)' },
};
