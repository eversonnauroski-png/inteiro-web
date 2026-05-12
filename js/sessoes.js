import { supabase } from './supabase.js';

let userId = null;
let agendaUrl = '';

// ── Init (lazy) ───────────────────────────────────────────────
export async function initSessoes() {
  const { data: { user } } = await supabase.auth.getUser();
  userId = user?.id;
  if (!userId) return;

  const [proxima, registro, cfg, historico] = await Promise.all([
    buscarProxima(),
    buscarParaRegistro(),
    buscarConfig(),
    buscarHistorico(),
  ]);

  agendaUrl = cfg?.agenda_url ?? '';

  renderProxima(proxima);
  renderRegistro(registro, proxima);
  renderHistorico(historico);
}

// ── Queries ───────────────────────────────────────────────────
async function buscarProxima() {
  const { data } = await supabase
    .from('sessoes')
    .select('*')
    .eq('user_id', userId)
    .gt('data_hora', new Date().toISOString())
    .order('data_hora', { ascending: true })
    .limit(1)
    .single();
  return data;
}

async function buscarParaRegistro() {
  const agora  = new Date();
  const inicio = new Date(agora.getTime() - 4 * 60 * 60 * 1000);
  const { data } = await supabase
    .from('sessoes')
    .select('*')
    .eq('user_id', userId)
    .gte('data_hora', inicio.toISOString())
    .lte('data_hora', agora.toISOString())
    .order('data_hora', { ascending: false })
    .limit(1)
    .single();
  return data;
}

async function buscarConfig() {
  const { data } = await supabase.from('config').select('agenda_url').single();
  return data;
}

async function buscarHistorico() {
  const { data } = await supabase
    .from('sessoes')
    .select('*')
    .eq('user_id', userId)
    .lt('data_hora', new Date().toISOString())
    .order('data_hora', { ascending: false })
    .limit(10);
  return data ?? [];
}

// ── Render: Próxima sessão ────────────────────────────────────
function renderProxima(sessao) {
  const el = document.getElementById('sess-proxima-wrap');

  if (!sessao) {
    el.innerHTML = `
      <div>
        <div class="section-label">Próxima sessão</div>
        <div class="card text-center" style="padding:32px 20px">
          <p class="text-muted" style="font-size:14px">Nenhuma sessão agendada.</p>
          <p class="text-sm" style="color:var(--color-text-dim);margin-top:6px">Use o botão abaixo para verificar disponibilidade.</p>
        </div>
      </div>`;
    return;
  }

  const d     = new Date(sessao.data_hora);
  const dia   = d.getDate();
  const mes   = d.toLocaleDateString('pt-BR', { month: 'long' }).toUpperCase();
  const hora  = d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  const tipo  = sessao.tipo ?? 'Sessão';
  const pre   = sessao.intencao_pre ?? '';

  el.innerHTML = `
    <div>
      <div class="section-label">Próxima sessão</div>
      <div class="sess-proxima-card">
        <div class="sess-proxima-header">
          <div class="sess-dia">${dia}</div>
          <div class="sess-info">
            <div class="sess-mes">${mes}</div>
            <div class="sess-tipo-hora">${tipo} · ${hora}</div>
          </div>
        </div>
        <div class="sess-divider"></div>
        <p class="sess-intencao-label">Com o que você quer chegar nessa sessão?</p>
        <textarea id="sess-intencao" class="d-textarea" rows="3"
          placeholder="Sua intenção para a sessão…">${pre}</textarea>
        <div style="display:flex;align-items:center;gap:12px;margin-top:12px">
          <button class="btn btn--primary" style="flex:1" onclick="salvarIntencao(${sessao.id})">
            <span id="sess-int-spinner" class="spinner"></span>
            Salvar intenção
          </button>
          <span id="sess-intencao-ok" style="display:none;color:var(--color-gold);font-size:20px;font-weight:bold;line-height:1">✓</span>
        </div>
      </div>
    </div>`;
}

// ── Render: Registro pós-sessão ───────────────────────────────
function renderRegistro(sessao, proxima) {
  const el = document.getElementById('sess-registro-wrap');

  if (sessao) {
    const d       = new Date(sessao.data_hora);
    const dataFmt = d.toLocaleDateString('pt-BR', { day: 'numeric', month: 'long' });
    const jaReg   = !!sessao.registro_pos;

    el.innerHTML = `
      <div>
        <div class="section-label">Registro pós-sessão</div>
        <div class="card stack stack--3">
          <p style="font-size:13px;color:var(--color-text-muted)">Sessão de <strong>${dataFmt}</strong></p>
          ${jaReg
            ? `<div class="alert alert--success visible">Registro salvo.</div>
               <p class="sess-reg-texto" style="font-size:14px;color:var(--color-text);line-height:1.6">${sessao.registro_pos}</p>`
            : `<textarea id="sess-reg-txt" class="d-textarea" rows="4"
                 placeholder="Como foi? O que ficou em você após essa sessão?"></textarea>
               <div id="sess-reg-alert" class="alert"></div>
               <button class="btn btn--primary" onclick="salvarRegistro(${sessao.id})">
                 <span id="sess-reg-spinner" class="spinner"></span>
                 Salvar registro
               </button>`
          }
        </div>
      </div>`;
  } else {
    const msg = proxima
      ? 'Disponível durante e até 4h após a sessão'
      : 'Nenhuma sessão recente encontrada';

    el.innerHTML = `
      <div>
        <div class="section-label">Registro pós-sessão</div>
        <div class="sess-reg-bloqueado">
          <div style="display:flex;align-items:center;gap:12px">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor"
              stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
              <rect x="3" y="11" width="18" height="11" rx="2" ry="2"/>
              <path d="M7 11V7a5 5 0 0 1 10 0v4"/>
            </svg>
            <span style="font-size:14px;color:var(--color-text-muted)">Registrar como foi a sessão</span>
          </div>
          <p style="font-size:12px;color:var(--color-text-dim);margin-top:8px;padding-left:30px">${msg}</p>
        </div>
      </div>`;
  }
}

