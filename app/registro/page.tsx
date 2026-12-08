import Link from 'next/link';
import {notFound,redirect} from 'next/navigation';
import {AccountForm} from '@/components/delta/account-form';
import {serverDB} from '@/lib/supabase/server';
export const dynamic='force-dynamic';
export default async function Register(){
 if(process.env.PLAYFORGE_PLAYER_ACCOUNTS!=='true')notFound();
 const db=await serverDB();if(!db)notFound();
 if((await db.auth.getUser()).data.user)redirect('/cuenta');
 const {data:policy}=await db.from('account_policies').select('*').eq('active',true).maybeSingle();
 return <main className="auth-shell"><section className="auth-card"><Link className="brand" href="/">PESP.GG</Link><h1>Crear cuenta de jugador</h1>{policy?<AccountForm policy={policy} signup/>:<p>Las inscripciones de cuentas aún no están abiertas.</p>}<Link href="/login">Ya tengo una cuenta</Link></section></main>;
}
