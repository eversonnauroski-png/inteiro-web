import { supabase } from './supabase.js';
import { signOut }   from './auth.js';

let userId = null;
let authUser = null;

// ── Init ──────────────────────────────────────────────────────
export async function initPerfil() {
  const { data: { user } } = await supabase.auth.getUser();
  authUser = user;
  userId   = user?.id;
  if (!userId) return;

  const [dbUser, diarCount, acessos, totais, notifConfig, cfg] = await Promise.all([
    buscarDBUser(),
    contarDiario(),
    buscarAcessos(),
    buscarTotaisRepertorio(),
    buscarNotifConfig(),
    buscarConfig(),
  ]);

  renderHeader(dbUser);
  renderStats(dbUser, diarCount, acessos);
  renderProgresso(acessos, totais);
  renderMenu(notifConfig, dbUser, cfg);
}

// ── Queries ───────────────────────────────────────────────────
async function buscarDBUser() {
  const { data } = await supabase.from('users').select('*').eq('id', userId).single();
  return data;
}

async function contarDiario() {
  const { count } = await supabase
    .from('diario_entradas')
    .select('*', { count: 'exact', head: true })
    .eq('user_id', userId);
  return count ?? 0;
}

async function buscarAcessos() {
  const { data: acessos } = await supabase
    .from('repertorio_acessos')
    .select('conteudo_id')
    .eq('user_id', userId);
  if (!acessos?.length) return { verbetes: 0, filmes: 0, livros: 0 };

  const ids = acessos.map(a => a.conteudo_id);
  const { data: conteudos } = await supabase
    .from('repertorio_conteudos')
    .select('id, tipo')
    .in('id', ids);

  return {
    verbetes: conteudos?.filter(c => c.tipo === 'verbete').length ?? 0,
    filmes:   conteudos?.filter(c => c.tipo === 'filme').length   ?? 0,
    livros:   conteudos?.filter(c => c.tipo === 'livro').length   ?? 0,
  };
}

async function buscarTotaisRepertorio() {
  const [vR, fR, lR] = await Promise.all([
    supabase.from('repertorio_conteudos').select('*', { count: 'exact', head: true }).eq('tipo', 'verbete'),
    supabase.from('repertorio_conteudos').select('*', { count: 'exact', head: true }).eq('tipo', 'filme'),
    supabase.from('repertorio_conteudos').select('*', { count: 'exact', head: true }).eq('tipo', 'livro'),
  ]);
  return { verbetes: vR.count ?? 42, filmes: fR.count ?? 0, livros: lR.count ?? 0 };
}

async function buscarNotifConfig() {
  const { data } = await supabase
    .from('notif_config')
    .select('tipo, ativo')
    .eq('user_id', userId);
  const map = {};
  (data ?? []).forEach(n => { map[n.tipo] = n.ativo; });
  return map;
}

async function buscarConfig() {
  const { data } = await supabase.from('config').select('agenda_url, whatsapp_url').single();
  return data;
}

// ── Render: Header ────────────────────────────────────────────
function renderHeader(dbUser) {
  const nome     = dbUser?.nome || authUser?.user_metadata?.nome || authUser?.email?.split('@')[0] || 'Você';
  const inicial  = nome.charAt(0).toUpperCase();
  const criadoEm = dbUser?.created_at || authUser?.created_at;
  const desde    = criadoEm
    ? new Date(criadoEm).toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })
    : '—';

  document.getElementById('perf-header').innerHTML = `
    <div class="perf-header-wrap">
      <div class="perf-avatar">${inicial}</div>
      <div class="perf-nome">${nome}</div>
      <div class="perf-subtitulo">Paciente ativo · desde ${desde}</div>
    </div>`;
}

// ── Render: Stats ─────────────────────────────────────────────
function renderStats(dbUser, diario, acessos) {
  const dias = dbUser?.dias_engajamento ?? 0;
  document.getElementById('perf-stats').innerHTML = `
    <div class="perf-stats-row">
      ${statCard(dias,           'dias no app')}
      ${statCard(diario,         'entradas')}
      ${statCard(acessos.verbetes, 'verbetes')}
    </div>`;
}

function statCard(num, label) {
  return `
    <div class="perf-stat-card">
      <div class="perf-stat-num">${num}</div>
      <div class="perf-stat-label">${label}</div>
    </div>`;
}

// ── Render: Progresso Repertório ──────────────────────────────
function renderProgresso(acessos, totais) {
  const pct = (lidos, total) => total > 0 ? Math.round((lidos / total) * 100) : 0;
  const pVoc = pct(acessos.verbetes, totais.verbetes);
  const pCin = pct(acessos.filmes,   totais.filmes);
  const pLei = pct(acessos.livros,   totais.livros);
  const geral = Math.round((pVoc + pCin + pLei) / 3);

  document.getElementById('perf-progresso').innerHTML = `
    <div class="perf-prog-card">
      <div class="section-label" style="margin-bottom:16px">Repertório</div>
      ${progItem('Vocabulário', acessos.verbetes, totais.verbetes, pVoc)}
      ${progItem('Cinema',      acessos.filmes,   totais.filmes,   pCin)}
      ${progItem('Leituras',    acessos.livros,   totais.livros,   pLei)}
      <div class="perf-prog-geral">
        <div class="perf-prog-geral-label">
          <span>Progresso geral</span>
          <span class="perf-prog-geral-pct">${geral}%</span>
        </div>
        <div class="rep-progress-bar" style="height:4px">
          <div class="rep-progress-fill" style="width:${geral}%;transition-delay:400ms"></div>
        </div>
      </div>
    </div>`;
}