// ── Render: Histórico ─────────────────────────────────────────
function renderHistorico(sessoes) {
  const el = document.getElementById('sess-historico');

  if (!sessoes?.length) {
    el.innerHTML = '<p class="text-sm text-muted">Nenhuma sessão realizada ainda.</p>';
    return;
  }

  el.innerHTML = sessoes.map(s => {
    const d       = new Date(s.data_hora);
    const dataFmt = d.toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', year: 'numeric' });
    const temas   = Array.isArray(s.temas) ? s.temas : [];
    const temBody = s.intencao_pre || s.registro_pos;

    return `
      <div class="sess-hist-item" id="hist-${s.id}" ${temBody ? `onclick="hist_toggle(${s.id})"` : ''}>
        <div class="sess-hist-header">
          <div style="flex:1;min-width:0">
            <div class="sess-hist-data">${dataFmt}</div>
            ${s.tipo ? `<div class="sess-hist-tipo">${s.tipo}</div>` : ''}
            ${temas.length ? `<div class="sess-hist-temas">${temas.map(t => `<span class="d-entry-tag">${t}</span>`).join('')}</div>` : ''}
          </div>
          <div style="display:flex;align-items:center;gap:8px;flex-shrink:0">
            <span class="badge-realizada">✓ Realizada</span>
            ${temBody ? `<span class="rep-chevron" id="hist-chev-${s.id}">▾</span>` : ''}
          </div>
        </div>
        ${temBody ? `
          <div class="sess-hist-body" id="hist-body-${s.id}">
            ${s.intencao_pre ? `
              <div class="sess-hist-secao">
                <div class="sess-hist-secao-label">Intenção</div>
                <p class="sess-hist-texto">${s.intencao_pre}</p>
              </div>` : ''}
            ${s.registro_pos ? `
              <div class="sess-hist-secao">
                <div class="sess-hist-secao-label">Após a sessão</div>
                <p class="sess-hist-texto">${s.registro_pos}</p>
              </div>` : ''}
          </div>` : ''}
      </div>`;
  }).join('');
}

// ── Ações ─────────────────────────────────────────────────────
window.salvarIntencao = async function (sessaoId) {
  const texto   = document.getElementById('sess-intencao')?.value ?? '';
  const btn     = document.querySelector('.sess-proxima-card .btn--primary');
  const spinner = document.getElementById('sess-int-spinner');
  if (!btn) return;

  btn.disabled = true;
  spinner?.classList.add('visible');

  const { error } = await supabase
    .from('sessoes')
    .update({ intencao_pre: texto })
    .eq('id', sessaoId)
    .eq('user_id', userId);

  btn.disabled = false;
  spinner?.classList.remove('visible');

  if (!error) {
    const ok = document.getElementById('sess-intencao-ok');
    if (ok) { ok.style.display = 'inline'; setTimeout(() => { ok.style.display = 'none'; }, 2500); }
  }
};

window.salvarRegistro = async function (sessaoId) {
  const texto   = document.getElementById('sess-reg-txt')?.value.trim() ?? '';
  if (!texto) return;

  const btn     = document.querySelector('#sess-registro-wrap .btn--primary');
  const spinner = document.getElementById('sess-reg-spinner');
  const alert   = document.getElementById('sess-reg-alert');
  btn.disabled  = true;
  spinner?.classList.add('visible');

  const { error } = await supabase
    .from('sessoes')
    .update({ registro_pos: texto, status: 'realizada' })
    .eq('id', sessaoId)
    .eq('user_id', userId);

  if (error) {
    if (alert) { alert.textContent = 'Erro ao salvar. Tente novamente.'; alert.className = 'alert alert--error visible'; }
    btn.disabled = false;
    spinner?.classList.remove('visible');
  } else {
    document.getElementById('sess-registro-wrap').innerHTML = `
      <div>
        <div class="section-label">Registro pós-sessão</div>
        <div class="alert alert--success visible">Registro salvo com sucesso.</div>
      </div>`;
    const hist = await buscarHistorico();
    renderHistorico(hist);
  }
};

window.abrirAgenda = function () {
  const url = agendaUrl || window._agendaUrl;
  if (url) window.open(url, '_blank', 'noopener');
};

window.hist_toggle = function (id) {
  const body = document.getElementById(`hist-body-${id}`);
  const chev = document.getElementById(`hist-chev-${id}`);
  const item = document.getElementById(`hist-${id}`);
  if (!body) return;
  const open = body.classList.toggle('visible');
  if (chev) chev.style.transform = open ? 'rotate(180deg)' : '';
  if (item) item.style.borderColor = open ? 'rgba(201,151,42,0.35)' : '';
};
