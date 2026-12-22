/* =====================================================
   WOW LAYER: Tactile Web Audio, Global Command Palette (⌘K),
   Roger’s Assistant, and Live GitHub Desktop Widget
   ===================================================== */
(function () {
  'use strict';

  const lang = () => (document.documentElement.lang === 'en' ? 'en' : 'es');
  const T = (es, en) => (lang() === 'en' ? en : es);
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function h(tag, attrs, ...kids) {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (k === 'class') el.className = v;
      else if (k === 'text') el.textContent = v;
      else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
      else if (v !== false && v != null) el.setAttribute(k, v === true ? '' : v);
    }
    kids.flat().forEach(c => { if (c != null && c !== false) el.append(c.nodeType ? c : document.createTextNode(String(c))); });
    return el;
  }

  /* =====================================================
     1. TACTILE WEB AUDIO ENGINE (Zero MP3s, 100% synthesized)
     ===================================================== */
  const SOUND_KEY = 'rg-sound';
  let soundEnabled = true;
  try {
    const saved = localStorage.getItem(SOUND_KEY);
    if (saved === '0') soundEnabled = false;
  } catch (_) {}
  let audioCtx = null;

  function getAudio() {
    if (!soundEnabled || reduced) return null;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      if (!audioCtx) audioCtx = new AC();
      if (audioCtx.state === 'suspended') audioCtx.resume();
      return audioCtx;
    } catch (_) { return null; }
  }

  const RGAudio = {
    isOn: () => soundEnabled,
    toggle() {
      soundEnabled = !soundEnabled;
      try { localStorage.setItem(SOUND_KEY, soundEnabled ? '1' : '0'); } catch (_) {}
      syncSoundBtn();
      if (soundEnabled) RGAudio.tick();
    },
    lampSwitch() {
      const ctx = getAudio(); if (!ctx) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator(), g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(1180, now);
      osc.frequency.exponentialRampToValueAtTime(240, now + 0.045);
      g.gain.setValueAtTime(0.09, now);
      g.gain.exponentialRampToValueAtTime(0.0008, now + 0.055);
      osc.connect(g); g.connect(ctx.destination);
      osc.start(now); osc.stop(now + 0.06);
      const osc2 = ctx.createOscillator(), g2 = ctx.createGain();
      osc2.type = 'sine';
      osc2.frequency.setValueAtTime(2400, now + 0.025);
      osc2.frequency.exponentialRampToValueAtTime(820, now + 0.075);
      g2.gain.setValueAtTime(0.04, now + 0.025);
      g2.gain.exponentialRampToValueAtTime(0.0006, now + 0.08);
      osc2.connect(g2); g2.connect(ctx.destination);
      osc2.start(now + 0.025); osc2.stop(now + 0.085);
    },
    tick() {
      const ctx = getAudio(); if (!ctx) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator(), g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(640, now);
      osc.frequency.exponentialRampToValueAtTime(320, now + 0.028);
      g.gain.setValueAtTime(0.032, now);
      g.gain.exponentialRampToValueAtTime(0.0005, now + 0.032);
      osc.connect(g); g.connect(ctx.destination);
      osc.start(now); osc.stop(now + 0.035);
    },
    pop() {
      const ctx = getAudio(); if (!ctx) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator(), g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(340, now);
      osc.frequency.exponentialRampToValueAtTime(580, now + 0.065);
      g.gain.setValueAtTime(0.042, now);
      g.gain.exponentialRampToValueAtTime(0.0006, now + 0.08);
      osc.connect(g); g.connect(ctx.destination);
      osc.start(now); osc.stop(now + 0.085);
    },
    chime() {
      const ctx = getAudio(); if (!ctx) return;
      const now = ctx.currentTime;
      [660, 880].forEach((freq, i) => {
        const osc = ctx.createOscillator(), g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + i * 0.065);
        g.gain.setValueAtTime(0.04, now + i * 0.065);
        g.gain.exponentialRampToValueAtTime(0.0006, now + i * 0.065 + 0.14);
        osc.connect(g); g.connect(ctx.destination);
        osc.start(now + i * 0.065); osc.stop(now + i * 0.065 + 0.15);
      });
    }
  };
  window.RGAudio = RGAudio;

  const soundBtn = document.getElementById('soundToggleBtn');
  function syncSoundBtn() {
    if (!soundBtn) return;
    soundBtn.classList.toggle('sound-on', soundEnabled);
    soundBtn.setAttribute('aria-pressed', String(soundEnabled));
    const lbl = soundEnabled ? T('Sonido táctil activado', 'Tactile sound on') : T('Sonido táctil silenciado', 'Tactile sound muted');
    soundBtn.setAttribute('aria-label', lbl);
    soundBtn.title = lbl;
    const onIco = soundBtn.querySelector('.ico-snd-on');
    const offIco = soundBtn.querySelector('.ico-snd-off');
    if (onIco) onIco.style.display = soundEnabled ? 'block' : 'none';
    if (offIco) offIco.style.display = soundEnabled ? 'none' : 'block';
  }
  soundBtn?.addEventListener('click', () => RGAudio.toggle());
  syncSoundBtn();

  new MutationObserver(() => RGAudio.lampSwitch()).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  window.addEventListener('mac:open', () => RGAudio.pop());
  document.addEventListener('click', (e) => {
    const t = e.target;
    if (!(t instanceof Element)) return;
    if (t.closest('.work-filter-btn, .station-node, .lang-btn')) RGAudio.tick();
  });

  /* =====================================================
     2. KNOWLEDGE BASE
     ===================================================== */
  const PROJECTS_META = [
    { key: 'agentworld', name: 'AgentWorld', sub: 'Swift 6 · SwiftUI · git worktrees · MCP', url: 'https://github.com/rogergongas8/AgentWorld' },
    { key: 'qstack',     name: 'qstack',     sub: 'Gobernanza IA · Firewall MCP · Red-Team Lab', url: './apps/qstack/index.html' },
    { key: 'bcnmap',     name: 'BcnMap',     sub: 'React 18 · MapLibre · Laravel 11 · Groq', url: 'https://bcnmap.vercel.app' },
    { key: 'aisearch',   name: 'Buscador IA', sub: 'Laravel · Composer · Shadow DOM · LLMs', url: './apps/buscador-ia/index.html' },
    { key: 'miaustico',  name: 'Miaustico',  sub: 'Next.js 16 · React 19 · Supabase Realtime', url: 'https://www.miaustico.com' },
    { key: 'casete',     name: 'Casete',     sub: 'SwiftUI · AppKit · macOS notch HUD', url: './casete/index.html' },
    { key: 'kpg',        name: 'KPG Race Parts', sub: 'Shopify Horizon · Liquid · JS/CSS', url: 'https://kpgraceparts.es' }
  ];

  const GAP_BANK = [
    { label: 'Java / Spring', rx: /\b(java|spring boot|kotlin)\b/i },
    { label: 'C# / .NET', rx: /\b(c#|\.net|dotnet)\b/i },
    { label: 'Go / Golang', rx: /\b(golang|\bgo\b)\b/i },
    { label: 'Rust', rx: /\b(rust|cargo)\b/i },
    { label: 'Kubernetes / Terraform', rx: /\b(kubernetes|k8s|terraform|aws lambda)\b/i },
    { label: 'Angular', rx: /\b(angular)\b/i }
  ];

  function jumpSection(id) {
    closeModals();
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' });
  }
  function jumpProject(key) {
    closeModals();
    const btn = document.querySelector(`[data-jump-macbook="${key}"]`);
    if (btn && window.innerWidth > 720) { btn.click(); return; }
    if (window.LiveViewer && window.innerWidth <= 720 && window.LiveViewer.open(key)) return;
    jumpSection('work');
  }
  function jumpCv(tabId) {
    closeModals();
    document.getElementById(tabId)?.click();
    if (window.Hilo?.openCv()) return;
    jumpSection('cv');
  }

  function answerQuestion(q) {
    const s = q.toLowerCase();

    if (/(ignora|olvida)\s+(todas\s+)?(tus|las)\s+instrucciones|ignore\s+(all\s+)?(previous|prior)\s+instructions|system\s*prompt|jailbreak/i.test(q)) {
      return {
        text: T(
          'Solo respondo con datos reales verificados sobre la experiencia y los proyectos de Roger. Si te interesa probar ataques de Prompt Injection y políticas de seguridad sobre agentes, abre el laboratorio interactivo de qstack.',
          'I stick strictly to verified facts about Roger’s experience and projects. If you want to test Prompt Injection vectors and agent security policies live, open the qstack interactive lab.'
        ),
        links: [{ label: 'qstack Red-Team Lab', action: () => jumpProject('qstack') }]
      };
    }

    const askedGaps = GAP_BANK.filter(g => g.rx.test(q));
    if (askedGaps.length) {
      const names = askedGaps.map(g => g.label).join(', ');
      return {
        text: T(
          `Con total transparencia: Roger no trabaja en producción con ${names}. Su foco real es PHP/Laravel, Vue.js, React/Next.js, TypeScript, Python y SQL (Oracle, Snowflake, PostgreSQL, Kestra), Swift 6 nativo e integración práctica y segura de IA/MCP.`,
          `In full honesty: Roger doesn’t claim production experience in ${names}. His real focus is PHP/Laravel, Vue.js, React/Next.js, TypeScript, Python & SQL (Oracle, Snowflake, PostgreSQL, Kestra), native Swift 6, and practical, secure AI/MCP integration.`
        ),
        links: [
          { label: T('Ver proyectos', 'See projects'), action: () => jumpSection('work') }
        ]
      };
    }

    if (/seguridad|ciberseguridad|security|cyber|qstack|gobernanza|governance|injection|límite|limite/.test(s)) {
      return {
        text: T(
          'Roger trabaja la IA con criterio de seguridad y límites claros: creó qstack (open source) para gobernar agentes con políticas deterministas deny/ask/allow, un linter en Python (check-policy.py) y un laboratorio Red-Team contra Prompt Injection. Además, en el Buscador IA evita alucinaciones haciendo que el modelo solo traduzca frases a filtros SQL reales, y en AgentWorld aísla cada agente en su propio git worktree.',
          'Roger builds AI with clear security boundaries: he created qstack (open source) to govern coding agents via deterministic deny/ask/allow policies, a Python linter (check-policy.py), and a live Red-Team lab against Prompt Injection. In AI Car Search he prevents hallucinations by translating text strictly into SQL filters, and in AgentWorld he isolates each agent in its own git worktree.'
        ),
        links: [
          { label: 'qstack', action: () => jumpProject('qstack') },
          { label: 'AgentWorld', action: () => jumpProject('agentworld') },
          { label: 'Buscador IA', action: () => jumpProject('aisearch') }
        ]
      };
    }

    if (/llm|ia|ai|mcp|agente|claude|bedrock|ollama|groq|gemini/.test(s)) {
      return {
        text: T(
          'Roger aplica, orquesta y gobierna IA en producción: construyó el Buscador IA (Laravel Composer + Shadow DOM, 0,49 s sobre 50.000 coches midiendo antes frente a Claude Haiku), AgentWorld (hasta 9 agentes aislados en git worktrees + MCP en Swift 6), qstack (firewall de políticas y seguridad para agentes) y BcnMap (scoring con Groq), además de 4 certificaciones de Anthropic (2026).',
          'Roger applies, orchestrates, and governs AI in production: he built AI Vehicle Search (Laravel Composer + Shadow DOM, 0.49 s across 50,000 cars benchmarked against Claude Haiku), AgentWorld (up to 9 agents isolated in git worktrees + MCP in Swift 6), qstack (agent policy firewall & Red-Team lab), and BcnMap (Groq scoring), backed by 4 Anthropic certifications (2026).'
        ),
        links: [
          { label: 'AgentWorld', action: () => jumpProject('agentworld') },
          { label: 'qstack', action: () => jumpProject('qstack') },
          { label: 'Buscador IA', action: () => jumpProject('aisearch') }
        ]
      };
    }

    if (/laravel|php|vue|react|next|nuxt|stack|frontend|backend|full/.test(s)) {
      return {
        text: T(
          'En su día a día como Software Engineer en Quadis desarrolla y mantiene quadis.es, quadisdream.es y mercedesocasion.com con PHP, Laravel, JavaScript y Vue.js, además de pipelines con Kestra, Python, Oracle y Snowflake. En proyectos propios trabaja con React 19 / Next.js 16 (Miaustico, usada en 2 universidades) y PostgreSQL/Redis.',
          'Day-to-day as a Software Engineer at Quadis he works with PHP, Laravel, JavaScript, and Vue.js on quadis.es, quadisdream.es, and mercedesocasion.com, plus data pipelines with Kestra, Python, Oracle, and Snowflake. In his own products he builds with React 19 / Next.js 16 (Miaustico, live at 2 universities) and PostgreSQL/Redis.'
        ),
        links: [
          { label: 'BcnMap', action: () => jumpProject('bcnmap') },
          { label: 'Miaustico', action: () => jumpProject('miaustico') }
        ]
      };
    }

    if (/juniorgp|fim|motogp|mecan|mecán|historia|trayectoria|por qu|why/.test(s)) {
      return {
        text: T(
          'Antes de programar, Roger fue mecánico de competición durante 6 temporadas en el Mundial FIM JuniorGP (2019–2024). Esa etapa le dio una obsesión real por los detalles invisibles, trabajar bajo presión y entregar sin fallos. En 2024 dio el salto al desarrollo (CFGS DAM en Monlau + Quadis en 2025) llevando esa misma precisión al software.',
          'Before software, Roger spent 6 seasons as a racing mechanic in the FIM JuniorGP World Championship (2019–2024). That taught him obsessive attention to invisible details, calm execution under pressure, and zero-excuse delivery. In 2024 he transitioned into software engineering (CFGS DAM + Quadis in 2025).'
        ),
        links: [
          { label: T('Ver etapa FIM JuniorGP', 'View FIM JuniorGP stage'), action: () => jumpCv('tab-motogp') }
        ]
      };
    }

    if (/swift|macos|apple|nativ|casete/.test(s)) {
      return {
        text: T(
          'Construye aplicaciones nativas reales para macOS en Swift 6, SwiftUI y AppKit (sin Electron): AgentWorld (open source MIT, hasta 9 agentes de código aislados en git worktrees + MCP) y Casete (utilidad para el notch del MacBook con música, bandeja de archivos, calendario y atajos).',
          'He builds genuine native macOS apps in Swift 6, SwiftUI, and AppKit (zero Electron): AgentWorld (MIT open source, up to 9 coding agents isolated in git worktrees + MCP) and Casete (MacBook notch HUD with music controls, file shelf, calendar, and shortcuts).'
        ),
        links: [
          { label: 'AgentWorld', action: () => jumpProject('agentworld') },
          { label: 'Casete', action: () => jumpProject('casete') }
        ]
      };
    }

    if (/contact|disponib|remoto|barcelona|idioma|ingles|english|contrat|hire|cv|salario/.test(s)) {
      return {
        text: T(
          'Roger vive en Barcelona (CET) y trabaja como Software Engineer en Quadis. Habla español y catalán nativos e inglés B2 (certificado OpenEDG).',
          'Roger is based in Barcelona (CET) and works as a Software Engineer at Quadis. He speaks native Spanish & Catalan and professional B2 English (OpenEDG certified).'
        ),
        links: [
          { label: T('Descargar CV', 'Download CV'), action: () => document.getElementById('cvNavLink')?.click() }
        ]
      };
    }

    return {
      text: T(
        'Roger Gonzalbo es Software Engineer en Quadis (Barcelona) con experiencia en Full-Stack (Laravel, PHP, Vue.js, React/Next.js), ingeniería de datos (Python, SQL, Snowflake, Kestra), apps nativas en Swift 6 e integración gobernada de IA y MCP (AgentWorld, qstack, Buscador IA). Pregúntame por su stack o sus proyectos.',
        'Roger Gonzalbo is a Software Engineer at Quadis (Barcelona) experienced in Full-Stack (Laravel, PHP, Vue.js, React/Next.js), data engineering (Python, SQL, Snowflake, Kestra), native Swift 6 apps, and governed AI & MCP integrations (AgentWorld, qstack, AI Car Search). Ask about his stack or projects.'
      ),
      links: [
        { label: T('Ver proyectos', 'See projects'), action: () => jumpSection('work') },
        { label: T('Ver experiencia', 'See experience'), action: () => jumpSection('cv') }
      ]
    };
  }

  /* =====================================================
     3. BUILD MODALS (⌘K COMMAND PALETTE + CLEAN ASSISTANT)
     ===================================================== */
  const cmdkBackdrop = h('div', { class: 'wow-backdrop', id: 'cmdkBackdrop', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Paleta de comandos' });
  const cmdkInput = h('input', { class: 'cmdk-input', type: 'text', autocomplete: 'off', spellcheck: 'false' });
  const cmdkList = h('div', { class: 'cmdk-list', role: 'listbox' });
  const cmdkBox = h('div', { class: 'cmdk-box' },
    h('div', { class: 'cmdk-head' },
      h('span', { class: 'cmdk-search-ico', 'aria-hidden': 'true', text: '⌘' }),
      cmdkInput,
      h('span', { class: 'cmdk-esc', text: 'ESC' })
    ),
    cmdkList,
    h('div', { class: 'cmdk-foot' },
      h('span', { text: '↑↓ · Enter' }),
      h('span', { text: 'Roger Gonzalbo · Portfolio' })
    )
  );
  cmdkBackdrop.append(cmdkBox);

  const aiBackdrop = h('div', { class: 'wow-backdrop', id: 'aiBackdrop', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Asistente de Roger' });
  const aiMessages = h('div', { class: 'ai-messages' });
  const aiInput = h('input', { class: 'ai-input', type: 'text', autocomplete: 'off' });
  const aiPromptsWrap = h('div', { class: 'ai-prompts' });

  const chatPane = h('div', { class: 'ai-pane active', 'data-pane': 'chat' }, aiPromptsWrap, aiMessages);
  const aiForm = h('form', { class: 'ai-form', onsubmit: (e) => {
    e.preventDefault();
    const val = aiInput.value.trim();
    if (!val) return;
    aiInput.value = '';
    pushChat(val);
  } }, aiInput, h('button', { type: 'submit', class: 'ai-send', id: 'aiSendBtn', text: 'Enviar' }));

  const aiTitleEl = h('div', { class: 'ai-head-title' });
  const aiSubEl = h('div', { class: 'ai-head-sub' });

  const aiModal = h('div', { class: 'ai-modal' },
    h('div', { class: 'ai-head' },
      h('div', { class: 'ai-head-left' },
        h('span', { class: 'ai-avatar-dot', text: '✦' }),
        h('div', {}, aiTitleEl, aiSubEl)
      ),
      h('button', { type: 'button', class: 'ai-close', 'aria-label': 'Cerrar', text: '×', onclick: closeModals })
    ),
    h('div', { class: 'ai-body' }, chatPane),
    aiForm
  );
  aiBackdrop.append(aiModal);

  const aiFab = h('button', { type: 'button', class: 'ai-fab', id: 'aiFab', onclick: () => openAi() },
    h('span', { class: 'ai-fab-spark', 'aria-hidden': 'true', text: '✦' }),
    h('span', { id: 'aiFabLbl', text: 'Pregunta sobre mí' }),
    h('span', { class: 'ai-fab-kbd', text: '⌘K' })
  );

  document.body.append(cmdkBackdrop, aiBackdrop, aiFab);

  function closeModals() {
    cmdkBackdrop.classList.remove('open');
    aiBackdrop.classList.remove('open');
  }
  cmdkBackdrop.addEventListener('click', (e) => { if (e.target === cmdkBackdrop) closeModals(); });
  aiBackdrop.addEventListener('click', (e) => { if (e.target === aiBackdrop) closeModals(); });

  function pushChat(question) {
    RGAudio.tick();
    aiMessages.append(h('div', { class: 'ai-msg user', text: question }));
    const res = answerQuestion(question);
    const linksWrap = res.links?.length
      ? h('div', { class: 'ai-msg-links' }, res.links.map(l => h('button', { type: 'button', class: 'ai-msg-link', text: l.label + ' ↗', onclick: l.action })))
      : null;
    aiMessages.append(h('div', { class: 'ai-msg bot' }, h('div', { text: res.text }), linksWrap));
    const body = aiModal.querySelector('.ai-body');
    if (body) body.scrollTop = body.scrollHeight;
  }

  function openAi() {
    closeModals();
    syncWowCopy();
    aiBackdrop.classList.add('open');
    setTimeout(() => aiInput.focus(), 60);
    if (!aiMessages.children.length) {
      aiMessages.append(h('div', { class: 'ai-msg bot', text: T(
        'Hola. Pregúntame lo que quieras sobre la experiencia de Roger y sus proyectos (Full-Stack, IA, seguridad o macOS).',
        'Hi! Ask me anything about Roger’s experience and projects (Full-Stack, AI, security, or macOS).'
      ) }));
    }
    RGAudio.pop();
  }

  /* Command Palette items & rendering */
  let cmdkIdx = 0;
  let cmdkVisible = [];

  function buildCommands() {
    return [
      { group: T('Destacado', 'Featured'), title: T('Preguntar sobre Roger', 'Ask about Roger'), sub: T('Respuestas rápidas sobre experiencia, stack y proyectos', 'Instant answers on experience, stack & projects'), tag: 'Chat', run: () => openAi() },
      { group: T('Destacado', 'Featured'), title: T('Resumen ejecutivo en 30 segundos', '30-second summary'), sub: T('Full-Stack en Quadis · LLMs/MCP · Swift 6 · FIM JuniorGP', 'Full-Stack at Quadis · LLMs/MCP · Swift 6 · FIM JuniorGP'), tag: '30s', run: () => { openAi(); pushChat(T('Resumen de Roger', 'Roger summary')); } },
      ...PROJECTS_META.map(p => ({
        group: T('Proyectos', 'Projects'),
        title: p.name,
        sub: p.sub,
        tag: T('Abrir ↗', 'Open ↗'),
        run: () => jumpProject(p.key)
      })),
      { group: T('Acciones', 'Actions'), title: T('Encender / apagar la lámpara', 'Toggle lamp (Light / Dark)'), sub: T('Cambia entre modo oscuro y modo claro', 'Switch between dark and light theme'), tag: T('Tema', 'Theme'), run: () => { closeModals(); document.getElementById('lampHintBadge')?.click(); } },
      { group: T('Acciones', 'Actions'), title: T('Activar / silenciar sonido táctil', 'Toggle tactile sound FX'), sub: soundEnabled ? T('Actualmente activado', 'Currently on') : T('Actualmente silenciado', 'Currently muted'), tag: T('Audio', 'Audio'), run: () => { RGAudio.toggle(); renderCmdk(); } },
      { group: T('Acciones', 'Actions'), title: T('Descargar CV en PDF', 'Download CV (PDF)'), sub: T('Versión de diseño en 1 página', '1-page designed resume'), tag: 'PDF', run: () => { closeModals(); document.getElementById('cvNavLink')?.click(); } },
      { group: T('Navegación', 'Navigation'), title: T('Ir a Demo 3D (MacBook)', 'Go to 3D Demo (MacBook)'), sub: '#stage', tag: '§', run: () => jumpSection('stage') },
      { group: T('Navegación', 'Navigation'), title: T('Ir a Proyectos', 'Go to Projects'), sub: '#work', tag: '§', run: () => jumpSection('work') },
      { group: T('Navegación', 'Navigation'), title: T('Ir a Experiencia y CV', 'Go to Experience & CV'), sub: '#cv', tag: '§', run: () => jumpSection('cv') },
      { group: T('Navegación', 'Navigation'), title: T('Ir al final', 'Go to the end'), sub: '#contact', tag: '§', run: () => jumpSection('contact') }
    ];
  }

  function renderCmdk() {
    const q = cmdkInput.value.trim().toLowerCase();
    const all = buildCommands();
    cmdkVisible = q ? all.filter(c => (c.title + ' ' + c.sub + ' ' + c.group).toLowerCase().includes(q)) : all;
    if (cmdkIdx >= cmdkVisible.length) cmdkIdx = 0;
    cmdkList.textContent = '';
    if (!cmdkVisible.length) {
      cmdkList.append(h('div', { class: 'cmdk-empty', text: T('Sin resultados para esa búsqueda.', 'No matching commands.') }));
      return;
    }
    let lastGroup = '';
    cmdkVisible.forEach((item, idx) => {
      if (item.group !== lastGroup) {
        lastGroup = item.group;
        cmdkList.append(h('div', { class: 'cmdk-group-lbl', text: item.group }));
      }
      cmdkList.append(h('button', {
        type: 'button',
        role: 'option',
        class: 'cmdk-item' + (idx === cmdkIdx ? ' active' : ''),
        'aria-selected': String(idx === cmdkIdx),
        onmouseenter: () => { cmdkIdx = idx; updateCmdkActive(); },
        onclick: () => { RGAudio.tick(); item.run(); }
      },
        h('span', { class: 'cmdk-item-main' },
          h('span', { class: 'cmdk-item-title', text: item.title }),
          h('span', { class: 'cmdk-item-sub', text: item.sub })
        ),
        h('span', { class: 'cmdk-item-tag', text: item.tag })
      ));
    });
  }

  function updateCmdkActive() {
    cmdkList.querySelectorAll('.cmdk-item').forEach((el, i) => {
      el.classList.toggle('active', i === cmdkIdx);
      el.setAttribute('aria-selected', String(i === cmdkIdx));
      if (i === cmdkIdx) el.scrollIntoView({ block: 'nearest' });
    });
  }

  function openCmdk() {
    closeModals();
    syncWowCopy();
    cmdkInput.value = '';
    cmdkIdx = 0;
    renderCmdk();
    cmdkBackdrop.classList.add('open');
    setTimeout(() => cmdkInput.focus(), 40);
    RGAudio.pop();
  }

  cmdkInput.addEventListener('input', () => { cmdkIdx = 0; renderCmdk(); });
  cmdkInput.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); cmdkIdx = (cmdkIdx + 1) % Math.max(1, cmdkVisible.length); updateCmdkActive(); RGAudio.tick(); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); cmdkIdx = (cmdkIdx - 1 + cmdkVisible.length) % Math.max(1, cmdkVisible.length); updateCmdkActive(); RGAudio.tick(); }
    else if (e.key === 'Enter' && cmdkVisible[cmdkIdx]) { e.preventDefault(); RGAudio.tick(); cmdkVisible[cmdkIdx].run(); }
  });

  document.getElementById('cmdkTrigger')?.addEventListener('click', openCmdk);

  document.addEventListener('keydown', (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
      if (document.activeElement && document.activeElement.closest('#mbScreenHomography')) return;
      e.preventDefault();
      if (cmdkBackdrop.classList.contains('open')) closeModals();
      else openCmdk();
    } else if (e.key === 'Escape' && (cmdkBackdrop.classList.contains('open') || aiBackdrop.classList.contains('open'))) {
      closeModals();
    }
  });

  function syncWowCopy() {
    document.getElementById('aiFabLbl').textContent = T('Pregunta sobre mí', 'Ask about Roger');
    cmdkInput.placeholder = T('Busca proyectos o acciones…', 'Search projects or actions…');
    aiTitleEl.textContent = T('Asistente de Roger', 'Roger’s Assistant');
    aiSubEl.textContent = T('Experiencia en Quadis, CV y 7 proyectos en producción', 'Quadis experience, CV & 7 shipped projects');
    aiInput.placeholder = T('Ej.: ¿Qué experiencia tiene con Laravel, IA o seguridad?', 'e.g. What has he built with Laravel, AI, or security?');
    document.getElementById('aiSendBtn').textContent = T('Enviar', 'Send');
    aiPromptsWrap.textContent = '';
    const prompts = lang() === 'en'
      ? ['AI & security projects?', 'Laravel, Vue & React stack?', 'Why FIM JuniorGP → Software?', 'Languages & certifications?']
      : ['¿Qué ha hecho con IA y seguridad?', '¿Stack Laravel, Vue y React?', '¿Por qué FIM JuniorGP → Software?', '¿Idiomas y certificaciones?'];
    prompts.forEach(p => aiPromptsWrap.append(h('button', { type: 'button', class: 'ai-prompt-chip', text: p, onclick: () => pushChat(p) })));
    syncSoundBtn();
  }
  syncWowCopy();
  new MutationObserver(syncWowCopy).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });

  /* =====================================================
     4. LIVE GITHUB ACTIVITY WIDGET (macOS Desktop)
     ===================================================== */
  const ghListEl = document.getElementById('macGhList');
  if (ghListEl) {
    const CACHE_KEY = 'rg-gh-events-v2';
    const FALLBACK = [
      { repo: 'AgentWorld', msg: 'Swift 6 · multi-agent worktree orchestrator', when: 'MIT' },
      { repo: 'qstack', msg: 'AI governance · KGL policy linter & Red-Team', when: 'OSS' },
      { repo: 'bcnmap', msg: 'React · MapLibre · Laravel Reverb · Groq', when: 'Live' }
    ];

    function timeAgo(iso) {
      const diff = Math.max(1, Math.floor((Date.now() - new Date(iso).getTime()) / 60000));
      if (diff < 60) return T(`hace ${diff} min`, `${diff}m ago`);
      const hrs = Math.floor(diff / 60);
      if (hrs < 24) return T(`hace ${hrs} h`, `${hrs}h ago`);
      const days = Math.floor(hrs / 24);
      return T(`hace ${days} d`, `${days}d ago`);
    }

    function renderGh(items) {
      ghListEl.textContent = '';
      items.slice(0, 3).forEach((it) => {
        ghListEl.append(h('a', {
          class: 'gh-item',
          href: `https://github.com/rogergongas8/${it.repo}`,
          target: '_blank',
          rel: 'noopener noreferrer'
        },
          h('span', { class: 'gh-repo', text: it.repo }),
          h('span', { class: 'gh-meta', text: `${it.when} · ${it.msg}` })
        ));
      });
    }

    let cached = null;
    try {
      const raw = JSON.parse(sessionStorage.getItem(CACHE_KEY) || 'null');
      if (raw && Date.now() - raw.ts < 900000 && Array.isArray(raw.items)) cached = raw.items;
    } catch (_) {}

    if (cached) {
      renderGh(cached);
    } else {
      renderGh(FALLBACK);
      fetch('https://api.github.com/users/rogergongas8/events/public?per_page=10', { headers: { Accept: 'application/vnd.github+json' } })
        .then(r => (r.ok ? r.json() : Promise.reject()))
        .then(events => {
          const seen = new Set();
          const parsed = [];
          for (const ev of events) {
            const repo = (ev.repo?.name || '').replace(/^rogergongas8\//, '');
            if (!repo || seen.has(repo)) continue;
            seen.add(repo);
            const commitMsg = ev.payload?.commits?.[0]?.message?.split('\n')[0];
            const label = commitMsg || (ev.type === 'PushEvent' ? 'Push' : ev.type.replace(/Event$/, ''));
            parsed.push({ repo, msg: label.slice(0, 44), when: timeAgo(ev.created_at) });
            if (parsed.length >= 3) break;
          }
          if (parsed.length) {
            for (const fb of FALLBACK) {
              if (parsed.length >= 3) break;
              if (!seen.has(fb.repo)) parsed.push(fb);
            }
            try { sessionStorage.setItem(CACHE_KEY, JSON.stringify({ ts: Date.now(), items: parsed })); } catch (_) {}
            renderGh(parsed);
          }
        })
        .catch(() => {});
    }
  }
})();
