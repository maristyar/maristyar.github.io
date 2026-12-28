/* Decorative catalogue illustrations. Keep the page content independent of them. */
const repeat=(n,draw)=>Array.from({length:n},(_,i)=>draw(i)).join('');
const path=(d,color='currentColor')=>'<path d="'+d+'" stroke="'+color+'"/>';
const dot=(x,y,r=4,color='var(--accent)')=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+color+'" stroke="none"/>';
const wave=(cycles,amp,shift=0)=>'M'+repeat(101,i=>(20+i*2)+','+Math.round(60+amp*Math.sin(i*cycles*Math.PI/50+shift))+' ');
const rust='var(--accent)';
const coupler=path('M20 24H48C80 24 76 54 108 54H132C164 54 160 24 192 24H220')+
 path('M20 96H48C80 96 76 66 108 66H132C164 66 160 96 192 96H220',rust)+dot(220,24,5,'currentColor')+dot(220,96,5);
const waves=path(wave(2,32))+path(wave(3,19,1),rust);
const drawings={
 'lab-23':path('M112 12L132 37L101 63L127 84L109 109')+repeat(9,i=>dot(32+25*(i%3),30+27*Math.floor(i/3)+9*Math.cos(i*7),5,'currentColor')+dot(151+25*(i%3),30+27*Math.floor(i/3)+8*Math.sin(i*5),5)),
 'lab-24':path('M20 12V100H224M20 100C96 60 169 -48 218 100')+path('M20 30H157V100',rust)+dot(157,30,6),
 'lab-16':path('M20 52H220M120 14V106','#94b9b7')+path('M41 101L120 52L199 101')+path('M120 52L206 17',rust)+dot(120,52),
 'lab-17':repeat(2,i=>path('M'+(32+i*100)+' 60a38 38 0 1 0 76 0a38 38 0 1 0 -76 0'))+dot(70,60,18,'currentColor')+dot(155,60,10)+dot(185,60,10),
 'lab-18':path('M25 59H192M115 19V96M92 82L138 36',rust)+path('M87 18H143M192 32V86M98 96H132')+dot(25,59),
 'lab-19':path('M32 17V95M32 38Q130 38 209 86M32 45Q130 45 209 93')+path('M53 33H91M209 29V73l-7 -8M209 73l7 -8',rust),
 'lab-20':path('M23 25V98H222')+path('M23 25C61 86 138 90 218 92',rust)+path('M23 25L218 92'),

 'artikel-1':coupler,
 'artikel-2':path('M50 76L73 32H196L173 76ZM60 55H183M91 76L114 32M132 76L155 32M30 89q15 -8 30 0t30 0t30 0t30 0t30 0t30 0')+dot(45,29,11),
 'artikel-3':path(wave(4,16))+path('M70 88V29M120 88V15M170 88V44',rust),
 'artikel-4':repeat(31,i=>{const x=30+i*6;return path('M'+x+' 94v-'+Math.round(5+68*Math.exp(-((i-9)**2)/6)+44*Math.exp(-((i-22)**2)/9)),i===9||i===22?rust:'currentColor')}),
 'artikel-5':repeat(3,i=>repeat(4,j=>path('M48 '+(30+i*30)+'L120 '+(15+j*30)+' 192 '+(30+i*30),'#8cbab5')))+repeat(3,i=>dot(48,30+i*30,6,'currentColor')+dot(192,30+i*30,6,'currentColor'))+repeat(4,j=>dot(120,15+j*30,6)),
 'lab-2':waves,
 'lab-3':path('M25 15V102H216M36 91L206 22')+dot(46,77)+dot(84,81)+dot(119,48)+dot(162,49)+dot(195,20),
 'lab-4':coupler,
 'lab-5':repeat(76,i=>dot(120+Math.sin(i*2.4)*Math.sqrt(i)*10,60+Math.cos(i*2.4)*Math.sqrt(i)*6,2+i%3,i%5?'currentColor':rust)),
 'lab-6':path('M20 46H220M20 74H220M20 60H78M162 60H220')+repeat(11,i=>path('M'+(85+i*7)+' 51l-4 18',rust)),
 'lab-8':path(wave(6,28),'#87b8b5')+path(wave(1,28))+repeat(6,i=>dot(20+i*40,60+28*Math.sin(i*Math.PI*2/5)))
};
// Project pictograms use the UI's 24-unit grid. The second path is a light wash.
const projects={
  'projects-1':['M3 20V9l9-5 9 5v11H3ZM8 20v-8h8v8M8 16h8','M8 12h8v8H8Z'],
  'projects-2':['M3 20V7h18v13H3ZM3 11h18M7 20v-5h5v5M12 15h5v5','M3 7h18v4H3Z'],
  'projects-3':['M12 3v3M6 11V7q0-1 1-1h10q1 0 1 1v4M6 17l-3-5 9-3 9 3-3 5M12 9v8M3 20q2.25 1.5 4.5 0t4.5 0 4.5 0 4.5 0','M3 12l9-3 9 3-3 5H6Z'],
  'projects-4':['M3 21h12M5 21V6q0-2 2-2h4q2 0 2 2v15M5 11h8M13 14h2q2 0 2 2t2 2 2-2V9l-3-3','M5 6q0-2 2-2h4q2 0 2 2v5H5Z'],
  'projects-5':['M3 20h18M5 20V9a7 5 0 0 1 14 0v11M5 10h14M5 16h14','M5 10h14v6H5Z'],
  'projects-6':['M4 10a8 8 0 0 1 15-2M19 4v4h-4M20 14a8 8 0 0 1-15 2M5 20v-4h4M12 8s-3 4-3 5a3 3 0 0 0 6 0c0-1-3-5-3-5Z','M12 8s-3 4-3 5a3 3 0 0 0 6 0c0-1-3-5-3-5Z'],
  'projects-7':['M6 14h12a3 3 0 0 1 0 6H6a3 3 0 0 1 0-6ZM8 14V5h8v9M12 5v3M7 17h.1M17 17h.1','M8 5h8v9H8Z'],
  'projects-8':['M5 4h14q2 0 2 2v9q0 2-2 2H5q-2 0-2-2V6q0-2 2-2ZM12 17v3M8 20h8M6 11h3l2-4 2 7 2-4h3','M4 5h16v11H4Z'],
  'projects-9':['M3 9l9-5 9 5-9 5ZM6 11v5q6 5 12 0v-5M21 9v7','M3 9l9-5 9 5-9 5Z'],
  'projects-10':['M5 7q7-6 14 0v7l-7 5-7-5ZM5 10h14M12 19v2M12 3v11M9 14h6','M5 10h14v4l-7 5-7-5Z'],
  'projects-11':['M4 20h16M6 20v-6M18 20v-6M3 14V6h18v8ZM9 9v2M15 9v2','M3 6h18v8H3Z'],
  'projects-12':['M5 20V10q0-3 3-3h8q3 0 3 3v10ZM8 7V3M16 7V3M12 20c-5 0-4-5 0-9 4 4 5 9 0 9Z','M12 20c-5 0-4-5 0-9 4 4 5 9 0 9Z']
};
export function illustration(w){
 const icon=projects[w.id];
 const drawing=icon?'<path fill="currentColor" opacity=".13" d="'+icon[1]+'"/>'+path(icon[0]):drawings[w.id];
 return drawing?'<svg class="work-art" aria-hidden="true" viewBox="0 0 '+(icon?'24 24':'240 120')+'" fill="none" stroke-width="'+(icon?1.5:2.5)+'" stroke-linecap="round" stroke-linejoin="round">'+drawing+'</svg>':'';
}
