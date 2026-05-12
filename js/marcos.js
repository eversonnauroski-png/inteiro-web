import { supabase } from './supabase.js';

let _agendaUrl = '';
let _marcoId   = null;

// ── Configuração por tipo ─────────────────────────────────────
const MARCO_CFG = {
  '1_mes': {
    icon:      '🌱',
    iconLabel: 'Primeiro mês',
    titulo:    '1 mês de processo',
    subtitulo: 'Hoje faz exatamente 1 mês desde sua primeira sessão.',
    texto: `O primeiro mês não é sobre respostas. É sobre aprender a perguntar.
Sobre criar um espaço interno onde algo pode, finalmente, ser dito.

Você já fez a parte mais difícil: começou.`,
  },
  '3_meses': {
    icon:      '🌿',
    iconLabel: 'Três meses',
    titulo:    '3 meses de processo',
    subtitulo: 'Hoje faz exatamente 3 meses desde sua primeira sessão.',
    texto: `Três meses de processo é um presente que você deu a si mesmo. Algo já se moveu por dentro, mesmo que ainda não tenha nome. Continue.`,
  },
  '6_meses': {
    icon:      '🌳',
    iconLabel: 'Seis meses',
    titulo:    '6 meses de processo',
    subtitulo: 'Hoje faz exatamente 6 meses desde sua primeira sessão.',
    texto: `Metade de um ano inteiro olhando para dentro. Isso exige coragem. O que você encontrou até aqui já vale o caminho.`,
  },
  '1_ano': {
    icon:      '⭐',
    iconLabel: 'Um ano',
    titulo:    '1 ano de processo',
    subtitulo: 'Hoje faz exatamente 1 ano desde sua primeira sessão.',
    texto: `Um ano de análise não é um ano resolvido.
É um ano mais honesto. Mais capaz de suportar o que antes precisava ser esquecido.

Isso vale muito.`,
  },
};

// ── Verificação no load ───────────────────────────────────────
export async function verificarMarcos() {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return;

  const hoje = new Date().toISOString().split('T')[0];

  const { data: marcos } = await supabase
    .from('marcos')
    .select('*')
    .eq('user_id', user.id)
    .is('visualizado_em', null)
    .eq('data_marco', hoje)
    .order('created_at', { ascending: false })
    .limit(1);

  if (!marcos?.length) return;

  const marco = marcos[0];
  _marcoId    = marco.id;

  const { data: cfg } = await supabase.from('config').select('agenda_url').single();
  _agendaUrl = cfg?.agenda_url ?? '';

  if (marco.tipo === 'aniversario') {
    await mostrarAniversario(user);
  } else {
    await mostrarProcesso(marco, user);
  }

  await supabase
    .from('marcos')
    .update({ visualizado_em: new Date().toISOString() })
    .eq('id', marco.id);
}

// ── Marco do processo ─────────────────────────────────────────
async function mostrarProcesso(marco, user) {
  const cfg = MARCO_CFG[marco.tipo] ?? MARCO_CFG['1_mes'];

  const [sesRes, diarRes, acessosRes] = await Promise.all([
    supabase.from('sessoes').select('*', { count: 'exact', head: true })
      .eq('user_id', user.id).eq('status', 'realizada'),
    supabase.from('diario_entradas').select('*', { count: 'exact', head: true })
      .eq('user_id', user.id),
    supabase.from('repertorio_acessos').select('*', { count: 'exact', head: true })
      .eq('user_id', user.id),
  ]);

  document.getElementById('marco-modal').innerHTML = `
    <div class="marco-overlay-bg"></div>
    <div class="marco-content">

      <div class="marco-icon-wrap">${cfg.icon}</div>

      <div class="text-center stack stack--3">
        <h1 class="marco-titulo">${cfg.titulo}</h1>
        <p class="marco-subtitulo">${cfg.subtitulo}</p>
      </div>

      <div class="marco-reflexao">
        <p class="marco-texto">${cfg.texto.replace(/\n/g, '<br>')}</p>
        <p class="marco-autor">— Everson Nauroski</p>
      </div>

      <div class="marco-stats-row">
        ${mStatCard(sesRes.count ?? 0,    'sessões')}
        ${mStatCard(diarRes.count ?? 0,   'entradas')}
        ${mStatCard(acessosRes.count ?? 0,'verbetes')}
      </div>

      <div class="stack stack--3">
        <button class="btn btn--primary" onclick="marcoAgendar()">Agendar sessão de revisão</button>
        <button class="btn btn--outline" onclick="macroDiario()">Registrar o que sinto agora</button>
        <button class="btn btn--ghost"   onclick="fecharMarco()" style="font-size:13px;opacity:0.6">Fechar</button>
      </div>

    </div>`;

  document.getElementById('marco-modal').style.display = 'flex';
  document.body.style.overflow = 'hidden';
}

