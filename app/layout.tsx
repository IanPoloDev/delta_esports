import type {Metadata,Viewport} from 'next';
import {PWAProvider} from '@/components/delta/pwa';
import {brand} from '@/lib/brand';
import './globals.css';
export const metadata:Metadata={title:{default:'PESP.GG — Tu arena competitiva',template:'%s · PESP.GG'},description:'Sigue torneos, enfrentamientos, brackets y resultados oficiales. Acceso público desde cualquier dispositivo.',manifest:'/manifest.webmanifest',applicationName:brand.name,appleWebApp:{capable:true,statusBarStyle:'black-translucent',title:'PESP.GG'},icons:{icon:'/favicon.svg',apple:'/icons/pesp-apple-touch-icon.png'}};
export const viewport:Viewport={width:'device-width',initialScale:1,themeColor:brand.theme};
export default function RootLayout({children}:{children:React.ReactNode}){return <html lang="es"><body>{children}<PWAProvider/></body></html>}
