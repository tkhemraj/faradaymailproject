// 50 themes — light, dark, colorful, high-contrast, professional
// Each: { id, name, group, brand, bgShell, bgNav, bgNav2, bgList, bgPane,
//         text0, text1, text2, text3, border, borderLight, borderFocus, bgHover, dark }

export const THEMES = [
  // ── Slate series (cool neutral) ──────────────────────────────────
  {
    id: 'slate-blue', name: 'Slate Blue', group: 'Slate',
    brand:'#0F7AE5', bgShell:'#f5f5f7', bgNav:'#ebebed', bgNav2:'#1c1c1e',
    bgList:'#f9f9fb', bgPane:'#ffffff',
    text0:'#1d1d1f', text1:'#3c3c43', text2:'#636366', text3:'#aeaeb2',
    border:'rgba(60,60,67,0.12)', borderLight:'rgba(60,60,67,0.06)',
    borderFocus:'rgba(15,122,229,0.4)', bgHover:'rgba(0,0,0,0.04)',
  },
  {
    id: 'slate-indigo', name: 'Slate Indigo', group: 'Slate',
    brand:'#6366f1', bgShell:'#f5f5f8', bgNav:'#ecedf2', bgNav2:'#1e1b4b',
    bgList:'#f8f8fc', bgPane:'#ffffff',
    text0:'#1e1b4b', text1:'#3730a3', text2:'#6366f1', text3:'#a5b4fc',
    border:'rgba(99,102,241,0.12)', borderLight:'rgba(99,102,241,0.06)',
    borderFocus:'rgba(99,102,241,0.4)', bgHover:'rgba(99,102,241,0.05)',
  },
  {
    id: 'slate-emerald', name: 'Slate Emerald', group: 'Slate',
    brand:'#059669', bgShell:'#f4f7f5', bgNav:'#e8eeeb', bgNav2:'#064e3b',
    bgList:'#f6faf8', bgPane:'#ffffff',
    text0:'#064e3b', text1:'#065f46', text2:'#059669', text3:'#6ee7b7',
    border:'rgba(5,150,105,0.12)', borderLight:'rgba(5,150,105,0.06)',
    borderFocus:'rgba(5,150,105,0.4)', bgHover:'rgba(5,150,105,0.05)',
  },
  {
    id: 'slate-rose', name: 'Slate Rose', group: 'Slate',
    brand:'#e11d48', bgShell:'#f7f4f5', bgNav:'#eeeaeb', bgNav2:'#4c0519',
    bgList:'#faf6f8', bgPane:'#ffffff',
    text0:'#1d0f14', text1:'#4c0519', text2:'#e11d48', text3:'#fda4af',
    border:'rgba(225,29,72,0.12)', borderLight:'rgba(225,29,72,0.06)',
    borderFocus:'rgba(225,29,72,0.4)', bgHover:'rgba(225,29,72,0.05)',
  },
  {
    id: 'slate-amber', name: 'Slate Amber', group: 'Slate',
    brand:'#d97706', bgShell:'#f7f5f2', bgNav:'#eeeae3', bgNav2:'#451a03',
    bgList:'#faf8f3', bgPane:'#ffffff',
    text0:'#1c1007', text1:'#451a03', text2:'#d97706', text3:'#fcd34d',
    border:'rgba(217,119,6,0.12)', borderLight:'rgba(217,119,6,0.06)',
    borderFocus:'rgba(217,119,6,0.4)', bgHover:'rgba(217,119,6,0.05)',
  },

  // ── Sand series (warm neutrals) ──────────────────────────────────
  {
    id: 'sand-blue', name: 'Sandstone', group: 'Sand',
    brand:'#2563eb', bgShell:'#f8f4ef', bgNav:'#efe9e2', bgNav2:'#1e3a5f',
    bgList:'#faf7f3', bgPane:'#fefcfa',
    text0:'#1a1510', text1:'#3d2f22', text2:'#6b5a48', text3:'#b8a898',
    border:'rgba(100,80,60,0.14)', borderLight:'rgba(100,80,60,0.07)',
    borderFocus:'rgba(37,99,235,0.4)', bgHover:'rgba(0,0,0,0.04)',
  },
  {
    id: 'sand-rust', name: 'Desert Rust', group: 'Sand',
    brand:'#c2410c', bgShell:'#f8f2ec', bgNav:'#efe5d8', bgNav2:'#431407',
    bgList:'#faf5ee', bgPane:'#fefcfa',
    text0:'#1a0f08', text1:'#431407', text2:'#c2410c', text3:'#fb923c',
    border:'rgba(194,65,12,0.12)', borderLight:'rgba(194,65,12,0.06)',
    borderFocus:'rgba(194,65,12,0.4)', bgHover:'rgba(194,65,12,0.05)',
  },
  {
    id: 'sand-olive', name: 'Desert Olive', group: 'Sand',
    brand:'#65a30d', bgShell:'#f5f4ee', bgNav:'#ebead9', bgNav2:'#1a2e05',
    bgList:'#f8f7ee', bgPane:'#fefcf5',
    text0:'#1a2005', text1:'#365314', text2:'#65a30d', text3:'#bef264',
    border:'rgba(101,163,13,0.12)', borderLight:'rgba(101,163,13,0.06)',
    borderFocus:'rgba(101,163,13,0.4)', bgHover:'rgba(101,163,13,0.05)',
  },
  {
    id: 'sand-violet', name: 'Dusk Sand', group: 'Sand',
    brand:'#7c3aed', bgShell:'#f6f3f9', bgNav:'#ece5f5', bgNav2:'#2e1065',
    bgList:'#f8f5fb', bgPane:'#fdfcff',
    text0:'#1a0f2e', text1:'#2e1065', text2:'#7c3aed', text3:'#c4b5fd',
    border:'rgba(124,58,237,0.12)', borderLight:'rgba(124,58,237,0.06)',
    borderFocus:'rgba(124,58,237,0.4)', bgHover:'rgba(124,58,237,0.05)',
  },
  {
    id: 'sand-teal', name: 'Seafoam', group: 'Sand',
    brand:'#0d9488', bgShell:'#f1f7f7', bgNav:'#e2efee', bgNav2:'#134e4a',
    bgList:'#f4f9f9', bgPane:'#fafefe',
    text0:'#052423', text1:'#134e4a', text2:'#0d9488', text3:'#5eead4',
    border:'rgba(13,148,136,0.12)', borderLight:'rgba(13,148,136,0.06)',
    borderFocus:'rgba(13,148,136,0.4)', bgHover:'rgba(13,148,136,0.05)',
  },

  // ── Obsidian series (rich dark) ──────────────────────────────────
  {
    id: 'obsidian', name: 'Obsidian', group: 'Dark', dark: true,
    brand:'#3b82f6', bgShell:'#09090b', bgNav:'#141418', bgNav2:'#0d0d0f',
    bgList:'#111113', bgPane:'#18181b',
    text0:'#f4f4f5', text1:'#d4d4d8', text2:'#a1a1aa', text3:'#71717a',
    border:'rgba(255,255,255,0.08)', borderLight:'rgba(255,255,255,0.04)',
    borderFocus:'rgba(59,130,246,0.5)', bgHover:'rgba(255,255,255,0.06)',
  },
  {
    id: 'midnight', name: 'Midnight', group: 'Dark', dark: true,
    brand:'#818cf8', bgShell:'#0d0f1a', bgNav:'#12162a', bgNav2:'#090b14',
    bgList:'#0f1322', bgPane:'#16192d',
    text0:'#e0e7ff', text1:'#c7d2fe', text2:'#818cf8', text3:'#6366f1',
    border:'rgba(129,140,248,0.12)', borderLight:'rgba(129,140,248,0.06)',
    borderFocus:'rgba(129,140,248,0.5)', bgHover:'rgba(129,140,248,0.08)',
  },
  {
    id: 'onyx', name: 'Onyx', group: 'Dark', dark: true,
    brand:'#a855f7', bgShell:'#0c0b10', bgNav:'#141220', bgNav2:'#08060d',
    bgList:'#110f1a', bgPane:'#1a1728',
    text0:'#ede9fe', text1:'#ddd6fe', text2:'#a855f7', text3:'#7c3aed',
    border:'rgba(168,85,247,0.12)', borderLight:'rgba(168,85,247,0.06)',
    borderFocus:'rgba(168,85,247,0.5)', bgHover:'rgba(168,85,247,0.08)',
  },
  {
    id: 'carbon', name: 'Carbon', group: 'Dark', dark: true,
    brand:'#34d399', bgShell:'#0a0f0d', bgNav:'#121a16', bgNav2:'#060d09',
    bgList:'#0d1612', bgPane:'#161e1a',
    text0:'#d1fae5', text1:'#a7f3d0', text2:'#34d399', text3:'#059669',
    border:'rgba(52,211,153,0.12)', borderLight:'rgba(52,211,153,0.06)',
    borderFocus:'rgba(52,211,153,0.5)', bgHover:'rgba(52,211,153,0.08)',
  },
  {
    id: 'noir', name: 'Noir', group: 'Dark', dark: true,
    brand:'#fbbf24', bgShell:'#0d0c08', bgNav:'#1a180f', bgNav2:'#09080a',
    bgList:'#141208', bgPane:'#1e1c0f',
    text0:'#fef9c3', text1:'#fef08a', text2:'#fbbf24', text3:'#d97706',
    border:'rgba(251,191,36,0.12)', borderLight:'rgba(251,191,36,0.06)',
    borderFocus:'rgba(251,191,36,0.5)', bgHover:'rgba(251,191,36,0.08)',
  },

  // ── Void series (OLED / ultra dark) ─────────────────────────────
  {
    id: 'void', name: 'Void', group: 'OLED', dark: true,
    brand:'#60a5fa', bgShell:'#000000', bgNav:'#050505', bgNav2:'#020202',
    bgList:'#080808', bgPane:'#0d0d0d',
    text0:'#f8fafc', text1:'#e2e8f0', text2:'#94a3b8', text3:'#475569',
    border:'rgba(255,255,255,0.07)', borderLight:'rgba(255,255,255,0.03)',
    borderFocus:'rgba(96,165,250,0.5)', bgHover:'rgba(255,255,255,0.05)',
  },
  {
    id: 'eclipse', name: 'Eclipse', group: 'OLED', dark: true,
    brand:'#c084fc', bgShell:'#000000', bgNav:'#06040a', bgNav2:'#030106',
    bgList:'#080610', bgPane:'#0d0b18',
    text0:'#faf5ff', text1:'#e9d5ff', text2:'#c084fc', text3:'#7c3aed',
    border:'rgba(192,132,252,0.1)', borderLight:'rgba(192,132,252,0.05)',
    borderFocus:'rgba(192,132,252,0.5)', bgHover:'rgba(192,132,252,0.07)',
  },
  {
    id: 'abyss', name: 'Abyss', group: 'OLED', dark: true,
    brand:'#22d3ee', bgShell:'#000000', bgNav:'#020a0d', bgNav2:'#010508',
    bgList:'#030e13', bgPane:'#07141a',
    text0:'#ecfeff', text1:'#cffafe', text2:'#22d3ee', text3:'#0891b2',
    border:'rgba(34,211,238,0.1)', borderLight:'rgba(34,211,238,0.05)',
    borderFocus:'rgba(34,211,238,0.5)', bgHover:'rgba(34,211,238,0.07)',
  },
  {
    id: 'inferno', name: 'Inferno', group: 'OLED', dark: true,
    brand:'#fb7185', bgShell:'#000000', bgNav:'#0d0203', bgNav2:'#070101',
    bgList:'#110305', bgPane:'#180407',
    text0:'#fff1f2', text1:'#ffe4e6', text2:'#fb7185', text3:'#e11d48',
    border:'rgba(251,113,133,0.1)', borderLight:'rgba(251,113,133,0.05)',
    borderFocus:'rgba(251,113,133,0.5)', bgHover:'rgba(251,113,133,0.07)',
  },
  {
    id: 'phantom', name: 'Phantom', group: 'OLED', dark: true,
    brand:'#4ade80', bgShell:'#000000', bgNav:'#020d05', bgNav2:'#010703',
    bgList:'#031209', bgPane:'#071a0e',
    text0:'#f0fdf4', text1:'#dcfce7', text2:'#4ade80', text3:'#16a34a',
    border:'rgba(74,222,128,0.1)', borderLight:'rgba(74,222,128,0.05)',
    borderFocus:'rgba(74,222,128,0.5)', bgHover:'rgba(74,222,128,0.07)',
  },

  // ── Storm series (neutral dark) ──────────────────────────────────
  {
    id: 'storm', name: 'Storm', group: 'Storm', dark: true,
    brand:'#60a5fa', bgShell:'#1a1d23', bgNav:'#20242d', bgNav2:'#131519',
    bgList:'#1c2028', bgPane:'#22263a',
    text0:'#f1f5f9', text1:'#cbd5e1', text2:'#94a3b8', text3:'#64748b',
    border:'rgba(255,255,255,0.08)', borderLight:'rgba(255,255,255,0.04)',
    borderFocus:'rgba(96,165,250,0.5)', bgHover:'rgba(255,255,255,0.06)',
  },
  {
    id: 'fog', name: 'Fog', group: 'Storm', dark: true,
    brand:'#93c5fd', bgShell:'#1e2430', bgNav:'#252d3d', bgNav2:'#151b27',
    bgList:'#202836', bgPane:'#283040',
    text0:'#e2e8f0', text1:'#bfcadb', text2:'#8fa0b4', text3:'#6b7e96',
    border:'rgba(255,255,255,0.08)', borderLight:'rgba(255,255,255,0.04)',
    borderFocus:'rgba(147,197,253,0.5)', bgHover:'rgba(255,255,255,0.06)',
  },
  {
    id: 'ash', name: 'Ash', group: 'Storm', dark: true,
    brand:'#fb923c', bgShell:'#1c1b1a', bgNav:'#252320', bgNav2:'#131210',
    bgList:'#201e1c', bgPane:'#282522',
    text0:'#fafaf9', text1:'#d6d3d1', text2:'#a8a29e', text3:'#78716c',
    border:'rgba(255,255,255,0.08)', borderLight:'rgba(255,255,255,0.04)',
    borderFocus:'rgba(251,146,60,0.5)', bgHover:'rgba(255,255,255,0.06)',
  },
  {
    id: 'flint', name: 'Flint', group: 'Storm', dark: true,
    brand:'#ef4444', bgShell:'#18181b', bgNav:'#27272a', bgNav2:'#101012',
    bgList:'#1f1f22', bgPane:'#2a2a2e',
    text0:'#fafafa', text1:'#e4e4e7', text2:'#a1a1aa', text3:'#71717a',
    border:'rgba(255,255,255,0.08)', borderLight:'rgba(255,255,255,0.04)',
    borderFocus:'rgba(239,68,68,0.5)', bgHover:'rgba(255,255,255,0.06)',
  },
  {
    id: 'pewter', name: 'Pewter', group: 'Storm', dark: true,
    brand:'#84cc16', bgShell:'#1a1c19', bgNav:'#222421', bgNav2:'#111310',
    bgList:'#1d201b', bgPane:'#252822',
    text0:'#f7fee7', text1:'#d9f99d', text2:'#84cc16', text3:'#4d7c0f',
    border:'rgba(132,204,22,0.12)', borderLight:'rgba(132,204,22,0.06)',
    borderFocus:'rgba(132,204,22,0.5)', bgHover:'rgba(132,204,22,0.07)',
  },

  // ── High Contrast ────────────────────────────────────────────────
  {
    id: 'hc-light', name: 'High Contrast', group: 'Accessibility',
    brand:'#000000', bgShell:'#ffffff', bgNav:'#f0f0f0', bgNav2:'#1a1a1a',
    bgList:'#f8f8f8', bgPane:'#ffffff',
    text0:'#000000', text1:'#111111', text2:'#333333', text3:'#555555',
    border:'rgba(0,0,0,0.3)', borderLight:'rgba(0,0,0,0.15)',
    borderFocus:'rgba(0,0,0,0.8)', bgHover:'rgba(0,0,0,0.08)',
  },
  {
    id: 'hc-dark', name: 'High Contrast Dark', group: 'Accessibility', dark: true,
    brand:'#ffffff', bgShell:'#000000', bgNav:'#0a0a0a', bgNav2:'#050505',
    bgList:'#080808', bgPane:'#111111',
    text0:'#ffffff', text1:'#eeeeee', text2:'#cccccc', text3:'#999999',
    border:'rgba(255,255,255,0.3)', borderLight:'rgba(255,255,255,0.15)',
    borderFocus:'rgba(255,255,255,0.8)', bgHover:'rgba(255,255,255,0.1)',
  },
  {
    id: 'terminal', name: 'Terminal', group: 'Accessibility', dark: true,
    brand:'#00ff41', bgShell:'#0a0f0a', bgNav:'#0d130d', bgNav2:'#060a06',
    bgList:'#0f150f', bgPane:'#141a14',
    text0:'#00ff41', text1:'#00cc33', text2:'#009926', text3:'#006617',
    border:'rgba(0,255,65,0.2)', borderLight:'rgba(0,255,65,0.1)',
    borderFocus:'rgba(0,255,65,0.6)', bgHover:'rgba(0,255,65,0.08)',
  },
  {
    id: 'matrix', name: 'Matrix', group: 'Accessibility', dark: true,
    brand:'#39ff14', bgShell:'#001200', bgNav:'#001800', bgNav2:'#000d00',
    bgList:'#001500', bgPane:'#001c00',
    text0:'#39ff14', text1:'#2dd80f', text2:'#22aa0b', text3:'#167007',
    border:'rgba(57,255,20,0.18)', borderLight:'rgba(57,255,20,0.09)',
    borderFocus:'rgba(57,255,20,0.6)', bgHover:'rgba(57,255,20,0.08)',
  },
  {
    id: 'blueprint', name: 'Blueprint', group: 'Accessibility', dark: true,
    brand:'#ffffff', bgShell:'#003380', bgNav:'#004299', bgNav2:'#001a4d',
    bgList:'#002b6b', bgPane:'#003a8f',
    text0:'#ffffff', text1:'#dbeafe', text2:'#93c5fd', text3:'#60a5fa',
    border:'rgba(255,255,255,0.2)', borderLight:'rgba(255,255,255,0.1)',
    borderFocus:'rgba(255,255,255,0.6)', bgHover:'rgba(255,255,255,0.1)',
  },

  // ── Neon series ──────────────────────────────────────────────────
  {
    id: 'neon-blue', name: 'Neon Blue', group: 'Neon', dark: true,
    brand:'#00b4ff', bgShell:'#050810', bgNav:'#080d1a', bgNav2:'#020510',
    bgList:'#060a14', bgPane:'#0a0f1e',
    text0:'#e0f4ff', text1:'#b0e0ff', text2:'#00b4ff', text3:'#0074aa',
    border:'rgba(0,180,255,0.15)', borderLight:'rgba(0,180,255,0.07)',
    borderFocus:'rgba(0,180,255,0.6)', bgHover:'rgba(0,180,255,0.08)',
  },
  {
    id: 'neon-pink', name: 'Neon Pink', group: 'Neon', dark: true,
    brand:'#ff0080', bgShell:'#100510', bgNav:'#180a18', bgNav2:'#0d030d',
    bgList:'#130710', bgPane:'#1a0a1a',
    text0:'#fce7f9', text1:'#f9a8e8', text2:'#ff0080', text3:'#cc0066',
    border:'rgba(255,0,128,0.15)', borderLight:'rgba(255,0,128,0.07)',
    borderFocus:'rgba(255,0,128,0.6)', bgHover:'rgba(255,0,128,0.08)',
  },
  {
    id: 'neon-green', name: 'Neon Lime', group: 'Neon', dark: true,
    brand:'#aaff00', bgShell:'#080f05', bgNav:'#0d1809', bgNav2:'#050a02',
    bgList:'#0b1407', bgPane:'#101e0b',
    text0:'#eeffc7', text1:'#ccff55', text2:'#aaff00', text3:'#77bb00',
    border:'rgba(170,255,0,0.15)', borderLight:'rgba(170,255,0,0.07)',
    borderFocus:'rgba(170,255,0,0.6)', bgHover:'rgba(170,255,0,0.08)',
  },
  {
    id: 'neon-purple', name: 'Neon Purple', group: 'Neon', dark: true,
    brand:'#bf00ff', bgShell:'#0b0510', bgNav:'#120a1a', bgNav2:'#07030d',
    bgList:'#0f0814', bgPane:'#170d1e',
    text0:'#f5e0ff', text1:'#dea8ff', text2:'#bf00ff', text3:'#8800bb',
    border:'rgba(191,0,255,0.15)', borderLight:'rgba(191,0,255,0.07)',
    borderFocus:'rgba(191,0,255,0.6)', bgHover:'rgba(191,0,255,0.08)',
  },
  {
    id: 'neon-orange', name: 'Neon Orange', group: 'Neon', dark: true,
    brand:'#ff6600', bgShell:'#100800', bgNav:'#1a0e00', bgNav2:'#0d0500',
    bgList:'#140b00', bgPane:'#1e1000',
    text0:'#fff0e0', text1:'#ffc080', text2:'#ff6600', text3:'#bb4400',
    border:'rgba(255,102,0,0.15)', borderLight:'rgba(255,102,0,0.07)',
    borderFocus:'rgba(255,102,0,0.6)', bgHover:'rgba(255,102,0,0.08)',
  },

  // ── Pastel series ────────────────────────────────────────────────
  {
    id: 'cotton', name: 'Cotton', group: 'Pastel',
    brand:'#3b82f6', bgShell:'#eff6ff', bgNav:'#dbeafe', bgNav2:'#1d4ed8',
    bgList:'#f0f7ff', bgPane:'#f8faff',
    text0:'#1e3a5f', text1:'#2d5a9e', text2:'#3b82f6', text3:'#93c5fd',
    border:'rgba(59,130,246,0.14)', borderLight:'rgba(59,130,246,0.07)',
    borderFocus:'rgba(59,130,246,0.4)', bgHover:'rgba(59,130,246,0.06)',
  },
  {
    id: 'blossom', name: 'Blossom', group: 'Pastel',
    brand:'#db2777', bgShell:'#fdf2f8', bgNav:'#fce7f3', bgNav2:'#9d174d',
    bgList:'#fdf4fa', bgPane:'#fefcfd',
    text0:'#500724', text1:'#831843', text2:'#db2777', text3:'#f9a8d4',
    border:'rgba(219,39,119,0.12)', borderLight:'rgba(219,39,119,0.06)',
    borderFocus:'rgba(219,39,119,0.4)', bgHover:'rgba(219,39,119,0.06)',
  },
  {
    id: 'pistachio', name: 'Pistachio', group: 'Pastel',
    brand:'#16a34a', bgShell:'#f0fdf4', bgNav:'#dcfce7', bgNav2:'#14532d',
    bgList:'#f3fdf6', bgPane:'#f8fefb',
    text0:'#052e16', text1:'#14532d', text2:'#16a34a', text3:'#86efac',
    border:'rgba(22,163,74,0.12)', borderLight:'rgba(22,163,74,0.06)',
    borderFocus:'rgba(22,163,74,0.4)', bgHover:'rgba(22,163,74,0.06)',
  },
  {
    id: 'lavender', name: 'Lavender', group: 'Pastel',
    brand:'#7c3aed', bgShell:'#f5f3ff', bgNav:'#ede9fe', bgNav2:'#4c1d95',
    bgList:'#f7f5ff', bgPane:'#fdfcff',
    text0:'#2e1065', text1:'#4c1d95', text2:'#7c3aed', text3:'#c4b5fd',
    border:'rgba(124,58,237,0.12)', borderLight:'rgba(124,58,237,0.06)',
    borderFocus:'rgba(124,58,237,0.4)', bgHover:'rgba(124,58,237,0.06)',
  },
  {
    id: 'peach', name: 'Peach', group: 'Pastel',
    brand:'#ea580c', bgShell:'#fff7ed', bgNav:'#ffedd5', bgNav2:'#7c2d12',
    bgList:'#fff8ef', bgPane:'#fffcf8',
    text0:'#431407', text1:'#7c2d12', text2:'#ea580c', text3:'#fdba74',
    border:'rgba(234,88,12,0.12)', borderLight:'rgba(234,88,12,0.06)',
    borderFocus:'rgba(234,88,12,0.4)', bgHover:'rgba(234,88,12,0.06)',
  },

  // ── Professional Dark ────────────────────────────────────────────
  {
    id: 'executive', name: 'Executive', group: 'Pro', dark: true,
    brand:'#60a5fa', bgShell:'#16202c', bgNav:'#1e2b3a', bgNav2:'#0d1620',
    bgList:'#192435', bgPane:'#1f2e40',
    text0:'#e2ecf8', text1:'#b8cce4', text2:'#7ba3c8', text3:'#4e7a9e',
    border:'rgba(96,165,250,0.1)', borderLight:'rgba(96,165,250,0.05)',
    borderFocus:'rgba(96,165,250,0.5)', bgHover:'rgba(96,165,250,0.07)',
  },
  {
    id: 'navy-suit', name: 'Navy Suit', group: 'Pro', dark: true,
    brand:'#f59e0b', bgShell:'#0e1320', bgNav:'#131b2e', bgNav2:'#080c16',
    bgList:'#101726', bgPane:'#172040',
    text0:'#fef9ef', text1:'#fde68a', text2:'#f59e0b', text3:'#92400e',
    border:'rgba(245,158,11,0.1)', borderLight:'rgba(245,158,11,0.05)',
    borderFocus:'rgba(245,158,11,0.5)', bgHover:'rgba(245,158,11,0.07)',
  },
  {
    id: 'titanium', name: 'Titanium', group: 'Pro', dark: true,
    brand:'#94a3b8', bgShell:'#161820', bgNav:'#1e2130', bgNav2:'#0e1018',
    bgList:'#181c28', bgPane:'#1e2332',
    text0:'#f1f5f9', text1:'#cbd5e1', text2:'#94a3b8', text3:'#64748b',
    border:'rgba(148,163,184,0.1)', borderLight:'rgba(148,163,184,0.05)',
    borderFocus:'rgba(148,163,184,0.5)', bgHover:'rgba(255,255,255,0.05)',
  },
  {
    id: 'espresso', name: 'Espresso', group: 'Pro', dark: true,
    brand:'#d97706', bgShell:'#1a1208', bgNav:'#231a0e', bgNav2:'#0f0904',
    bgList:'#1e1509', bgPane:'#281e0f',
    text0:'#fef3c7', text1:'#fde68a', text2:'#d97706', text3:'#92400e',
    border:'rgba(217,119,6,0.1)', borderLight:'rgba(217,119,6,0.05)',
    borderFocus:'rgba(217,119,6,0.5)', bgHover:'rgba(217,119,6,0.07)',
  },
  {
    id: 'midnight-blue', name: 'Midnight Blue', group: 'Pro', dark: true,
    brand:'#7dd3fc', bgShell:'#030d1f', bgNav:'#06152e', bgNav2:'#020a18',
    bgList:'#050f25', bgPane:'#08172e',
    text0:'#e0f2fe', text1:'#bae6fd', text2:'#7dd3fc', text3:'#0ea5e9',
    border:'rgba(125,211,252,0.1)', borderLight:'rgba(125,211,252,0.05)',
    borderFocus:'rgba(125,211,252,0.5)', bgHover:'rgba(125,211,252,0.07)',
  },

  // ── Bold / Signature ─────────────────────────────────────────────
  {
    id: 'aurora', name: 'Aurora', group: 'Signature', dark: true,
    brand:'#2dd4bf', bgShell:'#0d1a18', bgNav:'#122422', bgNav2:'#08120f',
    bgList:'#102220', bgPane:'#162d2a',
    text0:'#ccfbf1', text1:'#99f6e4', text2:'#2dd4bf', text3:'#0f766e',
    border:'rgba(45,212,191,0.12)', borderLight:'rgba(45,212,191,0.06)',
    borderFocus:'rgba(45,212,191,0.5)', bgHover:'rgba(45,212,191,0.08)',
  },
  {
    id: 'cosmos', name: 'Cosmos', group: 'Signature', dark: true,
    brand:'#e879f9', bgShell:'#0e0614', bgNav:'#180a24', bgNav2:'#09030f',
    bgList:'#120819', bgPane:'#1a0f28',
    text0:'#fdf4ff', text1:'#f0abfc', text2:'#e879f9', text3:'#a21caf',
    border:'rgba(232,121,249,0.12)', borderLight:'rgba(232,121,249,0.06)',
    borderFocus:'rgba(232,121,249,0.5)', bgHover:'rgba(232,121,249,0.08)',
  },
  {
    id: 'copper', name: 'Copper', group: 'Signature',
    brand:'#b45309', bgShell:'#faf5f0', bgNav:'#f0e8dd', bgNav2:'#292524',
    bgList:'#faf7f3', bgPane:'#fefefe',
    text0:'#1c1209', text1:'#44280e', text2:'#b45309', text3:'#d97706',
    border:'rgba(180,83,9,0.14)', borderLight:'rgba(180,83,9,0.07)',
    borderFocus:'rgba(180,83,9,0.4)', bgHover:'rgba(180,83,9,0.06)',
  },
  {
    id: 'nordic', name: 'Nordic', group: 'Signature', dark: true,
    brand:'#88c0d0', bgShell:'#2e3440', bgNav:'#3b4252', bgNav2:'#242932',
    bgList:'#353c4a', bgPane:'#3b4252',
    text0:'#eceff4', text1:'#e5e9f0', text2:'#88c0d0', text3:'#4c566a',
    border:'rgba(136,192,208,0.15)', borderLight:'rgba(136,192,208,0.07)',
    borderFocus:'rgba(136,192,208,0.5)', bgHover:'rgba(136,192,208,0.08)',
  },
  {
    id: 'rosewood', name: 'Rosewood', group: 'Signature',
    brand:'#9f1239', bgShell:'#fdf4f5', bgNav:'#fde8ea', bgNav2:'#4c0519',
    bgList:'#fef6f7', bgPane:'#ffffff',
    text0:'#1f0509', text1:'#4c0519', text2:'#9f1239', text3:'#fda4af',
    border:'rgba(159,18,57,0.12)', borderLight:'rgba(159,18,57,0.06)',
    borderFocus:'rgba(159,18,57,0.4)', bgHover:'rgba(159,18,57,0.05)',
  },
];