// ── Aniversário ───────────────────────────────────────────────
async function mostrarAniversario(user) {
  const { data: dbUser } = await supabase
    .from('users')
    .select('nome, data_nascimento, aniversario_msg')
    .eq('id', user.id)
    .single();

  const nome = dbUser?.nome || user.user_metadata?.nome
    || user.email?.split('@')[0] || 'você';

  let idade = '';
  if (dbUser?.data_nascimento) {
    const nasc = new Date(dbUser.data_nascimento);
    const hoje = new Date();
    let a = hoje.getFullYear() - nasc.getFullYear();
    const m = hoje.getMonth() - nasc.getMonth();
    if (m < 0 || (m === 0 && hoje.getDate() < nasc.getDate())) a--;
    idade = a;
  }

  const msg = dbUser?.aniversario_msg
    ?? 'Que este ano seja cheio de presença, descobertas e encontros verdadeiros.';

  document.getElementById('marco-modal').innerHTML = `
    <div class="marco-overlay-bg aniv-bg"></div>
    <div class="marco-content marco-content--aniv">

      <div class="aniv-sparkles" aria-hidden="true">
        ${Array.from({ length: 12 }, (_, i) =>
          `<span class="aniv-sp" style="--i:${i}">✦</span>`
        ).join('')}
      </div>

      <div class="aniv-num-wrap">
        ${idade ? `<div class="aniv-num">${idade}</div>` : '<div class="aniv-bolo">🎂</div>'}
        <p class="aniv-subtitulo">anos hoje, <strong>${nome}</strong>.</p>
      </div>

      <div class="marco-reflexao aniv-msg">
        <p class="marco-texto" style="font-style:italic">"${msg}"</p>
        <p class="marco-autor">— Everson Nauroski</p>
      </div>

      <div class="stack stack--3">
        <button class="btn btn--primary" onclick="macroDiario()">Registrar uma intenção para este ano</button>
        <button class="btn btn--outline" onclick="marcoAgendar()">Agendar uma sessão</button>
        <button class="btn btn--ghost"   onclick="fecharMarco()" style="font-size:13px;opacity:0.6">Fechar</button>
      </div>

    </div>`;

  document.getElementById('marco-modal').style.display = 'flex';
  document.body.style.overflow = 'hidden';
}

// ── Helpers render ────────────────────────────────────────────
function mStatCard(num, label) {
  return `
    <div class="marco-stat-card">
      <div class="marco-stat-num">${num}</div>
      <div class="marco-stat-label">${label}</div>
    </div>`;
}

// ── Ações ─────────────────────────────────────────────────────
window.marcoAgendar = function () {
  fecharMarco();
  if (_agendaUrl) window.open(_agendaUrl, '_blank', 'noopener');
};

window.macroDiario = function () {
  fecharMarco();
  window.navTo?.('diario');
};

window.fecharMarco = function () {
  const el = document.getElementById('marco-modal');
  el.style.opacity = '0';
  el.style.transition = 'opacity 250ms';
  setTimeout(() => {
    el.style.display  = 'none';
    el.style.opacity  = '';
    el.style.transition = '';
    document.body.style.overflow = '';
  }, 250);
};
