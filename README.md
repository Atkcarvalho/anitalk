# AniTalk — como colocar no ar

## Passo 1 — Criar o banco de dados (Supabase, grátis)

1. Vá em https://supabase.com e crie uma conta grátis.
2. Clique em **New project**, dê um nome (ex: anitalk) e uma senha de banco (guarde essa senha).
3. Espere o projeto terminar de criar (leva ~2 minutos).
4. No menu lateral, clique em **SQL Editor** → **New query**.
5. Abra o arquivo `supabase-setup.sql` deste projeto, copie todo o conteúdo, cole no editor e clique em **Run**.
   Isso cria as tabelas de posts, chat e votos.
6. No menu lateral, vá em **Project Settings** → **API**.
   Copie dois valores:
   - **Project URL** (algo como `https://xxxxx.supabase.co`)
   - **anon public key** (uma chave longa)

## Passo 2 — Configurar o projeto

1. Renomeie o arquivo `.env.example` para `.env`
2. Cole os dois valores que você copiou:

```
VITE_SUPABASE_URL=https://xxxxx.supabase.co
VITE_SUPABASE_ANON_KEY=sua-chave-aqui
```

## Passo 3 — Testar localmente (opcional)

Se tiver Node.js instalado no seu computador:

```
npm install
npm run dev
```

Isso abre o site em `http://localhost:5173` pra você testar antes de publicar.

## Passo 4 — Publicar (Vercel, grátis)

1. Crie uma conta em https://vercel.com (pode entrar com GitHub).
2. Suba esta pasta para um repositório no GitHub (crie um repo novo e faça upload dos arquivos, ou use `git push` se souber usar Git).
3. No Vercel, clique em **Add New → Project**, escolha o repositório.
4. Na tela de configuração, abra **Environment Variables** e adicione as mesmas duas variáveis do `.env`:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
5. Clique em **Deploy**. Em cerca de 1 minuto o site estará no ar, com uma URL tipo `anitalk.vercel.app`.

Pronto — o site estará no ar, com chat e posts em tempo real funcionando para qualquer pessoa que acessar o link.

## Observação importante

Como está configurado, qualquer pessoa pode postar/comentar sem precisar de senha (é só escolher um apelido).
Isso é ótimo pra testar rápido, mas para um site público de verdade, o recomendável mais pra frente é:
- Adicionar autenticação real (Supabase tem login pronto por e-mail/Google)
- Adicionar moderação de conteúdo (banir palavras, denunciar posts, etc.)
