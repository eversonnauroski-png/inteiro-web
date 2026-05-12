import { supabase } from './supabase.js';

// ── Estado ────────────────────────────────────────────────────
let userId = null;
let verbetes = [], filmes = [], livros = [];
let acessosIds = new Set();
let dataLoaded = false;
let pendingOpen = null; // verbete a auto-abrir

// ── Mapeamento estado → verbete ───────────────────────────────
const ESTADO_VERBETE = {
  'Preocupado(a)':  'Angústia',
  'Leve':           'Pulsão',
  'Angustiado(a)':  'Angústia',
  'Esperançoso(a)': 'Sublimação',
  'Confuso(a)':     'Inconsciente',
  'Inseguro(a)':    'Narcisismo',
  'Com raiva':      'Repressão',
  'Desanimado(a)':  'Pulsão de morte',
  'Outros':         'Sintoma',
};

// ── Init (lazy) ───────────────────────────────────────────────
export async function initRepertorio(abrirNome = null) {
  if (abrirNome) pendingOpen = abrirNome;

  const { data: { user } } = await supabase.auth.getUser();
  userId = user?.id;

  if (!dataLoaded) {
    const [vR, fR, lR] = await Promise.all([
      supabase.from('repertorio_conteudos').select('*').eq('tipo', 'verbete').order('titulo'),
      supabase.from('repertorio_conteudos').select('*').eq('tipo', 'filme').order('titulo'),
      supabase.from('repertorio_conteudos').select('*').eq('tipo', 'livro').order('titulo'),
    ]);

    verbetes = vR.data ?? [];
    filmes   = fR.data ?? [];
    livros   = lR.data ?? [];
    dataLoaded = true;
    renderVocabulario();
  }

  await refreshAcessos();
  atualizarTodosProgress();

  if (pendingOpen) {
    const nome = pendingOpen;
    pendingOpen = null;
    switchSubTab('vocabulario');
    const v = verbetes.find(v => v.titulo?.toLowerCase().includes(nome.toLowerCase()));
    if (v) {
      const el = document.querySelector(`.rep-item[data-repid="${CSS.escape(String(v.id))}"][data-prefix="voc"]`);
      if (el) setTimeout(() => toggleItem(el), 200);
    }
  }
}

async function refreshAcessos() {
  if (!userId) return;
  const { data } = await supabase
    .from('repertorio_acessos')
    .select('conteudo_id')
    .eq('user_id', userId);
  acessosIds = new Set((data ?? []).map(a => String(a.conteudo_id)));
  document.querySelectorAll('.rep-item').forEach(el => {
    const checkEl = el.querySelector('.rep-check');
    if (checkEl) checkEl.style.display = acessosIds.has(el.dataset.repid) ? 'inline' : 'none';
  });
}

// ── Sub-abas ──────────────────────────────────────────────────
window.switchSubTab = function (tab) {
  document.querySelectorAll('.rep-content').forEach(el => el.classList.remove('active'));
  document.querySelectorAll('.rep-subtab').forEach(el => el.classList.remove('active'));
  document.getElementById(`rep-${tab}`)?.classList.add('active');
  document.querySelector(`.rep-subtab[data-subtab="${tab}"]`)?.classList.add('active');

  // Renderiza sempre se os dados já carregaram e a lista está vazia ou só tem "Nenhum"
  const cinLista = document.getElementById('cin-lista');
  const leiLista = document.getElementById('lei-lista');
  if (tab === 'cinema' && dataLoaded && filmes.length > 0 &&
      (!cinLista.innerHTML.trim() || cinLista.querySelector('p.text-muted'))) renderCinema();
  if (tab === 'leituras' && dataLoaded && livros.length > 0 &&
      (!leiLista.innerHTML.trim() || leiLista.querySelector('p.text-muted'))) renderLeituras();
};

