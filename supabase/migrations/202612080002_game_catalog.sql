begin;
create table public.game_catalog (
  code text primary key check(length(code)<=60 and code ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  slug text unique not null check(slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null check(length(trim(name)) between 1 and 120),
  subtitle text not null default '', kind text not null default 'VIDEOJUEGO',
  format text not null default 'Eliminación simple o doble', art text not null default 'universal'
);
insert into public.game_catalog(code,slug,name,subtitle,kind,format,art) values
 ('smash','smash-ultimate','Super Smash Bros.','Ultimate','LUCHA · NINTENDO SWITCH','Doble eliminación','smash'),
 ('mk','mortal-kombat','Mortal Kombat','','LUCHA · MULTIPLATAFORMA','Doble eliminación','mk'),
 ('fc27','fc27','EA SPORTS FC','27','FÚTBOL · MULTIPLATAFORMA','Formato por confirmar','fc27');
alter table public.game_catalog enable row level security;
revoke all on public.game_catalog from anon, authenticated;
grant select on public.game_catalog to anon, authenticated;
grant insert on public.game_catalog to authenticated;
create policy catalog_read on public.game_catalog for select using(true);
create policy catalog_create on public.game_catalog for insert to authenticated with check(public.is_admin());
alter table public.tournaments alter column game type text using game::text;
alter table public.tournaments add constraint tournaments_catalog_game_fk foreign key(game) references public.game_catalog(code);
commit;
