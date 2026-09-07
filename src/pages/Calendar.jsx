import { useState, useEffect, useCallback, useMemo } from 'react';
import { useAuth } from '../hooks/useAuth.jsx';
import NavStrip from '../components/NavStrip.jsx';
import TopBar from '../components/TopBar.jsx';

const DAY_NAMES = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const MONTH_NAMES = ['January','February','March','April','May','June','July','August','September','October','November','December'];
const PROVIDER_URLS = {
  google:    'https://apidata.googleusercontent.com/caldav/v2/',
  apple:     'https://caldav.icloud.com/',
  nextcloud: 'https://',
  custom:    '',
};

function startOfWeek(date) {
  const d = new Date(date);
  const dow = (d.getDay() + 6) % 7; // 0=Mon
  d.setDate(d.getDate() - dow);
  d.setHours(0, 0, 0, 0);
  return d;
}

function addDays(date, n) {
  const d = new Date(date);
  d.setDate(d.getDate() + n);
  return d;
}

function toDateStr(date) { return date.toISOString().slice(0, 10); }
function fmtTime(iso) {
  const d = new Date(iso);
  return d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true });
}

function getMonthGrid(year, month) {
  const first = new Date(year, month, 1);
  const dayOfWeek = (first.getDay() + 6) % 7;
  const start = new Date(first);
  start.setDate(start.getDate() - dayOfWeek);
  const days = [];
  for (let i = 0; i < 42; i++) {
    const d = new Date(start);
    d.setDate(d.getDate() + i);
    days.push(d);
  }
  return days;
}

const BLANK_EVENT = { summary: '', description: '', location: '', start_at: '', end_at: '', all_day: false, attendees: '' };

