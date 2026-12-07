/* Obsidian-style Graph for Logseq DB graphs */
(function () {
  'use strict';

  const PID = 'logseq-obsidian-graph';

  // ---------- i18n ----------
  const I18N = {
    en: {
      title: 'Obsidian-style Graph',
      cmdGlobal: 'Obsidian-style Graph: global',
      cmdLocal: 'Obsidian-style Graph: local (current page)',
      close: 'Close (Esc)',
      depth: 'Depth',
      dock: 'Dock next to the note',
      fullscreen: 'Full screen',
      fit: 'Fit all (F)',
      refresh: 'Reload data (R)',
      settings: 'Graph settings',
      hint: 'Click: open · Shift/Ctrl+click: sidebar · Right-click: local graph · Drag to move',
      noPages: 'No pages found. Make sure a DB graph is open.',
      loading: 'Loading graph…',
      readFail: 'Could not read the graph.',
      needPage: 'Open a page in Logseq, or right-click a node, to see the local graph.',
      stats: '{0} pages · {1} links',
      tlStats: '{0} / {1} pages',
      search: 'Search pages… (or tag:name)',
      filters: 'Filters',
      tags: 'Tags',
      journals: 'Journals',
      orphans: 'Orphans (no links)',
      props: 'Properties',
      internal: 'Logseq internal pages',
      groups: 'Groups',
      colorByKind: 'Color tags and journals',
      groupPh: 'term or tag:name',
      remove: 'Remove',
      newGroup: 'New group',
      groupHelp: 'The first matching group sets the color. Use part of the name or tag:name.',
      display: 'Display',
      arrows: 'Arrows',
      textFade: 'Text fade threshold',
      nodeSize: 'Node size',
      linkWidth: 'Link thickness',
      themeColors: 'Use Logseq theme colors',
      replaceNative: 'Open instead of the native graph',
      animate: 'Animate (timeline)',
      forces: 'Forces',
      center: 'Center force',
      repel: 'Repel force',
      linkForce: 'Link force',
      linkDistance: 'Link distance',
      reset: 'Restore defaults',
    },
    pt: {
      title: 'Grafo estilo Obsidian',
      cmdGlobal: 'Grafo estilo Obsidian: global',
      cmdLocal: 'Grafo estilo Obsidian: local (página atual)',
      close: 'Fechar (Esc)',
      depth: 'Profundidade',
      dock: 'Encaixar ao lado da nota',
      fullscreen: 'Tela cheia',
      fit: 'Enquadrar tudo (F)',
      refresh: 'Recarregar dados (R)',
      settings: 'Configurações do grafo',
      hint: 'Clique: abrir · Shift/Ctrl+clique: barra lateral · Botão direito: grafo local · Arraste para mover',
      noPages: 'Nenhuma página encontrada. Verifique se um grafo DB está aberto.',
      loading: 'Carregando grafo…',
      readFail: 'Não foi possível ler o grafo.',
      needPage: 'Abra uma página no Logseq, ou clique com o botão direito em um nó, para ver o grafo local.',
      stats: '{0} páginas · {1} ligações',
      tlStats: '{0} / {1} páginas',
      search: 'Buscar páginas… (ou tag:nome)',
      filters: 'Filtros',
      tags: 'Tags',
      journals: 'Diários',
      orphans: 'Órfãs (sem ligações)',
      props: 'Propriedades',
      internal: 'Páginas internas do Logseq',
      groups: 'Grupos',
      colorByKind: 'Colorir tags e diários',
      groupPh: 'termo ou tag:nome',
      remove: 'Remover',
      newGroup: 'Novo grupo',
      groupHelp: 'O primeiro grupo que combinar define a cor. Use um trecho do nome ou tag:nome.',
      display: 'Exibição',
      arrows: 'Setas',
      textFade: 'Limiar de texto',
      nodeSize: 'Tamanho dos nós',
      linkWidth: 'Espessura das ligações',
      themeColors: 'Usar cores do tema do Logseq',
      replaceNative: 'Abrir no lugar do grafo nativo',
      animate: 'Animar (linha do tempo)',
      forces: 'Forças',
      center: 'Força central',
      repel: 'Força de repulsão',
      linkForce: 'Força das ligações',
      linkDistance: 'Distância das ligações',
      reset: 'Restaurar padrões',
    },
  };
  let LANG = 'en';
  function t(key, ...args) {
    let s = (I18N[LANG] && I18N[LANG][key]) || I18N.en[key] || key;
    args.forEach((v, i) => { s = s.replace('{' + i + '}', v); });
    return s;
  }
  async function detectLang() {
    try {
      const cfg = await logseq.App.getUserConfigs();
      const l = String((cfg && cfg.preferredLanguage) || navigator.language || '').toLowerCase();
      LANG = l.startsWith('pt') ? 'pt' : 'en';
    } catch (e) { /* ignore */ }
    document.documentElement.lang = LANG === 'pt' ? 'pt-BR' : 'en';
    document.querySelectorAll('[data-i18n]').forEach((el) => { el.textContent = t(el.dataset.i18n); });
    document.querySelectorAll('[data-i18n-title]').forEach((el) => { el.title = t(el.dataset.i18nTitle); });
  }

  const DEFAULTS = {
    // filtros
    search: '',
    showTags: true,
    showJournals: true,
    showOrphans: true,
    showInternal: false,
    showProps: false,
    // grupos
    colorByKind: true,
    groups: [],
    // exibição
    arrows: false,
    textFade: 1.0,
    nodeSize: 1.0,
    linkWidth: 1.0,
    useThemeColors: true,
    replaceNative: true,
    // forças
    center: 0.5,
    repel: 10,
    linkForce: 1.0,
    linkDistance: 50,
    // local
    depth: 1,
    // painel
    panelOpen: true,
    openSections: { filters: true, groups: false, display: false, forces: false },
  };

  let S = JSON.parse(JSON.stringify(DEFAULTS));

  const INTERNAL_IDENTS = new Set([
    'logseq.class/Root', 'logseq.class/Tag', 'logseq.class/Property', 'logseq.class/Page',
    'logseq.class/Whiteboard', 'logseq.class/Comments', 'logseq.class/Asset',
  ]);
  const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

  // ---------- estado ----------
  let RAW = null;            // { pages: Map, edges: [] }
  let fg = null;
  let mode = 'global';       // 'global' | 'local'
  let centerId = null;
  let data = { nodes: [], links: [] };
  const nodeCache = new Map();
  let neighbors = new Map(); // id -> Set(id)
  let hover = null, lastHover = null, hoverSet = null;
  let fade = 0, fadeTarget = 0, pausedRedraw = true;
  let userMovedView = false;
  let autoFit = false, autoFitTicks = 0;
  let firstFitDone = false;
  let animTimer = null;
  let isVisible = false, liveT = null;
  let C = {};                // cores

  const $ = (id) => document.getElementById(id);

  // ---------- util cores ----------
  const cctx = document.createElement('canvas').getContext('2d');
  function toRGB(color, fallback) {
    try {
      cctx.fillStyle = '#000';
      cctx.fillStyle = color;
      const v = cctx.fillStyle;
      if (v[0] === '#') {
        const n = parseInt(v.slice(1), 16);
        return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
      }
      const m = v.match(/[\d.]+/g);
      if (m) return [+m[0], +m[1], +m[2]];
    } catch (e) { /* ignore */ }
    return fallback || [128, 128, 128];
  }
  const rgba = (c, a) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;
  const lum = (c) => (0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2]) / 255;
  const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t].map(Math.round);

  async function readThemeColor(cssVar) {
    // tenta ler a variável do documento principal do Logseq
    try {
      const doc = window.top.document;
      const el = doc.createElement('div');
      el.style.cssText = `position:absolute;visibility:hidden;color:var(${cssVar})`;
      doc.body.appendChild(el);
      const v = window.top.getComputedStyle(el).color;
      el.remove();
      if (v && v !== 'rgba(0, 0, 0, 0)') return v;
    } catch (e) { /* cross-origin */ }
    try {
      if (logseq.UI && typeof logseq.UI.resolveThemeCssPropsVals === 'function') {
        const r = await logseq.UI.resolveThemeCssPropsVals([cssVar]);
        if (r && r[cssVar]) return r[cssVar];
      }
    } catch (e) { /* ignore */ }
    return null;
  }

  async function computeColors() {
    let dark = true;
    try {
      const cfg = await logseq.App.getUserConfigs();
      dark = (cfg && cfg.preferredThemeMode) !== 'light';
    } catch (e) { /* ignore */ }

    // paleta Obsidian
    let bg = dark ? [30, 30, 30] : [255, 255, 255];
    let fgc = dark ? [218, 218, 218] : [34, 34, 34];
    let accent = dark ? [168, 130, 255] : [124, 77, 255];

    if (S.useThemeColors) {
      const tb = await readThemeColor('--ls-primary-background-color');
      const tt = await readThemeColor('--ls-primary-text-color');
      const ta = await readThemeColor('--ls-link-text-color');
      if (tb) bg = toRGB(tb, bg);
      if (tt) fgc = toRGB(tt, fgc);
      if (ta) accent = toRGB(ta, accent);
      dark = lum(bg) < 0.5;
    }

    C = {
      dark,
      bg, fg: fgc, accent,
      node: mix(bg, fgc, dark ? 0.8 : 0.6),
      link: mix(bg, fgc, 0.5),
      linkAlpha: dark ? 0.32 : 0.35,
      tag: dark ? [122, 190, 140] : [56, 142, 84],
      journal: dark ? [110, 150, 200] : [52, 110, 180],
    };

    const root = document.documentElement.style;
    root.setProperty('--bg', rgba(bg, 1));
    root.setProperty('--fg', rgba(fgc, 1));
    root.setProperty('--muted', rgba(mix(bg, fgc, 0.55), 1));
    root.setProperty('--accent', rgba(accent, 1));
    root.setProperty('--panel', rgba(mix(bg, fgc, dark ? 0.06 : 0.03), 0.92));
    root.setProperty('--border', rgba(fgc, 0.1));
    root.setProperty('--input', rgba(fgc, 0.07));
    if (fg) fg.backgroundColor(rgba(bg, 1));
  }

  // ---------- configurações ----------
  function loadSettings() {
    try {
      const raw = logseq.settings && logseq.settings.state;
      if (raw) {
        const saved = JSON.parse(raw);
        S = Object.assign({}, JSON.parse(JSON.stringify(DEFAULTS)), saved);
        S.openSections = Object.assign({}, DEFAULTS.openSections, saved.openSections || {});
      }
    } catch (e) { console.warn(PID, 'settings', e); }
  }
  let saveT = null;
  function saveSettings() {
    clearTimeout(saveT);
    saveT = setTimeout(() => {
      try { logseq.updateSettings({ state: JSON.stringify(S) }); } catch (e) { /* ignore */ }
    }, 500);
  }

  // ---------- dados ----------
  async function q(query) {
    try {
      const r = await logseq.DB.datascriptQuery(query);
      return Array.isArray(r) ? r : [];
    } catch (e) {
      console.warn(PID, 'query failed', query, e);
      return [];
    }
  }

  function cleanTitle(t) {
    if (typeof t !== 'string') return String(t ?? '');
    return t.replace(/#?\[\[([^\]]+)\]\]/g, '$1');
  }

  async function loadData() {
    const [
      pages, idents, tags, hide, deleted, excluded, builtin, journals,
      refsBlock, refsPage, parents, created,
    ] = await Promise.all([
      q('[:find ?p ?t ?u :where [?p :block/name] [?p :block/title ?t] [?p :block/uuid ?uu] [(str ?uu) ?u]]'),
      q('[:find ?p ?s :where [?p :block/name] [?p :db/ident ?i] [(str ?i) ?s]]'),
      q('[:find ?p ?t :where [?p :block/name] [?p :block/tags ?t]]'),
      q('[:find ?p :where [?p :block/name] [?p :logseq.property/hide? true]]'),
      q('[:find ?p :where [?p :block/name] [?p :logseq.property/deleted-at ?d]]'),
      q('[:find ?p :where [?p :block/name] [?p :logseq.property/exclude-from-graph-view true]]'),
      q('[:find ?p :where [?p :block/name] [?p :logseq.property/built-in? true]]'),
      q('[:find ?p :where [?p :block/name] [?p :block/journal-day ?d]]'),
      q('[:find ?src ?dst :where [?b :block/refs ?dst] [?dst :block/name] [?b :block/page ?src]]'),
      q('[:find ?src ?dst :where [?src :block/name] [?src :block/refs ?dst] [?dst :block/name]]'),
      q('[:find ?c ?p :where [?c :block/name] [?c :block/parent ?p] [?p :block/name]]'),
      q('[:find ?p ?c :where [?p :block/name] [?p :block/created-at ?c]]'),
    ]);

    if (!pages.length) {
      throw new Error(t('noPages'));
    }

    const P = new Map();
    for (const [id, title, uuid] of pages) {
      P.set(id, {
        id, title: cleanTitle(title), uuid, ident: null, tags: [], created: 0,
        journal: false, builtin: false, hidden: false,
        isTag: false, isProperty: false, internal: false,
      });
    }
    for (const [id, s] of idents) { const p = P.get(id); if (p) p.ident = String(s).replace(/^:/, ''); }
    for (const [id, t] of tags) { const p = P.get(id); if (p) p.tags.push(t); }
    for (const [id] of hide) { const p = P.get(id); if (p) p.hidden = true; }
    for (const [id] of deleted) { const p = P.get(id); if (p) p.hidden = true; }
    for (const [id] of excluded) { const p = P.get(id); if (p) p.hidden = true; }
    for (const [id] of builtin) { const p = P.get(id); if (p) p.builtin = true; }
    for (const [id] of journals) { const p = P.get(id); if (p) p.journal = true; }
    for (const [id, c] of created) { const p = P.get(id); if (p) p.created = +c || 0; }

    for (const p of P.values()) {
      const tagIdents = p.tags.map((t) => P.get(t) && P.get(t).ident).filter(Boolean);
      p.tagIdents = tagIdents;
      p.tagTitles = p.tags.map((t) => P.get(t) && P.get(t).title).filter(Boolean).map((s) => s.toLowerCase());
      if (tagIdents.includes('logseq.class/Journal')) p.journal = true;
      p.isTag = tagIdents.includes('logseq.class/Tag');
      p.isProperty = tagIdents.includes('logseq.class/Property') ||
        (!!p.ident && /\.property(\.|\/)/.test(p.ident) && !p.isTag);
      p.internal = p.builtin || (p.ident && INTERNAL_IDENTS.has(p.ident));
      if (UUID_RE.test(p.title) || p.title.startsWith('../assets/') || p.title.startsWith('assets/')) p.hidden = true;
    }

    const seen = new Set();
    const edges = [];
    const addEdge = (a, b, type) => {
      if (a === b || !P.has(a) || !P.has(b)) return;
      const k = a < b ? a + ':' + b : b + ':' + a;
      if (seen.has(k)) return;
      seen.add(k);
      edges.push({ a, b, type });
    };
    for (const [a, b] of refsBlock) addEdge(a, b, 'ref');
    for (const [a, b] of refsPage) addEdge(a, b, 'ref');
    for (const [a, b] of parents) addEdge(a, b, 'parent');
    for (const p of P.values()) for (const t of p.tags) addEdge(p.id, t, 'tag');

    RAW = { pages: P, edges };
  }

  // ---------- montagem do grafo visível ----------
  function nodeVisible(p) {
    if (p.hidden) return false;
    if (p.isProperty && !S.showProps) return false;
    if (p.internal && !S.showInternal) return false;
    if (p.journal && !S.showJournals) return false;
    if (p.isTag && !S.showTags) return false;
    return true;
  }

  function matchesSearch(p, term) {
    if (!term) return true;
    if (term.startsWith('tag:')) {
      const t = term.slice(4).trim();
      return !t || p.tagTitles.some((x) => x.includes(t));
    }
    return p.title.toLowerCase().includes(term);
  }

  function buildData() {
    if (!RAW) return { nodes: [], links: [] };
    const P = RAW.pages;
    const term = (S.search || '').trim().toLowerCase();

    let vis = new Set();
    for (const p of P.values()) {
      if (nodeVisible(p) && (mode === 'local' || matchesSearch(p, term))) vis.add(p.id);
    }
    if (mode === 'local' && centerId != null && P.has(centerId)) vis.add(centerId);

    let edges = RAW.edges.filter((e) => vis.has(e.a) && vis.has(e.b) && (S.showTags || e.type !== 'tag'));

    if (mode === 'local' && centerId != null) {
      const adj = new Map();
      for (const e of edges) {
        if (!adj.has(e.a)) adj.set(e.a, []);
        if (!adj.has(e.b)) adj.set(e.b, []);
        adj.get(e.a).push(e.b);
        adj.get(e.b).push(e.a);
      }
      const keep = new Set([centerId]);
      let frontier = [centerId];
      for (let d = 0; d < S.depth; d++) {
        const next = [];
        for (const id of frontier) for (const n of adj.get(id) || []) if (!keep.has(n)) { keep.add(n); next.push(n); }
        frontier = next;
      }
      vis = keep;
      edges = edges.filter((e) => vis.has(e.a) && vis.has(e.b));
    }

    const deg = new Map();
    for (const e of edges) {
      deg.set(e.a, (deg.get(e.a) || 0) + 1);
      deg.set(e.b, (deg.get(e.b) || 0) + 1);
    }
    if (mode === 'global' && !S.showOrphans) {
      vis = new Set([...vis].filter((id) => deg.get(id)));
    }

    neighbors = new Map();
    for (const e of edges) {
      if (!neighbors.has(e.a)) neighbors.set(e.a, new Set());
      if (!neighbors.has(e.b)) neighbors.set(e.b, new Set());
      neighbors.get(e.a).add(e.b);
      neighbors.get(e.b).add(e.a);
    }

    const nodes = [];
    const fresh = [];
    for (const id of vis) {
      const p = P.get(id);
      let n = nodeCache.get(id);
      if (!n) {
        n = { id };
        nodeCache.set(id, n);
        fresh.push(n);
      }
      n.p = p;
      n.deg = deg.get(id) || 0;
      nodes.push(n);
    }
    // páginas novas nascem perto de um vizinho que já está na tela
    for (const n of fresh) {
      let anchor = null;
      for (const nb of neighbors.get(n.id) || []) {
        const c = nodeCache.get(nb);
        if (c && c.x != null && !fresh.includes(c)) { anchor = c; break; }
      }
      const a = Math.random() * Math.PI * 2, r = anchor ? 15 + Math.random() * 15 : 20 + Math.random() * 60;
      n.x = (anchor ? anchor.x : 0) + Math.cos(a) * r;
      n.y = (anchor ? anchor.y : 0) + Math.sin(a) * r;
    }
    const links = edges.map((e) => ({ source: e.a, target: e.b, type: e.type }));
    return { nodes, links };
  }

  // ---------- render ----------
  let curK = 1; // zoom atual, para manter um tamanho mínimo visível na tela
  const radius = (n) => Math.max(S.nodeSize * (4 + Math.sqrt(n.deg) * 1.8), 1.6 / curK);

  function groupColor(p) {
    for (const g of S.groups) {
      const term = (g.q || '').trim().toLowerCase();
      if (term && matchesSearch(p, term)) return toRGB(g.color);
    }
    return null;
  }

  function nodeColor(n) {
    if (mode === 'local' && n.id === centerId) return C.accent;
    const g = groupColor(n.p);
    if (g) return g;
    if (S.colorByKind) {
      if (n.p.isTag) return C.tag;
      if (n.p.journal) return C.journal;
    }
    return C.node;
  }

  function activeSet() { return hover ? hoverSet : (fade > 0.01 && lastHover ? hoverSet : null); }

  function nodeDim(n) {
    const set = activeSet();
    if (!set || set.has(n.id)) return 1;
    return 1 - 0.82 * fade;
  }

  function labelText(n, full) {
    const t = n.p.title;
    return !full && t.length > 42 ? t.slice(0, 40) + '…' : t;
  }

  function drawLabel(n, ctx, k, alpha, full) {
    if (alpha <= 0.02) return;
    const screen = Math.max(9, Math.min(22, 12 * Math.pow(k, 0.3)));
    const fs = screen / k;
    ctx.font = `${fs}px -apple-system, "Segoe UI", Inter, Roboto, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.globalAlpha = alpha;
    ctx.fillStyle = rgba(C.fg, 1);
    ctx.fillText(labelText(n, full), n.x, n.y + radius(n) + 2 / k + fs * 0.2);
    ctx.globalAlpha = 1;
  }

  function labelAlpha(n, k) {
    const set = activeSet();
    const t = S.textFade;
    let a = Math.max(0, Math.min(1, (k - t * 0.55) / (t * 0.45)));
    if (set) {
      if (set.has(n.id)) a = Math.max(a, fade);
      else a *= 1 - fade;
    }
    if (mode === 'local' && n.id === centerId) a = Math.max(a, 0.9);
    return a;
  }

  function paintNode(n, ctx, k) {
    const r = radius(n);
    const isHover = hover && n.id === hover.id;
    ctx.globalAlpha = nodeDim(n);
    ctx.beginPath();
    ctx.arc(n.x, n.y, r, 0, 2 * Math.PI);
    ctx.fillStyle = rgba(isHover ? C.accent : nodeColor(n), 1);
    ctx.fill();
    ctx.globalAlpha = 1;
    if (!isHover) drawLabel(n, ctx, k, labelAlpha(n, k), false);
  }

  function isHoverLink(l) {
    const h = hover || (fade > 0.01 ? lastHover : null);
    if (!h) return false;
    const s = typeof l.source === 'object' ? l.source.id : l.source;
    const t = typeof l.target === 'object' ? l.target.id : l.target;
    return s === h.id || t === h.id;
  }

  function linkColor(l) {
    if (isHoverLink(l)) return rgba(mix(C.link, C.accent, fade), C.linkAlpha + (0.9 - C.linkAlpha) * fade);
    const set = activeSet();
    const a = set ? C.linkAlpha * (1 - 0.8 * fade) : C.linkAlpha;
    return rgba(C.link, a);
  }

  function setHover(n) {
    if (n === hover) return;
    if (n) {
      hover = n;
      lastHover = n;
      hoverSet = new Set([n.id, ...(neighbors.get(n.id) || [])]);
      fadeTarget = 1;
    } else {
      hover = null;
      fadeTarget = 0;
    }
    $('graph').style.cursor = n ? 'pointer' : 'default';
    if (fg) { fg.autoPauseRedraw(false); pausedRedraw = false; }
  }

  function stepFade() {
    const d = fadeTarget - fade;
    if (Math.abs(d) < 0.01) {
      fade = fadeTarget;
      if (fade === 0) { lastHover = null; hoverSet = null; }
      if (fg && !hover && fade === 0 && !pausedRedraw) { fg.autoPauseRedraw(true); pausedRedraw = true; }
    } else {
      fade += d * 0.2;
    }
  }

  // ---------- forças ----------
  function gravityForce() {
    let nodes = [];
    function force(alpha) {
      const s = S.center * 0.06 * alpha;
      for (const n of nodes) { n.vx -= n.x * s; n.vy -= n.y * s; }
    }
    force.initialize = (ns) => { nodes = ns; };
    return force;
  }

  function collideForce() {
    let nodes = [];
    function force() {
      // colisão leve só para nós muito próximos (O(n²) limitado a grafos pequenos)
      if (nodes.length > 800) return;
      for (let i = 0; i < nodes.length; i++) {
        const a = nodes[i], ra = radius(a) + 2;
        for (let j = i + 1; j < nodes.length; j++) {
          const b = nodes[j];
          const dx = b.x - a.x, dy = b.y - a.y;
          const min = ra + radius(b);
          const d2 = dx * dx + dy * dy;
          if (d2 > 0 && d2 < min * min) {
            const d = Math.sqrt(d2), push = (min - d) / d * 0.25;
            a.vx -= dx * push; a.vy -= dy * push;
            b.vx += dx * push; b.vy += dy * push;
          }
        }
      }
    }
    force.initialize = (ns) => { nodes = ns; };
    return force;
  }

  function applyForces(reheat) {
    if (!fg) return;
    const degOf = (x) => Math.max(1, (typeof x === 'object' ? x.deg : (nodeCache.get(x) || {}).deg) || 1);
    fg.d3Force('charge').strength(-S.repel * 14).distanceMax(900);
    fg.d3Force('link')
      .distance(S.linkDistance)
      .strength((l) => S.linkForce / Math.min(degOf(l.source), degOf(l.target)));
    fg.d3Force('center', null);
    fg.d3Force('gravity', gravityForce());
    fg.d3Force('collide', collideForce());
    if (reheat) fg.d3ReheatSimulation();
  }

  // ---------- grafo ----------
  function initGraph() {
    const el = $('graph');
    fg = ForceGraph()(el)
      .backgroundColor(rgba(C.bg, 1))
      .nodeId('id')
      .nodeLabel(() => '')
      .nodeRelSize(1)
      .nodeCanvasObject(paintNode)
      .nodeCanvasObjectMode(() => 'replace')
      .nodePointerAreaPaint((n, color, ctx) => {
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(n.x, n.y, radius(n) + 3, 0, 2 * Math.PI);
        ctx.fill();
      })
      .linkColor(linkColor)
      .linkWidth((l) => S.linkWidth * (isHoverLink(l) ? 1 + 0.8 * fade : 1))
      .linkDirectionalArrowLength(() => (S.arrows ? 3.5 : 0))
      .linkDirectionalArrowRelPos(1)
      .linkDirectionalArrowColor(linkColor)
      .d3AlphaDecay(0.0228)
      .d3VelocityDecay(0.32)
      .cooldownTime(20000)
      .warmupTicks(0)
      .minZoom(0.03)
      .maxZoom(14)
      .onNodeHover((n) => setHover(n || null))
      .onNodeClick(onNodeClick)
      .onNodeRightClick((n) => openLocal(n.id))
      .onNodeDrag((n) => { if (hover !== n) setHover(n); })
      .onNodeDragEnd((n) => { n.fx = undefined; n.fy = undefined; })
      .onEngineTick(() => {
        // câmera acompanha a expansão inicial até o usuário interagir
        if (!autoFit) return;
        if (userMovedView) { autoFit = false; return; }
        autoFitTicks++;
        if (autoFitTicks % 12 === 0) fg.zoomToFit(300, docked ? 90 : 60);
        if (autoFitTicks > 360) autoFit = false;
      })
      .onEngineStop(() => {
        if (autoFit && !userMovedView) fg.zoomToFit(500, docked ? 90 : 60);
        autoFit = false;
      })
      .onRenderFramePre((ctx, k) => { curK = k || 1; stepFade(); })
      .onRenderFramePost((ctx, k) => {
        // nó em hover desenhado por cima, com rótulo completo
        const h = hover || (fade > 0.01 ? lastHover : null);
        if (!h || h.x == null) return;
        const set = hoverSet || new Set();
        for (const id of set) {
          const n = nodeCache.get(id);
          if (!n || n === h || n.x == null) continue;
          drawLabel(n, ctx, k, Math.max(labelAlpha(n, k), fade), false);
        }
        ctx.beginPath();
        ctx.arc(h.x, h.y, radius(h), 0, 2 * Math.PI);
        ctx.fillStyle = rgba(mix(nodeColor(h), C.accent, fade), 1);
        ctx.fill();
        drawLabel(h, ctx, k, Math.max(fade, labelAlpha(h, k)), true);
      });

    // zoom inicial "explodindo" do centro, como o Obsidian
    fg.zoom(1.2, 0);
    applyForces(false);
    // qualquer interação real do usuário desliga o enquadramento automático
    const stopAuto = () => { userMovedView = true; autoFit = false; };
    el.addEventListener('wheel', stopAuto, { capture: true, passive: true });
    el.addEventListener('pointerdown', stopAuto, { capture: true });

    const resize = () => {
      const w = el.clientWidth || window.innerWidth, hgt = el.clientHeight || window.innerHeight;
      if (fg && w > 0 && hgt > 0) fg.width(w).height(hgt);
    };
    window.addEventListener('resize', resize);
    try { new ResizeObserver(resize).observe(el); } catch (e) { /* ignore */ }
    resize();
  }

  // espera o iframe do plugin ficar visível (tamanho > 0)
  function waitForSize(maxMs = 3000) {
    return new Promise((resolve) => {
      const t0 = performance.now();
      const tick = () => {
        if ((window.innerWidth > 0 && window.innerHeight > 0) || performance.now() - t0 > maxMs) resolve();
        else setTimeout(tick, 30);
      };
      tick();
    });
  }

  function render(reheat = true) {
    stopTimelapse();
    data = buildData();
    if (!fg) initGraph();
    hover = null; lastHover = null; hoverSet = null; fade = 0; fadeTarget = 0;
    fg.graphData(data);
    applyForces(reheat);
    updateStats();
    updateTopbar();
    if (!firstFitDone) {
      firstFitDone = true;
      userMovedView = false;
      autoFitTicks = 0;
      autoFit = true;
    }
  }

  function fit(ms = 500) {
    if (!fg || !data.nodes.length) return;
    fg.zoomToFit(ms, 60);
  }

  function updateStats() {
    $('stats').textContent = t('stats', data.nodes.length, data.links.length);
  }

  // ---------- timelapse (botão "Animar") ----------
  function stopTimelapse() {
    if (animTimer) { clearInterval(animTimer); animTimer = null; }
  }

  function timelapse() {
    stopTimelapse();
    const full = buildData();
    const order = full.nodes.slice().sort((a, b) => (a.p.created || 0) - (b.p.created || 0));
    const total = order.length;
    if (!total) return;
    const present = new Set();
    let i = 0;
    const step = Math.max(1, Math.ceil(total / 300));
    for (const n of order) { n.x = (Math.random() - 0.5) * 40; n.y = (Math.random() - 0.5) * 40; n.vx = 0; n.vy = 0; }
    fg.graphData({ nodes: [], links: [] });
    animTimer = setInterval(() => {
      const end = Math.min(total, i + step);
      for (; i < end; i++) present.add(order[i].id);
      const nodes = order.slice(0, i);
      const links = full.links
        .filter((l) => present.has(l.source) && present.has(l.target))
        .map((l) => ({ source: l.source, target: l.target, type: l.type }));
      fg.graphData({ nodes, links });
      $('stats').textContent = t('tlStats', nodes.length, total);
      if (i >= total) {
        stopTimelapse();
        data = { nodes, links };
        applyForces(true);
        updateStats();
      }
    }, 30);
  }

  // ---------- navegação ----------
  async function onNodeClick(n, ev) {
    const p = n.p;
    try {
      if (!docked && ev && (ev.shiftKey || ev.ctrlKey || ev.metaKey)) {
        await logseq.Editor.openInRightSidebar(p.uuid);
        return;
      }
      // encaixado ao lado da nota: só navega (o grafo acompanha a página)
      if (!docked) hide();
      logseq.App.pushState('page', { name: p.uuid || p.title });
    } catch (e) {
      try { logseq.App.pushState('page', { name: p.title }); } catch (_) { /* ignore */ }
    }
  }

  function hide() {
    stopTimelapse();
    docked = false;
    logseq.hideMainUI({ restoreEditingCursor: true });
    if (fg) fg.pauseAnimation();
  }

  // ---------- modo encaixado na barra lateral direita ----------
  let docked = false;
  let dockWidth = null;
  let dockPanelOpen = false;

  function sidebarWidthCss(w) {
    if (w == null || w === '') return '40%';
    const s = String(w).trim();
    return /^\d+(\.\d+)?$/.test(s) ? s + 'px' : s;
  }

  function applyLayout() {
    if (docked) {
      logseq.setMainUIInlineStyle({
        position: 'fixed',
        top: 'var(--ls-headbar-height, 48px)',
        bottom: '0', right: '0', left: 'auto',
        width: `calc(${sidebarWidthCss(dockWidth)} - 6px)`,
        height: 'auto',
        zIndex: 20,
      });
    } else {
      logseq.setMainUIInlineStyle({
        position: 'fixed', top: '0', bottom: '0', left: '0', right: '0',
        width: '100%', height: '100%', zIndex: 999,
      });
    }
    document.body.classList.toggle('docked', docked);
    updateTopbar();
  }

  async function dock() {
    docked = true;
    try { await logseq.App.setRightSidebarVisible(true); } catch (e) { /* ignore */ }
    try { dockWidth = await logseq.App.getStateFromStore('ui/sidebar-width'); } catch (e) { /* ignore */ }
    applyLayout();
  }

  async function openDocked(ref) {
    await dock();
    await open('local', ref);
  }

  // resolve uuid / nome / id para o id interno da página
  function resolvePage(ref) {
    if (ref == null || !RAW) return null;
    if (typeof ref === 'number') return RAW.pages.has(ref) ? ref : null;
    const s = String(ref), low = s.toLowerCase();
    for (const p of RAW.pages.values()) if (p.uuid === s || p.title.toLowerCase() === low) return p.id;
    return /^\d+$/.test(s) && RAW.pages.has(+s) ? +s : null;
  }

  async function followPage(ref) {
    let id = resolvePage(ref);
    if (id == null) { try { await loadData(); } catch (e) { return; } id = resolvePage(ref); }
    if (id != null && id !== centerId) openLocal(id);
  }

  function showMsg(text) {
    const m = $('msg');
    if (!text) { m.classList.add('hidden'); return; }
    m.textContent = text;
    m.classList.remove('hidden');
  }

  async function open(newMode, cId) {
    if (newMode === 'global') docked = false;
    applyLayout();
    logseq.showMainUI({ autoFocus: !docked });
    await waitForSize();
    if (fg) fg.width(window.innerWidth).height(window.innerHeight);
    await computeColors();
    showMsg(t('loading'));
    try {
      await loadData();
      showMsg('');
    } catch (e) {
      showMsg(t('readFail') + '\n' + (e && e.message ? e.message : e));
      return;
    }
    mode = newMode;
    if (cId != null) cId = resolvePage(cId);
    centerId = cId != null ? cId : null;
    if (mode === 'local' && centerId == null) mode = 'global';
    firstFitDone = false;
    userMovedView = false;
    render(true);
    if (fg) fg.resumeAnimation();
    if (!docked) setTimeout(() => window.focus(), 50);
  }

  function openLocal(id) {
    mode = 'local';
    centerId = id;
    firstFitDone = false;
    userMovedView = false;
    render(true);
  }

  async function currentPageId() {
    try {
      const page = await logseq.Editor.getCurrentPage();
      if (!page) return null;
      if (page.id) {
        // getCurrentPage pode retornar um bloco; sobe até a página
        if (page.page && page.page.id && !(page.name || page.originalName)) return page.page.id;
        return page.id;
      }
    } catch (e) { /* ignore */ }
    return null;
  }

  // ---------- UI ----------
  function updateTopbar() {
    $('btn-global').classList.toggle('active', mode === 'global');
    $('btn-local').classList.toggle('active', mode === 'local');
    $('depth-wrap').classList.toggle('hidden', mode !== 'local');
    $('depth').value = S.depth;
    $('depth-val').textContent = S.depth;
    const p = mode === 'local' && RAW && RAW.pages.get(centerId);
    $('mode-label').textContent = p ? p.title : '';
    const panelOn = docked ? dockPanelOpen : S.panelOpen;
    $('panel').classList.toggle('hidden', !panelOn);
    $('btn-panel').classList.toggle('active', panelOn);
    $('btn-dock').classList.toggle('hidden', mode !== 'local');
    $('btn-dock').title = docked ? t('fullscreen') : t('dock');
    $('btn-dock').innerHTML = docked ? '&#x26F6;' : '&#x25E8;';
  }

  function h(tag, attrs = {}, children = []) {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (k === 'class') el.className = v;
      else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
      else if (k === 'text') el.textContent = v;
      else el.setAttribute(k, v);
    }
    for (const c of [].concat(children)) if (c) el.appendChild(typeof c === 'string' ? document.createTextNode(c) : c);
    return el;
  }

  function toggleRow(label, key, onChange) {
    const input = h('input', { type: 'checkbox' });
    input.checked = !!S[key];
    input.addEventListener('change', () => { S[key] = input.checked; saveSettings(); onChange(); });
    return h('div', { class: 'row' }, [h('span', { class: 'lbl', text: label }), h('label', { class: 'switch' }, [input, h('span')])]);
  }

  function sliderRow(label, key, min, max, step, onChange, fmt) {
    const val = h('span', { class: 'val' });
    const show = () => { val.textContent = fmt ? fmt(S[key]) : S[key]; };
    const input = h('input', { type: 'range', min, max, step });
    input.value = S[key];
    show();
    input.addEventListener('input', () => { S[key] = parseFloat(input.value); show(); saveSettings(); onChange(); });
    return h('div', { class: 'slider-row' }, [h('div', { class: 'top' }, [h('span', { text: label }), val]), input]);
  }

  function section(id, title, body) {
    const sec = h('div', { class: 'sec' + (S.openSections[id] ? ' open' : '') }, [
      h('div', {
        class: 'sec-h',
        onclick: () => { S.openSections[id] = !S.openSections[id]; sec.classList.toggle('open'); saveSettings(); },
      }, [h('span', { class: 'chev', text: '▶' }), title]),
      h('div', { class: 'sec-b' }, body),
    ]);
    return sec;
  }

  const redrawOnly = () => { if (fg) { fg.autoPauseRedraw(false); setTimeout(() => fg && fg.autoPauseRedraw(true), 120); } };
  const rebuild = () => render(true);
  const forces = () => applyForces(true);

  let searchT = null;
  function buildPanel() {
    const panel = $('panel');
    panel.innerHTML = '';

    const search = h('input', { type: 'text', placeholder: t('search'), id: 'search' });
    search.value = S.search;
    search.addEventListener('input', () => {
      S.search = search.value;
      saveSettings();
      clearTimeout(searchT);
      searchT = setTimeout(rebuild, 200);
    });

    panel.appendChild(section('filters', t('filters'), [
      search,
      toggleRow(t('tags'), 'showTags', rebuild),
      toggleRow(t('journals'), 'showJournals', rebuild),
      toggleRow(t('orphans'), 'showOrphans', rebuild),
      toggleRow(t('props'), 'showProps', rebuild),
      toggleRow(t('internal'), 'showInternal', rebuild),
    ]));

    const groupsBox = h('div');
    const renderGroups = () => {
      groupsBox.innerHTML = '';
      S.groups.forEach((g, i) => {
        const qIn = h('input', { type: 'text', placeholder: t('groupPh') });
        qIn.value = g.q || '';
        qIn.addEventListener('input', () => { g.q = qIn.value; saveSettings(); redrawOnly(); });
        const c = h('input', { type: 'color' });
        c.value = g.color;
        c.addEventListener('input', () => { g.color = c.value; saveSettings(); redrawOnly(); });
        const del = h('button', { class: 'del', title: t('remove'), text: '✕', onclick: () => { S.groups.splice(i, 1); saveSettings(); renderGroups(); redrawOnly(); } });
        groupsBox.appendChild(h('div', { class: 'group' }, [c, qIn, del]));
      });
    };
    renderGroups();
    const palette = ['#e5c07b', '#61afef', '#e06c75', '#98c379', '#c678dd', '#56b6c2', '#d19a66'];
    panel.appendChild(section('groups', t('groups'), [
      toggleRow(t('colorByKind'), 'colorByKind', redrawOnly),
      groupsBox,
      h('button', {
        class: 'btn primary', text: t('newGroup'),
        onclick: () => { S.groups.push({ q: '', color: palette[S.groups.length % palette.length] }); saveSettings(); renderGroups(); },
      }),
      h('div', { class: 'help', text: t('groupHelp') }),
    ]));

    panel.appendChild(section('display', t('display'), [
      toggleRow(t('arrows'), 'arrows', redrawOnly),
      sliderRow(t('textFade'), 'textFade', 0.2, 3, 0.05, redrawOnly, (v) => v.toFixed(2)),
      sliderRow(t('nodeSize'), 'nodeSize', 0.3, 3, 0.05, () => { redrawOnly(); applyForces(false); }, (v) => v.toFixed(2)),
      sliderRow(t('linkWidth'), 'linkWidth', 0.2, 4, 0.1, redrawOnly, (v) => v.toFixed(1)),
      toggleRow(t('themeColors'), 'useThemeColors', async () => { await computeColors(); redrawOnly(); }),
      toggleRow(t('replaceNative'), 'replaceNative', () => {}),
      h('button', { class: 'btn', text: t('animate'), onclick: () => timelapse() }),
    ]));

    panel.appendChild(section('forces', t('forces'), [
      sliderRow(t('center'), 'center', 0, 1, 0.01, forces, (v) => v.toFixed(2)),
      sliderRow(t('repel'), 'repel', 0, 20, 0.1, forces, (v) => v.toFixed(1)),
      sliderRow(t('linkForce'), 'linkForce', 0, 1, 0.01, forces, (v) => v.toFixed(2)),
      sliderRow(t('linkDistance'), 'linkDistance', 10, 300, 1, forces),
      h('button', {
        class: 'btn', text: t('reset'),
        onclick: () => {
          for (const k of ['center', 'repel', 'linkForce', 'linkDistance', 'textFade', 'nodeSize', 'linkWidth']) S[k] = DEFAULTS[k];
          saveSettings(); buildPanel(); applyForces(true); redrawOnly();
        },
      }),
    ]));
  }

  function bindUI() {
    $('btn-close').onclick = hide;
    $('btn-fit').onclick = () => fit(500);
    $('btn-refresh').onclick = async () => { await loadData(); render(true); };
    $('btn-panel').onclick = () => {
      if (docked) dockPanelOpen = !dockPanelOpen;
      else { S.panelOpen = !S.panelOpen; saveSettings(); }
      updateTopbar();
    };
    $('btn-dock').onclick = async () => {
      if (docked) { docked = false; applyLayout(); logseq.showMainUI({ autoFocus: true }); }
      else await dock();
      firstFitDone = false; userMovedView = false;
      setTimeout(() => render(false), 120);
    };
    $('btn-global').onclick = () => { if (mode !== 'global') { mode = 'global'; firstFitDone = false; userMovedView = false; render(true); } };
    $('btn-local').onclick = async () => {
      const id = (hover && hover.id) || centerId || (await currentPageId());
      if (id != null) openLocal(id);
      else showMsg(t('needPage')), setTimeout(() => showMsg(''), 2600);
    };
    $('depth').addEventListener('input', (e) => {
      S.depth = parseInt(e.target.value, 10);
      $('depth-val').textContent = S.depth;
      saveSettings();
      firstFitDone = false;
      userMovedView = false;
      render(true);
    });

    document.addEventListener('keydown', (e) => {
      const inInput = e.target && e.target.tagName === 'INPUT' && e.target.type === 'text';
      if (e.key === 'Escape') {
        if (inInput) { e.target.blur(); return; }
        hide();
        return;
      }
      if (inInput) return;
      if (e.key === '/' || (e.key === 'f' && (e.ctrlKey || e.metaKey))) {
        e.preventDefault();
        S.panelOpen = true; S.openSections.filters = true; updateTopbar(); buildPanel();
        setTimeout(() => $('search') && $('search').focus(), 0);
      } else if (e.key === 'f' || e.key === 'F') fit(500);
      else if (e.key === 'r' || e.key === 'R') $('btn-refresh').click();
    });
  }

  // ---------- registro no Logseq ----------
  async function main() {
    loadSettings();
    await detectLang();
    bindUI();
    buildPanel();

    logseq.provideModel({
      openGlobal: () => open('global'),
      openLocal: async () => openDocked(await currentPageId()),
    });

    logseq.App.registerUIItem('toolbar', {
      key: PID,
      template: `<a class="button" data-on-click="openGlobal" title="${t('title')}">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round">
          <circle cx="6" cy="7" r="2.2"/><circle cx="17" cy="5.5" r="1.8"/><circle cx="11" cy="17" r="3"/><circle cx="19.5" cy="16" r="1.6"/>
          <path d="M7.8 8.5 9.8 14.3M8.1 6.6l7.1-1M16.4 7.2l-4.3 7.2M14 17l3.9-.8"/>
        </svg></a>`,
    });

    logseq.App.registerCommandPalette(
      { key: 'og-open-global', label: t('cmdGlobal'), keybinding: { binding: 'g o', mode: 'non-editing' } },
      () => open('global'),
    );
    logseq.App.registerCommandPalette(
      { key: 'og-open-local', label: t('cmdLocal'), keybinding: { binding: 'g l', mode: 'non-editing' } },
      async () => openDocked(await currentPageId()),
    );

    try {
      logseq.App.onThemeModeChanged(async () => { await computeColors(); redrawOnly(); });
    } catch (e) { /* ignore */ }

    logseq.on('ui:visible:changed', ({ visible }) => {
      isVisible = !!visible;
      if (!visible && fg) fg.pauseAnimation();
    });

    // atualização ao vivo: criou/ligou páginas → o grafo aberto se atualiza
    try {
      logseq.DB.onChanged(() => {
        if (!isVisible || !RAW) return;
        clearTimeout(liveT);
        liveT = setTimeout(async () => {
          try {
            await loadData();
            data = buildData();
            fg.graphData(data);
            applyForces(true);
            updateStats();
          } catch (e) { console.warn(PID, 'live update', e); }
        }, 700);
      });
    } catch (e) { console.warn(PID, 'onChanged unavailable', e); }

    // clicar em "Visualização de grafo" (ou g g) abre este grafo
    let prevPath = null;
    try {
      logseq.App.onRouteChanged(async ({ path, template }) => {
        const isGraph = template === '/graph' || (path || '').split('?')[0] === '/graph';
        if (!isGraph) {
          prevPath = path;
          // encaixado: o grafo local acompanha a página aberta
          const m = docked && isVisible && (path || '').match(/^\/page\/([^?]+)/);
          if (m) followPage(decodeURIComponent(m[1]));
          return;
        }
        if (!S.replaceNative) return;
        open('global');
        // sai da tela do grafo nativo para não pesar por baixo
        setTimeout(() => {
          const m = prevPath && prevPath.match(/^\/page\/([^?]+)/);
          if (m) logseq.App.pushState('page', { name: decodeURIComponent(m[1]) });
          else logseq.App.pushState('home');
        }, 50);
      });
    } catch (e) { console.warn(PID, 'onRouteChanged unavailable', e); }

    // "Grafo da página" na barra lateral direita → troca pelo grafo local deste plugin
    let sidebarBusy = false;
    setInterval(async () => {
      if (sidebarBusy) return;
      // encaixado: fecha junto com a barra lateral e acompanha a largura dela
      if (docked && isVisible) {
        try {
          const open_ = await logseq.App.getStateFromStore('ui/sidebar-open?');
          // aberto = true; fechado chega como false/null
          if (open_ !== true) { hide(); return; }
          const w = await logseq.App.getStateFromStore('ui/sidebar-width');
          if (w != null && w !== dockWidth) { dockWidth = w; applyLayout(); }
        } catch (e) { /* ignore */ }
      }
      if (!S.replaceNative) return;
      let items;
      try { items = await logseq.App.getStateFromStore('sidebar/blocks'); } catch (e) { return; }
      if (!Array.isArray(items)) return;
      // a API devolve o tipo como "pageGraph" (ou "page-graph" em outras versões)
      const typeOf = (it) => String(it[2]).toLowerCase().replace(/[^a-z]/g, '');
      const isPG = (it) => Array.isArray(it) && typeOf(it) === 'pagegraph';
      const pg = items.find(isPG);
      if (!pg) return;
      sidebarBusy = true;
      try {
        const others = items.filter((it) => !isPG(it));
        const simple = others.every((it) => /^[a-z]+$/.test(String(it[2])));
        if (!others.length || simple) {
          // remove só o grafo nativo e mantém o resto da barra lateral
          await logseq.App.setStateFromStore('sidebar/blocks', others);
        } else {
          // limpa e reabre os outros itens (páginas/blocos) na mesma ordem
          await logseq.App.clearRightSidebarBlocks();
          for (const it of others.slice().reverse()) {
            const type = String(it[2]).replace(/^:/, '');
            if ((type === 'block' || type === 'page' || type === 'block-ref') && it[1] != null) {
              try { await logseq.Editor.openInRightSidebar(it[1]); } catch (e) { /* ignore */ }
            }
          }
        }
        await openDocked(pg[1]);
      } catch (e) {
        console.warn(PID, 'page graph swap failed', e);
      } finally {
        sidebarBusy = false;
      }
    }, 800);

    await computeColors();
    console.info(PID, 'loaded');
  }

  logseq.ready(main).catch(console.error);
})();
