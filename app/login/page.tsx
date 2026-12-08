import {localReturnPath} from '@/lib/return-path';
import {AuthForm} from '@/components/delta/auth-form';
import {supabaseConfig} from '@/lib/supabase/config';
export const dynamic='force-dynamic';
export default async function Login({searchParams}:{searchParams:Promise<{access?:string;next?:string}>}){const params=await searchParams;return <AuthForm players={process.env.PLAYFORGE_PLAYER_ACCOUNTS==='true'} returnTo={localReturnPath(params.next)} accessDenied={params.access==='denied'} configured={!!supabaseConfig()}/>}
