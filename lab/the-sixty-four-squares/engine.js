// One dedicated worker. Stop and drain any previous search before a new request.
let worker,active,queued,ready=false;
function start(){
 worker=new Worker('vendor/stockfish-18-lite-single.js');
 worker.onerror=fail;
 worker.onmessage=({data})=>{
  const line=String(data);
  if(line==='uciok'){ready=true;dispatch();return}
  if(!active)return;
  const info=line.match(/score (cp|mate) (-?\d+).*? pv (\S+)/);
  if(info){
   active.score={type:info[1],value:Number(info[2])};
   active.line=line.split(' pv ')[1].trim().split(/\s+/)
  }
  if(!line.startsWith('bestmove '))return;
  const finished=active;
  active=null;
  finished.resolve({uci:line.split(' ')[1],score:finished.score,line:finished.line});
  dispatch();
 };
 worker.postMessage('uci');
}
function fail(){
 worker?.terminate();worker=null;ready=false;
 for(const task of [queued,active])task?.resolve(null);
 active=queued=null;
}
function dispatch(){
 if(!ready||active||!queued)return;
 active=queued;queued=null;
 const {position,level}=active;
 worker.postMessage('setoption name Skill Level value '+[0,3,8,14,20][level]);
 worker.postMessage('position '+position);
 if(active.analysis)worker.postMessage('go depth 12 movetime 390');
 else worker.postMessage('go depth '+[2,5,9,13,18][level]+' movetime '+[120,230,400,650,1000][level]);
}
export function stop(){
 queued?.resolve(null);queued=null;
 if(active)worker.postMessage('stop');
}
export function search(position,level,analysis=false){
 stop();
 return new Promise(resolve=>{
  const timer=setTimeout(fail,18000);
  queued={position,level,analysis,resolve:result=>{clearTimeout(timer);resolve(result)}};
  try{if(!worker)start();dispatch()}catch{fail()}
 });
}
