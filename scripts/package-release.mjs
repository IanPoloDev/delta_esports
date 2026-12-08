import {execFileSync} from 'node:child_process';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {zipSync,strToU8} from 'fflate';

// Allowlist the native Next.js distribution. The Git checkout retains the historical hosting stack.
const names=execFileSync('git',['ls-files','-z'],{encoding:'utf8'}).split('\0').filter(Boolean);
const files={};
const roots=new Set(['.env.example','.npmrc','.gitignore','components.json','eslint.config.mjs','next.config.ts',
 'package.json','package-lock.json','postcss.config.mjs','proxy.ts','README.md','tsconfig.json','vercel.json']);
for(const name of names){
  if(name==='components/connector-error.tsx'||name==='app/chatgpt-auth.ts'||name.startsWith('lib/connector'))continue;
  if(roots.has(name)||/^(app|components|hooks|lib|public|supabase|tests)\//.test(name)||
     /^docs\/(RESPALDO|ARQUITECTURA|ENTREGA)\.md$/.test(name)||name==='scripts/test-local-operations.mjs'||
     /(^|\/)(LICENSE|NOTICE)(\.|$)/i.test(name))files[name]=await readFile(name);
}
const pkg=JSON.parse(files['package.json']);
pkg.scripts={dev:'next dev',build:'next build','build:vercel':'next build',start:'next start',test:pkg.scripts.test,lint:pkg.scripts.lint,typecheck:pkg.scripts.typecheck};
files['package.json']=strToU8(JSON.stringify(pkg,null,2)+'\n');
const dest=join('outputs','PlayForge-PESP-Edition.zip');
await mkdir('outputs',{recursive:true});
await writeFile(dest,zipSync(files));
console.log(dest+' · '+Object.keys(files).length+' archivos');
