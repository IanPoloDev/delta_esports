-- Compatible with the existing event-scoped roster, RLS policies and audit triggers.
create function public.quick_register(p_tournament uuid, p_tag text)
returns uuid language plpgsql security invoker set search_path = '' as $$
declare
  tour public.tournaments%rowtype;
  player uuid;
  entry public.registrations%rowtype;
  tag text := btrim(p_tag);
begin
  if tag is null or length(tag) not between 2 and 40 then
    raise exception 'El gamer tag debe tener entre 2 y 40 caracteres';
  end if;
  select * into tour from public.tournaments where id = p_tournament for update;
  if not found or not public.can_manage_event(tour.event_id) then
    raise exception 'Acceso denegado' using errcode = '42501';
  end if;
  if tour.bracket_size is not null or tour.state in ('cancelled','completed','live') then
    raise exception 'Inscripciones cerradas';
  end if;
  insert into public.participants(event_id,gamer_tag) values(tour.event_id,tag)
    on conflict(event_id,gamer_tag) do nothing;
  select id into strict player from public.participants where event_id=tour.event_id and gamer_tag=tag;
  insert into public.registrations(tournament_id,participant_id,state) values(tour.id,player,'approved')
    on conflict(tournament_id,participant_id) do nothing;
  select * into strict entry from public.registrations where tournament_id=tour.id and participant_id=player;
  if entry.state not in ('approved','confirmed','checked_in') then
    raise exception 'Revisa el estado de la inscripción existente';
  end if;
  return entry.id;
end;
$$;
revoke all on function public.quick_register(uuid,text) from public,anon;
grant execute on function public.quick_register(uuid,text) to authenticated;
