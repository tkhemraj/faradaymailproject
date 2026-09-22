// FaraDayConnect — SIP.js WebRTC call panel, connects to Asterisk PJSIP over WSS
import { useState, useEffect, useRef } from 'react';
import {
  UserAgent, Registerer, Inviter, SessionState,
} from 'sip.js';

const token = () => localStorage.getItem('fdm_token');

export default function CallPanel({ call, onHangup, onAnswered }) {
  const [muted,   setMuted]   = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [status,  setStatus]  = useState('connecting');
  const timerRef    = useRef(null);
  const uaRef       = useRef(null);
  const sessionRef  = useRef(null);
  const audioRef    = useRef(null);

  useEffect(() => {
    startCall();
    return () => cleanup();
  }, []);

  useEffect(() => {
    if (status === 'active') {
      timerRef.current = setInterval(() => setElapsed(e => e + 1), 1000);
    }
    return () => clearInterval(timerRef.current);
  }, [status]);

  async function startCall() {
    setStatus('connecting');
    try {
      const r = await fetch('/api/voice/account', {
        headers: { Authorization: `Bearer ${token()}` },
      });
      if (!r.ok) { setStatus('failed'); return; }
      const acct = await r.json();

      const uri = UserAgent.makeURI(`sip:${acct.extension}@${acct.domain}`);
      if (!uri) { setStatus('failed'); return; }

      const ua = new UserAgent({
        uri,
        transportOptions: { server: acct.wss_url },
        authorizationUsername: acct.extension,
        authorizationPassword: acct.sip_password,
        logBuiltinEnabled: false,
        sessionDescriptionHandlerFactoryOptions: {
          iceServers: [
            { urls: `stun:${window.location.hostname}:3478` },
            { urls: `turn:${window.location.hostname}:3478`, username: 'faraday', credential: 'faraday' },
          ],
        },
      });
      uaRef.current = ua;

      await ua.start();

      const registerer = new Registerer(ua);
      await registerer.register();

      const targetUri = UserAgent.makeURI(`sip:${call.number.replace(/\D/g,'').replace(/^1?(\d{10})$/,'$1')}@${acct.domain}`);
      if (!targetUri) { setStatus('failed'); return; }

      const inviter = new Inviter(ua, targetUri, {
        sessionDescriptionHandlerOptions: { constraints: { audio: true, video: false } },
      });
      sessionRef.current = inviter;

      inviter.stateChange.addListener(state => {
        if (state === SessionState.Established) {
          attachRemoteAudio(inviter.sessionDescriptionHandler?.peerConnection);
          setStatus('active');
          onAnswered?.();
          // log to backend
          fetch('/api/voice/call/initiate', {
            method: 'POST',
            headers: { Authorization: `Bearer ${token()}`, 'Content-Type': 'application/json' },
            body: JSON.stringify({ to: call.number }),
          }).catch(() => {});
        }
        if (state === SessionState.Terminated) setStatus('ended');
      });

      await inviter.invite();
      setStatus('ringing');
    } catch (e) {
      if (e.name === 'NotAllowedError') setStatus('mic_denied');
      else { console.error('[CallPanel]', e); setStatus('failed'); }
    }
  }

  function attachRemoteAudio(pc) {
    if (!pc || !audioRef.current) return;
    pc.getReceivers().forEach(r => {
      if (r.track?.kind === 'audio') {
        const stream = new MediaStream([r.track]);
        audioRef.current.srcObject = stream;
        audioRef.current.play().catch(() => {});
      }
    });
    pc.ontrack = e => {
      if (e.track.kind === 'audio' && audioRef.current) {
        audioRef.current.srcObject = e.streams[0] || new MediaStream([e.track]);
        audioRef.current.play().catch(() => {});
      }
    };
  }

  function toggleMute() {
    const muting = !muted;
    setMuted(muting);
    const pc = sessionRef.current?.sessionDescriptionHandler?.peerConnection;
    pc?.getSenders().forEach(s => { if (s.track?.kind === 'audio') s.track.enabled = !muting; });
  }

  function hangup() {
    cleanup();
    fetch('/api/voice/call/hangup', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token()}`, 'Content-Type': 'application/json' },
    }).catch(() => {});
    onHangup();
  }

  function cleanup() {
    clearInterval(timerRef.current);
    try { sessionRef.current?.bye?.(); } catch {}
    try { uaRef.current?.stop?.(); } catch {}
  }

  const statusLabel = {
    connecting: 'Connecting…',
    ringing:    'Ringing…',
    active:     formatTime(elapsed),
    mic_denied: 'Microphone access denied',
    failed:     'Call failed',
    ended:      'Call ended',
  }[status] || status;

  return (
    <div style={P.panel}>
      <audio ref={audioRef} autoPlay hidden />
      <div style={P.direction}>{call.direction === 'inbound' ? 'Incoming call' : 'Calling'}</div>
      <div style={P.number}>{formatNumber(call.number)}</div>
      <div style={{ ...P.status, color: status === 'active' ? '#48bb78' : (status === 'failed' || status === 'ended') ? '#e53e3e' : 'var(--text-secondary)' }}>
        {statusLabel}
      </div>
      <div style={P.controls}>
        <CtrlBtn icon={<MuteIcon muted={muted} />} label={muted ? 'Unmute' : 'Mute'} onClick={toggleMute} active={muted} />
        <button style={P.hangupBtn} onClick={hangup} title="End call"><EndCallIcon /></button>
        <CtrlBtn icon={<SpeakerIcon />} label="Speaker" onClick={() => {}} active />
      </div>
    </div>
  );
}

function CtrlBtn({ icon, label, onClick, active }) {
  return (
    <button
      style={{ ...P.ctrlBtn, background: active ? 'rgba(255,255,255,0.15)' : 'rgba(255,255,255,0.08)' }}
      onClick={onClick} title={label}
    >{icon}</button>
  );
}

function formatTime(s) {
  return `${String(Math.floor(s/60)).padStart(2,'0')}:${String(s%60).padStart(2,'0')}`;
}

function formatNumber(n) {
  if (!n) return '';
  const d = n.replace(/\D/g,'');
  if (d.length === 11 && d[0] === '1') return `+1 (${d.slice(1,4)}) ${d.slice(4,7)}-${d.slice(7)}`;
  return n;
}

function MuteIcon({ muted }) {
  return muted
    ? <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><line x1="1" y1="1" x2="23" y2="23"/><path d="M9 9v3a3 3 0 0 0 5.12 2.12M15 9.34V4a3 3 0 0 0-5.94-.6"/><path d="M17 16.95A7 7 0 0 1 5 12v-2m14 0v2a7 7 0 0 1-.11 1.23M12 19v3M8 23h8"/></svg>
    : <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2M12 19v3M8 23h8"/></svg>;
}
function SpeakerIcon() {
  return <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14M15.54 8.46a5 5 0 0 1 0 7.07"/></svg>;
}
function EndCallIcon() {
  return <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07A19.5 19.5 0 0 1 4.69 10.23 19.79 19.79 0 0 1 1.61 1.6 2 2 0 0 1 3.6.006h3a2 2 0 0 1 2 1.72c.127.96.362 1.903.7 2.81a2 2 0 0 1-.45 2.11L7.91 7.91a16 16 0 0 0 6.1 6.1l1.27-1.27a2 2 0 0 1 2.11-.45c.907.338 1.85.573 2.81.7A2 2 0 0 1 22 14.92z"/></svg>;
}

const P = {
  panel:    { position:'fixed', bottom:20, right:20, width:280, background:'#1a1a2e', color:'#fff', borderRadius:16, padding:'20px 20px', boxShadow:'0 20px 60px rgba(0,0,0,0.5)', zIndex:999, display:'flex', flexDirection:'column', alignItems:'center', gap:8, border:'1px solid rgba(255,255,255,0.1)' },
  direction:{ fontSize:11, color:'rgba(255,255,255,0.5)', textTransform:'uppercase', letterSpacing:'.08em' },
  number:   { fontSize:20, fontWeight:600, color:'#fff', letterSpacing:.5 },
  status:   { fontSize:13, fontWeight:500 },
  controls: { display:'flex', gap:16, alignItems:'center', marginTop:8 },
  ctrlBtn:  { width:44, height:44, borderRadius:'50%', border:'none', cursor:'pointer', color:'#fff', display:'flex', alignItems:'center', justifyContent:'center' },
  hangupBtn:{ width:56, height:56, borderRadius:'50%', background:'#e53e3e', border:'none', cursor:'pointer', color:'#fff', display:'flex', alignItems:'center', justifyContent:'center', transform:'rotate(135deg)' },
};
