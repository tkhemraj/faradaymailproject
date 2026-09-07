import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../hooks/useAuth.jsx';
import NavStrip from '../components/NavStrip.jsx';
import FolderTree from '../components/FolderTree.jsx';
import MessageList from '../components/MessageList.jsx';
import MessageView from '../components/MessageView.jsx';
import Compose from '../components/Compose.jsx';
import TopBar from '../components/TopBar.jsx';

export const UNIFIED = '__ALL__';

export default function Mail() {
  const { user, logout } = useAuth();
  const [folders, setFolders]           = useState([]);
  const [activeFolder, setActiveFolder] = useState(UNIFIED);
  const [messages, setMessages]         = useState([]);
  const [total, setTotal]               = useState(0);
  const [page, setPage]                 = useState(1);
  const [pages, setPages]               = useState(1);
  const [selectedUid, setSelectedUid]   = useState(null);
  const [selectedFolder, setSelectedFolder] = useState(null); // actual folder of selected msg
  const [message, setMessage]           = useState(null);
  const [composing, setComposing]       = useState(false);
  const [replyTo, setReplyTo]           = useState(null);
  const [loading, setLoading]           = useState(false);
  const [search, setSearch]             = useState('');

  const pass    = localStorage.getItem('fdm_pass');
  const token   = localStorage.getItem('fdm_token');
  const headers = { Authorization: `Bearer ${token}` };

  const loadFolders = useCallback(async () => {
    const res = await fetch(`/api/mail/folders?password=${encodeURIComponent(pass)}`, { headers });
    if (res.ok) setFolders(await res.json());
  }, [pass, token]);

  const loadMessages = useCallback(async (folder = activeFolder, pg = 1) => {
    setLoading(true);
    try {
      if (folder === UNIFIED) {
        const res = await fetch(`/api/mail/unified?password=${encodeURIComponent(pass)}`, { headers });
        if (res.ok) {
          const data = await res.json();
          setMessages(data.messages);
          setTotal(data.total);
          setPage(1);
          setPages(1);
        }
      } else {
        const res = await fetch(
          `/api/mail/messages?folder=${encodeURIComponent(folder)}&page=${pg}&limit=50&password=${encodeURIComponent(pass)}`,
          { headers }
        );
        if (res.ok) {
          const data = await res.json();
          setMessages(data.messages);
          setTotal(data.total);
          setPage(data.page);
          setPages(data.pages);
        }
      }
    } finally {
      setLoading(false);
    }
  }, [activeFolder, pass, token]);

  const loadMessage = useCallback(async (uid, folder) => {
    const targetFolder = folder || activeFolder;
    setSelectedUid(uid);
    setSelectedFolder(targetFolder);
    const res = await fetch(
      `/api/mail/messages/${uid}?folder=${encodeURIComponent(targetFolder)}&password=${encodeURIComponent(pass)}`,
      { headers }
    );
    if (res.ok) {
      const data = await res.json();
      setMessage(data);
      setMessages(prev => prev.map(m =>
        m.uid === uid && (m.folder === targetFolder || !m.folder)
          ? { ...m, flags: [...new Set([...(m.flags || []), '\\Seen'])] }
          : m
      ));
    }
  }, [activeFolder, pass, token]);

  useEffect(() => { loadFolders(); }, [loadFolders]);
  useEffect(() => {
    loadMessages(activeFolder, 1);
    setSelectedUid(null);
    setMessage(null);
    setSelectedFolder(null);
  }, [activeFolder]);

  function handleFolderChange(folder) {
    setActiveFolder(folder);
    setPage(1);
  }

  async function handleDelete(uid) {
    const folder = selectedFolder || activeFolder;
    if (folder === UNIFIED) return; // Can't delete from unified view directly
    await fetch(`/api/mail/messages/${uid}?folder=${encodeURIComponent(folder)}&password=${encodeURIComponent(pass)}`, {
      method: 'DELETE', headers,
    });
    setSelectedUid(null);
    setMessage(null);
    setSelectedFolder(null);
    loadMessages(activeFolder, page);
  }

  async function handleMove(uid, toFolder) {
    const fromFolder = selectedFolder || activeFolder;
    if (fromFolder === UNIFIED) return;
    await fetch(`/api/mail/messages/${uid}/move`, {
      method: 'PATCH',
      headers: { ...headers, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from_folder: fromFolder, to_folder: toFolder, password: pass }),
    });
    setSelectedUid(null);
    setMessage(null);
    setSelectedFolder(null);
    loadMessages(activeFolder, page);
    loadFolders();
  }

  return (
    <div style={S.shell}>
      <TopBar user={user} onLogout={logout} search={search} onSearch={setSearch} />
      <div style={S.main}>
        <NavStrip user={user} />
        <FolderTree
          folders={folders}
          activeFolder={activeFolder}
          onFolderChange={handleFolderChange}
          onCompose={() => { setReplyTo(null); setComposing(true); }}
          token={token}
          pass={pass}
        />
        <MessageList
          messages={messages}
          total={total}
          page={page}
          pages={pages}
          loading={loading}
          selectedUid={selectedUid}
          activeFolder={activeFolder}
          search={search}
          unified={activeFolder === UNIFIED}
          onSelect={(uid, folder) => loadMessage(uid, folder)}
          onPageChange={pg => { setPage(pg); loadMessages(activeFolder, pg); }}
        />
        <MessageView
          message={message}
          folders={folders}
          activeFolder={selectedFolder || activeFolder}
          pass={pass}
          token={token}
          onDelete={handleDelete}
          onReply={(msg) => { setReplyTo(msg); setComposing(true); }}
          onMove={handleMove}
        />
      </div>
      {composing && (
        <Compose
          replyTo={replyTo}
          user={user}
          pass={pass}
          token={token}
          onClose={() => { setComposing(false); setReplyTo(null); }}
          onSent={() => {
            setComposing(false);
            setReplyTo(null);
            if (activeFolder === 'Sent') loadMessages();
          }}
        />
      )}
    </div>
  );
}

const S = {
  shell: { display: 'flex', flexDirection: 'column', height: '100%', background: 'var(--bg-shell)', overflow: 'hidden' },
  main:  { display: 'flex', flex: 1, overflow: 'hidden', minHeight: 0 },
};
