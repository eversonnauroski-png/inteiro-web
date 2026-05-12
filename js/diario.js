import { supabase } from './supabase.js';

// ── Estado ────────────────────────────────────────────────────
const selectedTags = new Set();
let promptCache = null;

// ── Init (chamado ao entrar na aba) ──────────────────────────
export async function initDiario() {
  await Promise.all([
    carregarPrompt(),
    carregarEntradas(),
    carregarTagsFrequentes(),
  ]);
}

// ── Prompt ────────────────────────────────────────────────────
async function carregarPrompt() {
  const el = document.getElementById('d-prompt-text');
  if (promptCache) { el.textContent = promptCache; return; }

  const hoje = new Date().toISOString().split('T')[0];
  const { data } = await supabase
    .from('prompts')
    .select('texto')
    .lte('data_exibicao', hoje)
    .order('data_exibicao', { ascending: false })
    .limit(1)
    .single();

  promptCache = data?.texto ?? 'O que está presente em você agora?';
  el.textContent = promptCache;
}

// ── Pré-preencher prompt (chamado pelo Repertório) ────────────
window.d_preencherPrompt = function (texto) {
  const el = document.getElementById('d-prompt-text');
  if (el) el.textContent = texto;
  const ta = document.getElementById('d-textarea');
  if (ta) { ta.focus(); ta.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
};

// ── Textarea helpers ──────────────────────────────────────────
window.d_onInput = function () {
  const val = document.getElementById('d-textarea').value;
  document.getElementById('d-btn-save').disabled = val.trim().length < 3;
  document.getElementById('d-char-count').textContent = val.length > 0 ? `${val.length}` : '';
};

// ── Tags frequentes ───────────────────────────────────────────
async function carregarTagsFrequentes() {
  const { data } = await supabase
    .from('diario_entradas')
    .select('tags')
    .order('created_at', { ascending: false })
    .limit(30);

  if (!data?.length) return;

  const freq = {};
  data.forEach(e => (e.tags ?? []).forEach(t => { freq[t] = (freq[t] ?? 0) + 1; }));
  const sorted = Object.entries(freq).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([t]) => t);

  renderTagsFrequentes(sorted);
}

function renderTagsFrequentes(tags) {
  const el = document.getElementById('d-freq-tags');
  if (!tags.length) { el.innerHTML = ''; return; }

  el.innerHTML = `
    <p class="text-sm text-muted" style="margin-bottom:4px">Temas frequentes</p>
    <div class="d-tags-row">
      ${tags.map(t => `<button class="d-tag" data-tag="${t}" onclick="d_toggleTag('${t}')">${t}</button>`).join('')}
    </div>
  `;
}

window.d_toggleTag = function (tag) {
  const btn = document.querySelector(`.d-tag[data-tag="${tag}"]`);
  if (selectedTags.has(tag)) {
    selectedTags.delete(tag);
    btn?.classList.remove('selected');
  } else {
    selectedTags.add(tag);
    btn?.classList.add('selected');
  }
};

// ── Salvar entrada ────────────────────────────────────────────
window.d_salvar = async function () {
  const texto = document.getElementById('d-textarea').value.trim();
  if (texto.length < 3) return;

  const tags   = [...selectedTags];
  const preview = texto.slice(0, 80) + (texto.length > 80 ? '…' : '');
  const btn     = document.getElementById('d-btn-save');
  const spinner = document.getElementById('d-spinner');

  btn.disabled = true;
  spinner.classList.add('visible');
  hideAlert('d-alert');

  try {
    const { data, error } = await supabase.functions.invoke('encrypt-entry', {
      body: { texto, tags },
    });
    if (error) throw error;

    // Tenta persistir preview para exibição na lista
    if (data?.id) {
      await supabase.from('diario_entradas')
        .update({ preview })
        .eq('id', data.id);
    }

    // Reset
    document.getElementById('d-textarea').value = '';
    document.getElementById('d-char-count').textContent = '';
    selectedTags.clear();
    document.querySelectorAll('.d-tag.selected').forEach(b => b.classList.remove('selected'));
    btn.disabled = true;

    showAlert('d-alert', 'Entrada salva.', 'success');
    setTimeout(() => hideAlert('d-alert'), 2500);
    await Promise.all([carregarEntradas(), carregarTagsFrequentes()]);

  } catch (err) {
    showAlert('d-alert', err.message ?? 'Erro ao salvar. Tente novamente.');
  } finally {
    spinner.classList.remove('visible');
    if (document.getElementById('d-textarea').value.trim().length >= 3) btn.disabled = false;
  }
};

// ── Carregar entradas ─────────────────────────────────────────
async function carregarEntradas() {
  const el = document.getElementById('d-entradas');
  el.innerHTML = '<p class="text-sm text-muted">Carregando…</p>';

  const { data, error } = await supabase
    .from('diario_entradas')
    .select('id, created_at, tags, preview')
    .order('created_at', { ascending: false })
    .limit(10);

  if (error || !data?.length) {
    el.innerHTML = '<p class="text-sm text-muted">Nenhuma entrada ainda.</p>';
    return;
  }

  el.innerHTML = data.map(entry => renderEntryCard(entry)).join('');
}

function renderEntryCard(entry) {
  const data   = formatarData(entry.created_at);
  const tags   = (entry.tags ?? []);
  const preview = entry.preview ?? '• • •';
  const temPreview = entry.preview && entry.preview.length > 0;

  const tagsHtml = tags.length
    ? `<div class="d-entry-tags">${tags.map(t => `<span class="d-entry-tag">${t}</span>`).join('')}</div>`
    : '';

  return `
    <div class="d-entry" id="entry-${entry.id}" onclick="d_toggleEntry('${entry.id}')">
      <div class="d-entry-header">
        <span class="d-entry-date">${data}</span>
        ${temPreview ? `<span class="d-entry-chevron">▾</span>` : `<span class="d-entry-lock">🔒</span>`}
      </div>
      ${tagsHtml}
      <div class="d-entry-preview">${preview}</div>
      ${temPreview ? `<div class="d-entry-body">${preview}</div>` : ''}
    </div>
  `;
}

window.d_toggleEntry = function (id) {
  const el = document.getElementById(`entry-${id}`);
  if (!el) return;
  const body = el.querySelector('.d-entry-body');
  if (!body) return;
  el.classList.toggle('open');
  const preview = el.querySelector('.d-entry-preview');
  if (el.classList.contains('open')) {
    preview.style.display = 'none';
  } else {
    preview.style.display = '';
  }
};

// ── Utils ─────────────────────────────────────────────────────
function formatarData(iso) {
  const d = new Date(iso);
  return d.toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}

function showAlert(id, msg, type = 'error') {
  const el = document.getElementById(id);
  el.textContent = msg;
  el.className = `alert alert--${type} visible`;
}

function hideAlert(id) {
  document.getElementById(id)?.classList.remove('visible');
}
