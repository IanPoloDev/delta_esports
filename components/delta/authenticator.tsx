'use client';
import Link from 'next/link';
import {useState} from 'react';
import QRCode from 'qrcode';
import {browserDB} from '@/lib/supabase/browser';

type Factor={id:string;name:string};
export function Authenticator({factors,verified,staff}:{factors:Factor[];verified:boolean;staff:boolean}){
 const [selected,setSelected]=useState(factors[0]?.id||'');
 const [setup,setSetup]=useState<{id:string;qr:string;secret:string}|null>(null);
 const [busy,setBusy]=useState(false),[error,setError]=useState('');
 async function enroll(){
  const db=browserDB();if(!db||busy)return;setBusy(true);setError('');
  try{
   const result=await db.auth.mfa.enroll({factorType:'totp',issuer:'PESP.GG',friendlyName:'PESP.GG '+new Date().toISOString()});
   if(result.error)throw result.error;
   const {id,totp}=result.data;
   setSetup({id,qr:await QRCode.toDataURL(totp.uri),secret:totp.secret});setSelected(id);
  }catch{setError('No se pudo preparar el autenticador. Vuelve a iniciar sesión e inténtalo de nuevo.');}
  finally{setBusy(false);}
 }
 async function verify(e:React.FormEvent<HTMLFormElement>){
  e.preventDefault();const db=browserDB();if(!db||busy)return;setBusy(true);setError('');
  const code=String(new FormData(e.currentTarget).get('code')).trim();
  try{
   const result=await db.auth.mfa.challengeAndVerify({factorId:selected,code});
   if(result.error)throw result.error;
   setSetup(null);window.location.replace(staff?'/admin':'/seguridad');
  }catch{setError('No se pudo verificar el código. Revisa la hora del autenticador y utiliza un código vigente.');}
  finally{setBusy(false);}
 }
 return <main className="auth-shell"><section className="auth-card"><Link className="brand" href="/">PESP.GG</Link>
 <h1>Seguridad de la cuenta</h1>{verified?<><p>Segundo factor verificado para esta sesión.</p><Link className="primary" href={staff?'/admin':'/'}>Continuar</Link></>:<>
 <p>{staff?'Para administrar la competición, verifica tu identidad con una aplicación autenticadora.':'Protege tu acceso con una aplicación autenticadora.'}</p>
 {!factors.length&&!setup&&<button className="primary" disabled={busy} onClick={enroll}>Configurar autenticador</button>}
 {setup&&<><img width={184} height={184} src={setup.qr} alt="Código QR para vincular tu autenticador"/><details><summary>Introducir clave manualmente</summary><code>{setup.secret}</code></details></>}
 {selected&&<form onSubmit={verify}>{factors.length>1&&<label>Autenticador<select value={selected} onChange={e=>setSelected(e.target.value)}>{factors.map(f=><option key={f.id} value={f.id}>{f.name}</option>)}</select></label>}
 <label>Código de seis dígitos<input required inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" name="code" maxLength={6}/></label><button className="primary" disabled={busy}>Verificar código</button></form>}</>}
 {error&&<p role="alert">{error}</p>}<Link href="/">Volver al inicio</Link></section></main>;
}