export default function Calendar() {
  const { user, logout } = useAuth();
  const today = useMemo(() => { const d = new Date(); d.setHours(0,0,0,0); return d; }, []);

  const [view, setView]         = useState('month');
  const [cursor, setCursor]     = useState(today);
  const [events, setEvents]     = useState([]);
  const [accounts, setAccounts] = useState([]);
  const [syncing, setSyncing]   = useState(null);
  const [showAdd, setShowAdd]   = useState(false);
  const [newEvent, setNewEvent] = useState(BLANK_EVENT);
  const [saving, setSaving]     = useState(false);
  const [showAcctModal, setShowAcctModal] = useState(false);
  const [acctForm, setAcctForm] = useState({ name: '', provider: 'google', url: '', username: '', password: '', color: '#0F7AE5' });
  const [addingAcct, setAddingAcct] = useState(false);
  const [acctError, setAcctError]   = useState('');
  const [selectedEvent, setSelectedEvent] = useState(null);
  const [search, setSearch]     = useState('');

  const token = localStorage.getItem('fdm_token');
  const hdrs  = { Authorization: `Bearer ${token}` };

  // Compute visible date range
  const { rangeStart, rangeEnd } = useMemo(() => {
    if (view === 'month') {
      const grid = getMonthGrid(cursor.getFullYear(), cursor.getMonth());
      return { rangeStart: grid[0], rangeEnd: grid[41] };
    } else {
      const ws = startOfWeek(cursor);
      return { rangeStart: ws, rangeEnd: addDays(ws, 7) };
    }
  }, [view, cursor]);

  const loadAccounts = useCallback(async () => {
    const res = await fetch('/api/calendar/accounts', { headers: hdrs });
    if (res.ok) setAccounts(await res.json());
  }, [token]);

  const loadEvents = useCallback(async () => {
    const s = rangeStart.toISOString();
    const e = rangeEnd.toISOString();
    const res = await fetch(`/api/calendar/events?start=${encodeURIComponent(s)}&end=${encodeURIComponent(e)}`, { headers: hdrs });
    if (res.ok) setEvents(await res.json());
  }, [rangeStart, rangeEnd, token]);

  useEffect(() => { loadAccounts(); }, [loadAccounts]);
  useEffect(() => { loadEvents(); }, [loadEvents]);

  // Group events by day
  const eventsByDay = useMemo(() => {
    const map = {};
    for (const e of events) {
      const day = e.start_at.slice(0, 10);
      if (!map[day]) map[day] = [];
      map[day].push(e);
    }
    return map;
  }, [events]);

  function prevPeriod() {
    if (view === 'month') {
      setCursor(d => new Date(d.getFullYear(), d.getMonth() - 1, 1));
    } else {
      setCursor(d => addDays(startOfWeek(d), -7));
    }
  }
  function nextPeriod() {
    if (view === 'month') {
      setCursor(d => new Date(d.getFullYear(), d.getMonth() + 1, 1));
    } else {
      setCursor(d => addDays(startOfWeek(d), 7));
    }
  }

  function openNewEvent(date) {
    const base = toDateStr(date);
    const startTime = '09:00';
    const endTime   = '10:00';
    setNewEvent({
      summary: '', description: '', location: '',
      start_at: `${base}T${startTime}:00`,
      end_at:   `${base}T${endTime}:00`,
      all_day: false,
    });
    setShowAdd(true);
  }

  async function saveEvent() {
    if (!newEvent.summary.trim()) return;
    setSaving(true);
    try {
      const attendees = newEvent.attendees
        ? newEvent.attendees.split(/[,;\s]+/).map(s => s.trim()).filter(s => s.includes('@'))
        : [];
      await fetch('/api/calendar/events', {
        method: 'POST',
        headers: { ...hdrs, 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...newEvent, attendees }),
      });
      setShowAdd(false);
      setNewEvent(BLANK_EVENT);
      loadEvents();
    } finally { setSaving(false); }
  }

  async function deleteEvent(id) {
    await fetch(`/api/calendar/events/${id}`, { method: 'DELETE', headers: hdrs });
    setSelectedEvent(null);
    loadEvents();
  }

  async function syncAccount(acct) {
    setSyncing(acct.id);
    try {
      await fetch(`/api/calendar/accounts/${acct.id}/sync`, { method: 'POST', headers: hdrs });
      await loadEvents();
      await loadAccounts();
    } finally { setSyncing(null); }
  }

  async function removeAccount(id) {
    if (!confirm('Remove this calendar account?')) return;
    await fetch(`/api/calendar/accounts/${id}`, { method: 'DELETE', headers: hdrs });
    loadAccounts();
    loadEvents();
  }

  async function addAccount() {
    setAddingAcct(true);
    setAcctError('');
    try {
      let url = acctForm.url;
      if (acctForm.provider === 'google' && !url) url = PROVIDER_URLS.google + encodeURIComponent(acctForm.username) + '/user/';
      if (acctForm.provider === 'apple'  && !url) url = PROVIDER_URLS.apple;
      const res = await fetch('/api/calendar/accounts', {
        method: 'POST',
        headers: { ...hdrs, 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...acctForm, url }),
      });
      const data = await res.json();
      if (!res.ok) { setAcctError(data.error || 'Failed'); return; }
      setShowAcctModal(false);
      setAcctForm({ name: '', provider: 'google', url: '', username: '', password: '', color: '#0F7AE5' });
      loadAccounts();
      // Auto-sync new account
      if (data.id) setTimeout(() => syncAccount({ id: data.id }), 300);
    } finally { setAddingAcct(false); }
  }

  const weekDays = view === 'week' ? Array.from({ length: 7 }, (_, i) => addDays(startOfWeek(cursor), i)) : [];
  const monthGrid = view === 'month' ? getMonthGrid(cursor.getFullYear(), cursor.getMonth()) : [];

  const titleStr = view === 'month'
    ? `${MONTH_NAMES[cursor.getMonth()]} ${cursor.getFullYear()}`
    : (() => {
        const ws = startOfWeek(cursor);
        const we = addDays(ws, 6);
        return ws.getMonth() === we.getMonth()
          ? `${MONTH_NAMES[ws.getMonth()]} ${ws.getDate()}–${we.getDate()}, ${ws.getFullYear()}`
          : `${MONTH_NAMES[ws.getMonth()]} ${ws.getDate()} – ${MONTH_NAMES[we.getMonth()]} ${we.getDate()}, ${ws.getFullYear()}`;
      })();

  return (
    <div style={S.shell}>
      <TopBar user={user} onLogout={logout} search={search} onSearch={setSearch} />
      <div style={S.main}>
        <NavStrip user={user} />

        {/* Sidebar */}
        <aside style={S.sidebar}>
          <div style={S.sidebarTop}>
            <button style={S.newEventBtn} onClick={() => openNewEvent(today)}>
              <span>+</span> New Event
            </button>
          </div>

          {/* Mini calendar */}
          <MiniCalendar cursor={cursor} today={today} onSelect={d => { setCursor(d); setView('month'); }} />

          {/* Accounts */}
          <div style={S.acctSection}>
            <div style={S.acctLabel}>Calendars</div>
            {accounts.map(acct => (
              <div key={acct.id} style={S.acctRow}>
                <span style={{ ...S.acctDot, background: acct.color }} />
                <span style={S.acctName}>{acct.name}</span>
                {acct.provider !== 'local' && (
                  <button className="fdm-icon-btn" title="Sync" style={{ color: 'var(--text-3)' }}
                    onClick={() => syncAccount(acct)} disabled={syncing === acct.id}>
                    {syncing === acct.id ? <SpinIcon /> : <SyncIcon />}
                  </button>
                )}
                {acct.provider !== 'local' && (
                  <button className="fdm-icon-btn" title="Remove" style={{ color: 'var(--text-3)' }}
                    onClick={() => removeAccount(acct.id)}>
                    <XSmallIcon />
                  </button>
                )}
              </div>
            ))}
            <button style={S.addAcctBtn} onClick={() => setShowAcctModal(true)}>
              <span>+</span> Add account
            </button>
          </div>

          {/* CalDAV connection info */}
          <CalDavInfo email={user?.email} />
        </aside>

        {/* Main calendar */}
        <div style={S.calMain}>
          {/* Header */}
          <div style={S.calHeader}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <button className="fdm-icon-btn" onClick={prevPeriod}><ChevronL /></button>
              <button style={S.todayBtn} onClick={() => setCursor(today)}>Today</button>
              <button className="fdm-icon-btn" onClick={nextPeriod}><ChevronR /></button>
              <span style={S.calTitle}>{titleStr}</span>
            </div>
            <div style={S.viewToggle}>
              <button style={{ ...S.viewBtn, ...(view === 'month' ? S.viewBtnActive : {}) }} onClick={() => setView('month')}>Month</button>
              <button style={{ ...S.viewBtn, ...(view === 'week'  ? S.viewBtnActive : {}) }} onClick={() => setView('week')}>Week</button>
            </div>
          </div>

          {/* Day headers */}
          <div style={S.dayHeaders}>
            {DAY_NAMES.map(d => <div key={d} style={S.dayHeader}>{d}</div>)}
          </div>

          {/* Month view */}
          {view === 'month' && (
            <div style={S.monthGrid}>
              {monthGrid.map((day, i) => {
                const ds = toDateStr(day);
                const isToday = ds === toDateStr(today);
                const isCurrentMonth = day.getMonth() === cursor.getMonth();
                const dayEvts = (eventsByDay[ds] || []).slice(0, 4);
                const overflow = (eventsByDay[ds] || []).length - 4;
                return (
                  <div key={i} style={{ ...S.dayCell, ...(isCurrentMonth ? {} : S.dayCellOther) }}
                    onClick={() => openNewEvent(day)}>
                    <div style={{ ...S.dayNum, ...(isToday ? S.dayNumToday : {}) }}>
                      {day.getDate()}
                    </div>
                    <div style={S.evtList}>
                      {dayEvts.map(evt => (
                        <div key={evt.id} style={{ ...S.evtChip, background: evt.account_color || '#6366f1' }}
                          onClick={e => { e.stopPropagation(); setSelectedEvent(evt); }}>
                          {!evt.all_day && <span style={S.evtTime}>{fmtTime(evt.start_at)}</span>}
                          <span style={S.evtSummary}>{evt.summary}</span>
                        </div>
                      ))}
                      {overflow > 0 && (
                        <div style={S.evtMore}>+{overflow} more</div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Week view */}
          {view === 'week' && (
            <div style={S.weekGrid}>
              {weekDays.map((day, i) => {
                const ds = toDateStr(day);
                const isToday = ds === toDateStr(today);
                const dayEvts = eventsByDay[ds] || [];
                return (
                  <div key={i} style={S.weekCol}>
                    <div style={{ ...S.weekDayHead, ...(isToday ? S.weekDayHeadToday : {}) }}>
                      <span style={S.weekDayName}>{DAY_NAMES[i]}</span>
                      <span style={{ ...S.weekDayNum, ...(isToday ? S.weekDayNumToday : {}) }}>{day.getDate()}</span>
                    </div>
                    <div style={S.weekDayBody} onClick={() => openNewEvent(day)}>
                      {dayEvts.length === 0 && <div style={S.weekEmpty} />}
                      {dayEvts.map(evt => (
                        <div key={evt.id} style={{ ...S.weekEvt, borderLeftColor: evt.account_color || '#6366f1', background: (evt.account_color || '#6366f1') + '18' }}
                          onClick={e => { e.stopPropagation(); setSelectedEvent(evt); }}>
                          <div style={{ ...S.weekEvtTime, color: evt.account_color || '#6366f1' }}>
                            {evt.all_day ? 'All day' : `${fmtTime(evt.start_at)} – ${fmtTime(evt.end_at)}`}
                          </div>
                          <div style={S.weekEvtTitle}>{evt.summary}</div>
                          {evt.location && <div style={S.weekEvtLoc}>{evt.location}</div>}
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* New event modal */}
      {showAdd && (
        <div style={S.overlay} onClick={() => setShowAdd(false)}>
          <div style={S.modal} onClick={e => e.stopPropagation()}>
            <div style={S.modalTitle}>New Event</div>
            <div style={S.modalBody}>
              <input style={S.evtInput} placeholder="Event title" autoFocus
                value={newEvent.summary} onChange={e => setNewEvent(v => ({ ...v, summary: e.target.value }))} />
              <div style={S.evtRow}>
                <label style={S.chkLabel}>
                  <input type="checkbox" checked={newEvent.all_day} onChange={e => setNewEvent(v => ({ ...v, all_day: e.target.checked }))} />
                  <span>All day</span>
                </label>
              </div>
              {newEvent.all_day ? (
                <div style={S.evtRow}>
                  <input style={S.evtInput} type="date" value={newEvent.start_at.slice(0,10)}
                    onChange={e => setNewEvent(v => ({ ...v, start_at: e.target.value + 'T00:00:00', end_at: e.target.value + 'T23:59:59' }))} />
                </div>
              ) : (
                <div style={{ display: 'flex', gap: 8 }}>
                  <div style={{ flex: 1 }}>
                    <div style={S.inputLabel}>Start</div>
                    <input style={S.evtInput} type="datetime-local" value={newEvent.start_at.slice(0,16)}
                      onChange={e => setNewEvent(v => ({ ...v, start_at: e.target.value + ':00' }))} />
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={S.inputLabel}>End</div>
                    <input style={S.evtInput} type="datetime-local" value={newEvent.end_at.slice(0,16)}
                      onChange={e => setNewEvent(v => ({ ...v, end_at: e.target.value + ':00' }))} />
                  </div>
                </div>
              )}
              <div style={S.inputLabel}>Location</div>
              <input style={S.evtInput} placeholder="Location" value={newEvent.location}
                onChange={e => setNewEvent(v => ({ ...v, location: e.target.value }))} />
              <div style={S.inputLabel}>Attendees</div>
              <input style={S.evtInput} placeholder="email@example.com, another@example.com"
                value={newEvent.attendees} onChange={e => setNewEvent(v => ({ ...v, attendees: e.target.value }))} />
              <div style={{ fontSize: 11, color: 'var(--text-3)', marginTop: 3 }}>
                Separate multiple with commas. Calendar invites (.ics) will be sent automatically.
              </div>
              <div style={S.inputLabel}>Notes</div>
              <textarea style={{ ...S.evtInput, height: 60, resize: 'vertical' }} placeholder="Description"
                value={newEvent.description} onChange={e => setNewEvent(v => ({ ...v, description: e.target.value }))} />
            </div>
            <div style={S.modalFoot}>
              <button style={S.cancelBtn} onClick={() => setShowAdd(false)}>Cancel</button>
              <button style={S.saveBtn} onClick={saveEvent} disabled={saving || !newEvent.summary.trim()}>
                {saving ? 'Saving…' : 'Save'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Event detail */}
      {selectedEvent && (
        <div style={S.overlay} onClick={() => setSelectedEvent(null)}>
          <div style={{ ...S.modal, width: 360 }} onClick={e => e.stopPropagation()}>
            <div style={{ ...S.modalTitle, borderLeft: `4px solid ${selectedEvent.account_color || '#6366f1'}`, paddingLeft: 16 }}>
              {selectedEvent.summary}
            </div>
            <div style={S.modalBody}>
              <div style={S.detailRow}>
                <CalIcon />
                <span>{selectedEvent.all_day ? selectedEvent.start_at.slice(0,10) : `${fmtTime(selectedEvent.start_at)} – ${fmtTime(selectedEvent.end_at)}`}</span>
              </div>
              {selectedEvent.location && (
                <div style={S.detailRow}><PinIcon /><span>{selectedEvent.location}</span></div>
              )}
              {selectedEvent.description && (
                <div style={{ ...S.detailRow, alignItems: 'flex-start' }}>
                  <NoteIcon />
                  <span style={{ whiteSpace: 'pre-wrap' }}>{selectedEvent.description}</span>
                </div>
              )}
              <div style={S.detailRow}>
                <span style={{ ...S.acctDot, background: selectedEvent.account_color || '#6366f1', display: 'inline-block', marginRight: 0 }} />
                <span style={{ color: 'var(--text-3)', fontSize: 12 }}>{selectedEvent.account_name}</span>
              </div>
            </div>
            <div style={S.modalFoot}>
              {selectedEvent.account_provider === 'local' && (
                <button style={{ ...S.cancelBtn, color: '#dc2626', borderColor: '#dc2626' }}
                  onClick={() => deleteEvent(selectedEvent.id)}>Delete</button>
              )}
              <button style={S.saveBtn} onClick={() => setSelectedEvent(null)}>Close</button>
            </div>
          </div>
        </div>
      )}

      {/* Add account modal */}
      {showAcctModal && (
        <div style={S.overlay} onClick={() => setShowAcctModal(false)}>
          <div style={S.modal} onClick={e => e.stopPropagation()}>
            <div style={S.modalTitle}>Add Calendar Account</div>
            <div style={S.modalBody}>
              <div style={S.inputLabel}>Provider</div>
              <select style={{ ...S.evtInput, cursor: 'pointer' }} value={acctForm.provider}
                onChange={e => setAcctForm(f => ({ ...f, provider: e.target.value, url: '' }))}>
                <option value="google">Google Calendar</option>
                <option value="apple">Apple iCloud</option>
                <option value="nextcloud">Nextcloud</option>
                <option value="custom">Custom CalDAV</option>
              </select>
              <div style={S.inputLabel}>Name</div>
              <input style={S.evtInput} placeholder="My Calendar" value={acctForm.name}
                onChange={e => setAcctForm(f => ({ ...f, name: e.target.value }))} />
              <div style={S.inputLabel}>{acctForm.provider === 'google' ? 'Google email' : 'Username'}</div>
              <input style={S.evtInput} placeholder={acctForm.provider === 'google' ? 'you@gmail.com' : 'username'}
                value={acctForm.username} onChange={e => setAcctForm(f => ({ ...f, username: e.target.value }))} />
              {(acctForm.provider === 'nextcloud' || acctForm.provider === 'custom') && (
                <>
                  <div style={S.inputLabel}>CalDAV URL</div>
                  <input style={S.evtInput} placeholder="https://…" value={acctForm.url}
                    onChange={e => setAcctForm(f => ({ ...f, url: e.target.value }))} />
                </>
              )}
              <div style={S.inputLabel}>
                {acctForm.provider === 'google' ? 'App Password (from myaccount.google.com → Security → App passwords)' :
                 acctForm.provider === 'apple'  ? 'App-Specific Password (from appleid.apple.com)' : 'Password'}
              </div>
              <input style={S.evtInput} type="password" placeholder="••••••••" value={acctForm.password}
                onChange={e => setAcctForm(f => ({ ...f, password: e.target.value }))} />
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 8 }}>
                <div style={S.inputLabel} className="m0">Color</div>
                <input type="color" value={acctForm.color} onChange={e => setAcctForm(f => ({ ...f, color: e.target.value }))}
                  style={{ width: 32, height: 24, padding: 0, border: 'none', cursor: 'pointer', borderRadius: 4 }} />
              </div>
              {acctError && <div style={{ fontSize: 12, color: '#dc2626', marginTop: 8 }}>{acctError}</div>}
            </div>
            <div style={S.modalFoot}>
              <button style={S.cancelBtn} onClick={() => { setShowAcctModal(false); setAcctError(''); }}>Cancel</button>
              <button style={S.saveBtn} onClick={addAccount} disabled={addingAcct || !acctForm.username || !acctForm.password}>
                {addingAcct ? 'Connecting…' : 'Connect'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function CalDavInfo({ email }) {
  const [open, setOpen] = useState(false);
  const url = `https://mail.mesatoshoreauto.com/caldav/${email || 'you@domain.com'}/calendar/`;

  return (
    <div style={{ borderTop: '1px solid var(--border-light)', padding: '10px 12px' }}>
      <button
        style={{ background: 'none', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6, width: '100%', padding: 0 }}
        onClick={() => setOpen(o => !o)}
      >
        <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="var(--text-3)" strokeWidth="2">
          <circle cx="12" cy="12" r="10"/><path d="M12 8v4l3 3"/>
        </svg>
        <span style={{ fontSize: 10, fontWeight: 700, color: 'var(--text-3)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
          Connect external apps
        </span>
        <svg width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="var(--text-3)" strokeWidth="2.5" style={{ marginLeft: 'auto', transform: open ? 'rotate(90deg)' : 'none', transition: 'transform 0.15s' }}>
          <polyline points="9 18 15 12 9 6"/>
        </svg>
      </button>
      {open && (
        <div style={{ marginTop: 8, fontSize: 11, color: 'var(--text-2)', lineHeight: 1.5 }}>
          <div style={{ fontWeight: 600, color: 'var(--text-1)', marginBottom: 4 }}>Your CalDAV URL:</div>
          <div style={{
            background: 'var(--bg-shell)', border: '1px solid var(--border)', borderRadius: 5,
            padding: '5px 8px', fontFamily: 'monospace', fontSize: 10, color: 'var(--brand)',
            wordBreak: 'break-all', cursor: 'pointer', marginBottom: 8,
          }}
            title="Click to copy"
            onClick={() => navigator.clipboard?.writeText(url)}
          >{url}</div>
          <div style={{ fontWeight: 600, color: 'var(--text-1)', marginBottom: 3 }}>Apple Calendar:</div>
          <div style={{ color: 'var(--text-2)', marginBottom: 6 }}>
            Settings → Internet Accounts → Add Other → CalDAV<br />
            Username: <b style={{ color: 'var(--text-1)' }}>{email}</b><br />
            Server: <b style={{ color: 'var(--text-1)' }}>mail.mesatoshoreauto.com</b>
          </div>
          <div style={{ fontWeight: 600, color: 'var(--text-1)', marginBottom: 3 }}>Outlook / Exchange:</div>
          <div style={{ color: 'var(--text-2)', marginBottom: 6 }}>
            Add Calendar → Subscribe from web → paste URL above
          </div>
          <div style={{ fontWeight: 600, color: 'var(--text-1)', marginBottom: 3 }}>Thunderbird:</div>
          <div style={{ color: 'var(--text-2)' }}>
            New Calendar → On the Network → CalDAV → paste URL above
          </div>
        </div>
      )}
    </div>
  );
}

function MiniCalendar({ cursor, today, onSelect }) {
  const [mc, setMc] = useState(() => new Date(today));
  const grid = getMonthGrid(mc.getFullYear(), mc.getMonth());
  const todayStr  = toDateStr(today);

  return (
    <div style={SM.root}>
      <div style={SM.head}>
        <button className="fdm-icon-btn" style={{ color: 'var(--text-2)' }} onClick={() => setMc(d => new Date(d.getFullYear(), d.getMonth() - 1, 1))}><ChevronL size={11} /></button>
        <span style={SM.title}>{MONTH_NAMES[mc.getMonth()].slice(0,3)} {mc.getFullYear()}</span>
        <button className="fdm-icon-btn" style={{ color: 'var(--text-2)' }} onClick={() => setMc(d => new Date(d.getFullYear(), d.getMonth() + 1, 1))}><ChevronR size={11} /></button>
      </div>
      <div style={SM.grid}>
        {['M','T','W','T','F','S','S'].map((d, i) => <div key={i} style={SM.wdh}>{d}</div>)}
        {grid.map((day, i) => {
          const ds = toDateStr(day);
          const isToday = ds === todayStr;
          const isOtherMonth = day.getMonth() !== mc.getMonth();
          return (
            <button key={i} style={{ ...SM.day, ...(isToday ? SM.dayToday : {}), ...(isOtherMonth ? SM.dayOther : {}) }}
              onClick={() => onSelect(day)}>
              {day.getDate()}
            </button>
          );
        })}
      </div>
    </div>
  );
}

const SM = {
  root:  { padding: '10px 12px 8px', borderBottom: '1px solid var(--border-light)' },
  head:  { display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 },
  title: { fontSize: 11, fontWeight: 600, color: 'var(--text-1)', fontFamily: 'var(--font)', letterSpacing: '-0.01em' },
  grid:  { display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 0 },
  wdh:   { fontSize: 9, fontWeight: 700, color: 'var(--text-3)', textAlign: 'center', padding: '2px 0', textTransform: 'uppercase' },
  day:   { fontSize: 11, color: 'var(--text-1)', textAlign: 'center', padding: '2px 0', borderRadius: 4, cursor: 'pointer', fontFamily: 'var(--font)', background: 'transparent', border: 'none', transition: 'background 0.1s' },
  dayToday: { background: 'var(--brand)', color: '#fff', fontWeight: 700 },
  dayOther: { color: 'var(--text-3)' },
};

function ChevronL({ size = 13 }) { return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="15 18 9 12 15 6"/></svg>; }
function ChevronR({ size = 13 }) { return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="9 18 15 12 9 6"/></svg>; }
function XSmallIcon() { return <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>; }
function SyncIcon()   { return <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M23 4v6h-6"/><path d="M1 20v-6h6"/><path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/></svg>; }
function SpinIcon()   { return <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="spin"><path d="M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0z" strokeOpacity="0.2"/><path d="M21 12a9 9 0 0 0-9-9"/></svg>; }
function CalIcon()    { return <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="var(--text-3)" strokeWidth="2"><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/></svg>; }
function PinIcon()    { return <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="var(--text-3)" strokeWidth="2"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>; }
function NoteIcon()   { return <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="var(--text-3)" strokeWidth="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>; }

const S = {
  shell:  { display: 'flex', flexDirection: 'column', height: '100%', background: 'var(--bg-shell)', overflow: 'hidden' },
  main:   { display: 'flex', flex: 1, overflow: 'hidden', minHeight: 0 },
  sidebar: { width: 200, display: 'flex', flexDirection: 'column', background: 'var(--bg-nav)', borderRight: '1px solid var(--border)', flexShrink: 0, overflow: 'hidden' },
  sidebarTop: { padding: '14px 12px 10px', flexShrink: 0 },
  newEventBtn: { width: '100%', background: 'var(--brand)', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, padding: '7px 16px', borderRadius: 'var(--radius-pill)', fontSize: 13, fontWeight: 600, cursor: 'pointer', fontFamily: 'var(--font)', boxShadow: '0 1px 4px rgba(15,122,229,0.28)' },
  acctSection: { flex: 1, overflowY: 'auto', padding: '10px 12px 12px' },
  acctLabel: { fontSize: 10, fontWeight: 700, color: 'var(--text-3)', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 8 },
  acctRow: { display: 'flex', alignItems: 'center', gap: 7, padding: '4px 0' },
  acctDot: { width: 10, height: 10, borderRadius: '50%', flexShrink: 0 },
  acctName: { flex: 1, fontSize: 12, color: 'var(--text-1)', fontFamily: 'var(--font)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' },
  addAcctBtn: { display: 'flex', alignItems: 'center', gap: 5, fontSize: 12, color: 'var(--brand)', cursor: 'pointer', padding: '6px 0', marginTop: 4, fontFamily: 'var(--font)', fontWeight: 500, background: 'transparent', border: 'none' },
  calMain: { flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden', background: 'var(--bg-pane)' },
  calHeader: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 16px', borderBottom: '1px solid var(--border)', flexShrink: 0 },
  calTitle: { fontSize: 16, fontWeight: 700, color: 'var(--text-0)', fontFamily: 'var(--font-display)', letterSpacing: '-0.02em', marginLeft: 6 },
  todayBtn: { fontSize: 12, color: 'var(--text-1)', background: 'var(--bg-nav)', border: '1px solid var(--border)', borderRadius: 6, padding: '4px 10px', cursor: 'pointer', fontFamily: 'var(--font)', fontWeight: 500 },
  viewToggle: { display: 'flex', background: 'var(--bg-nav)', border: '1px solid var(--border)', borderRadius: 8, overflow: 'hidden' },
  viewBtn: { fontSize: 12, color: 'var(--text-2)', padding: '5px 14px', cursor: 'pointer', background: 'transparent', border: 'none', fontFamily: 'var(--font)', fontWeight: 500 },
  viewBtnActive: { background: 'var(--brand)', color: '#fff' },
  dayHeaders: { display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', borderBottom: '1px solid var(--border)', flexShrink: 0 },
  dayHeader: { fontSize: 11, fontWeight: 600, color: 'var(--text-3)', textAlign: 'center', padding: '6px 0', textTransform: 'uppercase', letterSpacing: '0.04em', fontFamily: 'var(--font)' },
  monthGrid: { flex: 1, display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gridTemplateRows: 'repeat(6, 1fr)', overflow: 'hidden' },
  dayCell: { borderRight: '1px solid var(--border-light)', borderBottom: '1px solid var(--border-light)', padding: '4px 5px', overflow: 'hidden', cursor: 'pointer', transition: 'background 0.1s' },
  dayCellOther: { background: 'var(--bg-nav)', opacity: 0.6 },
  dayNum: { fontSize: 12, fontWeight: 500, color: 'var(--text-1)', width: 22, height: 22, display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: '50%', fontFamily: 'var(--font)', marginBottom: 2 },
  dayNumToday: { background: 'var(--brand)', color: '#fff', fontWeight: 700 },
  evtList: { display: 'flex', flexDirection: 'column', gap: 1 },
  evtChip: { display: 'flex', alignItems: 'center', gap: 4, borderRadius: 3, padding: '1px 5px', cursor: 'pointer', overflow: 'hidden' },
  evtTime: { fontSize: 9, color: '#fff', opacity: 0.85, flexShrink: 0, fontVariantNumeric: 'tabular-nums' },
  evtSummary: { fontSize: 10, color: '#fff', fontWeight: 500, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontFamily: 'var(--font)' },
  evtMore: { fontSize: 10, color: 'var(--text-3)', padding: '0 2px', fontFamily: 'var(--font)' },
  weekGrid: { flex: 1, display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', overflow: 'auto' },
  weekCol: { borderRight: '1px solid var(--border-light)', display: 'flex', flexDirection: 'column', minHeight: 400 },
  weekDayHead: { padding: '8px 10px', borderBottom: '1px solid var(--border-light)', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2, flexShrink: 0 },
  weekDayHeadToday: { background: 'rgba(15,122,229,0.05)' },
  weekDayName: { fontSize: 10, fontWeight: 600, color: 'var(--text-3)', textTransform: 'uppercase', letterSpacing: '0.04em' },
  weekDayNum: { fontSize: 18, fontWeight: 700, color: 'var(--text-1)', fontFamily: 'var(--font-display)', letterSpacing: '-0.02em', width: 32, height: 32, display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: '50%' },
  weekDayNumToday: { background: 'var(--brand)', color: '#fff' },
  weekDayBody: { flex: 1, padding: 6, cursor: 'pointer', display: 'flex', flexDirection: 'column', gap: 4 },
  weekEmpty: { flex: 1 },
  weekEvt: { borderLeft: '3px solid', borderRadius: 4, padding: '5px 8px', cursor: 'pointer' },
  weekEvtTime: { fontSize: 10, fontWeight: 600, fontVariantNumeric: 'tabular-nums', fontFamily: 'var(--font)' },
  weekEvtTitle: { fontSize: 12, fontWeight: 600, color: 'var(--text-0)', fontFamily: 'var(--font)', marginTop: 1 },
  weekEvtLoc: { fontSize: 11, color: 'var(--text-3)', fontFamily: 'var(--font)', marginTop: 1 },
  overlay: { position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.4)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 },
  modal: { background: 'var(--bg-pane)', borderRadius: 12, width: 400, boxShadow: '0 20px 60px rgba(0,0,0,0.3)', overflow: 'hidden', maxHeight: '90vh', display: 'flex', flexDirection: 'column' },
  modalTitle: { fontSize: 15, fontWeight: 700, color: 'var(--text-0)', padding: '18px 20px 0', fontFamily: 'var(--font-display)', flexShrink: 0 },
  modalBody: { padding: '14px 20px', overflowY: 'auto' },
  modalFoot: { display: 'flex', justifyContent: 'flex-end', gap: 8, padding: '0 20px 18px', flexShrink: 0 },
  inputLabel: { fontSize: 11, fontWeight: 600, color: 'var(--text-3)', textTransform: 'uppercase', letterSpacing: '0.04em', marginTop: 10, marginBottom: 4, display: 'block' },
  evtInput: { width: '100%', fontSize: 13, color: 'var(--text-0)', background: 'var(--bg-nav)', border: '1px solid var(--border)', borderRadius: 6, padding: '7px 10px', fontFamily: 'var(--font)', boxSizing: 'border-box' },
  evtRow: { marginTop: 8 },
  chkLabel: { display: 'flex', alignItems: 'center', gap: 7, fontSize: 13, color: 'var(--text-1)', cursor: 'pointer', fontFamily: 'var(--font)' },
  saveBtn: { background: 'var(--brand)', color: '#fff', padding: '7px 16px', borderRadius: 'var(--radius-pill)', fontSize: 13, fontWeight: 600, cursor: 'pointer', fontFamily: 'var(--font)' },
  cancelBtn: { background: 'transparent', color: 'var(--text-2)', padding: '7px 16px', borderRadius: 'var(--radius-pill)', fontSize: 13, fontWeight: 500, cursor: 'pointer', fontFamily: 'var(--font)', border: '1px solid var(--border)' },
  detailRow: { display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10, fontSize: 13, color: 'var(--text-1)', fontFamily: 'var(--font)' },
};
