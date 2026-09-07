// FaraDayConnect — Bridge setup wizards for Teams, Discord, Slack
import { useState } from 'react';

export default function BridgeWizard({ bridge, onClose, onComplete }) {
  if (bridge === 'teams')   return <TeamsWizard   onClose={onClose} onComplete={onComplete} />;
  if (bridge === 'discord') return <DiscordWizard onClose={onClose} onComplete={onComplete} />;
  if (bridge === 'slack')   return <SlackWizard   onClose={onClose} onComplete={onComplete} />;
  return null;
}

// ── Teams Wizard ───────���──────────────────────────────────────────────────────
function TeamsWizard({ onClose, onComplete }) {
  const [step, setStep]     = useState(0);
  const [mode, setMode]     = useState(null); // 'webhook' | 'bot'
  const [creds, setCreds]   = useState({ webhookUrl: '', appId: '', appSecret: '', botId: '', botSecret: '', tenantId: '' });
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState(null);
  const [saving, setSaving] = useState(false);

  const steps_webhook = ['Mode', 'Webhook URL', 'Test & Save'];
  const steps_bot     = ['Mode', 'Azure App', 'Bot Framework', 'Permissions', 'Test & Save'];
  const steps = mode === 'webhook' ? steps_webhook : (mode === 'bot' ? steps_bot : ['Mode']);

  async function testWebhook() {
    setTesting(true); setTestResult(null);
    try {
      const r = await fetch('/api/chat/bridge/test', {
        method: 'POST',
        headers: { Authorization: `Bearer ${localStorage.getItem('fdm_token')}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ bridge: 'teams', mode: 'webhook', webhookUrl: creds.webhookUrl }),
      });
      const d = await r.json();
      setTestResult(r.ok ? 'ok' : d.error || 'Test failed');
    } catch (e) { setTestResult(e.message); }
    setTesting(false);
  }

  async function save() {
    setSaving(true);
    try {
      const r = await fetch('/api/chat/bridge/configure', {
        method: 'POST',
        headers: { Authorization: `Bearer ${localStorage.getItem('fdm_token')}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ bridge: 'teams', mode, ...creds }),
      });
      if (r.ok) { onComplete?.('teams'); onClose(); }
      else { const d = await r.json(); setTestResult(d.error); }
    } catch (e) { setTestResult(e.message); }
    setSaving(false);
  }

  return (
    <ModalShell title="Connect Microsoft Teams" onClose={onClose} icon="🟦">
      <StepBar steps={steps} current={step} />

      {step === 0 && (
        <div style={W.modeSelect}>
          <p style={W.modeIntro}>How do you want to connect Teams?</p>
          <ModeCard
            icon="🔗"
            title="Incoming Webhook"
            subtitle="5 minutes · No Azure admin · Messages flow one-way (Matrix → Teams)"
            badge="Simple"
            badgeColor="#48bb78"
            onClick={() => { setMode('webhook'); setStep(1); }}
          />
          <ModeCard
            icon="🤖"
            title="Full Bot Integration"
            subtitle="20 minutes · Requires Azure admin · Full two-way messaging + file sharing"
            badge="Full"
            badgeColor="#667eea"
            onClick={() => { setMode('bot'); setStep(1); }}
          />
        </div>
      )}

      {mode === 'webhook' && step === 1 && (
        <div style={W.step}>
          <StepTitle n={1} title="Create an Incoming Webhook in Teams" />
          <ol style={W.ol}>
            <li>Open <b>Microsoft Teams</b> and go to the channel you want to connect</li>
            <li>Click the <code>···</code> menu next to the channel name → <b>Connectors</b></li>
            <li>Search for <b>Incoming Webhook</b> → click <b>Configure</b></li>
            <li>Give it a name (e.g. <i>FaraDayConnect</i>) and click <b>Create</b></li>
            <li>Copy the webhook URL shown and paste it below</li>
          </ol>
          <label style={W.label}>Webhook URL</label>
          <input style={W.input} placeholder="https://your-org.webhook.office.com/webhookb2/…"
            value={creds.webhookUrl} onChange={e => setCreds(p => ({ ...p, webhookUrl: e.target.value }))} />
          <NavBtns onBack={() => setStep(0)} onNext={() => setStep(2)} nextDisabled={!creds.webhookUrl.includes('webhook.office.com')} />
        </div>
      )}

      {mode === 'webhook' && step === 2 && (
        <div style={W.step}>
          <StepTitle n={2} title="Test & Save" />
          <p style={W.p}>We'll send a test message to your Teams channel to verify the connection.</p>
          <button style={W.testBtn} onClick={testWebhook} disabled={testing}>
            {testing ? 'Sending…' : '▶ Send test message'}
          </button>
          {testResult === 'ok'  && <StatusBadge ok>Test passed — message delivered to Teams</StatusBadge>}
          {testResult && testResult !== 'ok' && <StatusBadge>Error: {testResult}</StatusBadge>}
          <NavBtns onBack={() => setStep(1)} onNext={save} nextLabel="Save & Activate" nextDisabled={saving} />
        </div>
      )}

      {mode === 'bot' && step === 1 && (
        <div style={W.step}>
          <StepTitle n={1} title="Register an Azure App" />
          <ol style={W.ol}>
            <li>Go to <ExternalLink href="https://portal.azure.com/#view/Microsoft_AAD_RegisteredApps/ApplicationsListBlade">Azure → App Registrations</ExternalLink> → <b>New Registration</b></li>
            <li>Name: <CopySnip>FaraDayConnect</CopySnip></li>
            <li>Supported account types: <b>Accounts in any organizational directory</b></li>
            <li>Redirect URI: <b>Web</b> → <CopySnip>{`https://mail.mesatoshoreauto.com/api/chat/bridge/teams/callback`}</CopySnip></li>
            <li>Click <b>Register</b></li>
            <li>Copy the <b>Application (client) ID</b> and <b>Directory (tenant) ID</b> below</li>
          </ol>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
            <div>
              <label style={W.label}>Application (client) ID</label>
              <input style={W.input} placeholder="xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx"
                value={creds.appId} onChange={e => setCreds(p => ({ ...p, appId: e.target.value }))} />
            </div>
            <div>
              <label style={W.label}>Directory (tenant) ID</label>
              <input style={W.input} placeholder="xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx"
                value={creds.tenantId} onChange={e => setCreds(p => ({ ...p, tenantId: e.target.value }))} />
            </div>
          </div>
          <label style={W.label}>Client Secret (Certificates & secrets → New client secret)</label>
          <input style={W.input} type="password" placeholder="Your client secret value"
            value={creds.appSecret} onChange={e => setCreds(p => ({ ...p, appSecret: e.target.value }))} />
          <NavBtns onBack={() => setStep(0)} onNext={() => setStep(2)} nextDisabled={!creds.appId || !creds.appSecret || !creds.tenantId} />
        </div>
      )}

      {mode === 'bot' && step === 2 && (
        <div style={W.step}>
          <StepTitle n={2} title="Register a Bot in Azure Bot Framework" />
          <ol style={W.ol}>
            <li>Go to <ExternalLink href="https://portal.azure.com/#create/Microsoft.BotServiceConnectivityGallery">Azure → Bot Services</ExternalLink> → <b>Create</b></li>
            <li>Bot handle: <CopySnip>FaraDayConnect</CopySnip></li>
            <li>Subscription: your Azure subscription</li>
            <li>App type: <b>Multi-tenant</b></li>
            <li>Microsoft App ID: <b>Use existing app</b> → paste your App ID from the previous step</li>
            <li>Click <b>Review + Create</b> → <b>Create</b></li>
            <li>After creation, go to the bot → <b>Channels</b> → add <b>Microsoft Teams</b></li>
            <li>Copy the <b>Bot ID</b> (same as App ID) and messaging endpoint secret below</li>
          </ol>
          <label style={W.label}>Bot ID (same as Application ID)</label>
          <input style={W.input} placeholder="xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx"
            value={creds.botId} onChange={e => setCreds(p => ({ ...p, botId: e.target.value }))} />
          <label style={W.label}>Bot Secret (Settings → Password → Show)</label>
          <input style={W.input} type="password" placeholder="Bot secret"
            value={creds.botSecret} onChange={e => setCreds(p => ({ ...p, botSecret: e.target.value }))} />
          <NavBtns onBack={() => setStep(1)} onNext={() => setStep(3)} nextDisabled={!creds.botId || !creds.botSecret} />
        </div>
      )}

      {mode === 'bot' && step === 3 && (
        <div style={W.step}>
          <StepTitle n={3} title="Grant API Permissions" />
          <ol style={W.ol}>
            <li>Back in your Azure App Registration → <b>API Permissions</b> ��� <b>Add a permission</b></li>
            <li>Choose <b>Microsoft Graph</b> → <b>Application permissions</b></li>
            <li>Add all of these:</li>
          </ol>
          <div style={W.permGrid}>
            {['Team.ReadBasic.All','Channel.ReadBasic.All','ChannelMessage.Send',
              'ChannelMessage.Read.All','Chat.ReadWrite.All','User.Read.All',
              'Files.Read.All','OnlineMeetings.ReadWrite.All'].map(p => (
              <CopySnip key={p}>{p}</CopySnip>
            ))}
          </div>
          <ol style={{ ...W.ol, counterReset: 'item 3' }}>
            <li>Click <b>Grant admin consent</b> → confirm</li>
            <li>Wait for all permissions to show ✅ Granted</li>
          </ol>
          <NavBtns onBack={() => setStep(2)} onNext={() => setStep(4)} />
        </div>
      )}

      {mode === 'bot' && step === 4 && (
        <div style={W.step}>
          <StepTitle n={4} title="Test & Activate" />
          <p style={W.p}>We'll start the Teams bridge service and verify the connection.</p>
          <button style={W.testBtn} onClick={testWebhook} disabled={testing}>
            {testing ? 'Testing…' : '▶ Test connection'}
          </button>
          {testResult === 'ok'  && <StatusBadge ok>Bridge connected — ready to use</StatusBadge>}
          {testResult && testResult !== 'ok' && <StatusBadge>Error: {testResult}</StatusBadge>}
          <p style={{ ...W.p, fontSize: 12, marginTop: 12, color: 'var(--text-secondary)' }}>
            After saving, run <code style={W.code}>docker compose --profile bridges up -d matrix-teams-bridge</code> on your server.
          </p>
          <NavBtns onBack={() => setStep(3)} onNext={save} nextLabel="Save & Activate" nextDisabled={saving} />
        </div>
      )}
    </ModalShell>
  );
}

