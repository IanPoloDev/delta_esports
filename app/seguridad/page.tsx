import {notFound,redirect} from 'next/navigation';
import {serverDB} from '@/lib/supabase/server';
import {Authenticator} from '@/components/delta/authenticator';
export const dynamic='force-dynamic';

export default async function SecurityPage(){
  if(process.env.PLAYFORGE_STAFF_MFA!=='true')notFound();
  const db=await serverDB();
  if(!db)redirect('/login');
  const {data:{user}}=await db.auth.getUser();
  if(!user)redirect('/login');
  const factors=user.factors?.filter(f=>f.status==='verified' && f.factor_type==='totp')??[];
  const {data:verified}=await db.rpc('staff_session_verified');
  const {data:staff}=await db.rpc('is_staff');
  return <Authenticator factors={factors.map(f=>({id:f.id,name:f.friendly_name||'Aplicación autenticadora'}))} verified={verified===true} staff={staff===true}/>;
}