export const THEME_GROUPS = [...new Set(THEMES.map(t => t.group))];

export function applyTheme(themeId) {
  const theme = THEMES.find(t => t.id === themeId) || THEMES[0];
  const root = document.documentElement;
  root.style.setProperty('--brand', theme.brand);
  root.style.setProperty('--bg-shell', theme.bgShell);
  root.style.setProperty('--bg-nav', theme.bgNav);
  root.style.setProperty('--bg-nav-2', theme.bgNav2);
  root.style.setProperty('--bg-list', theme.bgList);
  root.style.setProperty('--bg-pane', theme.bgPane);
  root.style.setProperty('--text-0', theme.text0);
  root.style.setProperty('--text-1', theme.text1);
  root.style.setProperty('--text-2', theme.text2);
  root.style.setProperty('--text-3', theme.text3);
  root.style.setProperty('--border', theme.border);
  root.style.setProperty('--border-light', theme.borderLight);
  root.style.setProperty('--border-focus', theme.borderFocus);
  root.style.setProperty('--bg-hover', theme.bgHover);
  if (theme.dark) {
    root.setAttribute('data-theme', 'dark');
  } else {
    root.removeAttribute('data-theme');
    root.setAttribute('data-theme', 'light');
  }
  try { localStorage.setItem('fdm_theme', themeId); } catch {}
  return theme;
}

export function loadSavedTheme() {
  try { return localStorage.getItem('fdm_theme') || 'slate-blue'; } catch { return 'slate-blue'; }
}
