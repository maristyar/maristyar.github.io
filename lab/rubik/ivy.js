'use strict';
// Four alternate vertices. Each turn cycles three corner stickers and three leaves.
const ivyCorners={A:[1,1,1],B:[-1,-1,1],C:[-1,1,-1],D:[1,-1,-1]};
const ivyAxis=f=>ivyCorners[f].map(x=>x/Math.sqrt(3));
const ivyAngle=m=>(m.endsWith("'")?1:-1)*2*Math.PI/3;
function ivyModel(){
  const slots=[],moves={},corners=Object.keys(ivyCorners);
  for(const [f,n] of Object.entries(normals)){
    slots.push({f,n});
    for(const corner of corners)if(dot(n,ivyCorners[corner])===1)slots.push({f,n,corner});
  }
  const home=slots.map((_,i)=>i);
  for(const c of corners)for(const m of [c,c+"'"]){
    moves[m]=slots.map(({n,corner},i)=>{
      if(dot(n,ivyCorners[c])!==1||corner&&corner!==c)return i;
      const dest=rotate(n,ivyAxis(c),ivyAngle(m));
      return slots.findIndex(s=>s.corner===corner&&dot(dest,s.n)>.99);
    });
  }
  const step=(state,m)=>state.map(i=>moves[m][i]);
  const apply=(state,seq)=>seq.reduce(step,state);
  const leaves=home.filter(i=>!slots[i].corner);
  const key=state=>leaves.map(i=>state[i]).join(',');
  // A commutator leaves every corner in place. Search the 360 leaf arrangements once.
  const paths=new Map([[key(home),[]]]),queue=[home],cycles=[];
  for(const a of Object.keys(moves))for(const b of Object.keys(moves)){
    if(a[0]===b[0])continue;
    const seq=[a,b,inverse(a),inverse(b)];
    cycles.push({map:apply(home,seq),undo:reverse(seq)});
  }
  for(const state of queue)for(const {map,undo} of cycles){
    const next=state.map(i=>map[i]),id=key(next);
    if(paths.has(id))continue;
    paths.set(id,[undo,...paths.get(key(state))]);
    queue.push(next);
  }
  function solve(start){
    const states=[start],steps=[],chapters=[];
    function stage(title,tip,why,groups){
      const chapter={title,tip,why,start:steps.length,groups:[]};
      chapters.push(chapter);
      for(const seq of groups){
        const group={seq,start:steps.length};
        chapter.groups.push(group);
        for(const m of seq){
          states.push(step(states.at(-1),m));steps.push({m,chapter,group});
        }
      }
      chapter.end=steps.length;
    }
    const turns=[];
    for(const c of corners){
      const i=slots.findIndex(s=>s.corner===c);
      if(start[i]!==i)turns.push([moves[c][start[i]]===i?c:inverse(c)]);
    }
    stage('Pasangkan sudut','Samakan dua sudut di tiap sisi. Hijau di depan dan kuning di atas.','Putar sudut yang ditandai huruf. Daun di tengah ikut bergerak. Biarkan dulu warnanya berbeda.',turns);
    stage('Susun daun','Cocokkan daun di tengah dengan kedua sudut pada setiap sisi.','Ikuti empat putaran hingga selesai. Kedua sudut akan kembali ke warna semula dan daun berpindah tempat.',paths.get(key(states.at(-1))));
    return {states,steps,chapters};
  }
  function scramble(){
    const seq=[];
    for(let i=0;i<8;i++){
      const options=corners.filter(c=>c!==seq.at(-1)?.[0]);
      seq.push(options[Math.floor(Math.random()*options.length)]+(Math.random()<.5?"'":''));
    }
    return apply(home,seq).every((v,i)=>v===i)?['B','A']:seq;
  }
  return {ivy:true,slots,home,step,apply,solve,scramble};
}

