'use strict';
// Orthographic projection with a depth-sorted, independently moving layer.
const paint={U:'#ffda22',D:'#fffef9',F:'#00a467',B:'#175fda',R:'#fa7418',L:'#e52e40'};
const faceName={U:'atas',D:'bawah',R:'kanan',L:'kiri',F:'depan',B:'belakang'};
function cubeView(canvas,placeArrows){
  const ctx=canvas.getContext('2d');
  const initial=placeArrows?[-.14,.17]:[-.57,.47];
  let [yaw,pitch]=initial,frame,drag;
  const add=(a,b,k=1)=>a.map((v,i)=>v+b[i]*k);
  const camera=v=>rotate(rotate(v,normals.U,yaw),normals.R,pitch);
  function draw(model,state,move=null,progress=0,labels=false,focus=null){
    frame=[model,state,move,progress,labels,focus];
    const {width,height}=canvas.getBoundingClientRect();
    if(!width||!height)return;
    const ratio=Math.min(2,devicePixelRatio||1);
    if(canvas.width!==Math.round(width*ratio)||canvas.height!==Math.round(height*ratio)){
      canvas.width=Math.round(width*ratio);canvas.height=Math.round(height*ratio);
    }
    const front=camera(normals.F);
    const span=model.flat?Math.max(7.7,9.2-1.6*Math.abs(front[2])):3.75*model.size;
    const k=Math.min(width,height)/span;
    if(placeArrows)placeArrows(!move&&front[2]>.82,f=>{
      const p=camera(add(normals.F,normals[f],model.max));
      return [width/2+k*p[0],height*.49-k*p[1]];
    });
    ctx.setTransform(ratio,0,0,ratio,width*ratio/2,height*ratio*.49);
    ctx.clearRect(-width,-height,2*width,2*height);
    if(model.ivy){drawIvy(ctx,model,state,move,progress,labels,camera,Math.min(width,height));return}
    if(model.pyramid){drawPyramid(ctx,model,state,move,progress,labels,camera,Math.min(width,height));return}
    const axis=move&&normals[move[0]],theta=move?angle(move)*progress:0;
    const faces=[],colors=[];
    state.forEach((slot,i)=>colors[slot]=model.slots[i].f);
    const stickers=new Map(model.slots.map(({p,n},i)=>[p+'|'+n,colors[i]]));
    const m=model.max;
    for(let x=-m;x<=m;x+=2)for(let y=-m;y<=m;y+=2)for(let z=-m;z<=m;z+=2){
      if(model.flat&&z!==0)continue;
      const p=[x,y,z],turn=axis&&dot(p,axis)===m;
      const transform=v=>camera(turn?rotate(v,axis,theta):v);
      for(const normal of Object.values(normals)){
        const color=stickers.get(p+'|'+normal);
        if(!color&&!move)continue;
        const view=transform(normal);
        if(view[2]<.001)continue;
        const u=Math.abs(normal[1])===1?normals.R:cross(normals.U,normal);
        const v=cross(normal,u);
        const c=transform(add(p,normal,.995));
        faces.push({p,c,normalFront:normal===normals.F,u:transform(u),v:transform(v),color,view,dim:focus&&dot(p,normals[focus])!==m});
      }
    }
    faces.sort((a,b)=>a.c[2]-b.c[2]);
    for(const {p,c,normalFront,u,v,color,view,dim} of faces){
      ctx.save();
      ctx.transform(k*u[0],-k*u[1],-k*v[0],k*v[1],k*c[0],-k*c[1]);
      ctx.fillStyle='#142433';
      ctx.beginPath();ctx.roundRect(-1.008,-1.008,2.016,2.016,.11);ctx.fill();
      if(color){
        ctx.beginPath();ctx.roundRect(-.932,-.932,1.864,1.864,.19);
        ctx.fillStyle=paint[color];ctx.fill();
        const shine=ctx.createLinearGradient(-1,-1,.5,1);
        shine.addColorStop(0,'#ffffff26');shine.addColorStop(.43,'#ffffff03');shine.addColorStop(1,'#08203816');
        ctx.fillStyle=shine;ctx.fill();
        ctx.fillStyle='rgba(0,16,43,'+Math.max(0,.065-view[1]*.13+view[0]*.07)+')';ctx.fill();
        if(dim){ctx.fillStyle='#102c3985';ctx.fill()}
        ctx.strokeStyle='#ffffff45';ctx.lineWidth=.027;ctx.stroke();
        if(model.flat&&!move&&normalFront&&front[2]>.82){
          // Project the rim colours onto the front so all four edges can be checked.
          for(const f of 'UDLR'){
            const axis=normals[f];
            if(dot(p,axis)!==m)continue;
            ctx.fillStyle=paint[stickers.get(p+'|'+axis)];
            ctx.beginPath();
            ctx.roundRect(axis[0]*.78-(axis[0]?.07:.56),-axis[1]*.78-(axis[1]?.07:.56),axis[0]?.14:1.12,axis[1]?.14:1.12,.06);
            ctx.fill();
          }
        }
        if(labels){
          ctx.fillStyle='UBDR'.includes(color)&&color!=='B'?'#132939':'white';
          ctx.font='600 .64px Arial';ctx.textAlign='center';ctx.textBaseline='middle';
          ctx.fillText(({U:'Y',D:'W',R:'O',L:'R',F:'G',B:'B'})[color],0,0);
        }
      }
      ctx.restore();
    }
  }
  const refresh=()=>{if(frame)draw(...frame)};
  function orbit(dx,dy){
    yaw+=dx;pitch=Math.max(-1.55,Math.min(1.55,pitch+dy));refresh();
  }
  new ResizeObserver(refresh).observe(canvas);
  const surface=placeArrows?canvas.parentElement:canvas;
  surface.onpointerdown=e=>{
    if(e.isPrimary&&e.button===0){drag={id:e.pointerId,x:e.clientX,y:e.clientY,moved:false};e.target.setPointerCapture(e.pointerId)}
  };
  surface.onpointermove=e=>{
    if(drag?.id!==e.pointerId)return;
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
    if(!drag.moved&&Math.hypot(dx,dy)<6)return;
    if(!drag.moved)surface.setPointerCapture(e.pointerId);
    drag.moved=true;
    orbit(dx*.012,dy*.012);
    drag.x=e.clientX;drag.y=e.clientY;
  };
  surface.onlostpointercapture=e=>{if(e.target===surface||!drag?.moved)drag=null};
  canvas.onkeydown=e=>{
    const dir={ArrowLeft:[-.3,0],ArrowRight:[.3,0],ArrowUp:[0,-.3],ArrowDown:[0,.3]}[e.key];
    if(dir){e.preventDefault();orbit(...dir)}
  };
  return {draw,reset(below=false,flat=false,pyramid=false){yaw=pyramid?-.68:flat?-.14:initial[0];pitch=pyramid?.14:flat?.17:below?-.85:initial[1];refresh()}};
}
