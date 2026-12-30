'use strict';
const Pendulum=(()=>{
 const dt=.02, g=9.81, rad=Math.PI/180;
 const dot=(a,b)=>a.reduce((v,x,i)=>v+x*b[i],0);
 const vec=(A,x)=>A.map(row=>dot(row,x));
 const transpose=A=>A[0].map((_,i)=>A.map(row=>row[i]));
 const mul=(A,B)=>transpose(transpose(B).map(col=>vec(A,col)));
 const zero=()=>[0,0,0,0];
 const diag=q=>q.map((v,i)=>q.map((_,j)=>i===j?v:0));
 const eye=diag([1,1,1,1]);
 const shift=(x,y,k)=>x.map((v,i)=>v+y[i]*k);
 const clip=(u,f)=>Math.max(-f,Math.min(f,u));
 function plant(p){
  const {M,m,L,b,load}=p;
  const mass=m+load,T=M+mass,h=L*(m/2+load),J=L*L*(m/3+load),D=T*J-h*h;
  // Positive angle tilts right. The input force is positive to the right.
  function derivative([x,v,a,w],u){
   const c=h*Math.cos(a),s=Math.sin(a),d=T*J-c*c;
   const f=u-b*v+h*s*w*w,t=g*h*s;
   return [v,(J*f-c*t)/d,w,(T*t-c*f)/d];
  }
  const A=[[0,1,0,0],[0,-b*J/D,-g*h*h/D,0],[0,0,0,1],[0,b*h/D,T*g*h/D,0]];
  const B=[0,J/D,0,-h/D];
  function step(x,u){
   const t=dt/4;
   for(let j=0;j<4;j++){
    const k1=derivative(x,u),k2=derivative(shift(x,k1,t/2),u);
    const k3=derivative(shift(x,k2,t/2),u),k4=derivative(shift(x,k3,t),u);
    x=x.map((v,i)=>v+t*(k1[i]+2*k2[i]+2*k3[i]+k4[i])/6);
   }
   return x;
  }
  // Zero-order hold discretization of the linearization by Taylor expansion.
  let Ad=eye,Bd=zero(),term=eye;
  for(let i=1;i<=12;i++){
   Bd=shift(Bd,vec(term,B),dt/i);
   term=mul(term,A).map(row=>row.map(z=>z*dt/i));
   Ad=Ad.map((row,j)=>shift(row,term[j],1));
  }
  return {A,B,Ad,Bd,step,mass,h,J,T,b};
 }
 function regulator(sys,c,limit){
  const integral=c.mode==='LQI';
  const A=integral?[...sys.Ad.map(row=>[...row,0]),[dt,0,0,0,1]]:sys.Ad;
  const B=integral?[...sys.Bd,0]:sys.Bd;
  const At=transpose(A),Q=diag(integral?[c.qx,1,c.qa,1,c.qi]:[c.qx,1,c.qa,1]);
  function riccati(P,r){
   const pb=vec(P,B),den=r+dot(B,pb);
   const K=vec(At,pb).map(v=>v/den);
   const F=A.map((row,i)=>shift(row,K,-B[i]));
   const next=mul(At,mul(P,F)).map((row,i)=>shift(row,Q[i],1));
   for(let i=0;i<A.length;i++)for(let j=0;j<i;j++)next[i][j]=next[j][i]=(next[i][j]+next[j][i])/2;
   return {P:next,K,den,Ft:transpose(F)};
  }
  let P=Q;
  if(c.mode==='LQR'||integral){
   for(let i=0;i<2500;i++){
    const next=riccati(P,c.r).P;
    const diff=Math.max(...next.map((row,j)=>Math.max(...row.map((v,k)=>Math.abs(v-P[j][k])))));
    P=next;if(diff<1e-8)break;
   }
   const {K}=riccati(P,c.r);
   let z=0;
   return {K,command:x=>{
    const u=-dot(K,integral?[...x,z]:x);
    if(integral&&(Math.abs(u)<limit||u*K[4]*x[0]>0))z+=dt*x[0];
    return clip(u,limit);
   }};
  }
  // Receding horizon with a box constraint on every predicted force.
  // ADMM splits the quadratic trajectory cost and the projection onto the force limits.
  const N=c.n,rho=c.r,steps=[],z=Array(N).fill(0),y=z.slice(),feed=z.slice(),free=[];
  for(let i=N-1;i>=0;i--){free[i]=riccati(P,c.r);P=free[i].P}
  P=Q;
  for(let i=N-1;i>=0;i--){steps[i]=riccati(P,c.r+rho);P=steps[i].P}
  function command(x){
   // The unconstrained solution is already optimal if the entire plan fits.
   let predicted=x;
   for(let i=0;i<N;i++){
    const force=-dot(free[i].K,predicted);
    if(Math.abs(force)>limit)break;
    if(i===N-1)return -dot(free[0].K,x);
    predicted=shift(vec(A,predicted),B,force);
   }
   for(let pass=0;pass<24;pass++){
    let d=zero();
    for(let i=N-1;i>=0;i--){
     const {K,den,Ft}=steps[i],a=rho*(z[i]-y[i]);
     feed[i]=(a-dot(B,d))/den;
     d=shift(vec(Ft,d),K,a);
    }
    let u=x,residual=0;
    for(let i=0;i<N;i++){
     const v=feed[i]-dot(steps[i].K,u),old=z[i];
     z[i]=clip(v+y[i],limit);
     y[i]+=v-z[i];
     residual=Math.max(residual,Math.abs(v-z[i]),Math.abs(old-z[i]));
     u=shift(vec(A,u),B,v);
    }
    if(residual<1e-5)break;
   }
   const force=z[0];z.shift();z.push(0);y.shift();y.push(0);
   return force;
  }
  return {command};
 }
 function control(sys,c,limit){
  if(c.mode==='Off')return {command:()=>0};
  if(c.mode==='PD')return {command:([,,a,w])=>clip(c.kp*a+c.kd*w,limit)};
  if(c.mode==='PP'){
   // Match the continuous closed-loop polynomial to four real poles.
   const {T,h,J,b}=sys,D=T*J-h*h,a=c.pole;
   const fx=D*7.5*a**4/(g*h),fv=b+D*19.25*a**3/(g*h);
   const fa=(D*17.75*a*a+T*g*h+J*fx)/h,fw=(D*7*a+J*(fv-b))/h;
   const K=[-fx,-fv,-fa,-fw];
   return {K,command:x=>clip(-dot(K,x),limit)};
  }
  if(c.mode!=='PID')return regulator(sys,c,limit);
  let integral=0;
  return {command:([x,v,a,w])=>{
   const force=c.kp*a+c.kd*w+c.ki*integral+c.kx*x+c.kv*v;
   if(Math.abs(force)<limit||force*a<0)integral+=a*dt;
   return clip(force,limit);
  }};
 }
 // Regulate energy with horizontal cart acceleration, then invert the cart dynamics.
 function swingForce(sys,x,v,a,w,i,limit){
  const {J,h,b,T}=sys,gh=g*h,r=h*Math.cos(a);
  const error=J*w*w/(2*gh)+Math.cos(a)-1;
  const acceleration=i<5?6:clip(4*error*w*Math.cos(a)-6*x-3*v,6);
  const force=(T-r*r/J)*acceleration+b*v-h*w*w*Math.sin(a)+r*gh*Math.sin(a)/J;
  return clip(force,limit);
 }
 function run(p,c,sys=plant(p)){
  const ctrl=control(sys,c,p.limit),rows=[];
  const start=Math.round((p.start??3)/dt),end=start+Math.round((p.width??.2)/dt);
  let lifting=!!p.swing,capture=null;
  let state=[0,0,lifting?Math.PI:p.angle*rad,0],stop='',peak=0,sum=0;
  for(let i=0;i<=Math.round(p.duration/dt);i++){
   const t=i*dt,[x,v,angle,w]=state;
   const a=p.swing?Math.atan2(Math.sin(angle),Math.cos(angle)):angle;
   if(lifting&&c.mode!=='Off'&&Math.abs(a)<.28&&Math.abs(w)<2.2){
    lifting=false;capture=t;
   }
   if(!lifting&&Math.abs(a)>=Math.PI/2)stop='Pendulum jatuh';
   else if(Math.abs(x)>=(p.rail??2))stop='Batas rel';
   const u=lifting&&c.mode!=='Off'?swingForce(sys,x,v,a,w,i,p.limit):ctrl.command([x-p.ref,v,a,w]);
   const d=i>=start&&i<end?p.push:0;
   rows.push({t,x,v,a,w,u,d,lifting,deg:a/rad,tilt:Math.abs(a/rad)});
   peak=Math.max(peak,Math.abs(a/rad));sum+=u*u;
   if(stop)break;
   state=sys.step(state,u+d);
  }
  const last=rows.at(-1),bad=rows.findLastIndex(r=>r.lifting||Math.abs(r.deg)>1||Math.abs(r.x-p.ref)>.02);
  const settled=!stop&&bad<rows.length-26?rows[bad+1].t:null;
  const recovered=Math.max(end,bad+1);
  const recovery=p.push&&!stop&&rows.length-1-recovered>=25?(recovered-end)*dt:null;
  return {rows,stop,capture,peak,settled,recovery,rms:Math.sqrt(sum/rows.length),last,K:ctrl.K,mode:c.mode};
 }
 // Fit cart mass and viscous damping from the measured impulse balance.
 function identify(rows,sys){
  const data=[];
  for(let i=5;i<rows.length;i+=5){
   const a=rows[i-5],b=rows[i],dv=b.v-a.v,dx=b.x-a.x;
   const impulse=rows.slice(i-5,i).reduce((s,r)=>s+dt*(r.u+r.d),0);
   const dw=Math.cos(b.a)*b.w-Math.cos(a.a)*a.w;
   data.push([dv,dx,impulse-sys.mass*dv-sys.h*dw]);
  }
  const train=data.slice(0,Math.floor(.7*data.length));
  if(train.length<4)return null;
  const [v,x,f]=transpose(train),vv=dot(v,v),xx=dot(x,x),vx=dot(v,x),det=vv*xx-vx*vx;
  if(det<1e-13)return null;
  const M=(xx*dot(v,f)-vx*dot(x,f))/det,b=(vv*dot(x,f)-vx*dot(v,f))/det;
  const test=data.slice(train.length);
  const error=Math.sqrt(test.reduce((s,[v,x,f])=>s+(M*v+b*x-f)**2,0)/test.length);
  return {M,b,error,count:train.length};
 }
 return {plant,run,identify,dt};
})();
if(typeof module!=='undefined')module.exports=Pendulum;

