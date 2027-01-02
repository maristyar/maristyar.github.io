// Serve the exact release candidate locally so browser tests never hit a different XAMPP copy.
import {createServer} from 'node:http';
import {spawn} from 'node:child_process';
import {readFile,stat} from 'node:fs/promises';
import {existsSync,readdirSync} from 'node:fs';
import {resolve,sep} from 'node:path';
import {createRequire} from 'node:module';

const root=process.cwd();
const mime={html:'text/html; charset=utf-8',css:'text/css',js:'text/javascript',svg:'image/svg+xml',png:'image/png',webp:'image/webp',woff2:'font/woff2',mp3:'audio/mpeg',wasm:'application/wasm',webmanifest:'application/manifest+json',json:'application/json'};
const server=createServer(async(req,res)=>{
 try{
  const name=decodeURIComponent(new URL(req.url,'http://localhost').pathname);
  const file=resolve(root,'.'+name+(name.endsWith('/')?'index.html':''));
  if(!file.startsWith(root+sep)||name.includes('/.')||!(await stat(file)).isFile())throw Error();
  res.setHeader('Content-Type',mime[file.split('.').pop()]||'application/octet-stream');
  res.end(await readFile(file));
 }catch{
  res.writeHead(404,{'Content-Type':'text/html; charset=utf-8'});
  res.end(await readFile('404.html').catch(()=>'404'));
 }
});
function test(file){
 console.log('\n'+file);
 return new Promise((ok,fail)=>{
  const child=spawn(process.execPath,['tools/'+file],{stdio:'inherit'});
  child.once('error',fail);
  child.once('exit',code=>code===0?ok():fail(Error('Pengujian gagal di '+file)));
 });
}
try{
 try{createRequire(import.meta.url).resolve('playwright')}
 catch{throw Error('Pasang Playwright sekali dengan npm install --no-save --package-lock=false playwright')}
 process.env.PYTHONDONTWRITEBYTECODE='1';
 process.env.BROWSER ||= existsSync('C:/Program Files/Google/Chrome/Application/chrome.exe')?'chrome':'msedge';
 await new Promise((ok,fail)=>server.once('error',fail).listen(0,'127.0.0.1',ok));
 process.env.SITE_URL='http://127.0.0.1:'+server.address().port+'/';
 const defaults='test-lab-defaults.cjs';
 await test(defaults);
 if(!process.argv.includes('--lab-defaults')){
  const suites=readdirSync('tools').filter(f=>/^test-.*\.cjs$/.test(f)&&f!==defaults);
  for(const file of ['check-build.mjs','links.mjs',...suites,'test.cjs','offline.cjs'])await test(file);
 }
}finally{server.close()}
