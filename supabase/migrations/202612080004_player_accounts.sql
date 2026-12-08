begin;
create table public.account_policies(
 version text primary key check(length(version) between 1 and 80),
 terms_url text not null check(terms_url ~ '^https://'),
 privacy_url text not null check(privacy_url ~ '^https://'),
 community_url text not null check(community_url ~ '^https://'),
 active boolean not null default false
);
create unique index account_policy_active on public.account_policies(active) where active;
create table public.account_consents(
 user_id uuid not null references auth.users(id) on delete cascade,
 version text not null references public.account_policies(version),
 accepted_at timestamptz not null default now(), primary key(user_id,version)
);
alter table public.account_policies enable row level security;
alter table public.account_consents enable row level security;
revoke all on public.account_policies,public.account_consents from public,anon,authenticated;
grant select on public.account_policies to anon,authenticated;
grant select on public.account_consents to authenticated;
create policy policy_read on public.account_policies for select using(active);
create policy consent_read on public.account_consents for select to authenticated using(user_id=auth.uid());

alter table public.profiles add column handle text unique check(handle ~ '^[a-z0-9_]{3,30}$'),
 add column bio text not null default '' check(length(bio)<=400),
 add column country text not null default '' check(length(country)<=80),
 add column province text not null default '' check(length(province)<=80),
 add column discoverable boolean not null default false;
create function public.accept_account_policies(p_version text) returns void language plpgsql security definer set search_path='' as $$
begin
 if auth.uid() is null or not exists(select 1 from public.account_policies where version=p_version and active)
 then raise exception 'Revisa la versión vigente de los documentos'; end if;
 insert into public.account_consents(user_id,version) values(auth.uid(),p_version) on conflict do nothing;
end;
$$;
create function public.record_signup_consent() returns trigger language plpgsql security definer set search_path='' as $$
declare policy_version text := new.raw_user_meta_data->>'playforge_policy_version';
begin
 if policy_version is null then return new; end if;
 if not exists(select 1 from public.account_policies where version=policy_version and active)
 then raise exception 'Versión de documentos inválida'; end if;
 insert into public.account_consents(user_id,version) values(new.id,policy_version);
 return new;
end;
$$;
create trigger playforge_signup_consent after insert on auth.users for each row execute function public.record_signup_consent();
create function public.save_player_profile(p_handle text,p_name text,p_bio text,p_country text,p_province text,p_public boolean)
returns void language plpgsql security definer set search_path='' as $$
begin
 if auth.uid() is null or not exists(select 1 from public.account_consents c join public.account_policies p using(version) where c.user_id=auth.uid() and p.active)
 then raise exception 'Se requiere aceptar los documentos vigentes'; end if;
 if p_handle is null or p_name is null or length(trim(p_name)) not between 1 and 80 then raise exception 'Perfil inválido';end if;
 insert into public.profiles(id,handle,display_name,bio,country,province,discoverable)
 values(auth.uid(),lower(trim(p_handle)),trim(p_name),trim(p_bio),trim(p_country),trim(p_province),p_public)
 on conflict(id) do update set handle=excluded.handle,display_name=excluded.display_name,bio=excluded.bio,country=excluded.country,province=excluded.province,discoverable=excluded.discoverable;
end;
$$;
create function public.public_player(p_handle text) returns table(handle text,display_name text,bio text,country text,province text)
language sql stable security definer set search_path='' as $$
 select p.handle,p.display_name,p.bio,p.country,p.province from public.profiles p where p.discoverable and p.handle=p_handle;
$$;
revoke all on function public.record_signup_consent(), public.accept_account_policies(text),public.save_player_profile(text,text,text,text,text,boolean),public.public_player(text) from public,anon,authenticated;
grant execute on function public.accept_account_policies(text),public.save_player_profile(text,text,text,text,text,boolean) to authenticated;
grant execute on function public.public_player(text) to anon,authenticated;
commit;
