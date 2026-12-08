import {AuthForm} from '@/components/delta/auth-form';
import {supabaseConfig} from '@/lib/supabase/config';
export const dynamic='force-dynamic';
export default async function Login({searchParams}:{searchParams:Promise<{access?:string}>}){return <AuthForm accessDenied={(await searchParams).access==='denied'} configured={!!supabaseConfig()}/>}
