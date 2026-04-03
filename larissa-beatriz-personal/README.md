# 🏋️‍♀️ Larissa Beatriz Personal — Guia Completo de Deploy

Plataforma de vídeos fitness estilo Netflix/Hotmart. Construída com React + Vite + Supabase + Netlify.

---

## 📁 Estrutura do Projeto

```
larissa-beatriz-personal/
├── src/
│   ├── components/
│   │   ├── layout/Layout.jsx       # Navbar + footer + mobile nav
│   │   └── ui/
│   │       ├── PackageCard.jsx     # Card de pacote com animações
│   │       └── LoadingScreen.jsx   # Skeleton + loading
│   ├── pages/
│   │   ├── Home.jsx               # Landing page
│   │   ├── Login.jsx              # Login + recuperar senha
│   │   ├── Register.jsx           # Cadastro
│   │   ├── PackagePage.jsx        # Detalhe do pacote + comentários
│   │   ├── PlayerPage.jsx         # Player HLS + controles
│   │   ├── Checkout.jsx           # PIX + Cartão
│   │   ├── Dashboard.jsx          # Área do usuário
│   │   └── AdminPanel.jsx         # Painel admin completo
│   ├── store/useStore.js          # Estado global Zustand
│   ├── lib/
│   │   ├── supabase.js            # Cliente Supabase
│   │   └── demoData.js            # Dados de demonstração
│   ├── styles/index.css           # Estilos globais
│   ├── App.jsx                    # Roteamento
│   └── main.jsx                   # Entry point
├── netlify/
│   └── functions/                 # Serverless functions
│       ├── create-pix.js          # Gera PIX via Mercado Pago
│       ├── payment-webhook.js     # Confirma pagamento
│       ├── create-payment-intent.js # Stripe intent
│       └── payment-status.js     # Poll status PIX
├── supabase-schema.sql            # Schema completo do banco
├── netlify.toml                   # Configuração Netlify
├── vite.config.js                 # Vite + PWA
└── .env.example                   # Template de variáveis
```

---

## 🚀 PASSO A PASSO DE DEPLOY

### 1. Configurar Supabase

1. Acesse [supabase.com](https://supabase.com) e crie um projeto
2. Vá em **SQL Editor** e execute todo o conteúdo de `supabase-schema.sql`
3. Vá em **Settings > API** e copie:
   - `Project URL` → `VITE_SUPABASE_URL`
   - `anon public` key → `VITE_SUPABASE_ANON_KEY`
   - `service_role` key → `SUPABASE_SERVICE_ROLE_KEY` (só no backend!)

### 2. Criar usuários admin

1. Acesse **Authentication > Users** no Supabase
2. Clique em "Add User" e crie:
   - Email: `leo@admin.com` / Senha: `admin123`
   - Email: `lari@admin.com` / Senha: `admin123`
3. Copie os UUIDs desses usuários
4. Execute no SQL Editor:
   ```sql
   UPDATE public.profiles SET is_admin = true 
   WHERE email IN ('leo@admin.com', 'lari@admin.com');
   ```

### 3. Configurar Storage

1. No Supabase, vá em **Storage**
2. Crie dois buckets públicos: `videos` e `thumbnails`
3. As policies já foram criadas pelo SQL acima

### 4. Configurar pagamentos (opcional para MVP)

**Mercado Pago (PIX):**
1. Crie conta em [mercadopago.com.br](https://mercadopago.com.br)
2. Acesse **Credenciais** e copie o `Access Token`

**Stripe (Cartão):**
1. Crie conta em [stripe.com](https://stripe.com)
2. Acesse **Developers > API Keys** e copie as chaves

### 5. Deploy no Netlify

**Via CLI:**
```bash
npm install -g netlify-cli
netlify login
netlify init
netlify env:set VITE_SUPABASE_URL "https://seu-projeto.supabase.co"
netlify env:set VITE_SUPABASE_ANON_KEY "eyJ..."
netlify env:set MERCADOPAGO_ACCESS_TOKEN "APP_USR-..."
netlify env:set STRIPE_SECRET_KEY "sk_live_..."
netlify env:set SUPABASE_SERVICE_ROLE_KEY "eyJ..."
netlify deploy --prod
```

**Via Dashboard:**
1. Acesse [app.netlify.com](https://app.netlify.com)
2. Clique em "Add new site > Import from Git"
3. Conecte seu repositório GitHub
4. Build command: `npm run build`
5. Publish directory: `dist`
6. Adicione as variáveis em **Site Settings > Environment Variables**
7. Clique em "Deploy"

---

## 🔧 Instalação Local

```bash
# 1. Clone ou extraia o projeto
cd larissa-beatriz-personal

# 2. Instale as dependências
npm install

# 3. Configure as variáveis de ambiente
cp .env.example .env
# Edite o .env com suas chaves

# 4. Rode em desenvolvimento
npm run dev

# 5. Build para produção
npm run build
```

---

## 🔐 Credenciais Admin

| Campo | Valor |
|-------|-------|
| Login | `leo` ou `lari` |
| Senha | `admin123` |
| URL   | `/admin` |

---

## 💡 Funcionalidades Implementadas

- ✅ Home com carrosséis, destaques, promoções e depoimentos
- ✅ Login/Cadastro com Supabase Auth
- ✅ Recuperação de senha por e-mail
- ✅ Proteção de rotas (autenticadas + admin)
- ✅ Página de pacote com preview, vídeos, avaliações e comentários
- ✅ Player de vídeo com HLS + fallback MP4, progresso salvo, playlist
- ✅ Checkout PIX (Mercado Pago) + Cartão (Stripe)
- ✅ Liberação automática após pagamento (webhook)
- ✅ Dashboard do usuário com pacotes comprados e histórico
- ✅ Painel Admin: criar/editar/deletar pacotes, upload de vídeos, gerenciar usuários, ver vendas, moderar comentários, liberar acesso manualmente
- ✅ Design mobile-first com bottom navigation
- ✅ PWA instalável (Service Worker via vite-plugin-pwa)
- ✅ Skeleton loading em todos os cards
- ✅ Estado global com Zustand + persist
- ✅ SEO básico com meta tags
- ✅ Modo demo (funciona sem Supabase para desenvolvimento)

---

## 📦 Adicionar Netlify Functions como Endpoints

No `netlify.toml`, as functions já estão configuradas. Elas ficam disponíveis em:
- `POST /.netlify/functions/create-pix`
- `POST /.netlify/functions/create-payment-intent`  
- `GET  /.netlify/functions/payment-status/:id`
- `POST /.netlify/functions/payment-webhook` (para o Mercado Pago)

Configure a URL do webhook no painel do Mercado Pago:
```
https://seu-site.netlify.app/.netlify/functions/payment-webhook
```

---

## 🎨 Customização Rápida

| O que mudar | Onde |
|-------------|------|
| Cores principais | `tailwind.config.js` |
| Logo / nome | `src/components/layout/Layout.jsx` |
| Fontes | `index.html` + `tailwind.config.js` |
| Dados demo | `src/lib/demoData.js` |
| Categorias | `src/pages/Home.jsx` (array de categorias) |

---

## 🐛 Troubleshooting

**"Supabase env vars missing"**
→ Crie o arquivo `.env` com as variáveis corretas

**Vídeos não tocam**
→ Verifique se o bucket `videos` está público no Supabase Storage

**Webhook não funciona localmente**
→ Use o [Netlify CLI](https://cli.netlify.com/) com `netlify dev` para testar functions localmente

**Admin não reconhecido**
→ Execute `UPDATE profiles SET is_admin = true WHERE email = 'seu@email.com'` no Supabase SQL Editor
