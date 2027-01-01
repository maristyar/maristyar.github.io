'use strict';
// Isolated teaching model. All times in seconds, mass in kg, valve travel in %.
function tank(){
 return {time:0,mass:0,level:0,pressure:0,temp:25,tt:25,inTemp:35,sp:6,pv:0,flow:0,out:0,travel:0,manual:40,
  kp:5,ki:3,kd:0.4,integral:0,slope:0,load:100,fill:true,
  inlet:'auto',pump:'auto',mode:'auto',low:true,high:false,trip:false,
  motor:false,open:true,delivered:0,feed:0};
}
const clamp=(x,min,max)=>Math.max(min,Math.min(max,x));
function scan(s,dt=0.05){
 s.low=s.mass<=100||(s.low&&s.mass<130);
 s.high=s.mass>=900||(s.high&&s.mass>870);
 if(s.low)s.fill=true;
 if(s.high)s.fill=false;
 s.open=!s.high&&(s.inlet==='auto'?s.fill:s.inlet==='open');
 if((s.low||s.trip)&&s.pump==='start')s.pump='stop';
 s.motor=!s.trip&&!s.low&&s.pump!=='stop';
 const e=s.sp-s.pv;
 const bias=s.kp*e-s.kd*s.slope;
 if(!s.motor){
  s.out=0;s.integral=0;
 }else if(s.mode==='manual'){
  s.out=s.manual;
  s.integral=s.out-bias;
 }else{
  const candidate=bias+s.integral+s.ki*e*dt;
  // Conditional integration prevents windup at either travel limit.
  if(!(candidate>100&&e>0||candidate<0&&e<0))s.integral+=s.ki*e*dt;
  s.out=clamp(bias+s.integral,0,100);
 }
 s.travel+=(s.out-s.travel)*(1-Math.exp(-dt/0.7));
 s.flow=s.motor?12*(s.travel/100)*(s.load/100)*Math.sqrt(0.8+0.4*s.mass/1000):0;
 const previous=s.pv;
 s.pv+=(s.flow-s.pv)*(1-Math.exp(-dt/0.25));
 if(dt)s.slope+=( (s.pv-previous)/dt-s.slope )*(1-Math.exp(-dt/0.3));
 s.feed=s.open?10:0;
 // Well-mixed water, constant density. PT is upstream of the throttling valve.
 s.mass+=(s.feed-s.flow)*dt;
 if(s.mass>0)s.temp+=(s.inTemp-s.temp)*s.feed*dt/s.mass;
 const pressure=0.1962*s.mass/1000+(s.motor?2.4-0.006*s.flow**2:0);
 s.level+=(s.mass/10-s.level)*(1-Math.exp(-dt/0.4));
 s.pressure+=(pressure-s.pressure)*(1-Math.exp(-dt/0.25));
 s.tt+=(s.temp-s.tt)*(1-Math.exp(-dt/2));
 s.delivered+=s.flow*dt;
 s.time+=dt;
}
if(typeof module!=='undefined')module.exports={tank,scan};
