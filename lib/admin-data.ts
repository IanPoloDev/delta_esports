import type {EventRow, Game, Match, Tournament, Participant, Standing, Dependency, Announcement} from './types';

export type DisplayRecord = {id:string; name?:string; gamer_tag?:string; title?:string; participant_id?:string; state?:string; team?:string; body?:string; is_public?:boolean; slug?:string; venue?:string; description?:string; rules?:string; event_id?:string; tournament_id?:string};
type Membership={user_id:string;role:string};
export type AdminData={
  events:(EventRow & {is_public:boolean})[];
  tournaments:Tournament[];
  participants:Participant[];
  registrations:{id:string;tournament_id:string;participant_id:string;seed:number|null;state:string}[];
  event_memberships:(Membership & {event_id:string})[];
  tournament_memberships:(Membership & {tournament_id:string})[];
  audit_logs:{id:string;created_at:string;action:string;entity:string;actor_id:string|null;entity_id:string;previous:unknown;current:unknown}[];
  matches:Match[];match_dependencies:Dependency[];standings:Standing[];announcements:Announcement[];
  game_catalog?:Game[];
};
