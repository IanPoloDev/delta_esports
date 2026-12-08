import Link from 'next/link';
import {notFound,redirect} from 'next/navigation';
import {AccountForm} from '@/components/delta/account-form';
import {serverDB} from '@/lib/supabase/server';
export const dynamic='force-dynamic';
export default async function Account(){
 if(process.env.PLAYFORGE_PLAYER_ACCOUNTS!=='true')notFound();
 const db=await serverDB();if(!db)notFound();
 const {data:{user}}=await db.auth.getUser();if(!user)redirect('/login?next=/cuenta');
 const [{data:profile},{data:policy}]=await Promise.all([db.from('profiles').select('*').eq('id',user.id).maybeSingle(),db.from('account_policies').select('*').eq('active',true).maybeSingle()]);
 const consent=policy?await db.from('account_consents').select('version').eq('user_id',user.id).eq('version',policy.version).maybeSingle():null;
 return <main className="auth-shell"><section className="auth-card"><Link className="brand" href="/">PESP.GG</Link><h1>Mi perfil</h1>{policy?<AccountForm profile={profile} policy={policy} accepted={!!consent?.data}/>:<p>La edición de perfiles estará disponible al publicar los documentos de la comunidad.</p>}{process.env.PLAYFORGE_STAFF_MFA==='true'&&<Link href="/seguridad">Seguridad de la cuenta</Link>}<form action={async()=>{'use server';const db=await serverDB();await db?.auth.signOut({scope:'local'});redirect('/');}}><button className="secondary">Cerrar sesión</button></form></section></main>;
}
