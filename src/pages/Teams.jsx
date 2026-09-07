// FaraDayConnect — Teams: Matrix messaging + VoIP calling in one pane
import { useState, useEffect, useRef } from 'react';
import { useAuth } from '../hooks/useAuth.jsx';
import NavStrip from '../components/NavStrip.jsx';
import TopBar from '../components/TopBar.jsx';
import BridgeWizard from '../components/BridgeWizard.jsx';
import CallPanel from '../components/CallPanel.jsx';

// ── Matrix CS API helpers ──────────────────────────────────────────────────────
function matrix(homeserver, accessToken) {
  const base = `${homeserver}/_matrix/client/v3`;
  const h = { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' };
  return {
    sync: (since, timeout = 10000, signal) =>
      fetch(`${base}/sync?timeout=${timeout}${since ? '&since=' + since : ''}`, { headers: h, signal }),
    rooms: () => fetch(`${base}/joined_rooms`, { headers: h }),
    roomState: (roomId) => fetch(`${base}/rooms/${encodeURIComponent(roomId)}/state`, { headers: h }),
    messages: (roomId, from) =>
      fetch(`${base}/rooms/${encodeURIComponent(roomId)}/messages?dir=b&limit=50${from ? '&from=' + from : ''}`, { headers: h }),
    send: (roomId, body, txnId) =>
      fetch(`${base}/rooms/${encodeURIComponent(roomId)}/send/m.room.message/${txnId}`, {
        method: 'PUT', headers: h, body: JSON.stringify({ msgtype: 'm.text', body }),
      }),
    createRoom: (name, isDirect, inviteUsers = []) =>
      fetch(`${base}/createRoom`, {
        method: 'POST', headers: h,
        body: JSON.stringify({ name, is_direct: isDirect, invite: inviteUsers, preset: isDirect ? 'trusted_private_chat' : 'private_chat' }),
      }),
    joinRoom: (roomIdOrAlias) =>
      fetch(`${base}/join/${encodeURIComponent(roomIdOrAlias)}`, { method: 'POST', headers: h, body: '{}' }),
    profile: (userId) => fetch(`${base}/profile/${encodeURIComponent(userId)}`, { headers: h }),
  };
}

const avatarColor = (id) => {
  const colors = ['#5865F2','#3BA55D','#FAA61A','#ED4245','#9B59B6','#1ABC9C','#E67E22'];
  let h = 0; for (const c of id || '') h = (h * 31 + c.charCodeAt(0)) & 0xFFFFFFFF;
  return colors[Math.abs(h) % colors.length];
};
const initials = (id) => (id || '?').replace('@','').split(':')[0].slice(0,2).toUpperCase();
const displayName = (id, profiles) => profiles[id] || (id || '').split(':')[0].replace('@','');

// ── Main component ─────────────────────────────────────────────────────────────
export default function Teams() {
  const { user, logout } = useAuth();

  // Chat state
  const [matrixToken, setMatrixToken] = useState(null);
  const [userId, setUserId]           = useState(null);
  const [homeserver, setHomeserver]   = useState(null);
  const [rooms, setRooms]             = useState([]);
  const [activeRoom, setActiveRoom]   = useState(null);
  const [messages, setMessages]       = useState([]);
  const [profiles, setProfiles]       = useState({});
  const [input, setInput]             = useState('');
  const [loading, setLoading]         = useState(true);
  const [sending, setSending]         = useState(false);
  const [error, setError]             = useState('');
  const [newRoomName, setNewRoomName] = useState('');
  const [showNewRoom, setShowNewRoom] = useState(false);
  const [joinAlias, setJoinAlias]     = useState('');
  const [activeBridge, setActiveBridge] = useState(null);
  const syncAbort  = useRef(null);
  const messagesEnd = useRef(null);
  const txnCounter  = useRef(0);
  const mx = useRef(null);

  // VoIP state
  const [showVoice, setShowVoice]   = useState(false);
  const [activeCall, setActiveCall] = useState(null);
  const [dialInput, setDialInput]   = useState('');
  const [numbers, setNumbers]       = useState([]);
  const [voiceTab, setVoiceTab]     = useState('dialpad'); // dialpad | history
  const [callHistory, setCallHistory] = useState([]);

  const token = () => localStorage.getItem('fdm_token');
  const authH = { Authorization: `Bearer ${token()}` };

  // ── Matrix init ────────────────────────────────────────────────────────────
  useEffect(() => {
    (async () => {
      try {
        const r = await fetch('/api/chat/token', { headers: authH });
        if (!r.ok) { const d = await r.json(); setError(d.error || 'Matrix not available'); setLoading(false); return; }
        const { access_token, user_id, homeserver: hs } = await r.json();
        mx.current = matrix(hs, access_token);
        setMatrixToken(access_token); setUserId(user_id); setHomeserver(hs);
      } catch (e) { setError('Matrix unavailable: ' + e.message); setLoading(false); }
    })();
  }, []);

  useEffect(() => { if (!mx.current) return; doSync(null); }, [matrixToken]);

  async function doSync(since) {
    if (syncAbort.current) syncAbort.current.abort();
    syncAbort.current = new AbortController();
    try {
      const r = await mx.current.sync(since, since ? 10000 : 0, syncAbort.current.signal);
      if (!r.ok) { setLoading(false); return; }
      const data = await r.json();
      processSyncData(data);
      setSyncToken_ref(data.next_batch);
      setLoading(false);
      setTimeout(() => doSync(data.next_batch), 0);
    } catch (e) { if (e.name !== 'AbortError') setTimeout(() => doSync(since), 5000); }
  }

  const syncTokenRef = useRef(null);
  function setSyncToken_ref(v) { syncTokenRef.current = v; }

  function processSyncData(data) {
    const joined = data.rooms?.join || {};
    setRooms(prev => {
      const roomMap = Object.fromEntries(prev.map(r => [r.id, r]));
      for (const [roomId, roomData] of Object.entries(joined)) {
        const timeline = roomData.timeline?.events || [];
        const stateEvents = [...(roomData.state?.events || []), ...timeline.filter(e => e.state_key != null)];
        const nameEvent = stateEvents.slice().reverse().find(e => e.type === 'm.room.name');
        const canonicalAlias = stateEvents.find(e => e.type === 'm.room.canonical_alias');
        const isDM = !!roomData.account_data?.events?.find(e => e.type === 'm.direct');
        const dmEvent = stateEvents.find(e => e.type === 'm.room.member' && e.state_key !== userId && e.content?.membership === 'join');
        let name = nameEvent?.content?.name || canonicalAlias?.content?.alias || (isDM && dmEvent?.state_key) || roomId;
        const msgEvents = timeline.filter(e => e.type === 'm.room.message');
        const lastMsg = msgEvents[msgEvents.length - 1];
        const unreadCount = (roomData.unread_notifications?.notification_count || 0) + (prev.find(r => r.id === roomId)?.unread || 0);
        roomMap[roomId] = {
          ...(roomMap[roomId] || {}), id: roomId, name,
          type: isDM ? 'dm' : 'room',
          unread: Math.max(unreadCount - msgEvents.length, 0),
          lastMsg: lastMsg?.content?.body || roomMap[roomId]?.lastMsg || '',
          lastTs:  lastMsg?.origin_server_ts || roomMap[roomId]?.lastTs || 0,
        };
        if (roomId === activeRoom) {
          setMessages(prev => {
            const existing = new Set(prev.map(m => m.id));
            const newMsgs = msgEvents
              .filter(e => !existing.has(e.event_id))
              .map(e => ({ id: e.event_id, sender: e.sender, body: e.content?.body || '', ts: e.origin_server_ts }));
            return newMsgs.length ? [...prev, ...newMsgs] : prev;
          });
        }
      }
      return Object.values(roomMap).sort((a, b) => b.lastTs - a.lastTs);
    });
  }

  async function openRoom(roomId) {
    setActiveRoom(roomId);
    setMessages([]);
    if (!mx.current) return;
    const r = await mx.current.messages(roomId, null);
    if (!r.ok) return;
    const data = await r.json();
    const msgs = (data.chunk || []).reverse()
      .filter(e => e.type === 'm.room.message')
      .map(e => ({ id: e.event_id, sender: e.sender, body: e.content?.body || '', ts: e.origin_server_ts }));
    setMessages(msgs);
    // Fetch missing profiles
    const senders = [...new Set(msgs.map(m => m.sender))];
    senders.forEach(async (uid) => {
      if (profiles[uid]) return;
      const pr = await mx.current.profile(uid);
      if (pr.ok) { const pd = await pr.json(); setProfiles(p => ({ ...p, [uid]: pd.displayname || uid.split(':')[0].replace('@','') })); }
    });
  }

  async function sendMessage() {
    if (!input.trim() || !activeRoom || sending || !mx.current) return;
    setSending(true);
    const txnId = `fdm_${Date.now()}_${txnCounter.current++}`;
    const body = input;
    setInput('');
    await mx.current.send(activeRoom, body, txnId);
    setSending(false);
    setTimeout(() => messagesEnd.current?.scrollIntoView({ behavior: 'smooth' }), 50);
  }

  async function createRoom() {
    if (!newRoomName.trim() || !mx.current) return;
    await mx.current.createRoom(newRoomName.trim(), false);
    setNewRoomName(''); setShowNewRoom(false);
  }

  async function joinRoom() {
    if (!joinAlias.trim() || !mx.current) return;
    await mx.current.joinRoom(joinAlias.trim());
    setJoinAlias(''); setShowNewRoom(false);
  }

  useEffect(() => {
    messagesEnd.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // ── VoIP ──────────────────────────────────────────────────────────────────
  useEffect(() => {
    fetch('/api/voice/numbers', { headers: authH }).then(r => r.ok ? r.json() : []).then(setNumbers).catch(() => {});
    fetch('/api/voice/history', { headers: authH }).then(r => r.ok ? r.json() : []).then(setCallHistory).catch(() => {});
  }, []);

  function dialKey(k) { setDialInput(p => p + k); }

  function initiateCall() {
    if (!dialInput) return;
    setActiveCall({ number: dialInput, direction: 'outbound', state: 'connecting' });
  }

  // ── Derived data ──────────────────────────────────────────────────────────
  const dms    = rooms.filter(r => r.type === 'dm');
  const chans  = rooms.filter(r => r.type !== 'dm');
  const activeRoomData = rooms.find(r => r.id === activeRoom);

  return (
    <>
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', background: 'var(--bg-shell)', overflow: 'hidden' }}>
      <TopBar user={user} onLogout={logout} />
      <div style={{ display: 'flex', flex: 1, overflow: 'hidden', minHeight: 0 }}>
        <NavStrip user={user} />

        {/* ── Channels + DMs sidebar ── */}
        <div style={S.sidebar}>
          <div style={S.sidebarHeader}>
            <span style={S.sidebarTitle}>Teams</span>
            <button style={S.newBtn} onClick={() => setShowNewRoom(v => !v)} title="New room or DM">+</button>
          </div>

          {showNewRoom && (
            <div style={S.newRoomPanel}>
              <input style={S.newRoomInput} placeholder="Room name" value={newRoomName}
                onChange={e => setNewRoomName(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && createRoom()} autoFocus />
              <button style={S.newRoomBtn} onClick={createRoom}>Create</button>
              <input style={{ ...S.newRoomInput, marginTop: 4 }} placeholder="Or join #alias:domain" value={joinAlias}
                onChange={e => setJoinAlias(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && joinRoom()} />
              <button style={S.newRoomBtn} onClick={joinRoom}>Join</button>
            </div>
          )}

          {loading
            ? <div style={S.roomLoading}>Connecting…</div>
            : error
              ? <div style={S.roomError}>{error}</div>
              : (
                <div style={{ flex: 1, overflowY: 'auto' }}>
                  {dms.length > 0 && <div style={S.roomSection}>Direct Messages</div>}
                  {dms.map(r => <RoomItem key={r.id} room={r} active={r.id === activeRoom} onClick={() => openRoom(r.id)} />)}
                  {chans.length > 0 && <div style={S.roomSection}>Channels</div>}
                  {chans.map(r => <RoomItem key={r.id} room={r} active={r.id === activeRoom} onClick={() => openRoom(r.id)} />)}
                  {rooms.length === 0 && <div style={S.roomEmpty}>No rooms yet.<br/>Create one or join a bridge channel.</div>}
                </div>
              )
          }

          <div style={S.sidebarFooter}>
            <span style={S.ownId}>{userId?.split(':')[0] || ''}</span>
            {homeserver && <span style={S.hsTag}>{homeserver.replace('https://', '')}</span>}
            <div style={S.bridgeBtns}>
              {[['teams','🟦','Teams'],['discord','🟣','Discord'],['slack','🟨','Slack']].map(([id, emoji, label]) => (
                <button key={id} style={S.bridgeBtn} onClick={() => setActiveBridge(id)} title={`Connect ${label}`}>{emoji}</button>
              ))}
            </div>
          </div>
        </div>

        {/* ── Message pane ── */}
        {activeRoom
          ? (
            <div style={S.main}>
              <div style={S.roomHeader}>
                <span style={S.roomHeaderName}>{activeRoomData?.name || activeRoom}</span>
                <span style={S.roomHeaderSub}>{activeRoomData?.type === 'dm' ? 'Direct message' : 'Channel'}</span>
                <div style={{ marginLeft: 'auto' }}>
                  <button style={{ ...S.callToggle, background: showVoice ? 'var(--accent)' : 'rgba(255,255,255,0.08)' }}
                    onClick={() => setShowVoice(v => !v)} title="Toggle dial pad">
                    <PhoneIcon />
                  </button>
                </div>
              </div>

              <div style={S.timeline}>
                {messages.length === 0
                  ? <div style={S.emptyTimeline}>No messages yet.</div>
                  : messages.map((msg, i) => {
                    const isMine = msg.sender === userId;
                    const showAvatar = i === 0 || messages[i - 1].sender !== msg.sender;
                    return (
                      <div key={msg.id} style={{ ...S.msgRow, ...(isMine ? S.msgRowMine : {}) }}>
                        {!isMine && showAvatar
                          ? <div style={{ ...S.avatar, background: avatarColor(msg.sender) }}>{initials(msg.sender)}</div>
                          : <div style={S.avatarSpacer} />
                        }
                        <div style={S.msgBubble}>
                          {showAvatar && !isMine && <span style={S.senderName}>{displayName(msg.sender, profiles)}</span>}
                          <div style={{ ...S.bubble, ...(isMine ? S.bubbleMine : S.bubbleTheirs) }}>
                            {msg.body}
                          </div>
                          <span style={S.ts}>{new Date(msg.ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                        </div>
                      </div>
                    );
                  })
                }
                <div ref={messagesEnd} />
              </div>

              <div style={S.compose}>
                <input
                  style={S.composeInput}
                  placeholder={`Message ${activeRoomData?.name || '…'}`}
                  value={input}
                  onChange={e => setInput(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && !e.shiftKey && sendMessage()}
                  disabled={sending}
                />
                <button style={{ ...S.sendBtn, opacity: !input.trim() || sending ? 0.4 : 1 }} onClick={sendMessage} disabled={!input.trim() || sending}>
                  <SendIcon />
                </button>
              </div>
            </div>
          )
          : (
            <div style={S.welcome}>
              <div style={S.welcomeInner}>
                <TeamsLogo />
                <h2 style={S.welcomeTitle}>FaraDayConnect</h2>
                <p style={S.welcomeDesc}>
                  Real-time messaging with Matrix federation.<br />
                  Bridges: Discord · Slack · Microsoft Teams.<br />
                  Click <strong style={{ color: 'var(--accent)' }}>📞</strong> in any room header to open the dial pad.
                </p>
                {rooms.length > 0 && <p style={{ fontSize: 13, color: 'var(--text-secondary)' }}>← Pick a room to start.</p>}
                {rooms.length === 0 && !loading && (
                  <button style={S.welcomeBtn} onClick={() => setShowNewRoom(true)}>Create your first room</button>
                )}
                {error && <p style={{ color: '#e53e3e', fontSize: 13, marginTop: 12 }}>{error}</p>}
              </div>
            </div>
          )
        }

        {/* ── VoIP panel ── */}
        {showVoice && (
          <div style={S.voicePanel}>
            <div style={S.voiceHeader}>
              <span style={S.voiceTitle}>Dial Pad</span>
              <button style={S.voiceClose} onClick={() => setShowVoice(false)}>✕</button>
            </div>
            <div style={S.voiceTabs}>
              {[['dialpad','Pad'],['history','Recents']].map(([id, label]) => (
                <button key={id} style={{ ...S.voiceTabBtn, ...(voiceTab === id ? S.voiceTabActive : {}) }} onClick={() => setVoiceTab(id)}>{label}</button>
              ))}
            </div>

            {voiceTab === 'dialpad' && (
              <div style={S.dialSection}>
                <div style={S.dialDisplay}>
                  <span style={S.dialNumber}>{dialInput || <span style={{ color: 'var(--text-secondary)', fontSize: 14 }}>Enter number</span>}</span>
                  {dialInput && <button style={S.delBtn} onClick={() => setDialInput(p => p.slice(0,-1))}><DelIcon /></button>}
                </div>
                <div style={S.keypad}>
                  {[['1',''],['2','ABC'],['3','DEF'],
                    ['4','GHI'],['5','JKL'],['6','MNO'],
                    ['7','PQRS'],['8','TUV'],['9','WXYZ'],
                    ['*',''],['0','+'],['#','']
                  ].map(([num, sub]) => (
                    <button key={num} style={S.key} onClick={() => dialKey(num)}>
                      <span style={S.keyNum}>{num}</span>
                      {sub && <span style={S.keySub}>{sub}</span>}
                    </button>
                  ))}
                </div>
                <button style={{ ...S.callBtn, opacity: dialInput ? 1 : 0.4 }} onClick={initiateCall} disabled={!dialInput}>
                  <CallIcon />
                </button>
                {numbers.length > 0 && (
                  <div style={S.fromLine}>
                    <span style={S.fromLabel}>From</span>
                    <span style={S.fromNum}>{numbers[0].phone_number}</span>
                  </div>
                )}
              </div>
            )}

            {voiceTab === 'history' && (
              <div style={{ flex: 1, overflowY: 'auto', padding: '8px 0' }}>
                {callHistory.length === 0
                  ? <div style={{ padding: 20, fontSize: 13, color: 'var(--text-secondary)', textAlign: 'center' }}>No call history</div>
                  : callHistory.slice(0, 20).map((h, i) => (
                    <div key={i} style={S.histRow}>
                      <span style={{ ...S.histDir, color: h.direction === 'inbound' ? '#48bb78' : h.missed ? '#e53e3e' : 'var(--text-secondary)' }}>
                        {h.direction === 'inbound' ? '↙' : '↗'}
                      </span>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={S.histNum}>{h.remote_number}</div>
                        <div style={S.histDur}>{h.duration_sec ? `${Math.floor(h.duration_sec/60)}:${String(h.duration_sec%60).padStart(2,'0')}` : 'missed'}</div>
                      </div>
                      <button style={S.redialBtn} onClick={() => { setDialInput(h.remote_number); setVoiceTab('dialpad'); }} title="Call back">↩</button>
                    </div>
                  ))
                }
              </div>
            )}
          </div>
        )}
      </div>
    </div>

    {activeBridge && (
      <BridgeWizard bridge={activeBridge} onClose={() => setActiveBridge(null)} onComplete={() => setActiveBridge(null)} />
    )}
    {activeCall && (
      <CallPanel call={activeCall} onEnd={() => setActiveCall(null)} />
    )}
    </>
  );
}

// ── Sub-components ─────────────────────────────────────────────────────────────
function RoomItem({ room, active, onClick }) {
  return (
    <button style={{ ...S.roomItem, ...(active ? S.roomItemActive : {}) }} onClick={onClick}>
      <span style={S.roomIcon}>{room.type === 'dm' ? '💬' : '#'}</span>
      <div style={S.roomItemInner}>
        <span style={S.roomName}>{room.name}</span>
        {room.lastMsg && <span style={S.roomPreview}>{room.lastMsg}</span>}
      </div>
      {room.unread > 0 && <span style={S.unreadBadge}>{room.unread}</span>}
    </button>
  );
}

// ── Icons ──────────────────────────────────────────────────────────────────────
function SendIcon() {
  return <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>;
}
function PhoneIcon() {
  return <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07A19.5 19.5 0 0 1 4.69 10.23 19.79 19.79 0 0 1 1.61 1.6 2 2 0 0 1 3.6.006h3a2 2 0 0 1 2 1.72c.127.96.362 1.903.7 2.81a2 2 0 0 1-.45 2.11L7.91 7.91a16 16 0 0 0 6.1 6.1l1.27-1.27a2 2 0 0 1 2.11-.45c.907.338 1.85.573 2.81.7A2 2 0 0 1 22 14.92z"/></svg>;
}
function CallIcon() {
  return <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07A19.5 19.5 0 0 1 4.69 10.23 19.79 19.79 0 0 1 1.61 1.6 2 2 0 0 1 3.6.006h3a2 2 0 0 1 2 1.72c.127.96.362 1.903.7 2.81a2 2 0 0 1-.45 2.11L7.91 7.91a16 16 0 0 0 6.1 6.1l1.27-1.27a2 2 0 0 1 2.11-.45c.907.338 1.85.573 2.81.7A2 2 0 0 1 22 14.92z"/></svg>;
}
function DelIcon() {
  return <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 4H8l-7 8 7 8h13a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2z"/><line x1="18" y1="9" x2="12" y2="15"/><line x1="12" y1="9" x2="18" y2="15"/></svg>;
}
function TeamsLogo() {
  return (
    <svg width="48" height="48" viewBox="0 0 32 32" fill="none">
      <rect width="32" height="32" rx="8" fill="var(--accent, #667eea)" opacity="0.12"/>
      <path d="M8 10h10v2H8zM8 14h10v2H8zM8 18h7v2H8z" fill="var(--accent, #667eea)"/>
      <circle cx="22" cy="18" r="4" fill="var(--accent, #667eea)" opacity="0.7"/>
    </svg>
  );
}

// ── Styles ─────────────────────────────────────────────────────────────────────
const S = {
  sidebar: {
    width: 240, flexShrink: 0, display: 'flex', flexDirection: 'column',
    background: 'var(--bg-nav-2, #1e1e2e)', borderRight: '1px solid var(--border)',
    overflow: 'hidden',
  },
  sidebarHeader: {
    display: 'flex', alignItems: 'center', padding: '14px 12px 8px',
    borderBottom: '1px solid rgba(255,255,255,0.06)',
  },
  sidebarTitle: { flex: 1, fontWeight: 700, fontSize: 13, color: 'rgba(255,255,255,0.9)', letterSpacing: '-0.01em' },
  newBtn: { color: 'rgba(255,255,255,0.5)', background: 'none', border: 'none', cursor: 'pointer', fontSize: 20, lineHeight: 1, padding: '0 4px', borderRadius: 4 },
  newRoomPanel: { padding: '8px 12px', borderBottom: '1px solid rgba(255,255,255,0.06)', display: 'flex', flexDirection: 'column', gap: 4 },
  newRoomInput: { padding: '6px 8px', borderRadius: 6, border: '1px solid rgba(255,255,255,0.15)', background: 'rgba(255,255,255,0.08)', color: '#fff', fontSize: 12 },
  newRoomBtn: { padding: '5px 10px', borderRadius: 6, border: 'none', background: 'var(--accent)', color: '#fff', fontSize: 12, cursor: 'pointer' },
  roomSection: { padding: '10px 12px 3px', fontSize: 10, fontWeight: 700, letterSpacing: '.06em', textTransform: 'uppercase', color: 'rgba(255,255,255,0.35)' },
  roomItem: {
    display: 'flex', alignItems: 'center', gap: 8, width: 'calc(100% - 8px)',
    padding: '7px 12px', background: 'none', border: 'none', cursor: 'pointer',
    textAlign: 'left', borderRadius: 6, margin: '1px 4px', transition: 'background .1s',
  },
  roomItemActive: { background: 'rgba(255,255,255,0.1)' },
  roomIcon: { fontSize: 13, flexShrink: 0, width: 18, textAlign: 'center', color: 'rgba(255,255,255,0.4)' },
  roomItemInner: { flex: 1, overflow: 'hidden' },
  roomName: { display: 'block', fontSize: 13, fontWeight: 500, color: 'rgba(255,255,255,0.8)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' },
  roomPreview: { display: 'block', fontSize: 11, color: 'rgba(255,255,255,0.35)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' },
  unreadBadge: { background: 'var(--accent)', color: '#fff', borderRadius: 10, fontSize: 10, fontWeight: 700, padding: '1px 6px', flexShrink: 0 },
  roomLoading: { padding: 16, fontSize: 13, color: 'rgba(255,255,255,0.3)', textAlign: 'center' },
  roomError:   { padding: 16, fontSize: 12, color: '#fc8181', textAlign: 'center' },
  roomEmpty:   { padding: 20, fontSize: 12, color: 'rgba(255,255,255,0.3)', textAlign: 'center', lineHeight: 1.6 },
  sidebarFooter: {
    padding: '8px 12px', borderTop: '1px solid rgba(255,255,255,0.06)',
    display: 'flex', flexDirection: 'column', gap: 2,
  },
  ownId:  { fontSize: 11, color: 'rgba(255,255,255,0.55)', fontWeight: 600 },
  hsTag:  { fontSize: 10, color: 'rgba(255,255,255,0.25)' },
  bridgeBtns: { display: 'flex', gap: 4, marginTop: 6 },
  bridgeBtn:  { background: 'rgba(255,255,255,0.06)', border: 'none', borderRadius: 6, padding: '4px 8px', fontSize: 14, cursor: 'pointer' },
  main: { flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden', background: 'var(--surface)' },
  roomHeader: {
    padding: '12px 20px', borderBottom: '1px solid var(--border)',
    display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0,
  },
  roomHeaderName: { fontWeight: 700, fontSize: 15, color: 'var(--text)' },
  roomHeaderSub:  { fontSize: 12, color: 'var(--text-secondary)' },
  callToggle: {
    width: 32, height: 32, borderRadius: 8, border: 'none', color: '#fff',
    cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', transition: 'background .15s',
  },
  timeline: { flex: 1, overflowY: 'auto', padding: '16px 20px', display: 'flex', flexDirection: 'column', gap: 2 },
  emptyTimeline: { margin: 'auto', fontSize: 13, color: 'var(--text-secondary)' },
  msgRow:     { display: 'flex', alignItems: 'flex-end', gap: 8 },
  msgRowMine: { flexDirection: 'row-reverse' },
  avatar:       { width: 30, height: 30, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 11, fontWeight: 700, color: '#fff', flexShrink: 0 },
  avatarSpacer: { width: 30, flexShrink: 0 },
  msgBubble: { display: 'flex', flexDirection: 'column', maxWidth: '70%' },
  senderName: { fontSize: 11, fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 2, paddingLeft: 4 },
  bubble: { padding: '8px 12px', borderRadius: 12, fontSize: 14, lineHeight: 1.45, wordBreak: 'break-word' },
  bubbleTheirs: { background: 'var(--bg-nav-2, rgba(0,0,0,0.05))', color: 'var(--text)', borderBottomLeftRadius: 4 },
  bubbleMine:   { background: 'var(--accent)', color: '#fff', borderBottomRightRadius: 4 },
  ts: { fontSize: 10, color: 'var(--text-secondary)', paddingLeft: 4, marginTop: 2 },
  compose: {
    display: 'flex', gap: 8, padding: '12px 20px', borderTop: '1px solid var(--border)',
    background: 'var(--surface)', flexShrink: 0,
  },
  composeInput: {
    flex: 1, padding: '10px 14px', borderRadius: 10, border: '1px solid var(--border)',
    background: 'var(--bg-shell)', color: 'var(--text)', fontSize: 14,
  },
  sendBtn: {
    width: 40, height: 40, borderRadius: 10, border: 'none', background: 'var(--accent)',
    color: '#fff', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', transition: 'opacity .15s',
  },
  welcome: { flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' },
  welcomeInner: { textAlign: 'center', padding: 40 },
  welcomeTitle: { margin: '16px 0 8px', fontSize: 22, fontWeight: 700, color: 'var(--text)' },
  welcomeDesc: { fontSize: 14, color: 'var(--text-secondary)', lineHeight: 1.6, margin: '0 0 20px' },
  welcomeBtn: { padding: '10px 24px', borderRadius: 8, border: 'none', background: 'var(--accent)', color: '#fff', fontSize: 14, fontWeight: 600, cursor: 'pointer' },

  // VoIP panel
  voicePanel: {
    width: 260, flexShrink: 0, display: 'flex', flexDirection: 'column',
    background: 'var(--bg-nav-2, #1e1e2e)', borderLeft: '1px solid var(--border)',
    overflow: 'hidden',
  },
  voiceHeader: {
    display: 'flex', alignItems: 'center', padding: '14px 12px 10px',
    borderBottom: '1px solid rgba(255,255,255,0.06)',
  },
  voiceTitle: { flex: 1, fontWeight: 700, fontSize: 13, color: 'rgba(255,255,255,0.9)' },
  voiceClose: { background: 'none', border: 'none', color: 'rgba(255,255,255,0.4)', fontSize: 14, cursor: 'pointer', padding: '2px 4px', borderRadius: 4 },
  voiceTabs: { display: 'flex', borderBottom: '1px solid rgba(255,255,255,0.06)', padding: '0 12px' },
  voiceTabBtn: { flex: 1, background: 'none', border: 'none', color: 'rgba(255,255,255,0.4)', fontSize: 12, fontWeight: 500, padding: '8px 0', cursor: 'pointer', borderBottom: '2px solid transparent' },
  voiceTabActive: { color: 'var(--accent, #667eea)', borderBottomColor: 'var(--accent, #667eea)' },
  dialSection: { display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '12px 8px', flex: 1 },
  dialDisplay: {
    width: '100%', padding: '10px 12px', marginBottom: 10,
    display: 'flex', alignItems: 'center', justifyContent: 'space-between',
    background: 'rgba(255,255,255,0.04)', borderRadius: 8, minHeight: 42,
  },
  dialNumber: { fontSize: 18, fontWeight: 600, color: '#fff', letterSpacing: '0.02em' },
  delBtn: { background: 'none', border: 'none', color: 'rgba(255,255,255,0.4)', cursor: 'pointer', padding: 4, display: 'flex' },
  keypad: { display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 6, width: '100%', marginBottom: 12 },
  key: {
    display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
    padding: '10px 4px', borderRadius: 8, border: 'none',
    background: 'rgba(255,255,255,0.06)', cursor: 'pointer',
    transition: 'background .1s',
  },
  keyNum: { fontSize: 17, fontWeight: 600, color: '#fff', lineHeight: 1.1 },
  keySub: { fontSize: 8, color: 'rgba(255,255,255,0.3)', letterSpacing: '0.08em', marginTop: 1 },
  callBtn: {
    width: 52, height: 52, borderRadius: '50%', border: 'none',
    background: '#48bb78', color: '#fff', cursor: 'pointer',
    display: 'flex', alignItems: 'center', justifyContent: 'center', transition: 'opacity .15s',
  },
  fromLine: { marginTop: 8, display: 'flex', gap: 6, alignItems: 'center' },
  fromLabel: { fontSize: 10, color: 'rgba(255,255,255,0.3)', textTransform: 'uppercase', letterSpacing: '0.06em' },
  fromNum: { fontSize: 11, color: 'rgba(255,255,255,0.5)', fontWeight: 500 },
  histRow: { display: 'flex', alignItems: 'center', gap: 8, padding: '8px 14px', borderBottom: '1px solid rgba(255,255,255,0.04)' },
  histDir: { fontSize: 14, flexShrink: 0 },
  histNum: { fontSize: 13, color: 'rgba(255,255,255,0.8)', fontWeight: 500, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' },
  histDur: { fontSize: 11, color: 'rgba(255,255,255,0.3)' },
  redialBtn: { background: 'none', border: '1px solid rgba(255,255,255,0.12)', borderRadius: 6, color: 'rgba(255,255,255,0.4)', fontSize: 13, cursor: 'pointer', padding: '3px 7px', flexShrink: 0 },
};