// ── Discord Wizard ──────────────────────��──────────────────────────────────────
function DiscordWizard({ onClose, onComplete }) {
  const [step, setStep]   = useState(0);
  const [token, setToken] = useState('');
  const [guildId, setGuildId] = useState('');
  const [saving, setSaving] = useState(false);
  const [testResult, setTestResult] = useState(null);

  async function test() {
    const r = await fetch('/api/chat/bridge/test', {
      method: 'POST',
      headers: { Authorization: `Bearer ${localStorage.getItem('fdm_token')}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ bridge: 'discord', token }),
    });
    const d = await r.json();
    setTestResult(r.ok ? 'ok' : d.error || 'failed');
  }

  async function save() {
    setSaving(true);
    await fetch('/api/chat/bridge/configure', {
      method: 'POST',
      headers: { Authorization: `Bearer ${localStorage.getItem('fdm_token')}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ bridge: 'discord', token, guildId }),
    });
    onComplete?.('discord'); onClose();
    setSaving(false);
  }

  const steps = ['Create Bot', 'Invite to Server', 'Test & Save'];
  return (
    <ModalShell title="Connect Discord" onClose={onClose} icon="🟣">
      <StepBar steps={steps} current={step} />

      {step === 0 && (
        <div style={W.step}>
          <StepTitle n={1} title="Create a Discord Bot" />
          <ol style={W.ol}>
            <li>Go to <ExternalLink href="https://discord.com/developers/applications">Discord Developer Portal</ExternalLink> → <b>New Application</b></li>
            <li>Name it <CopySnip>FaraDayConnect</CopySnip> → Create</li>
            <li>Go to <b>Bot</b> → <b>Add Bot</b> → confirm</li>
            <li>Enable <b>Message Content Intent</b> under Privileged Gateway Intents</li>
            <li>Click <b>Reset Token</b> → copy the token</li>
          </ol>
          <label style={W.label}>Bot Token</label>
          <input style={W.input} type="password" placeholder="MTxxxxxxxx.Gxxxxx.xxxxxxxxxxxxxxxxxxxxxxxxxxx"
            value={token} onChange={e => setToken(e.target.value)} />
          <NavBtns onNext={() => setStep(1)} nextDisabled={token.length < 20} />
        </div>
      )}

      {step === 1 && (
        <div style={W.step}>
          <StepTitle n={2} title="Invite the Bot to Your Server" />
          <ol style={W.ol}>
            <li>In the Developer Portal → <b>OAuth2</b> → <b>URL Generator</b></li>
            <li>Scopes: <CopySnip>bot</CopySnip> + <CopySnip>applications.commands</CopySnip></li>
            <li>Bot Permissions: Send Messages, Read Message History, Manage Webhooks, Attach Files, Embed Links</li>
            <li>Copy the generated URL and open it → choose your server → Authorize</li>
            <li>Your Server ID: right-click the server icon → <b>Copy Server ID</b> (enable Developer Mode in Settings → App → Advanced first)</li>
          </ol>
          <label style={W.label}>Server (Guild) ID</label>
          <input style={W.input} placeholder="123456789012345678"
            value={guildId} onChange={e => setGuildId(e.target.value)} />
          <NavBtns onBack={() => setStep(0)} onNext={() => setStep(2)} nextDisabled={!guildId} />
        </div>
      )}

      {step === 2 && (
        <div style={W.step}>
          <StepTitle n={3} title="Test & Save" />
          <button style={W.testBtn} onClick={test}>▶ Test connection</button>
          {testResult === 'ok'  && <StatusBadge ok>Discord bot connected</StatusBadge>}
          {testResult && testResult !== 'ok' && <StatusBadge>{testResult}</StatusBadge>}
          <NavBtns onBack={() => setStep(1)} onNext={save} nextLabel="Activate bridge" nextDisabled={saving} />
        </div>
      )}
    </ModalShell>
  );
}

