'use client';
import Link from 'next/link';
import {useState} from 'react';
import {useRouter} from 'next/navigation';
import {browserDB} from '@/lib/supabase/browser';
export type Policy={version:string;terms_url:string;privacy_url:string;community_url:string};
type Profile={display_name:string;handle:string|null;bio:string;country:string;province:string;discoverable:boolean};
function Consent({policy}:{policy:Policy}){
 return <fieldset><legend>Documentos vigentes · {policy.version}</legend>{[
  ['Términos de servicio',policy.terms_url],['Política de privacidad',policy.privacy_url],['Normas de comunidad',policy.community_url]
 ].map(([label,url])=><label className="check-label" key={url+label}><input type="checkbox" required/>Acepto <a href={url} target="_blank" rel="noreferrer">{label}</a></label>)}</fieldset>;
}
export function AccountForm({policy,signup=false,profile,accepted=false}:{policy:Policy;signup?:boolean;profile?:Profile|null;accepted?:boolean}){
 const router=useRouter();const [busy,setBusy]=useState(false),[error,setError]=useState(''),[message,setMessage]=useState('');
 async function submit(e:React.FormEvent<HTMLFormElement>){
  e.preventDefault();const db=browserDB();if(!db||busy)return;setBusy(true);setError('');setMessage('');
  const fields=new FormData(e.currentTarget),get=(key:string)=>String(fields.get(key)||'').trim();
  try{
   if(signup){
    const {data,error}=await db.auth.signUp({email:get('email'),password:String(fields.get('password')),options:{emailRedirectTo:location.origin+'/auth/callback?next=/cuenta',data:{playforge_policy_version:policy.version}}});
    if(error)throw error;
    if(data.session)router.replace('/cuenta');else setMessage('Consulta tu correo para confirmar la cuenta y continuar.');
   }else{
    if(!accepted){const {error}=await db.rpc('accept_account_policies',{p_version:policy.version});if(error)throw error;}
    const {error}=await db.rpc('save_player_profile',{p_handle:get('handle'),p_name:get('name'),p_bio:get('bio'),p_country:get('country'),p_province:get('province'),p_public:fields.has('public')});
    if(error)throw error;setMessage('Perfil guardado.');router.refresh();
   }
  }catch(e){const code=(e as {code?:string}).code;
   setError(code==='23505'?'El nombre de usuario ya está ocupado.':signup?'No se pudo completar el registro. Comprueba tus datos e inténtalo de nuevo.':'No se pudo guardar el perfil. Revisa los campos y la versión de los documentos.');
  }finally{setBusy(false);}
 }
 return <form className="admin-form" onSubmit={submit}>
 {signup?<><label>Correo electrónico<input type="email" required name="email" autoComplete="email"/></label>
 <label>Contraseña<input type="password" required name="password" minLength={12} autoComplete="new-password"/></label></>:<>
 <label>Nombre de usuario<input required name="handle" pattern="[a-z0-9_]{3,30}" title="Entre 3 y 30 letras minúsculas, números o guiones bajos" defaultValue={profile?.handle||''}/></label>
 <label>Nombre competitivo<input name="name" required maxLength={80} defaultValue={profile?.display_name||''}/></label>
 <label>Biografía<textarea name="bio" maxLength={400} defaultValue={profile?.bio}/></label>
 <label>País<input name="country" maxLength={80} defaultValue={profile?.country}/></label>
 <label>Provincia opcional<input name="province" maxLength={80} defaultValue={profile?.province}/></label>
 <label className="check-label"><input type="checkbox" name="public" defaultChecked={profile?.discoverable}/>Publicar mi perfil de jugador</label></>}
 {!accepted&&<Consent policy={policy}/>}
 {error&&<p role="alert">{error}</p>}{message&&<p role="status">{message}</p>}
 <button className="primary" disabled={busy}>{busy?'Guardando…':signup?'Crear cuenta':'Guardar perfil'}</button>
 {profile?.discoverable&&<Link href={'/jugadores/'+profile.handle}>Ver mi perfil público</Link>}
 </form>;
}