function progItem(label, lidos, total, pct) {
  if (total === 0) return '';
  return `
    <div class="perf-prog-item">
      <div class="perf-prog-row">
        <span class="perf-prog-label">${label}</span>
        <span class="perf-prog-count">${lidos} / ${total}</span>
      </div>
      <div class="rep-progress-bar">
        <div class="rep-progress-fill" style="width:${pct}%"></div>
      </div>
    </div>`;
}

// ── Render: Menu ──────────────────────────────────────────────
function renderMenu(notif, dbUser, cfg) {
  const link = `${location.origin}/?ref=${(userId ?? '').slice(0, 8)}`;
  const whats = cfg?.whatsapp_url
    ?? `https://wa.me/55?text=${encodeURIComponent('Olá! Gostaria de presentear uma sessão para alguém especial.')}`;

  document.getElementById('perf-menu').innerHTML = `
    <div class="perf-menu-list">

      ${menuItem('notificacoes', 'Notificações', `
        <div class="perf-notif-list">
          ${notifToggle('reflexao_diaria',   'Reflexão diária',    notif)}
          ${notifToggle('lembrete_sessao',   'Lembrete de sessão', notif)}
          ${notifToggle('marcos',            'Marcos e conquistas',notif)}
        </div>
      `)}

      ${menuItem('indicacao', 'Indicar alguém', `
        <p style="font-size:14px;color:var(--color-text-muted);margin-bottom:14px;line-height:1.6">
          Compartilhe seu link pessoal. Quem se cadastrar através dele será associado ao seu terapeuta automaticamente.
        </p>
        <div class="perf-indicacao-link">${link}</div>
        <button class="btn btn--outline" style="margin-top:12px;padding:10px 16px;font-size:13px;width:auto"
          onclick="compartilharLink('${link}')">
          Compartilhar link
        </button>
      `)}

      ${menuItem('presentear', 'Presentear uma sessão', `
        <p style="font-size:14px;color:var(--color-text-muted);margin-bottom:16px;line-height:1.6">
          Você pode presentear uma sessão com o seu terapeuta para alguém especial. Entre em contato para combinar os detalhes.
        </p>
        <a href="${whats}" target="_blank" rel="noopener" class="btn btn--outline"
          style="padding:10px 16px;font-size:13px;width:auto;display:inline-flex;gap:8px">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
            <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
          </svg>
          Falar com o terapeuta
        </a>
      `)}

      ${menuItem('privacidade', 'Privacidade', `
        <p style="font-size:14px;color:var(--color-text-muted);line-height:1.7">
          Suas entradas no diário são criptografadas com AES-256-GCM antes de serem armazenadas.
          Apenas você tem acesso ao conteúdo — nem mesmo o terapeuta ou a equipe do Inteiro consegue ler suas anotações.
        </p>
        <p style="font-size:13px;color:var(--color-text-dim);margin-top:12px;line-height:1.6">
          Seus dados de uso (dias ativos, sessões, verbetes lidos) são compartilhados com seu terapeuta para apoiar o acompanhamento clínico.
        </p>
      `)}

    </div>

    <div class="perf-sair">
      <button class="btn btn--ghost" style="color:#f87171;width:auto;padding:12px 0" onclick="perf_sair()">
        Sair da conta
      </button>
    </div>`;
}

function menuItem(id, label, body) {
  return `
    <div class="perf-menu-item" onclick="perfMenu_toggle('${id}')">
      <div class="perf-menu-item-header">
        <span class="perf-menu-label">${label}</span>
        <span class="rep-chevron" id="chev-${id}">›</span>
      </div>
      <div class="perf-panel" id="panel-${id}">${body}</div>
    </div>`;
}

function notifToggle(tipo, label, notif) {
  const ativo = notif[tipo] ?? false;
  return `
    <div class="perf-notif-row">
      <span class="perf-notif-label">${label}</span>
      <button class="perf-toggle ${ativo ? 'on' : ''}" id="toggle-${tipo}"
        onclick="event.stopPropagation();toggleNotif('${tipo}')"></button>
    </div>`;
}

// ── Ações ─────────────────────────────────────────────────────
window.perfMenu_toggle = function (id) {
  const panel = document.getElementById(`panel-${id}`);
  const chev  = document.getElementById(`chev-${id}`);
  if (!panel) return;

  const open = panel.classList.toggle('open');

  // Fechar outros
  document.querySelectorAll('.perf-panel.open').forEach(p => {
    if (p.id !== `panel-${id}`) {
      p.classList.remove('open');
      const c = document.getElementById(`chev-${p.id.replace('panel-', '')}`);
      if (c) c.style.transform = '';
    }
  });

  if (chev) chev.style.transform = open ? 'rotate(90deg)' : '';
};

window.toggleNotif = async function (tipo) {
  const btn  = document.getElementById(`toggle-${tipo}`);
  const ativo = !btn.classList.contains('on');
  btn.classList.toggle('on', ativo);
  await supabase
    .from('notif_config')
    .update({ ativo })
    .eq('user_id', userId)
    .eq('tipo', tipo);
};

window.compartilharLink = async function (link) {
  if (navigator.share) {
    try {
      await navigator.share({
        title: 'Inteiro',
        text:  'Conheça o Inteiro, meu espaço de acompanhamento terapêutico.',
        url:   link,
      });
      return;
    } catch (_) { /* fallback */ }
  }
  await navigator.clipboard.writeText(link);
  const btn = document.querySelector('.perf-indicacao-link + button') ??
              document.querySelector('[onclick*="compartilharLink"]');
  if (btn) {
    const orig = btn.textContent;
    btn.textContent = 'Link copiado!';
    setTimeout(() => { btn.textContent = orig; }, 2000);
  }
};

window.perf_sair = signOut;
