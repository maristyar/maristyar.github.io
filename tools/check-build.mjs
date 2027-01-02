// Rebuild in isolation. Never overwrite the author's working files during verification.
import {cpSync,mkdtempSync,readFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';

const dir=mkdtempSync(join(tmpdir(),'mr-build-'));
try{
 for(const entry of ['assets','data','article','lab','images','en','index.html','karya.html','404.html','VERSION','manifest.webmanifest']){
  cpSync(entry,join(dir,entry),{recursive:true});
 }
 cpSync('tools/service-worker.js',join(dir,'tools/service-worker.js'));
 const build=()=>execFileSync(process.execPath,[resolve('tools/build.mjs')],{cwd:dir,stdio:'inherit'});
 build();
 const worker=readFileSync(join(dir,'sw.js'),'utf8');
 const pages=Object.keys(JSON.parse(worker.match(/const files=(\{[\s\S]*?\});/)[1])).filter(p=>p.endsWith('.html'));
 const outputs=[...pages,'assets/icons/ui/icons.css','data/karya.json','sitemap.xml','robots.txt','sw.js'];
 const digest=path=>createHash('sha256').update(readFileSync(path)).digest('hex');
 const first=outputs.map(path=>digest(join(dir,path)));
 build();
 for(const [i,path] of outputs.entries()){
  const output=join(dir,path);
  if(first[i]!==digest(output))throw Error('Build tidak konsisten: '+path);
  if(readFileSync(output,'utf8').replaceAll('\r\n','\n')!==readFileSync(path,'utf8').replaceAll('\r\n','\n'))
   throw Error('Hasil build belum diperbarui: '+path+'. Jalankan node tools/build.mjs');
 }
 console.log(outputs.length,'outputs identical across two builds');
}finally{rmSync(dir,{recursive:true,force:true})}
