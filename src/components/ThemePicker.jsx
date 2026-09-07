import { useState } from 'react';
import { THEMES, THEME_GROUPS, applyTheme } from '../themes.js';

export default function ThemePicker({ currentId, onClose }) {
  const [active, setActive] = useState(currentId);
  const [group, setGroup] = useState('All');

  const filtered = group === 'All' ? THEMES : THEMES.filter(t => t.group === group);

  function pick(id) {
    setActive(id);
    applyTheme(id);
  }

  return (
    <div
      style={{
        position:'fixed', inset:0, zIndex:9999,
        display:'flex', alignItems:'center', justifyContent:'center',
        background:'rgba(0,0,0,0.45)', backdropFilter:'blur(4px)',
      }}
      onClick={e => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div style={{
        background:'var(--bg-pane)', border:'1px solid var(--border)',
        borderRadius:16, width:660, maxWidth:'96vw',
        maxHeight:'80vh', display:'flex', flexDirection:'column',
        boxShadow:'0 24px 64px rgba(0,0,0,0.3)',
        overflow:'hidden',
      }}>
        {/* header */}
        <div style={{
          display:'flex', alignItems:'center', justifyContent:'space-between',
          padding:'18px 20px 14px', borderBottom:'1px solid var(--border)',
          flexShrink:0,
        }}>
          <div>
            <div style={{ fontWeight:600, fontSize:15, color:'var(--text-0)' }}>Themes</div>
            <div style={{ fontSize:12, color:'var(--text-2)', marginTop:2 }}>
              {THEMES.length} themes across {THEME_GROUPS.length} collections
            </div>
          </div>
          <button onClick={onClose} style={{
            background:'none', border:'none', cursor:'pointer',
            color:'var(--text-2)', fontSize:20, lineHeight:1, padding:'2px 6px',
          }}>×</button>
        </div>

        {/* group tabs */}
        <div style={{
          display:'flex', gap:6, padding:'10px 20px 8px',
          borderBottom:'1px solid var(--border-light)', flexShrink:0,
          overflowX:'auto', scrollbarWidth:'none',
        }}>
          {['All', ...THEME_GROUPS].map(g => (
            <button key={g} onClick={() => setGroup(g)} style={{
              padding:'4px 12px', borderRadius:20, fontSize:12, fontWeight:500,
              border:'1px solid', cursor:'pointer', whiteSpace:'nowrap', flexShrink:0,
              background: g === group ? 'var(--brand)' : 'transparent',
              borderColor: g === group ? 'var(--brand)' : 'var(--border)',
              color: g === group ? '#fff' : 'var(--text-1)',
              transition:'all .15s',
            }}>{g}</button>
          ))}
        </div>

        {/* grid */}
        <div style={{
          display:'grid', gridTemplateColumns:'repeat(auto-fill, minmax(140px, 1fr))',
          gap:10, padding:16, overflowY:'auto', flex:1,
        }}>
          {filtered.map(t => (
            <button
              key={t.id}
              onClick={() => pick(t.id)}
              title={t.name}
              style={{
                border: active === t.id ? `2px solid var(--brand)` : '2px solid transparent',
                borderRadius:10, cursor:'pointer', overflow:'hidden',
                padding:0, background:'none', textAlign:'left',
                outline: active === t.id ? '3px solid var(--border-focus)' : '3px solid transparent',
                transition:'transform .12s, outline .1s',
              }}
              onMouseEnter={e => e.currentTarget.style.transform = 'scale(1.03)'}
              onMouseLeave={e => e.currentTarget.style.transform = 'scale(1)'}
            >
              {/* mini preview */}
              <div style={{ height:72, position:'relative', background: t.bgShell }}>
                {/* nav strip */}
                <div style={{
                  position:'absolute', left:0, top:0, bottom:0, width:28,
                  background: t.bgNav2,
                  display:'flex', flexDirection:'column', gap:5, padding:'8px 5px',
                  alignItems:'center',
                }}>
                  {[...Array(4)].map((_, i) => (
                    <div key={i} style={{
                      width:14, height:3, borderRadius:2,
                      background: i === 0 ? t.brand : t.text3,
                      opacity: i === 0 ? 1 : 0.5,
                    }} />
                  ))}
                </div>
                {/* list */}
                <div style={{
                  position:'absolute', left:28, top:0, bottom:0, width:52,
                  background: t.bgList, borderRight: `1px solid ${t.border}`,
                  padding:'6px 5px', display:'flex', flexDirection:'column', gap:4,
                }}>
                  {[...Array(3)].map((_, i) => (
                    <div key={i} style={{
                      height:8, borderRadius:2,
                      background: i === 0 ? t.brand : t.text3,
                      opacity: i === 0 ? 1 : 0.3,
                      width: i === 0 ? '90%' : ['75%','55%'][i-1],
                    }} />
                  ))}
                </div>
                {/* pane */}
                <div style={{
                  position:'absolute', left:80, top:0, right:0, bottom:0,
                  background: t.bgPane, padding:'6px 8px',
                }}>
                  <div style={{ width:'70%', height:4, borderRadius:2, background:t.text0, marginBottom:4 }} />
                  <div style={{ width:'90%', height:3, borderRadius:2, background:t.text2, opacity:.5, marginBottom:3 }} />
                  <div style={{ width:'60%', height:3, borderRadius:2, background:t.text2, opacity:.3 }} />
                </div>
              </div>
              {/* label */}
              <div style={{
                padding:'6px 8px', background: t.bgNav,
                borderTop: `1px solid ${t.border}`,
              }}>
                <div style={{ fontSize:11, fontWeight:600, color:t.text0, lineHeight:1.2 }}>{t.name}</div>
                <div style={{ fontSize:10, color:t.text2, marginTop:1 }}>{t.group}</div>
              </div>
            </button>
          ))}
        </div>

        <div style={{
          padding:'12px 20px', borderTop:'1px solid var(--border)',
          display:'flex', justifyContent:'flex-end', gap:8, flexShrink:0,
        }}>
          <button onClick={onClose} style={{
            padding:'7px 18px', borderRadius:8, fontSize:13, fontWeight:500,
            border:'1px solid var(--border)', background:'transparent',
            color:'var(--text-1)', cursor:'pointer',
          }}>Done</button>
        </div>
      </div>
    </div>
  );
}
