import dayjs from 'dayjs';
import relativeTime from 'dayjs/plugin/relativeTime.js';
dayjs.extend(relativeTime);

function formatDate(date) {
  const d = dayjs(date);
  const now = dayjs();
  if (d.isSame(now, 'day')) return d.format('h:mm A');
  if (d.isSame(now, 'week')) return d.format('ddd');
  if (d.isSame(now, 'year')) return d.format('MMM D');
  return d.format('M/D/YY');
}

function getSender(from) {
  if (!from) return 'Unknown';
  return from.name || from.address || 'Unknown';
}

function getInitial(from) {
  const name = getSender(from);
  return name[0]?.toUpperCase() || '?';
}

const AVATAR_COLORS = [
  '#0F7AE5','#059669','#7C3AED','#EA580C','#0891B2',
  '#B45309','#9D174D','#065F46','#1D4ED8','#B91C1C',
];

function avatarColor(from) {
  const s = getSender(from);
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) & 0xffffffff;
  return AVATAR_COLORS[Math.abs(h) % AVATAR_COLORS.length];
}

export default function MessageList({ messages, total, page, pages, loading, selectedUid, activeFolder, onSelect, onPageChange, search, unified }) {
  const folderLabel = activeFolder === '__ALL__' ? 'All Mail' : activeFolder === 'INBOX' ? 'Inbox' : activeFolder;
  const filtered = search
    ? messages.filter(m =>
        getSender(m.from).toLowerCase().includes(search.toLowerCase()) ||
        (m.subject || '').toLowerCase().includes(search.toLowerCase())
      )
    : messages;

  return (
    <div style={S.root}>
      <div style={S.header}>
        <span style={S.folderTitle}>{folderLabel}</span>
        <div style={S.headerRight}>
          {pages > 1 && (
            <div style={S.pager}>
              <button className="fdm-icon-btn" style={S.pagerBtn} disabled={page <= 1} onClick={() => onPageChange(page - 1)}>
                <ChevronLeft />
              </button>
              <span style={S.pagerText}>{(page-1)*50+1}–{Math.min(page*50, total)} of {total}</span>
              <button className="fdm-icon-btn" style={S.pagerBtn} disabled={page >= pages} onClick={() => onPageChange(page + 1)}>
                <ChevronRight />
              </button>
            </div>
          )}
          <button className="fdm-icon-btn" style={S.filterBtn} title="Sort & filter">
            <FilterIcon />
          </button>
        </div>
      </div>

      <div style={S.list}>
        {loading && (
          <div style={S.loader}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--brand)" strokeWidth="2" className="spin">
              <path d="M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0z" strokeOpacity="0.2"/>
              <path d="M21 12a9 9 0 0 0-9-9"/>
            </svg>
          </div>
        )}

        {!loading && filtered.length === 0 && (
          <div style={S.empty}>
            <EmptyIcon />
            <span style={{ color: 'var(--text-3)', fontSize: 13, marginTop: 10, fontFamily: 'var(--font)' }}>
              {search ? 'No results' : 'This folder is empty'}
            </span>
          </div>
        )}

        {!loading && filtered.map(msg => {
          const unread = !msg.flags?.includes('\\Seen');
          const selected = msg.uid === selectedUid;
          const color = avatarColor(msg.from);

          return (
            <button
              key={`${msg.folder || ''}:${msg.uid}`}
              className={`fdm-msg-item${selected ? ' selected' : ''}`}
              onClick={() => onSelect(msg.uid, msg.folder)}
            >
              {unread && <span className="fdm-unread-dot" />}

              <div style={{ ...S.avatar, background: color }}>
                {getInitial(msg.from)}
              </div>

              <div style={S.content}>
                <div style={S.row1}>
                  <span style={{ ...S.sender, fontWeight: unread ? 700 : 500 }}>
                    {getSender(msg.from)}
                  </span>
                  <span style={{ ...S.date, fontWeight: unread ? 600 : 400 }}>
                    {formatDate(msg.date)}
                  </span>
                </div>
                <div style={S.row2}>
                  <span style={{ ...S.subject, fontWeight: unread ? 600 : 400 }}>
                    {msg.subject || '(no subject)'}
                  </span>
                  {msg.hasAttachments && <PaperclipIcon />}
                  {unified && msg.folderName && (
                    <span style={S.folderChip}>{msg.folderName}</span>
                  )}
                </div>
                <div style={S.preview}>{msg.preview || ''}</div>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function ChevronLeft()  { return <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="15 18 9 12 15 6"/></svg>; }
function ChevronRight() { return <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="9 18 15 12 9 6"/></svg>; }
function FilterIcon()   { return <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"/></svg>; }
function EmptyIcon()    { return <svg width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="var(--border)" strokeWidth="1.2"><rect x="2" y="4" width="20" height="16" rx="2.5"/><path d="m22 7-10 7L2 7"/></svg>; }
function PaperclipIcon(){ return <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="var(--text-3)" strokeWidth="2"><path d="m21.44 11.05-9.19 9.19a6 6 0 0 1-8.49-8.49l8.57-8.57A4 4 0 1 1 18 8.84l-8.59 8.57a2 2 0 0 1-2.83-2.83l8.49-8.48"/></svg>; }

const S = {
  root: {
    width: 'var(--list-w)',
    display: 'flex',
    flexDirection: 'column',
    background: 'var(--bg-list)',
    borderRight: '1px solid var(--border)',
    overflow: 'hidden',
    flexShrink: 0,
  },
  header: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '11px 14px 11px 18px',
    borderBottom: '1px solid var(--border)',
    flexShrink: 0,
    gap: 8,
  },
  folderTitle: {
    fontFamily: 'var(--font-display)',
    fontSize: 15,
    fontWeight: 700,
    color: 'var(--text-0)',
    letterSpacing: '-0.02em',
  },
  headerRight: {
    display: 'flex',
    alignItems: 'center',
    gap: 4,
  },
  pager: {
    display: 'flex',
    alignItems: 'center',
    gap: 2,
  },
  pagerBtn: {
    width: 26,
    height: 26,
  },
  pagerText: {
    fontSize: 11,
    color: 'var(--text-3)',
    whiteSpace: 'nowrap',
    fontVariantNumeric: 'tabular-nums',
    padding: '0 2px',
  },
  filterBtn: {
    width: 28,
    height: 28,
  },
  list: {
    flex: 1,
    overflowY: 'auto',
    overflowX: 'hidden',
  },
  loader: {
    display: 'flex',
    justifyContent: 'center',
    padding: 48,
  },
  empty: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    padding: '64px 20px',
  },
  avatar: {
    width: 38,
    height: 38,
    borderRadius: '50%',
    color: '#fff',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: 14,
    fontWeight: 700,
    fontFamily: 'var(--font-display)',
    flexShrink: 0,
    letterSpacing: 0,
  },
  content: {
    flex: 1,
    minWidth: 0,
    display: 'flex',
    flexDirection: 'column',
    gap: 2,
  },
  row1: {
    display: 'flex',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: 8,
  },
  sender: {
    fontSize: 13,
    color: 'var(--text-0)',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
    flex: 1,
    letterSpacing: '-0.01em',
    fontFamily: 'var(--font)',
  },
  date: {
    fontSize: 11,
    color: 'var(--text-3)',
    flexShrink: 0,
    fontVariantNumeric: 'tabular-nums',
    fontFamily: 'var(--font)',
  },
  row2: {
    display: 'flex',
    alignItems: 'center',
    gap: 5,
    overflow: 'hidden',
  },
  subject: {
    fontSize: 13,
    color: 'var(--text-1)',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
    flex: 1,
    letterSpacing: '-0.01em',
    fontFamily: 'var(--font)',
  },
  preview: {
    fontSize: 12,
    color: 'var(--text-3)',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
    fontFamily: 'var(--font)',
  },
  folderChip: {
    fontSize: 10,
    fontWeight: 600,
    color: 'var(--text-3)',
    background: 'var(--bg-hover)',
    border: '1px solid var(--border-light)',
    borderRadius: 'var(--radius-pill)',
    padding: '1px 6px',
    flexShrink: 0,
    letterSpacing: '-0.01em',
    fontFamily: 'var(--font)',
    whiteSpace: 'nowrap',
  },
};
