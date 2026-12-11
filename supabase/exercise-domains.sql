alter table public.exercises
  add column if not exists domain text;

update public.exercises
set domain = topic
where domain is null
  and topic in ('Algebră', 'Geometrie');

update public.exercises
set
  topic = 'Matematica',
  chapter = 'Elemente fundamentale'
where domain = 'Geometrie'
  and topic = 'Geometrie'
  and chapter = 'Elemente geometrice fundamentale';

update public.exercises
set topic = 'Matematica'
where domain in ('Algebră', 'Geometrie')
  and topic in ('Algebră', 'Geometrie');

alter table public.exercises
  alter column domain set not null;

revoke select (domain) on table public.exercises from public, anon, authenticated;
grant select (domain) on table public.exercises to anon, authenticated;
revoke insert (domain) on table public.exercises from public, anon, authenticated;
grant insert (domain) on table public.exercises to authenticated;

notify pgrst, 'reload schema';
