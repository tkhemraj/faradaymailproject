import { useNavigate } from 'react-router-dom';

const FOLDER_ICONS = {
  INBOX: '📥',
  Sent: '📤',
  Drafts: '📝',
  Trash: '🗑',
  Spam: '⚠',
  Archive: '📦',
};

const FOLDER_ORDER = ['INBOX', 'Sent', 'Drafts', 'Archive', 'Spam', 'Trash'];

export default function Sidebar({ folders, activeFolder, onFolderChange, onCompose, user, onLogout }) {
  const navigate = useNavigate();

  const sorted = [...folders].sort((a, b) => {
    const ai = FOLDER_ORDER.indexOf(a.name);
    const bi = FOLDER_ORDER.indexOf(b.name);
    if (ai === -1 && bi === -1) return a.name.localeCompare(b.name);
    if (ai === -1) return 1;
    if (bi === -1) return -1;
    return ai - bi;
  });

  return (
    <aside style={styles.root}>
      <div style={styles.brand}>
        <svg width="22" height="22" viewBox="0 0 36 36" fill="none">
          <path d="M6 12l12 9 12-9" stroke="#4f8ef7" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
          <rect x="6" y="10" width="24" height="16" rx="2" stroke="#4f8ef7" strokeWidth="1.8"/>
          <path d="M6 28l9-7M30 28l-9-7" stroke="#4f8ef7" strokeWidth="1.8" strokeLinecap="round"/>
        </svg>
        <span style={styles.brandName}>FaraDayMail</span>
      </div>

      <button className="btn btn-primary" onClick={onCompose} style={styles.compose}>
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M12 5v14M5 12h14"/>
        </svg>
        Compose
      </button>

      <nav style={styles.nav}>
        <div style={styles.navLabel}>Folders</div>
        {sorted.map(folder => (
          <button
            key={folder.path}
            style={{
              ...styles.navItem,
              ...(activeFolder === folder.path ? styles.navItemActive : {}),
            }}
            onClick={() => onFolderChange(folder.path)}
          >
            <span style={styles.folderIcon}>
              {FOLDER_ICONS[folder.name] || '📁'}
            </span>
            <span style={styles.folderName}>{folder.name}</span>
          </button>
        ))}
      </nav>

      <div style={styles.footer}>
        {user?.admin && (
          <button style={styles.footerBtn} onClick={() => navigate('/admin')}>
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="12" cy="8" r="4"/><path d="M4 20c0-4 3.6-7 8-7s8 3 8 7"/>
            </svg>
            Admin
          </button>
        )}
        <div style={styles.userInfo}>
          <div style={styles.userAvatar}>{user?.email?.[0]?.toUpperCase()}</div>
          <span style={styles.userEmail}>{user?.email}</span>
        </div>
        <button style={styles.footerBtn} onClick={onLogout}>
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>
          </svg>
          Sign out
        </button>
      </div>
    </aside>
  );
}

const styles = {
  root: {
    display: 'flex',
    flexDirection: 'column',
    height: '100%',
    background: 'var(--bg-1)',
    borderRight: '1px solid var(--bg-4)',
    padding: '16px 12px',
    overflow: 'hidden',
  },
  brand: {
    display: 'flex',
    alignItems: 'center',
    gap: 8,
    marginBottom: 16,
    padding: '0 4px',
  },
  brandName: {
    fontSize: 14,
    fontWeight: 600,
    color: 'var(--text-0)',
    letterSpacing: '-0.02em',
  },
  compose: {
    width: '100%',
    justifyContent: 'center',
    marginBottom: 20,
  },
  nav: {
    flex: 1,
    overflow: 'auto',
    display: 'flex',
    flexDirection: 'column',
    gap: 1,
  },
  navLabel: {
    fontSize: 10,
    fontWeight: 600,
    color: 'var(--text-2)',
    textTransform: 'uppercase',
    letterSpacing: '0.1em',
    padding: '0 8px',
    marginBottom: 4,
  },
  navItem: {
    display: 'flex',
    alignItems: 'center',
    gap: 8,
    padding: '7px 8px',
    borderRadius: 6,
    color: 'var(--text-1)',
    fontSize: 13,
    fontWeight: 400,
    width: '100%',
    textAlign: 'left',
    transition: 'all 0.1s',
    cursor: 'pointer',
  },
  navItemActive: {
    background: 'var(--bg-3)',
    color: 'var(--text-0)',
    fontWeight: 500,
  },
  folderIcon: { fontSize: 13 },
  folderName: { flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' },
  footer: {
    borderTop: '1px solid var(--bg-4)',
    paddingTop: 12,
    display: 'flex',
    flexDirection: 'column',
    gap: 4,
  },
  userInfo: {
    display: 'flex',
    alignItems: 'center',
    gap: 8,
    padding: '4px 8px',
  },
  userAvatar: {
    width: 24,
    height: 24,
    borderRadius: '50%',
    background: 'var(--accent-dim)',
    color: 'var(--accent)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: 11,
    fontWeight: 600,
    flexShrink: 0,
  },
  userEmail: {
    fontSize: 12,
    color: 'var(--text-2)',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
  },
  footerBtn: {
    display: 'flex',
    alignItems: 'center',
    gap: 6,
    padding: '6px 8px',
    borderRadius: 6,
    color: 'var(--text-2)',
    fontSize: 12,
    width: '100%',
    textAlign: 'left',
    cursor: 'pointer',
  },
};
