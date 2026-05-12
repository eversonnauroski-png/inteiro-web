# inteiro-web

App web do projeto Inteiro — plataforma terapêutica com diário, repertório e sessões.

## Stack

- HTML / CSS / JS puro (sem framework, sem build step)
- Módulos ES nativos (`type="module"`)
- [Supabase](https://supabase.com) — auth, banco de dados, storage
- [Netlify](https://netlify.com) — hospedagem estática + deploy automático

## Estrutura

```
inteiro-web/
├── index.html              # login / landing
├── app.html                # app principal (SPA simples)
├── css/
│   └── style.css
├── js/
│   ├── supabase.js         # cliente Supabase
│   ├── auth.js             # login, logout, sessão
│   ├── diario.js
│   ├── repertorio.js       # acordeão verbetes/filmes/livros
│   ├── sessoes.js
│   ├── perfil.js
│   └── marcos.js
├── supabase/
│   └── migrations/
├── netlify.toml
└── .env.example
```

## Deploy

Deploy automático a cada push na branch `main`.

```bash
git add .
git commit -m "descrição"
git push origin main
```

Netlify detecta o push e faz deploy em ~30s.

## Configuração Supabase

1. Criar projeto em [supabase.com](https://supabase.com)
2. Copiar `SUPABASE_URL` e `SUPABASE_ANON_KEY` para `js/supabase.js`
3. Em **Authentication → URL Configuration**:
   - Site URL: `https://SEU-DOMINIO.netlify.app`
   - Redirect URLs: `https://SEU-DOMINIO.netlify.app/app.html`

## Comandos git

```bash
git status                  # ver estado atual
git add .                   # stagear tudo
git commit -m "mensagem"    # commitar
git push origin main        # subir e acionar deploy
git log --oneline           # histórico resumido
```

## Troubleshooting

| Problema | Causa provável | Solução |
|----------|---------------|---------|
| Magic link não redireciona | Redirect URL não cadastrada no Supabase | Adicionar URL em Auth → URL Configuration |
| 404 em `/app.html` | Redirect mal configurado | Verificar `netlify.toml` |
| Módulos ES não carregam | App servida via `file://` | Usar servidor HTTP local ou Netlify |
| Sessão perdida no refresh | Cookie/storage bloqueado | Testar em aba normal (não anônima) |
| Acordeão não abre | JS com erro silencioso | Abrir console → verificar erros vermelhos |
