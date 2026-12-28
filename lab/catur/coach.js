import {Chess} from './vendor/chess.js';
import {search} from './engine.js';

// Always score from the perspective of the player about to move.
const cache=new Map();
export async function evaluate(game,position){
 if(game.isCheckmate())return {cp:-100000,mate:0};
 // A claimable draw can still be played on in this lab.
 if(game.isStalemate()||game.isInsufficientMaterial()||Number(game.fen().split(' ')[4])>=150)return {cp:0};
 if(cache.has(position))return cache.get(position);
 const data=await search(position,4,true);
 if(!data?.score)return null;
 const best=game.moves({verbose:true}).find(m=>m.lan===data.uci);
 if(!best)return null;
 const {value,type}=data.score,mate=type==='mate'?value:null;
 const cp=mate===null?value:Math.sign(mate)*(100000-Math.abs(mate));
 const result={cp,mate,best,line:data.line?.[0]===best.lan?data.line:[best.lan]};
 if(cache.size>=320)cache.delete(cache.keys().next().value);
 cache.set(position,result);
 return result
}
export function grade(before,after,move){
 if(!before?.best||!after)return 'Belum dinilai';
 if(move.lan===before.best.lan||move.san.endsWith('#'))return 'Terbaik';
 if(before.mate>0&&after.mate<0)return 'Baik';
 if(before.mate<0&&after.mate>0)return 'Tetap terancam mat';
 const loss=before.cp+after.cp;
 return loss>=250?'Blunder':loss>=100?'Kesalahan':loss>=45?'Kurang tepat':'Baik'
}
export function continuation(fen,line=[],length=3){
 const game=new Chess(fen),moves=[];
 for(const lan of line.slice(0,length)){
  const move=game.moves({verbose:true}).find(m=>m.lan===lan);
  if(!move)break;
  moves.push(game.move(move));
 }
 return moves
}
export function purpose(game,m){
 if(game.isCheckmate())return 'Raja lawan tidak memiliki jalan keluar dari skak.';
 if(game.isStalemate())return 'Lawan tidak punya langkah sah dan tidak dalam skak. Hasilnya pat.';
 if(m.isKingsideCastle()||m.isQueensideCastle())return 'Raja berpindah dari pusat dan benteng keluar dari sudut.';
 const targets=game.board().flat().filter(p=>p&&p.color!==m.color&&game.attackers(p.square,m.color).includes(m.to));
 if(targets.length>=2)return 'Buah di '+m.to+' menyerang '+targets.map(p=>p.square).join(' dan ')+'.';
 if(game.inCheck())return 'Skak memaksa lawan menanggapi serangan pada rajanya.';
 if(targets.length)return 'Buah di '+m.to+' menekan '+targets[0].square+'.';
 if(m.captured)return 'Anda mengambil buah di '+(m.isEnPassant()?m.to[0]+m.from[1]:m.to)+'.';
 const center=['e4','d4','e5','d5'].filter(s=>game.attackers(s,m.color).includes(m.to));
 return center.length?'Dari '+m.to+' Anda mengontrol '+center.join(' dan ')+'.':''
}
export function feedback(move,before,after){
 const reply=after?.best;
 if(!before?.best||!after)return 'Mesin belum bisa menilai langkah ini.';
 if(move.san.endsWith('#'))return 'Skakmat. Raja lawan tidak bisa lolos.';
 if(after.mate>0)return reply.san+' memaksa mat dalam '+after.mate+'.';
 if(before.mate>0&&!(after.mate<0))return 'Lewat peluang mat dengan '+before.best.san+'.';
 if(after.mate<0)return 'Mat masih bisa dipaksa setelah '+reply.san+'.';
 if(!reply)return 'Posisi berakhir remis.';
 const loss=before.cp+after.cp;
 const reason=reply.captured&&reply.to===move.to?'Lawan bisa mengambil kembali dengan ':reply.captured?'Lawan dapat menangkap dengan ':reply.san.endsWith('+')?'Lawan punya skak ':'Balasan kuat ';
 return reason+reply.san+'. '+(move.lan===before.best.lan||loss<=0?'Evaluasi terjaga.':'Turun sekitar '+(loss/100).toFixed(2).replace('.',',')+' pion.')
}