// ── Vocabulário ───────────────────────────────────────────────
function renderVocabulario() {
  const lista = document.getElementById('voc-lista');
  if (!verbetes.length) { lista.innerHTML = '<p class="text-sm text-muted">Nenhum verbete encontrado.</p>'; return; }

  lista.innerHTML = verbetes.map(v => `
    <div class="rep-item" id="voc-${v.id}" data-repid="${v.id}" data-prefix="voc">
      <div class="rep-item-header">
        <div style="display:flex;align-items:center;gap:10px;flex:1;min-width:0">
          <span class="rep-item-titulo">${v.titulo ?? '—'}</span>
        </div>
        <div style="display:flex;align-items:center;gap:8px;flex-shrink:0">
          <span class="rep-check" id="check-${v.id}" style="${acessosIds.has(String(v.id)) ? '' : 'display:none'}">✓</span>
          <span class="rep-chevron">▾</span>
        </div>
      </div>
      <div class="rep-item-body" id="vbody-${v.id}">
        ${v.conceito  ? `<p class="voc-conceito">${v.conceito}</p>` : ''}
        ${v.exemplo   ? `<div class="voc-exemplo"><em>${v.exemplo}</em></div>` : ''}
        ${v.reflexao  ? `<p class="voc-reflexao"><strong>Reflexão:</strong> ${v.reflexao}</p>` : ''}
        ${v.referencia_abnt ? `<p class="voc-referencia">${v.referencia_abnt}</p>` : ''}
        <button class="btn btn--outline" style="margin-top:14px;padding:10px 16px;font-size:13px;width:auto"
          data-diario="${escapar(v.titulo)}">
          Registrar no diário
        </button>
      </div>
    </div>
  `).join('');

  if (lista.dataset.bound !== 'true') {
    lista.addEventListener('click', function(e) {
      const diarioBtn = e.target.closest('[data-diario]');
      if (diarioBtn) { e.stopPropagation(); abrirNoDiario(diarioBtn.dataset.diario); return; }
      const item = e.target.closest('.rep-item');
      if (item) toggleItem(item);
    });
    lista.dataset.bound = 'true';
  }

  atualizarProgress('voc', verbetes, 'verbetes');
}

// ── Cinema ────────────────────────────────────────────────────
function renderCinema() {
  const lista = document.getElementById('cin-lista');
  if (!filmes.length) { lista.innerHTML = '<p class="text-sm text-muted">Nenhum filme encontrado.</p>'; return; }

  const grupos = {};
  filmes.forEach(f => {
    const trilha = f.trilha ?? (Array.isArray(f.tema_tags) ? f.tema_tags[0] : null) ?? 'Outros';
    (grupos[trilha] = grupos[trilha] ?? []).push(f);
  });

  lista.innerHTML = Object.entries(grupos).map(([trilha, items]) => `
    <div class="cin-grupo">
      <div class="cin-grupo-label">${trilha}</div>
      <div class="stack stack--2">
        ${items.map(f => `
          <div class="rep-item" id="cin-${f.id}" data-repid="${f.id}" data-prefix="cin">
            <div class="rep-item-header">
              <div style="flex:1;min-width:0">
                <div class="rep-item-titulo">${f.titulo ?? '—'}</div>
                ${f.subtitulo ? `<div class="rep-item-sub">${f.subtitulo}</div>` : ''}
                ${f.descricao ? `<div class="rep-item-desc">${f.descricao}</div>` : ''}
              </div>
              <div style="display:flex;align-items:center;gap:8px;flex-shrink:0">
                <span class="rep-check" id="check-${f.id}" style="${acessosIds.has(String(f.id)) ? '' : 'display:none'}">✓</span>
                <span class="rep-chevron">▾</span>
              </div>
            </div>
            <div class="rep-item-body" id="vbody-${f.id}">
              ${f.resenha ? `<p class="voc-conceito">${f.resenha}</p>` : ''}
              ${f.pergunta_reflexao ? `<div class="voc-exemplo"><em>${f.pergunta_reflexao}</em></div>` : ''}
            </div>
          </div>
        `).join('')}
      </div>
    </div>
  `).join('');

  if (lista.dataset.bound !== 'true') {
    lista.addEventListener('click', function(e) {
      const item = e.target.closest('.rep-item');
      if (item) toggleItem(item);
    });
    lista.dataset.bound = 'true';
  }

  atualizarProgress('cin', filmes, 'filmes');
}

