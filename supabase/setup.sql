-- Таблицы напоминаний CFA Level I Studio. Доступ только у service role: RLS включён, политик нет.
create table if not exists public.cfa_push_subs (
  endpoint text primary key,
  p256dh text not null,
  auth text not null,
  pid uuid not null,
  hour smallint not null default 20 check (hour between 6 and 23),
  tz text not null default 'Asia/Tashkent',
  last_active date,
  last_sent date,
  next text,
  exam date,
  created_at timestamptz not null default now()
);
create index if not exists cfa_push_subs_pid on public.cfa_push_subs (pid);

create table if not exists public.cfa_push_config (
  key text primary key,
  value text not null
);

alter table public.cfa_push_subs enable row level security;
alter table public.cfa_push_config enable row level security;
revoke all on public.cfa_push_subs from anon, authenticated;
revoke all on public.cfa_push_config from anon, authenticated;

-- Секрет таймера создаётся в базе, в репозиторий не попадает
insert into public.cfa_push_config (key, value)
values ('cron_secret', replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''))
on conflict (key) do nothing;

-- Раз в час функция сама решает, у кого наступил час напоминания и кто сегодня не занимался
select cron.schedule('cfa-remind', '0 * * * *', $$
  select net.http_post(
    url := 'https://dcneuqtjulqyvtfslopa.supabase.co/functions/v1/cfa-push',
    body := jsonb_build_object('action', 'remind', 'secret', (select value from public.cfa_push_config where key = 'cron_secret')),
    headers := '{"Content-Type": "application/json"}'::jsonb,
    timeout_milliseconds := 20000
  );
$$);
