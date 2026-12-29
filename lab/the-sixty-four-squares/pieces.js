// A shared set of six hand-drawn silhouettes on a 48-unit grid.
const forms={
 p:['M14 37 Q19 32 20 24 A8 8 0 1 1 28 24 Q29 32 34 37Z','M18 27H30'],
 r:['M12 37L15 20L10 16V7H17V12H21V7H27V12H31V7H38V16L33 20L36 37Z','M15 20H33M14 33H34'],
 n:['M10 37Q11 31 20 25L23 18L15 24L8 23L7 19L17 8L16 4L23 7L28 5Q40 15 37 37Z','M28 10Q35 20 32 33M16 15L18 14M10 20L11 20'],
 b:['M12 37Q21 31 17 26Q7 18 24 6Q41 18 31 26Q27 31 36 37Z','M29 11L23 19M16 26H32M18 30H30'],
 q:['M13 36L7 13L17 22L15 9L24 20L33 9L31 22L41 13L35 36Z','M13 28Q24 25 35 28M13 33Q24 30 35 33'],
 k:['M13 37L14 30Q2 15 13 13Q19 12 24 21Q29 12 35 13Q46 15 34 30L35 37Z','M24 4V21M19 8H29M14 29Q24 26 34 29M14 33Q24 30 34 33']
};
export function icon(type,color){
 const [body,lines]=forms[type],white=color==='w';
 const ink='#102d37',fill=white?'#fffcf0':ink;
 const circles=type==='q'?[[7,12],[15,8],[24,15],[33,8],[41,12]]:type==='b'?[[24,6]]:[];
 return '<svg viewBox="0 0 48 48" aria-hidden="true" fill="'+fill+'" stroke="'+ink+'" stroke-width="2.1" stroke-linejoin="round" stroke-linecap="round">'+
 '<path d="'+body+'"/><path fill="none" stroke="'+(white?ink:'#b6d7ce')+'" stroke-width="1.8" d="'+(type==='k'?lines.slice(lines.indexOf('M14')):lines)+'"/>'+
 (type==='k'?'<path d="M24 4V21M19 8H29" stroke-width="3"/>':'')+
 circles.map(([x,y])=>'<circle cx="'+x+'" cy="'+y+'" r="2.5"/>').join('')+
 '<path d="M9 42L11 36Q24 34 37 36L39 42Z"/>'+(!white?'<path stroke="#a3c9c0" stroke-width="1.5" d="M13 36Q24 34 35 36"/>':'')+'</svg>';
}
