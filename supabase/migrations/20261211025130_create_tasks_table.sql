-- カンバンのタスク
create table public.tasks (
  id uuid primary key default gen_random_uuid(),
  title text not null
    constraint tasks_title_length check (char_length(btrim(title)) between 1 and 100),
  description text not null default ''
    constraint tasks_description_length check (char_length(description) <= 1000),
  status text not null default 'todo'
    constraint tasks_status_check check (status in ('todo', 'in_progress', 'done')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.tasks is 'カンバンのタスク';
comment on column public.tasks.status is 'todo / in_progress / done';

-- 一覧は作成日時の昇順で取得する
create index tasks_created_at_idx on public.tasks (created_at);

-- 更新時に updated_at を自動で更新する
create function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger tasks_set_updated_at
  before update on public.tasks
  for each row
  execute function public.set_updated_at();

-- 認証は未導入のため、publishable key(anon)からの CRUD を許可する。
-- 認証を入れたら user_id 列を追加し、本人の行だけに絞るポリシーへ置き換える。
alter table public.tasks enable row level security;

grant select, insert, update, delete on public.tasks to anon, authenticated;

create policy "tasks_select_all" on public.tasks
  for select to anon, authenticated using (true);
create policy "tasks_insert_all" on public.tasks
  for insert to anon, authenticated with check (true);
create policy "tasks_update_all" on public.tasks
  for update to anon, authenticated using (true) with check (true);
create policy "tasks_delete_all" on public.tasks
  for delete to anon, authenticated using (true);