// ── Slack Wizard ──────────────────────────────────────────────────────────────���
function SlackWizard({ onClose, onComplete }) {
  const [step, setStep] = useState(0);
  const [appToken, setAppToken] = useState('');
  const [botToken, setBotToken] = useState('');
  const [saving, setSaving] = useState(false);

  async function save() {
    setSaving(true);
    await fetch('/api/chat/bridge/configure', {
      method: 'POST',
      headers: { Authorization: `Bearer ${localStorage.getItem('fdm_token')}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ bridge: 'slack', appToken, botToken }),
    });
    onComplete?.('slack'); onClose();
    setSaving(false);
  }

  const steps = ['Create App', 'Permissions', 'Tokens & Save'];
  return (
    <ModalShell title="Connect Slack" onClose={onClose} icon="🟨">
      <StepBar steps={steps} current={step} />

      {step === 0 && (
        <div style={W.step}>
          <StepTitle n={1} title="Create a Slack App" />
          <ol style={W.ol}>
            <li>Go to <ExternalLink href="https://api.slack.com/apps">api.slack.com/apps</ExternalLink> → <b>Create New App</b> → <b>From scratch</b></li>
            <li>App Name: <CopySnip>FaraDayConnect</CopySnip> → choose your workspace</li>
            <li>Go to <b>Socket Mode</b> → enable it → create an App-Level Token with <CopySnip>connections:write</CopySnip> scope → save the token (starts with <code>xapp-</code>)</li>
          </ol>
          <label style={W.label}>App-Level Token (xapp-…)</label>
          <input style={W.input} type="password" placeholder="xapp-1-…"
            value={appToken} onChange={e => setAppToken(e.target.value)} />
          <NavBtns onNext={() => setStep(1)} nextDisabled={!appToken.startsWith('xapp-')} />
        </div>
      )}

      {step === 1 && (
        <div style={W.step}>
          <StepTitle n={2} title="Set OAuth Permissions" />
          <ol style={W.ol}>
            <li>In your Slack app → <b>OAuth & Permissions</b> → <b>Bot Token Scopes</b></li>
            <li>Add these scopes:</li>
          </ol>
          <div style={W.permGrid}>
            {['channels:history','channels:read','chat:write','im:history','im:read',
              'im:write','users:read','files:read','files:write','reactions:read'].map(s => (
              <CopySnip key={s}>{s}</CopySnip>
            ))}
          </div>
          <ol style={W.ol}>
            <li>Click <b>Install to Workspace</b> → authorize</li>
            <li>Copy the <b>Bot User OAuth Token</b> (starts with <code>xoxb-</code>)</li>
          </ol>
          <label style={W.label}>Bot User OAuth Token (xoxb-…)</label>
          <input style={W.input} type="password" placeholder="xoxb-…"
            value={botToken} onChange={e => setBotToken(e.target.value)} />
          <NavBtns onBack={() => setStep(0)} onNext={() => setStep(2)} nextDisabled={!botToken.startsWith('xoxb-')} />
        </div>
      )}

      {step === 2 && (
        <div style={W.step}>
          <StepTitle n={3} title="Save & Activate" />
          <p style={W.p}>Credentials saved. The Slack bridge will start automatically.</p>
          <p style={{ ...W.p, fontSize: 12, color: 'var(--text-secondary)' }}>
            Run <code style={W.code}>docker compose --profile bridges up -d matrix-slack-bridge</code> on your server to start the bridge service.
          </p>
          <NavBtns onBack={() => setStep(1)} onNext={save} nextLabel="Save & Activate" nextDisabled={saving} />
        </div>
      )}
    </ModalShell>
  );
}

// ── Shared UI components ─────────────────────────��─────────────────────────────
function ModalShell({ title, icon, onClose, children }) {
  return (
    <div style={W.overlay} onClick={e => e.target === e.currentTarget && onClose()}>
      <div style={W.modal}>
        <div style={W.header}>
          <span style={W.hTitle}>{icon} {title}</span>
          <button style={W.closeBtn} onClick={onClose}>✕</button>
        </div>
        <div style={W.body}>{children}</div>
      </div>
    </div>
  );
}

function StepBar({ steps, current }) {
  return (
    <div style={W.stepBar}>
      {steps.map((s, i) => (
        <div key={i} style={W.stepBarItem}>
          <div style={{ ...W.stepCircle, ...(i <= current ? W.stepCircleActive : {}) }}>{i + 1}</div>
          <span style={{ ...W.stepLabel, ...(i === current ? W.stepLabelActive : {}) }}>{s}</span>
          {i < steps.length - 1 && <div style={{ ...W.stepLine, ...(i < current ? W.stepLineActive : {}) }} />}
        </div>
      ))}
    </div>
  );
}

function StepTitle({ n, title }) {
  return <h3 style={W.stepTitle}>Step {n}: {title}</h3>;
}

function ModeCard({ icon, title, subtitle, badge, badgeColor, onClick }) {
  return (
    <button style={W.modeCard} onClick={onClick}>
      <span style={W.modeIcon}>{icon}</span>
      <div style={{ flex: 1 }}>
        <div style={W.modeTitle}>{title} <span style={{ ...W.modeBadge, background: badgeColor }}>{badge}</span></div>
        <div style={W.modeSub}>{subtitle}</div>
      </div>
      <span style={W.modeArrow}>→</span>
    </button>
  );
}

function NavBtns({ onBack, onNext, nextLabel = 'Next →', nextDisabled }) {
  return (
    <div style={W.navBtns}>
      {onBack && <button style={W.backBtn} onClick={onBack}>← Back</button>}
      <button style={{ ...W.nextBtn, opacity: nextDisabled ? 0.5 : 1 }} onClick={onNext} disabled={nextDisabled}>{nextLabel}</button>
    </div>
  );
}

function CopySnip({ children }) {
  const [copied, setCopied] = useState(false);
  return (
    <code style={{ ...W.snip, cursor: 'pointer', ...(copied ? { background: 'rgba(72,187,120,.2)' } : {}) }}
      onClick={() => { navigator.clipboard.writeText(children); setCopied(true); setTimeout(() => setCopied(false), 1500); }}
      title="Click to copy"
    >
      {children}{copied ? ' ✓' : ''}
    </code>
  );
}

function ExternalLink({ href, children }) {
  return <a href={href} target="_blank" rel="noopener noreferrer" style={W.link}>{children} ↗</a>;
}

function StatusBadge({ ok, children }) {
  return (
    <div style={{ ...W.badge, background: ok ? 'rgba(72,187,120,.12)' : 'rgba(229,62,62,.1)', color: ok ? '#276749' : '#c53030', border: `1px solid ${ok ? 'rgba(72,187,120,.3)' : 'rgba(229,62,62,.25)'}` }}>
      {ok ? '✓ ' : '✗ '}{children}
    </div>
  );
}

// ── Styles ────────────���──────────────────────────────────��─────────────────────
const W = {
  overlay: { position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.4)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 600 },
  modal:   { background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 14, width: 600, maxWidth: '96vw', maxHeight: '88vh', display: 'flex', flexDirection: 'column', boxShadow: '0 24px 80px rgba(0,0,0,.22)', overflow: 'hidden' },
  header:  { display: 'flex', alignItems: 'center', padding: '16px 20px', borderBottom: '1px solid var(--border)', flexShrink: 0 },
  hTitle:  { flex: 1, fontWeight: 700, fontSize: 16, color: 'var(--text)' },
  closeBtn:{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-secondary)', fontSize: 14, padding: 4 },
  body:    { flex: 1, overflowY: 'auto', padding: '16px 20px' },

  stepBar: { display: 'flex', gap: 0, marginBottom: 20, alignItems: 'center' },
  stepBarItem: { display: 'flex', alignItems: 'center', gap: 6, flex: 1 },
  stepCircle: { width: 24, height: 24, borderRadius: '50%', background: 'var(--border)', color: 'var(--text-secondary)', fontSize: 11, fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  stepCircleActive: { background: 'var(--accent)', color: '#fff' },
  stepLabel: { fontSize: 11, color: 'var(--text-secondary)', whiteSpace: 'nowrap' },
  stepLabelActive: { fontWeight: 600, color: 'var(--text)' },
  stepLine: { flex: 1, height: 1, background: 'var(--border)', margin: '0 4px' },
  stepLineActive: { background: 'var(--accent)' },

  step:     { display: 'flex', flexDirection: 'column', gap: 12 },
  stepTitle:{ margin: '0 0 4px', fontSize: 14, fontWeight: 700, color: 'var(--text)' },
  ol:       { margin: '0', paddingLeft: 20, fontSize: 13, lineHeight: 1.7, color: 'var(--text)' },
  p:        { margin: 0, fontSize: 13, color: 'var(--text)', lineHeight: 1.6 },
  label:    { fontSize: 12, fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 2 },
  input:    { padding: '9px 12px', borderRadius: 8, border: '1px solid var(--border)', background: 'var(--bg-shell)', color: 'var(--text)', fontSize: 13, width: '100%', boxSizing: 'border-box' },
  snip:     { background: 'rgba(var(--accent-rgb,49,130,206),.1)', color: 'var(--accent)', borderRadius: 4, padding: '2px 6px', fontSize: 12, fontFamily: 'monospace' },
  code:     { background: 'var(--bg-shell)', padding: '2px 6px', borderRadius: 4, fontSize: 12, fontFamily: 'monospace', color: 'var(--text)' },
  link:     { color: 'var(--accent)', textDecoration: 'none', fontSize: 13 },
  badge:    { borderRadius: 8, padding: '8px 12px', fontSize: 13, marginTop: 4 },
  testBtn:  { padding: '9px 20px', borderRadius: 8, border: 'none', background: 'var(--accent)', color: '#fff', fontSize: 13, fontWeight: 500, cursor: 'pointer', alignSelf: 'flex-start' },
  permGrid: { display: 'flex', flexWrap: 'wrap', gap: 6 },

  navBtns:  { display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 8, paddingTop: 12, borderTop: '1px solid var(--border)' },
  backBtn:  { padding: '8px 16px', borderRadius: 8, border: '1px solid var(--border)', background: 'none', color: 'var(--text)', fontSize: 13, cursor: 'pointer' },
  nextBtn:  { padding: '8px 20px', borderRadius: 8, border: 'none', background: 'var(--accent)', color: '#fff', fontSize: 13, fontWeight: 600, cursor: 'pointer' },

  modeSelect: { display: 'flex', flexDirection: 'column', gap: 12 },
  modeIntro:  { margin: '0 0 8px', fontSize: 13, color: 'var(--text-secondary)' },
  modeCard:   { display: 'flex', alignItems: 'center', gap: 14, padding: '16px', borderRadius: 10, border: '2px solid var(--border)', background: 'var(--bg-shell)', cursor: 'pointer', textAlign: 'left', transition: 'border-color .15s' },
  modeIcon:   { fontSize: 28, flexShrink: 0 },
  modeTitle:  { fontSize: 14, fontWeight: 700, color: 'var(--text)', marginBottom: 4 },
  modeSub:    { fontSize: 12, color: 'var(--text-secondary)', lineHeight: 1.5 },
  modeBadge:  { borderRadius: 4, padding: '1px 6px', fontSize: 10, fontWeight: 700, color: '#fff', marginLeft: 6 },
  modeArrow:  { fontSize: 18, color: 'var(--text-secondary)', flexShrink: 0 },
};
