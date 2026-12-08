import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {createClient} from '@supabase/supabase-js';

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
assert.ok(url && ['127.0.0.1','localhost'].includes(new URL(url).hostname), 'Local Supabase required');
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
const adminKey = process.env.LOCAL_SUPABASE_SECRET;
const options = {auth:{persistSession:false,autoRefreshToken:false}};
const service = createClient(url,adminKey,options);
const actor = createClient(url,key,options);
const anonymous = createClient(url,key,options);
const suffix = randomUUID();
const email='organizer-'+suffix+'@example.test';
const password=randomUUID()+randomUUID();
function value(result) {
  if(result.error)throw new Error(result.error.message);
  return result.data;
}
const created=value(await service.auth.admin.createUser({email,password,email_confirm:true})).user;
value(await service.from('platform_admins').insert({user_id:created.id}));
value(await actor.auth.signInWithPassword({email,password}));
assert.equal(value(await actor.rpc('is_admin')),true);
const event=value(await actor.from('events').insert({name:'Local event',slug:'event-'+suffix,is_public:true,state:'upcoming'}).select().single());
value(await actor.from('events').update({venue:'Test venue'}).eq('id',event.id));
assert.equal(value(await anonymous.from('events').select('venue').eq('slug',event.slug).single()).venue,'Test venue');
const game='test-'+suffix;
value(await actor.from('game_catalog').insert({code:game,slug:game,name:'Local game'}));
const tour={id:randomUUID()};
value(await actor.from('tournaments').insert({id:tour.id,name:'Local bracket',slug:'tour-'+suffix,event_id:event.id,game,format:'single',is_public:true,state:'upcoming'}));
const register=tag=>actor.rpc('quick_register',{p_tournament:tour.id,p_tag:tag});
assert.ok((await anonymous.rpc('quick_register',{p_tournament:tour.id,p_tag:'Invalid'})).error);
const ids=await Promise.all([register('Player A'),register('Player A')]);
assert.equal(value(ids[0]),value(ids[1]));
value(await register('Player B'));
value(await actor.rpc('generate_bracket',{p_tournament:tour.id}));
assert.ok((await register('Player C')).error);
assert.ok(value(await anonymous.rpc('public_snapshot')).tournaments.some(t=>t.id===tour.id));
if(process.env.PESP_BROWSER_CHECK){
  const result=spawnSync(process.execPath,[process.env.PESP_BROWSER_CHECK],{stdio:'inherit',env:{...process.env,LOCAL_TEST_EMAIL:email,LOCAL_TEST_PASSWORD:password,LOCAL_TEST_EVENT:event.id}});
  assert.equal(result.status,0,'Browser integration');
}
value(await actor.auth.signOut());
console.log('PASS · local Supabase Auth, RLS, public event edit, catalog, concurrent quick registration, bracket and sign-out');