function drawIvy(ctx,model,state,move,progress,labels,camera,span){
  const k=span*.255,colors=[],parts=[],markers={};
  state.forEach((slot,i)=>colors[slot]=model.slots[i].f);
  const c=move?.[0],axis=c&&ivyAxis(c);
  for(const [i,{n,corner}] of model.slots.entries()){
    const moving=c&&(corner?corner===c:dot(n,ivyCorners[c])===1);
    const transform=v=>camera(moving?rotate(v,axis,ivyAngle(move)*progress):v);
    const normal=transform(n);
    if(normal[2]<=0)continue;
    const vertex=ivyCorners[corner]||Object.values(ivyCorners).find(p=>dot(n,p)===1);
    const [u,v]=n.map((x,j)=>x?null:transform(n.map((_,l)=>l===j?vertex[j]:0))).filter(Boolean);
    parts.push({normal,u,v,corner,color:colors[i],moving});
    if(corner&&(!markers[corner]||markers[corner].z<normal[2])){
      markers[corner]={z:normal[2],p:normal.map((x,j)=>x+.67*(u[j]+v[j]))};
    }
  }
  ctx.save();
  ctx.lineJoin='round';
  if(move){
    // Back the exposed cuts with the dark body, including the turning rim.
    const points=[];
    for(const v of Object.values(ivyCorners)){
      points.push(camera(v));
      const other=v.map(x=>-x);
      points.push(camera(other));
      if(v!==ivyCorners[c])points.push(camera(rotate(other,axis,ivyAngle(move)*progress)));
    }
    points.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
    function half(list){
      const hull=[];
      for(const p of list){
        while(hull.length>=2){
          const a=hull.at(-2),b=hull.at(-1);
          if((b[0]-a[0])*(p[1]-a[1])>(b[1]-a[1])*(p[0]-a[0]))break;
          hull.pop();
        }
        hull.push(p);
      }
      hull.pop();
      return hull;
    }
    const outline=half(points).concat(half(points.reverse()));
    ctx.beginPath();
    for(const [x,y] of outline)ctx.lineTo(x*k,-y*k);
    ctx.fillStyle='#142433';ctx.fill();
  }
  parts.sort((a,b)=>a.normal[2]-b.normal[2]);
  for(const {normal:n,u,v,corner,color,moving} of parts){
    ctx.save();
    ctx.transform(k*u[0],-k*u[1],k*v[0],-k*v[1],k*n[0],-k*n[1]);
    ctx.beginPath();
    ctx.arc(-1,-1,2,0,Math.PI/2);
    if(corner)ctx.lineTo(1,1);
    else ctx.arc(1,1,2,Math.PI,Math.PI*1.5);
    ctx.closePath();
    ctx.fillStyle=paint[color];ctx.fill();
    const glow=ctx.createLinearGradient(-1,-1,1,1);
    glow.addColorStop(0,'#ffffff30');glow.addColorStop(1,'#08203812');
    ctx.fillStyle=glow;ctx.fill();
    ctx.fillStyle=move&&!moving?'#102c3966':'rgba(0,16,43,'+Math.max(0,.07-.14*n[1]+.09*n[0])+')';ctx.fill();
    ctx.strokeStyle='#142433';ctx.lineWidth=.055;ctx.stroke();
    ctx.restore();
    if(labels&&n[2]>.23){
      const [x,y]=n.map((a,j)=>a+(corner ? .65 : 0)*(u[j]+v[j]));
      ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='600 '+span*.04+'px Arial';
      ctx.fillStyle='UDR'.includes(color)?'#142433':'white';
      ctx.fillText(({U:'Y',D:'W',R:'O',L:'R',F:'G',B:'B'})[color],x*k,-y*k);
    }
  }
  if(!labels&&!move)for(const [letter,{p:[x,y]}] of Object.entries(markers)){
    ctx.beginPath();ctx.arc(x*k,-y*k,span*.042,0,2*Math.PI);
    ctx.fillStyle='#102c39ed';ctx.fill();
    ctx.fillStyle='white';ctx.font='600 '+span*.045+'px Arial';
    ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(letter,x*k,-y*k);
  }
  ctx.restore();
}
