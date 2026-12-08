begin;
create function public.staff_session_verified() returns boolean language sql stable security invoker set search_path='' as $$
 select coalesce(auth.jwt()->>'aal','') = 'aal2';
$$;
revoke all on function public.staff_session_verified() from public;
grant execute on function public.staff_session_verified() to anon,authenticated;

-- Keep role discovery available for step-up while checking the signed claim on privileged operations.
create or replace function public.is_staff() returns boolean language sql stable security definer set search_path='' as $$
 select exists(select 1 from public.platform_admins where user_id=(select auth.uid())) or exists(select 1 from public.event_memberships where user_id=(select auth.uid())) or exists(select 1 from public.tournament_memberships where user_id=(select auth.uid()));
$$;
create or replace function public.is_admin() returns boolean language sql stable security definer set search_path='' as $$
 select public.staff_session_verified() and (exists(select 1 from public.platform_admins where user_id=(select auth.uid())));
$$;
create or replace function public.can_manage_event(e uuid) returns boolean language sql stable security definer set search_path='' as $$
 select public.staff_session_verified() and (public.is_admin() or exists(select 1 from public.event_memberships where event_id=e and user_id=(select auth.uid()) and role='organizer'));
$$;
create or replace function public.can_manage_tournament(t uuid) returns boolean language sql stable security definer set search_path='' as $$
 select public.staff_session_verified() and (exists(select 1 from public.tournaments where id=t and public.can_manage_event(event_id))
 or exists(select 1 from public.tournament_memberships where tournament_id=t and user_id=(select auth.uid()) and role='organizer'));
$$;
create or replace function public.can_score(t uuid) returns boolean language sql stable security definer set search_path='' as $$
 select public.staff_session_verified() and (public.can_manage_tournament(t) or exists(select 1 from public.tournament_memberships where tournament_id=t and user_id=auth.uid()) or exists(select 1 from public.event_memberships m join public.tournaments x on x.event_id=m.event_id where x.id=t and m.user_id=auth.uid()));
$$;
create or replace function public.can_read_event(e uuid) returns boolean language sql stable security definer set search_path='' as $$
 select public.is_admin() or exists(select 1 from public.events where id=e and is_public and state<>'draft')
 or (public.staff_session_verified() and (exists(select 1 from public.event_memberships where event_id=e and user_id=(select auth.uid()))
 or exists(select 1 from public.tournament_memberships m join public.tournaments t on t.id=m.tournament_id where t.event_id=e and m.user_id=(select auth.uid()))));
$$;
create or replace function public.can_read_tournament(t uuid) returns boolean language sql stable security definer set search_path='' as $$
 select exists(select 1 from public.tournaments x join public.events e on e.id=x.event_id where x.id=t and x.is_public and x.state<>'draft' and e.is_public and e.state<>'draft')
 or (public.staff_session_verified() and (exists(select 1 from public.tournaments where id=t and public.can_manage_event(event_id))
 or exists(select 1 from public.tournament_memberships where tournament_id=t and user_id=(select auth.uid()))
 or exists(select 1 from public.tournaments x join public.event_memberships m on m.event_id=x.event_id where x.id=t and m.user_id=(select auth.uid()))));
$$;
commit;
