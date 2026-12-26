'use strict';
// A unit tetrahedron. Integer barycentric coordinates keep turns exact.
const vertices=[[0,1,0],[-Math.sqrt(2/3),-1/3,Math.sqrt(2)/3],[Math.sqrt(2/3),-1/3,Math.sqrt(2)/3],[0,-1/3,-2*Math.sqrt(2)/3]];
const pyramidNames={U:'atas',L:'kiri',R:'kanan',B:'belakang'};
const axes='ULRB';
const vertex=m=>axes.indexOf(m[0].toUpperCase());
const isTip=m=>m[0]===m[0].toLowerCase();
const turnAngle=m=>(m.endsWith("'")?1:-1)*2*Math.PI/3;
const active=(slot,m)=>slot.weights[vertex(m)]>=(isTip(m)?7:3);
function pyramidModel(){
  const slots=[],moves={};
  for(let face=0;face<4;face++){
    const corners=[0,1,2,3].filter(i=>i!==face);
    function point(x,y){
      const coords=[0,0,0,0];
      [3-x-y,x,y].forEach((v,i)=>coords[corners[i]]=v);
      return coords;
    }
    function triangle(...points){
      const weights=vertices.map((_,i)=>points.reduce((s,p)=>s+p[i],0));
      const xyz=points.map(p=>[0,1,2].map(j=>p.reduce((s,v,i)=>s+v*vertices[i][j]/3,0)));
      slots.push({weights,xyz,face,f:'ULBF'[face]});
    }
    for(let x=0;x<3;x++)for(let y=0;x+y<3;y++){
      const a=point(x+1,y),b=point(x,y+1);
      triangle(point(x,y),a,b);
      if(x+y<2)triangle(a,b,point(x+1,y+1));
    }
  }
  const home=slots.map((_,i)=>i);
  for(const f of axes+axes.toLowerCase())for(const m of [f,f+"'"]){
    const axis=vertices[vertex(m)];
    const order=vertices.map(v=>vertices.findIndex(w=>dot(w,rotate(v,axis,turnAngle(m)))>.999));
    moves[m]=slots.map((s,i)=>active(s,m)?slots.findIndex(t=>s.weights.every((w,j)=>t.weights[order[j]]===w)):i);
  }
  const step=(state,m)=>state.map(i=>moves[m][i]);
  const apply=(state,seq)=>seq.reduce(step,state);
  const edges=home.filter(i=>Math.max(...slots[i].weights)===4);
  const key=arr=>String.fromCharCode(...arr);
  // Each four-turn sequence restores the centres and cycles edges.
  // Cache the next sequence towards home for each reachable edge arrangement.
  const paths=new Map([[key(edges),null]]);
  function* expandEdges(){
    const cycles=[];
    for(const a of axes)for(const b of axes)if(a!==b)
      for(const x of [a,a+"'"])for(const y of [b,b+"'"]){
        const seq=[x,y,inverse(x),inverse(y)];
        cycles.push({map:apply(home,seq),undo:reverse(seq)});
      }
    const queue=[edges];
    for(const row of queue){
      for(const {map,undo} of cycles){
        const next=row.map(i=>map[i]),id=key(next);
        if(paths.has(id))continue;
        paths.set(id,undo);queue.push(next);
      }
      yield;
    }
  }
  // Resume the same breadth-first search only when a new position needs it.
  const search=expandEdges();
  function alignEdges(state,append){
    const target=key(edges.map(i=>state[i]));
    while(!paths.has(target)){
      if(search.next().done)throw Error('Susunan rusuk tidak valid');
    }
    for(;;){
      const seq=paths.get(key(edges.map(i=>state[i])));
      if(seq===null)return;
      state=append(seq);
    }
  }
  function solve(start){
    const states=[start],steps=[],chapters=[];
    let chapter;
    function stage(title,tip,why){
      chapter={title,tip,why,start:steps.length,end:steps.length,groups:[]};
      chapters.push(chapter);
    }
    function append(seq){
      const group={seq,start:steps.length};
      chapter.groups.push(group);
      for(const m of seq){
        states.push(step(states.at(-1),m));steps.push({m,chapter,group});
      }
      chapter.end=steps.length;
      return states.at(-1);
    }
    function align(tips){
      for(const axis of axes){
        const i=vertex(axis),f=tips?axis.toLowerCase():axis;
        const id=slots.findIndex(s=>s.weights[i]===(tips?7:5));
        const adjacent=slots.findIndex(s=>s.weights[i]===5&&s.face===slots[id].face);
        const state=states.at(-1),target=tips?slots[state[adjacent]].face:slots[id].face;
        if(slots[state[id]].face!==target)append([slots[moves[f][state[id]]].face===target?f:inverse(f)]);
      }
    }
    stage('Ujung kecil','Samakan tiap ujung dengan segitiga tepat di bawahnya.','Huruf kecil memutar ujung saja. Periksa ketiga warna yang bertemu di ujung itu.');
    align(true);
    stage('Pusat warna','Cocokkan tiga pusat di setiap sisi. Hijau di depan, kuning di bawah.','Huruf besar memutar ujung bersama lapisan di bawahnya. Ujung yang sudah cocok akan ikut bergerak.');
    align(false);
    stage('Rusuk','Satukan warna di setiap sisi hingga keempat sisi rapi.','Ikuti empat gerakan sampai selesai. Dua gerakan terakhir mengembalikan pusat warna sambil memindahkan rusuk.');
    alignEdges(states.at(-1),append);
    return {steps,states,chapters};
  }
  function scramble(){
    const seq=[];
    for(let i=0;i<9;i++){
      const choices=[...axes].filter(f=>f!==seq.at(-1)?.[0]);
      seq.push(choices[Math.floor(Math.random()*choices.length)]+(Math.random()<.5?"'":''));
    }
    for(const f of axes.toLowerCase())if(Math.random()<.7)seq.push(Math.random()<.5?f:f+"'");
    return seq;
  }
  return {pyramid:true,slots,home,step,apply,solve,scramble};
}

