import {serverDB} from '@/lib/supabase/server';
import {rosterCsv, rosterWorkbook, type RosterEntry} from '@/lib/roster-export';

export const dynamic='force-dynamic';
export async function GET(request:Request) {
  const headers = {'Cache-Control':'private, no-store'};
  const fail = (message:string,status:number) => new Response(message,{status,headers});
  const params = new URL(request.url).searchParams;
  const event = params.get('evento') || '';
  const format = params.get('formato');
  if (!/^[\da-f]{8}(-[\da-f]{4}){3}-[\da-f]{12}$/i.test(event) || !['csv','xlsx'].includes(format || ''))
    return fail('Evento o formato inválido.',400);
  const db = await serverDB();
  if (!db) return fail('Supabase no está disponible.',503);
  const {data:{user}} = await db.auth.getUser();
  if (!user) return fail('Inicia sesión.',401);
  const permission = await db.rpc('can_manage_event',{e:event});
  if (permission.error || !permission.data) return fail('Exportación restringida al organizador.',403);
  const rows:RosterEntry[] = [];
  let after = '';
  while (true) {
    let page = db.from('participants').select('id,gamer_tag,team').eq('event_id',event).order('id').limit(500);
    if (after) page=page.gt('id',after);
    const {data,error}=await page;
    if (error) return fail('No se pudo recuperar la lista.',503);
    if (!data?.length) break;
    rows.push(...data);
    after=data[data.length-1].id;
  }
  const excel=format==='xlsx';
  const body=excel?new Uint8Array(rosterWorkbook(rows)):rosterCsv(rows);
  return new Response(body,{headers:{...headers,
    'Content-Type':excel?'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet':'text/csv; charset=utf-8',
    'Content-Disposition':'attachment; filename="pesp-'+event+'.'+format+'"'}});
}
