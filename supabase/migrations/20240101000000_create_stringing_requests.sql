create type request_status as enum ('pending', 'in_progress', 'completed', 'cancelled');

create table public.stringing_requests (
  id              uuid primary key default gen_random_uuid(),
  created_at      timestamptz not null default now(),
  customer_name   text not null,
  customer_email  text not null,
  customer_phone  text not null,
  expected_date   date not null,
  racquet         text not null,
  string_name     text not null,
  mains_tension   numeric(5,1) not null check (mains_tension between 30 and 80),
  crosses_tension numeric(5,1) not null check (crosses_tension between 30 and 80),
  stenciling      boolean not null default false,
  notes           text,
  status          request_status not null default 'pending'
);

alter table public.stringing_requests enable row level security;

create policy "Authenticated users can read requests"
  on public.stringing_requests for select to authenticated using (true);

create policy "Authenticated users can update request status"
  on public.stringing_requests for update to authenticated using (true) with check (true);
