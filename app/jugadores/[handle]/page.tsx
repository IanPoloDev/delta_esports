import Link from 'next/link';
import {notFound} from 'next/navigation';
import {serverDB} from '@/lib/supabase/server';
export const dynamic='force-dynamic';
export default async function Player({params}:{params:Promise<{handle:string}>}){
 if(process.env.PLAYFORGE_PLAYER_ACCOUNTS!=='true')notFound();
 const db=await serverDB();if(!db)notFound();
 const {handle}=await params;const {data,error}=await db.rpc('public_player',{p_handle:handle}).maybeSingle<{display_name:string;handle:string;country:string;province:string;bio:string}>();
 if(error)throw new Error('No se pudo cargar el perfil.');
 if(!data)notFound();
 return <main className="auth-shell"><article className="auth-card"><Link className="brand" href="/">PESP.GG</Link><h1>{data.display_name}</h1><p>@{data.handle}</p><p>{[data.province,data.country].filter(Boolean).join(', ')}</p><p>{data.bio}</p></article></main>;
}