function drawPyramid(ctx,model,state,move,progress,labels,camera,span){
  const scale=span*.51,faces=[],colors=[];
  state.forEach((slot,i)=>colors[slot]=model.slots[i].f);
  const axis=move&&vertices[vertex(move)];
  const project=(v,turn)=>camera(turn?rotate(v,axis,turnAngle(move)*progress):v);
  function add(points,color,dim){
    const center=[0,1,2].map(j=>points.reduce((s,p)=>s+p[j],0)/3);
    faces.push({points,center,color,dim});
  }
  if(move){
    const t=isTip(move)?2/3:1/3;
    const cut=vertices.filter(v=>v!==axis).map(v=>v.map((x,j)=>x*(1-t)+axis[j]*t));
    for(const turn of [false,true])add(cut.map(p=>project(p,turn)));
  }
  model.slots.forEach((s,i)=>{
    const turn=move&&active(s,move);
    if(project(vertices[s.face],turn)[2]>=0)return;
    add(s.xyz.map(v=>project(v,turn)),colors[i],move&&!turn);
  });
  ctx.save();
  // Centre the projected silhouette without following a moving piece.
  const corners=vertices.map(camera);
  function midpoint(i){
    const values=corners.map(v=>v[i]);
    return (Math.min(...values)+Math.max(...values))/2;
  }
  ctx.translate(-scale*midpoint(0),scale*midpoint(1)+span*.01);
  ctx.lineJoin='round';
  faces.sort((a,b)=>a.center[2]-b.center[2]);
  for(const {points,center:[x,y],color,dim} of faces){
    const path=new Path2D();
    for(const [u,v] of points)path.lineTo(u*scale,-v*scale);
    path.closePath();
    ctx.fillStyle=color?paint[color]:'#142433';ctx.fill(path);
    if(color){
      const glow=ctx.createLinearGradient((x-.15)*scale,(-y-.2)*scale,(x+.15)*scale,(-y+.2)*scale);
      glow.addColorStop(0,'#ffffff30');glow.addColorStop(1,'#08203820');
      ctx.fillStyle=glow;ctx.fill(path);
      if(dim){ctx.fillStyle='#102c3977';ctx.fill(path)}
    }
    ctx.strokeStyle='#142433';ctx.lineWidth=span*.011;ctx.stroke(path);
    if(labels&&color){
      ctx.font='600 '+span*.042+'px Arial';ctx.textAlign='center';ctx.textBaseline='middle';
      ctx.fillStyle=color==='U'?'#142433':'white';
      ctx.fillText(({U:'Y',L:'R',B:'B',F:'G'})[color],x*scale,-y*scale);
    }
  }
  ctx.restore();
}
