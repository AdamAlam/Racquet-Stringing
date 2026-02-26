-- Replace individual racquet/string/tension columns with a JSONB array
-- so each request can hold one or more racquet jobs.
alter table public.stringing_requests
  drop column racquet,
  drop column string_name,
  drop column mains_tension,
  drop column crosses_tension,
  drop column stenciling,
  add column racquets jsonb not null default '[]'::jsonb;
