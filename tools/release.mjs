// Run from Git Bash with Node 24. Build and test a private snapshot before writing release files.
import {execFileSync} from 'node:child_process';
import {readFileSync,writeFileSync,mkdtempSync,mkdirSync,copyFileSync,rmSync,existsSync} from 'node:fs';
import {join,dirname,delimiter} from 'node:path';
import {tmpdir} from 'node:os';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';

process.chdir(fileURLToPath(new URL('../',import.meta.url)));
const [mode,...flags]=process.argv.slice(2);
const preview=flags.includes('--dry-run');
const git=(...args)=>execFileSync('git',args,{encoding:'utf8',stdio:['inherit','pipe','inherit']}).trimEnd();
const read=path=>readFileSync(path,'utf8').replaceAll('\r\n','\n');
const lines=text=>text.split('\n').filter(Boolean);
const check=(ok,msg)=>{if(!ok)throw Error(msg)};
const stable=/^v(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/;
const categories=new Map([
 ['feat','Fitur baru'],['fix','Perbaikan'],['perf','Performa'],['style','Tampilan dan format'],
 ['content','Konten'],['docs','Dokumentasi'],['refactor','Struktur kode'],['test','Pengujian'],
 ['build','Build'],['ci','Integrasi otomatis'],['chore','Pemeliharaan'],['revert','Pembatalan perubahan']
]);
function notes(subjects){
 const groups=new Map();
 for(const subject of subjects){
  const m=/^([a-z]+)(?:\(([^)]+)\))?(!)?:\s*(.+)$/i.exec(subject);
  const name=m&&categories.get(m[1].toLowerCase());
  const group=m?.[3]?'Perubahan yang memutus kompatibilitas':name||'Perubahan lain';
  const text=name?(m[2]?'['+m[2]+'] ':'')+m[4]:subject;
  if(!groups.has(group))groups.set(group,[]);
  groups.get(group).push('- '+text.replaceAll('&','&amp;').replaceAll('<','&lt;'));
 }
 return Array.from(groups,([title,items])=>'### '+title+'\n\n'+items.join('\n')).join('\n\n');
}
function bump(old){
 const [a,b,c]=old.split('.').map(Number);
 return mode==='major'?[a+1,0,0].join('.'):mode==='minor'?[a,b+1,0].join('.'):[a,b,c+1].join('.');
}
function snapshot(){
 const list=git('ls-files','-z','--cached','--others','--exclude-standard').split('\0').filter(Boolean);
 const hash=new Map();
 for(const path of list)if(existsSync(path))hash.set(path,createHash('sha256').update(readFileSync(path)).digest('hex'));
 return hash;
}
function push(tag){
 console.log('Mengirim master dan '+tag+' ke origin.');
 try{
  execFileSync('git',['push','--atomic','origin','refs/heads/master:refs/heads/master','refs/tags/'+tag+':refs/tags/'+tag],{stdio:'inherit'});
 }catch{
  throw Error('Push belum terkonfirmasi. Commit dan tag lokal dipertahankan. Periksa koneksi dan akses GitHub, lalu jalankan node tools/release.mjs retry.');
 }
 console.log(tag+' terkirim. Periksa deployment GitHub Pages setelah selesai.');
}
function main(){
 check(['initial','patch','minor','major','retry'].includes(mode)&&flags.every(f=>f==='--dry-run'),
  'Gunakan node tools/release.mjs initial|patch|minor|major|retry [--dry-run]');
 check(git('branch','--show-current')==='master','Rilis MR dijalankan dari branch master.');
 const head=git('rev-parse','HEAD'),old=read('VERSION').trim(),previous='v'+old;
 check(stable.test(previous),'VERSION harus berupa MAJOR.MINOR.PATCH.');
 const tags=lines(git('tag','--sort=-version:refname')).filter(t=>stable.test(t));
 const initial=mode==='initial',retry=mode==='retry';
 const changelog=read('CHANGELOG.md');
 const first=changelog.search(/^## /m);
 check(first>=0&&changelog.slice(first).startsWith('## '+old+' '),'Versi teratas CHANGELOG.md berbeda dari VERSION.');
 if(initial){
  check(!tags.length&&old==='1.0.0','Initial hanya berlaku untuk 1.0.0 sebelum ada tag stabil.');
  const changes=git('status','--porcelain','--untracked-files=all');
  if(changes)console.log('Perubahan yang akan disertakan dalam rilis awal:\n'+changes);
 }else{
  check(!git('status','--porcelain'),'Commit perubahan Anda terlebih dahulu. VERSION dan CHANGELOG.md dikelola skrip.');
  check(tags[0]===previous,'Tag stabil terbaru tidak cocok dengan VERSION. Periksa git fetch --tags.');
  check(git('tag','--merged','HEAD').split('\n').includes(previous),'Tag versi sebelumnya tidak ada dalam riwayat master.');
 }
 const next=initial||retry?old:bump(old),tag='v'+next;
 check(stable.test(tag),'Nomor versi tidak valid.');
 let log=changelog;
 if(retry){
  check(git('rev-parse',tag+'^{commit}')===head&&git('log','-1','--format=%s')==='Release '+tag,'HEAD harus tepat pada commit rilis yang akan dikirim ulang.');
 }else if(!initial){
  const subjects=lines(git('log','--reverse','--no-merges','--format=%s',previous+'..HEAD'));
  check(subjects.length,'Belum ada commit baru sejak '+previous+'. Gunakan retry jika push gagal.');
  const date=new Intl.DateTimeFormat('id-ID',{dateStyle:'long',timeZone:'Asia/Jakarta'}).format(new Date());
  const entry='## '+next+' — '+date+'\n\n'+notes(subjects);
  console.log(entry);
  log=changelog.slice(0,first)+entry+'\n\n'+changelog.slice(first);
 }
 console.log('Rilis '+tag+' dari master '+head.slice(0,8));
 if(preview){console.log('Pratinjau lokal saja. Tidak ada build, commit, tag, atau push.');return}
 const refs=lines(git('ls-remote','--refs','origin','refs/heads/master','refs/tags/v*'));
 const remoteTags=refs.map(x=>x.split('refs/tags/')[1]).filter(t=>t&&stable.test(t));
 if(retry&&remoteTags.includes(tag)){
  check(refs.includes(git('rev-parse',tag)+'\trefs/tags/'+tag)&&refs.includes(head+'\trefs/heads/master'),'Tag atau master di origin berbeda. Periksa riwayat Git.');
  console.log('Rilis sudah ada di origin.');return;
 }
 check(!remoteTags.includes(tag),'Tag tujuan sudah ada di origin.');
 for(const t of remoteTags){
  check(tags.includes(t)&&refs.includes(git('rev-parse',t)+'\trefs/tags/'+t),'Tag '+t+' berbeda dari origin. Periksa git fetch --tags.');
 }
 if(!initial&&!retry)check(remoteTags.includes(previous),'Rilis sebelumnya belum ada di origin. Selesaikan push sebelumnya.');
 const remoteHead=refs.find(s=>s.endsWith('\trefs/heads/master'))?.split('\t')[0];
 if(remoteHead)git('merge-base','--is-ancestor',remoteHead,head);
 if(retry)return push(tag);

 const before=snapshot();
 const dir=mkdtempSync(join(tmpdir(),'mr-candidate-'));
 try{
  for(const path of before.keys()){
   mkdirSync(dirname(join(dir,path)),{recursive:true});
   copyFileSync(path,join(dir,path));
  }
  writeFileSync(join(dir,'VERSION'),next+'\n');
  writeFileSync(join(dir,'CHANGELOG.md'),log);
  const env={...process.env,NODE_PATH:[join(process.cwd(),'node_modules'),process.env.NODE_PATH].filter(Boolean).join(delimiter)};
  for(const file of ['build.mjs','verify.mjs']){
   execFileSync(process.execPath,['tools/'+file],{cwd:dir,env,stdio:'inherit'});
  }
  const home=read(join(dir,'index.html'));
  check(home.includes('<small id="app-version">'+tag+'</small>')&&home.includes('name="application-version" content="'+next+'"'),'Versi profil dan metadata tidak cocok.');
  const after=snapshot();
  check(git('rev-parse','HEAD')===head&&git('branch','--show-current')==='master'&&before.size===after.size&&[...before].every(([p,h])=>after.get(p)===h),'Proyek berubah saat diuji. Jalankan ulang rilis.');
  for(const path of before.keys()){
   const candidate=join(dir,path);
   if(!readFileSync(candidate).equals(readFileSync(path)))copyFileSync(candidate,path);
  }
 }finally{rmSync(dir,{recursive:true,force:true})}
 // Stage only paths in the tested snapshot and deletions already present in the worktree.
 const paths=[...before.keys(),...git('ls-files','-z','--deleted').split('\0').filter(Boolean)];
 execFileSync('git',['add','-A','--pathspec-from-file=-','--pathspec-file-nul'],{input:paths.join('\0')+'\0',stdio:['pipe','inherit','inherit']});
 execFileSync('git',['diff','--cached','--check'],{stdio:'inherit'});
 const message='Release '+tag;
 git('commit','-m',message);
 git('tag','-a',tag,'-m',message);
 push(tag);
}
try{main()}catch(error){console.error(error.message);process.exitCode=1}
