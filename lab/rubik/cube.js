'use strict';
// Coordinates are right-handed: right, up, front. A state maps each sticker
// from its solved index to its current position and outward normal.
const normals={U:[0,1,0],D:[0,-1,0],F:[0,0,1],B:[0,0,-1],R:[1,0,0],L:[-1,0,0]};
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
function rotate(v,n,angle){
  const c=Math.cos(angle),s=Math.sin(angle),k=dot(v,n)*(1-c);
  return cross(n,v).map((x,i)=>x*s+v[i]*c+n[i]*k);
}
const inverse=m=>m.endsWith('2')?m:m.endsWith("'")?m[0]:m+"'";
const reverse=seq=>seq.slice().reverse().map(inverse);
const angle=m=>m[1]==='2'?-Math.PI:m[1]==="'"?Math.PI/2:-Math.PI/2;
function cubeModel(size,flat=false){
  const max=size-1,slots=[],faces=Object.keys(normals);
  for(let i=-max;i<=max;i+=2)for(let j=-max;j<=max;j+=2)for(let k=-max;k<=max;k+=2){
    if(flat&&k!==0)continue;
    const p=[i,j,k];
    for(const f of faces)if(dot(p,normals[f])===(flat&&normals[f][2]?0:max))slots.push({p,n:normals[f],f});
  }
  const home=slots.map((_,i)=>i);
  const moves={};
  for(const f of faces)for(const suffix of ['',"'",'2']){
    if(flat&&(normals[f][2]||suffix!=='2'))continue;
    const m=f+suffix,axis=normals[f];
    const turn=v=>rotate(v,axis,angle(m)).map(Math.round);
    moves[m]=slots.map(({p,n},i)=>{
      if(dot(p,axis)!==max)return i;
      const a=turn(p),b=turn(n);
      return slots.findIndex(t=>dot(t.n,b)===1&&a.every((x,j)=>t.p[j]===x));
    });
  }
  const step=(state,m)=>state.map(i=>moves[m][i]);
  const apply=(state,seq)=>seq.reduce(step,state);
  const all=Object.keys(moves);
  if(flat){
    // Half turns are self-inverse. Search once from home for shortest hints.
    const paths=new Map([[home.join(),[]]]);
    const queue=[home];
    for(const state of queue)for(const m of all){
      const next=step(state,m);
      if(paths.has(next.join()))continue;
      paths.set(next.join(),[m,...paths.get(state.join())]);
      queue.push(next);
    }
    const solution=state=>paths.get(state.join());
    const scramble=()=>reverse(solution(queue[1+Math.floor(Math.random()*(queue.length-1))]));
    function solve(start){
      const seq=solution(start),states=[start],group={seq,start:0};
      const chapter={title:'Sisi hijau',tip:'Buat semua kotak depan hijau. Cocokkan tiga garis warna di setiap tepi.',start:0,end:seq.length,groups:seq.length?[group]:[]};
      const steps=seq.map(m=>{
        states.push(step(states.at(-1),m));
        return {m,chapter,group};
      });
      return {states,steps,chapters:[chapter]};
    }
    return {slots,home,step,apply,max,size,flat,solution,queue,solve,scramble};
  }
  // Build variations for each working side, including the reverse algorithm.
  const sides='FRBL';
  function variations(...patterns){
    const list=[['U'],["U'"],['U2']];
    for(const pattern of patterns)for(let i=0;i<4;i++){
      const seq=pattern.replace(/[FRBL]/g,f=>sides[(sides.indexOf(f)+i)%4]).split(' ');
      list.push(seq,reverse(seq));
    }
    return list;
  }
  const select=fn=>home.filter(i=>fn(slots[i].f,...slots[i].p));
  const corners=f=>select((face,x,y,z)=>face===f&&x*y*z!==0);
  const edges=f=>select((face,x,y,z)=>face===f&&Math.abs(x)+Math.abs(z)===max);
  const middle=select((f,x,y,z)=>!y&&x*z!==0&&'FB'.includes(f));
  const plans=[];
  function stage(title,tip,ids,algorithms,orient=false){
    const actions=algorithms.map(seq=>({seq,map:apply(home,seq)}));
    plans.push({title,tip,ids,actions,orient});
  }
  if(size===3)stage('Salib putih','Buat tanda tambah di bawah. Cocokkan warna samping tiap rusuk dengan pusatnya.',edges('D'),all.map(m=>[m]));
  stage('Lapisan putih',size===2?'Satukan empat sudut putih di bawah. Pastikan sisi samping membentuk pasangan warna.':'Sisipkan sudut putih di antara dua pusat yang warnanya sama dengan sisi sudut itu.',corners('D'),variations("R U R'","R U2 R'","F' U F","F' U2 F"));
  if(size===3){
    stage('Lapisan tengah','Cari rusuk tanpa kuning di atas. Sejajarkan dengan pusat, lalu sisipkan ke kiri atau kanan.',middle,variations("U R U' R' U' F' U F","U' L' U L U F U' F'"));
    stage('Salib kuning','Perhatikan rusuk kuning di atas. Ubah titik, siku, atau garis menjadi salib.',edges('U'),variations("F R U R' U' F'"),true);
  }
  stage('Sisi kuning','Arahkan keempat sudut kuning ke atas. Warna samping boleh belum sejajar.',corners('U'),variations("R U R' U R U2 R'"),true);
  stage('Posisi sudut','Cocokkan warna kedua sisi setiap sudut atas dengan lapisan di bawahnya.',corners('U'),variations("R U R' U' R' F R2 U' R' U' R U R' F'"));
  if(size===3)stage('Rusuk terakhir','Geser posisi rusuk atas hingga tiap sisi sewarna. Pertahankan urutan sudut.',edges('U'),variations("R U' R U R U R U' R' U' R2").slice(3));
  // Each stage searches only the relevant pieces. Its algorithms preserve
  // the completed layers. For orientation the order of the four stickers is immaterial.
  function route(state,{ids,actions,orient}){
    const key=a=>a.reduce((v,i)=>v*64+i,0);
    const normalize=a=>orient?a.sort((x,y)=>x-y):a;
    const start=normalize(ids.map(i=>state[i])),goal=key(ids);
    if(key(start)===goal)return [];
    // Both directions use the same move set, closed under inverses.
    const root={a:start},tail={a:ids};
    const seen=[new Map([[key(start),root]]),new Map([[goal,tail]])];
    const frontier=[[root],[tail]];
    function path(p){
      const seqs=[];
      for(;p.seq;p=p.prev)seqs.unshift(p.seq);
      return seqs;
    }
    while(frontier[0].length&&frontier[1].length){
      const dir=frontier[0].length<=frontier[1].length?0:1;
      const layer=[];
      for(const prev of frontier[dir])for(const {map,seq} of actions){
        const a=normalize(prev.a.map(j=>map[j])),k=key(a);
        if(seen[dir].has(k))continue;
        const node={a,prev,seq},match=seen[1-dir].get(k);
        if(match){
          const [l,r]=dir?[match,node]:[node,match];
          return path(l).concat(path(r).reverse().map(reverse));
        }
        seen[dir].set(k,node);layer.push(node);
      }
      frontier[dir]=layer;
    }
    throw Error('Tahap tidak terpecahkan');
  }
  function solve(start){
    const states=[start],steps=[],chapters=[];
    for(const plan of plans){
      const path=route(states.at(-1),plan);
      const chapter={title:plan.title,tip:plan.tip,start:steps.length,groups:[]};
      chapters.push(chapter);
      for(const seq of (plan.title==='Salib putih'&&path.length?[path.flat()]:path)){
        const group={start:steps.length,seq};
        chapter.groups.push(group);
        for(const m of seq){
          steps.push({m,group,chapter});
          states.push(step(states.at(-1),m));
        }
      }
      chapter.end=steps.length;
    }
    if(states.at(-1).some((v,i)=>v!==i))throw Error('Solusi tidak lengkap');
    return {states,steps,chapters};
  }
  function scramble(){
    const seq=[];
    while(seq.length<(size===2?12:20)){
      const m=all[Math.floor(Math.random()*all.length)];
      if(m[0]!==seq.at(-1)?.[0])seq.push(m);
    }
    return seq;
  }
  return {slots,home,step,apply,solve,scramble,max,size};
}