// ── Leituras ──────────────────────────────────────────────────
async function renderLeituras() {
  const lista     = document.getElementById('lei-lista');
  const destaqueEl = document.getElementById('lei-destaque');

  if (!livros.length) { lista.innerHTML = '<p class="text-sm text-muted">Nenhum livro encontrado.</p>'; return; }

  // Livro recomendado por matching de tags do diário
  let destaque = null;
  if (userId) {
    const { data: entradas } = await supabase
      .from('diario_entradas')
      .select('tags')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(15);

    const userTags = new Set();
    (entradas ?? []).forEach(e => (e.tags ?? []).forEach(t => userTags.add(t.toLowerCase())));

    if (userTags.size > 0) {
      destaque = livros.find(l =>
        (l.tema_tags ?? []).some(t => userTags.has(t.toLowerCase()))
      );
    }
  }
  if (!destaque) destaque = livros[0];

  if (destaque && destaqueEl) {
    destaqueEl.innerHTML = `
      <div class="lei-destaque rep-item" id="lei-${destaque.id}" data-repid="${destaque.id}" data-prefix="lei">
        <div class="lei-destaque-badge">Recomendado para você</div>
        <div class="rep-item-header" style="align-items:flex-start">
          <div style="flex:1;min-width:0">
            <div class="lei-destaque-titulo">${destaque.titulo ?? '—'}</div>
            ${destaque.autor ? `<div class="rep-item-sub">${destaque.autor}</div>` : ''}
          </div>
          <div style="display:flex;align-items:center;gap:8px;flex-shrink:0">
            ${dificuldadeBadge(destaque.dificuldade)}
            <span class="rep-check" id="check-${destaque.id}" style="${acessosIds.has(String(destaque.id)) ? '' : 'display:none'}">✓</span>
            <span class="rep-chevron">▾</span>
          </div>
        </div>
        <div class="rep-item-body" id="vbody-${destaque.id}">
          ${destaque.resenha ? `<p class="voc-conceito">${destaque.resenha}</p>` : ''}
          ${destaque.pergunta_reflexao ? `<div class="voc-exemplo"><em>${destaque.pergunta_reflexao}</em></div>` : ''}
        </div>
      </div>
    `;
    if (destaqueEl.dataset.bound !== 'true') {
      destaqueEl.addEventListener('click', function(e) {
        const item = e.target.closest('.rep-item');
        if (item) toggleItem(item);
      });
      destaqueEl.dataset.bound = 'true';
    }
  }

  lista.innerHTML = livros
    .filter(l => String(l.id) !== String(destaque?.id))
    .map(l => `
      <div class="rep-item" id="lei-${l.id}" data-repid="${l.id}" data-prefix="lei">
        <div class="rep-item-header">
          <div style="flex:1;min-width:0">
            <div class="rep-item-titulo">${l.titulo ?? '—'}</div>
            ${l.autor ? `<div class="rep-item-sub">${l.autor}</div>` : ''}
          </div>
          <div style="display:flex;align-items:center;gap:8px;flex-shrink:0">
            ${dificuldadeBadge(l.dificuldade)}
            <span class="rep-check" id="check-${l.id}" style="${acessosIds.has(String(l.id)) ? '' : 'display:none'}">✓</span>
            <span class="rep-chevron">▾</span>
          </div>
        </div>
        <div class="rep-item-body" id="vbody-${l.id}">
          ${l.resenha ? `<p class="voc-conceito">${l.resenha}</p>` : ''}
          ${l.pergunta_reflexao ? `<div class="voc-exemplo"><em>${l.pergunta_reflexao}</em></div>` : ''}
        </div>
      </div>
    `).join('');

  if (lista.dataset.bound !== 'true') {
    lista.addEventListener('click', function(e) {
      const item = e.target.closest('.rep-item');
      if (item) toggleItem(item);
    });
    lista.dataset.bound = 'true';
  }

  atualizarProgress('lei', livros, 'leituras');
}

