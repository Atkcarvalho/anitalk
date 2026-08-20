-- Rode este script inteiro no Supabase: SQL Editor > New query > cole e clique em Run

create table if not exists posts (
  id uuid primary key default gen_random_uuid(),
  author text not null,
  anime text not null,
  content text not null,
  video text,
  likes jsonb default '[]'::jsonb,
  created_at timestamptz default now()
);

create table if not exists chat_messages (
  id uuid primary key default gen_random_uuid(),
  author text not null,
  text text not null,
  created_at timestamptz default now()
);

create table if not exists anime_votes (
  id uuid primary key default gen_random_uuid(),
  anime text not null unique,
  count int not null default 1
);

-- Habilita acesso público de leitura/escrita (site sem login de verdade)
alter table posts enable row level security;
alter table chat_messages enable row level security;
alter table anime_votes enable row level security;

create policy "public read posts" on posts for select using (true);
create policy "public insert posts" on posts for insert with check (true);
create policy "public update posts" on posts for update using (true);

create policy "public read chat" on chat_messages for select using (true);
create policy "public insert chat" on chat_messages for insert with check (true);

create policy "public read votes" on anime_votes for select using (true);
create policy "public insert votes" on anime_votes for insert with check (true);
create policy "public update votes" on anime_votes for update using (true);

-- Habilita realtime (pra chat/posts atualizarem sozinhos na tela de todo mundo)
alter publication supabase_realtime add table posts;
alter publication supabase_realtime add table chat_messages;
alter publication supabase_realtime add table anime_votes;
