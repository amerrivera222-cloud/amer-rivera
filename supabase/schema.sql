-- Run this in Supabase: SQL Editor > New query

create table if not exists travels (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  location text,
  description text,
  image_url text,
  visited_on date,
  created_at timestamptz default now()
);

create table if not exists messages (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 100),
  email text not null check (char_length(email) between 3 and 200),
  message text not null check (char_length(message) between 1 and 2000),
  created_at timestamptz default now()
);

alter table travels enable row level security;
alter table messages enable row level security;

grant select on table public.travels to anon, authenticated;
grant insert, update, delete on table public.travels to authenticated;
grant insert on table public.messages to anon, authenticated;

-- Anyone can read travels; only you (via dashboard) can edit them
create policy "Public can read travels" on travels for select using (true);
create policy "Authenticated users can add travels" on travels for insert
  to authenticated
  with check (true);
create policy "Authenticated users can update travels" on travels for update
  to authenticated
  using (true)
  with check (true);
create policy "Authenticated users can delete travels" on travels for delete
  to authenticated
  using (true);

-- Anyone can send a message, but nobody can read them publicly
create policy "Public can send messages" on messages for insert with check (true);

-- Sample data
insert into travels (title, location, description, image_url, visited_on) values
('Island Hopping', 'Palawan, Philippines', 'Crystal clear water and limestone cliffs.', 'https://images.unsplash.com/photo-1518509562904-e7ef99cdcc86?w=800', '2025-03-01'),
('Mountain Sunrise', 'Mt. Pulag, Philippines', 'A sea of clouds above the clouds.', 'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?w=800', '2024-11-01');