// ── Toggle item ───────────────────────────────────────────────
async function toggleItem(item) {
  if (!item || !item.dataset) return;
  const wasOpen = item.classList.contains('open');

  const container = item.closest('.rep-content') ?? document;
  container.querySelectorAll('.rep-item.open').forEach(el => el.classList.remove('open'));

  if (!wasOpen) {
    item.classList.add('open');
    setTimeout(() => item.scrollIntoView({ behavior: 'smooth', block: 'nearest' }), 50);
    const id = item.dataset.repid;
    if (userId && !acessosIds.has(id)) {
      acessosIds.add(id);
      const checkEl = item.querySelector('.rep-check');
      if (checkEl) checkEl.style.display = 'inline';
      await registrarAcesso(id);
      atualizarTodosProgress();
    }
  }
}
window.rep_toggle = toggleItem;

async function registrarAcesso(conteudoId) {
  const normalizedId = /^[0-9]+$/.test(String(conteudoId))
    ? Number(conteudoId)
    : String(conteudoId);
  await supabase.from('repertorio_acessos').upsert(
    { user_id: userId, conteudo_id: normalizedId },
    { onConflict: 'user_id,conteudo_id' }
  );
}

// ── Progress ──────────────────────────────────────────────────
function atualizarProgress(key, items, label) {
  const total = items.length;
  const lidos = items.filter(i => acessosIds.has(String(i.id))).length;
  const pct   = total > 0 ? Math.round((lidos / total) * 100) : 0;

  const fill  = document.getElementById(`prog-${key}-fill`);
  const lbl   = document.getElementById(`prog-${key}-label`);
  if (fill) fill.style.width = `${pct}%`;
  if (lbl)  lbl.textContent  = `${lidos} de ${total} ${label}`;
}

function atualizarTodosProgress() {
  atualizarProgress('voc', verbetes, 'verbetes');
  atualizarProgress('cin', filmes,   'filmes');
  atualizarProgress('lei', livros,   'leituras');
  exposeProgressoGeral();
}

function exposeProgressoGeral() {
  const calc = arr => arr.length ? (arr.filter(i => acessosIds.has(String(i.id))).length / arr.length) * 100 : 0;
  window._progressoGeral = Math.round((calc(verbetes) + calc(filmes) + calc(livros)) / 3);
}

// ── Abrir verbete via "Ler agora" ─────────────────────────────
window.abrirVerbeteNoRepertorio = function (nome) {
  window.navTo('repertorio');
  window._initRepertorio(nome);
};

window._initRepertorio = function (nome) {
  if (dataLoaded) {
    switchSubTab('vocabulario');
    const v = verbetes.find(v => v.titulo?.toLowerCase().includes(nome.toLowerCase()));
    if (v) {
      const el = document.querySelector(`.rep-item[data-repid="${CSS.escape(String(v.id))}"][data-prefix="voc"]`);
      if (el) setTimeout(() => toggleItem(el), 200);
    }
  } else {
    initRepertorio(nome);
  }
};

// ── Abrir no diário ───────────────────────────────────────────
window.abrirNoDiario = function (titulo) {
  const prompt = `Você acabou de ler sobre "${titulo}". O que esse conceito desperta em você?`;
  window.navTo('diario');
  if (window.d_preencherPrompt) window.d_preencherPrompt(prompt);
};

// ── Buscar verbete para sugestão ──────────────────────────────
export async function buscarVerbeteParaEstado(estado) {
  const nome = ESTADO_VERBETE[estado] ?? 'Sintoma';
  if (dataLoaded && verbetes.length) {
    return verbetes.find(v => v.titulo?.toLowerCase().includes(nome.toLowerCase())) ?? null;
  }
  const { data } = await supabase
    .from('repertorio_conteudos')
    .select('id, titulo, conceito')
    .eq('tipo', 'verbete')
    .ilike('titulo', `%${nome}%`)
    .single();
  return data;
}

// ── Helpers ───────────────────────────────────────────────────
function dificuldadeBadge(dif) {
  if (!dif) return '';
  const cls = dif === 'Acessível' ? 'badge-acessivel' : dif === 'Denso' ? 'badge-denso' : 'badge-medio';
  return `<span class="rep-badge ${cls}">${dif}</span>`;
}

function escapar(str) {
  return (str ?? '').replace(/'/g, "\\'").replace(/"/g, '&quot;');
}
