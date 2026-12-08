export function localReturnPath(input?:string){
 if(!input || !/^\/(?:cuenta|torneos|eventos|jugadores)(?:\/|\?|$)/.test(input)||/[\\\u0000-\u001f]/.test(input))return undefined;
 const parsed=new URL(input,'https://pesp.invalid');
 return parsed.origin==='https://pesp.invalid' && /^\/(cuenta|torneos|eventos|jugadores)(\/|$)/.test(parsed.pathname)?parsed.pathname+parsed.search:undefined;
}
