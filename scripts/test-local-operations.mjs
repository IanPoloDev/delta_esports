import assert from 'node:assert/strict';
import {randomUUID,createHmac} from 'node:crypto';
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
assert.equal(value(await actor.rpc('is_admin')),false);
assert.ok((await actor.from('events').insert({name:'Blocked event',slug:'blocked-'+suffix})).error);
const factor=value(await actor.auth.mfa.enroll({factorType:'totp',issuer:'PESP local'}));
function totp(secret){
 const alphabet='ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
 const bits=Array.from(secret.replace(/=+$/,''),c=>alphabet.indexOf(c).toString(2).padStart(5,'0')).join('');
 const key=Buffer.from(bits.match(/.{8}/g).map(b=>parseInt(b,2)));
 const time=Buffer.alloc(8);time.writeBigUInt64BE(BigInt(Math.floor(Date.now()/30000)));
 const digest=createHmac('sha1',key).update(time).digest(),offset=digest[19]&15;
 return String((digest.readUInt32BE(offset)&0x7fffffff)%1000000).padStart(6,'0');
}
value(await actor.auth.mfa.challengeAndVerify({factorId:factor.id,code:totp(factor.totp.secret)}));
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
  const result=spawnSync(process.execPath,[process.env.PESP_BROWSER_CHECK],{stdio:'inherit',env:{...process.env,LOCAL_TEST_EMAIL:email,LOCAL_TEST_PASSWORD:password,LOCAL_TEST_EVENT:event.id,LOCAL_TEST_TOTP:factor.totp.secret}});
  assert.equal(result.status,0,'Browser integration');
}
const policy={version:'local-lab',active:true,terms_url:'https://example.test/terms',privacy_url:'https://example.test/privacy',community_url:'https://example.test/community'};
value(await service.from('account_policies').upsert(policy));
const playerClient=createClient(url,key,options);
const playerEmail='player-'+suffix+'@example.test';
value(await playerClient.auth.signUp({email:playerEmail,password,options:{data:{playforge_policy_version:policy.version}}}));
const playerUser=value(await playerClient.auth.getUser()).user;
assert.ok(value(await playerClient.from('account_consents').select('accepted_at').eq('user_id',playerUser.id).single()).accepted_at);
const profile={p_handle:'p_'+suffix.slice(0,8),p_name:'Test player',p_bio:'Local biography',p_country:'Panamá',p_province:'',p_public:false};
value(await playerClient.rpc('save_player_profile',profile));
assert.equal(value(await anonymous.rpc('public_player',{p_handle:profile.p_handle})).length,0);
value(await playerClient.rpc('save_player_profile',{...profile,p_public:true}));
const publicProfile=value(await anonymous.rpc('public_player',{p_handle:profile.p_handle}))[0];
assert.equal(publicProfile.display_name,'Test player');assert.ok(!('id' in publicProfile)&&!('email' in publicProfile));
assert.equal(value(await playerClient.rpc('is_staff')),false);
value(await playerClient.auth.signOut());
value(await actor.auth.signOut());
console.log('PASS · local Supabase Auth, verified TOTP, AAL1 write denial, RLS, public event edit, catalog, concurrent quick registration, bracket and sign-out');
