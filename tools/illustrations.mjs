/* Decorative catalogue illustrations. Keep the page content independent of them. */
const repeat=(n,draw)=>Array.from({length:n},(_,i)=>draw(i)).join('');
const path=(d,color='currentColor')=>'<path d="'+d+'" stroke="'+color+'"/>';
const dot=(x,y,r=4,color='var(--accent)')=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+color+'" stroke="none"/>';
const wave=(cycles,amp,shift=0)=>'M'+repeat(101,i=>(20+i*2)+','+Math.round(60+amp*Math.sin(i*cycles*Math.PI/50+shift))+' ');
const rust='var(--accent)';
const coupler=path('M20 24H48C80 24 76 54 108 54H132C164 54 160 24 192 24H220')+
 path('M20 96H48C80 96 76 66 108 66H132C164 66 160 96 192 96H220',rust)+dot(220,24,5,'currentColor')+dot(220,96,5);
const drawings={
 'lab-32':path('M44 26L60 20Q71 38 82 20L98 26L118 47L100 60L94 53V98H48V53L42 60L24 47Z')+repeat(4,i=>path('M'+(146+i*16)+' 36v48M146 '+(36+i*16)+'h48',rust)),
 'lab-34':path('M28 16V100H216M42 92L200 24')+repeat(13,i=>dot(49+i*12,84-i*4.4+Math.sin(i*7.6)*12,3.6,i%2?rust:'currentColor')),
 'lab-35':path('M25 90C92 90 88 30 141 51S190 65 216 15')+repeat(15,i=>dot(38+(i*37)%146,28+(i*19)%52+Math.sin(i)*12,3.6,i%2?rust:'currentColor')),
 'lab-33':path('M15 60H225','#b4d2ce')+path('M15 60Q30 0 45 60T75 60T105 60T135 60')+path('M135 60Q150 10 165 60T195 60T225 60',rust)+dot(135,60,4),

 'lab-31':path('M28 33Q49 16 77 25Q52 52 43 94M32 60H68',rust)+repeat(4,i=>repeat(3,j=>path('M118 '+(22+i*25)+'L164 '+(30+j*30),'#9bbebb')))+repeat(4,i=>dot(118,22+i*25,5,'currentColor'))+repeat(3,j=>path('M164 '+(30+j*30)+'L210 60')+dot(164,30+j*30,6,'currentColor'))+dot(210,60,8),
 'lab-30':path('M14 15H62V35M29 27V99H96V27M96 84H115M141 84H161M189 84H225M161 72V96L189 72V96ZM175 84V59H166Q175 43 184 59H175')+path('M30 59H95M30 67H95M30 75H95M30 83H95M30 91H95',rust)+dot(128,84,13,'currentColor')+path('M124 79L134 84L124 89Z','white'),
 'lab-27':path('M14 42H226M14 72H226M15 57H72M62 49L72 57L62 65')+repeat(11,i=>path('M'+(90+6*i)+' 44v26',rust))+path('M86 90H28L38 82M28 90L38 98',rust),
 'lab-28':path(wave(3,27))+path('M'+repeat(161,i=>(16+i*1.3)+','+(60+27*Math.sin(i*6*Math.PI/160)+10*Math.sin(i*1.3))+' '),rust),
 'lab-29':repeat(8,i=>dot(22+i*28,99,4,'currentColor'))+path('M120 91Q121 -6 176 12Q204 39 120 91M120 91Q91 44 78 68Q76 83 120 91')+path('M120 91L176 12',rust)+dot(176,12),
 'lab-26':coupler,
 'lab-25':path('M16 102H224M96 78H144V94H96ZM120 78V14')+path('M120 78L147 20M61 85H84M77 78L84 85L77 92',rust)+dot(147,20,7)+dot(103,98,4,'currentColor')+dot(137,98,4,'currentColor'),

 'artikel-1':coupler,
 'artikel-2':path('M50 76L73 32H196L173 76ZM60 55H183M91 76L114 32M132 76L155 32M30 89q15 -8 30 0t30 0t30 0t30 0t30 0t30 0')+dot(45,29,11),
 'artikel-3':path(wave(4,16))+path('M70 88V29M120 88V15M170 88V44',rust),
 'artikel-4':repeat(31,i=>{const x=30+i*6;return path('M'+x+' 94v-'+Math.round(5+68*Math.exp(-((i-9)**2)/6)+44*Math.exp(-((i-22)**2)/9)),i===9||i===22?rust:'currentColor')}),
 'artikel-5':repeat(3,i=>repeat(4,j=>path('M48 '+(30+i*30)+'L120 '+(15+j*30)+' 192 '+(30+i*30),'#8cbab5')))+repeat(3,i=>dot(48,30+i*30,6,'currentColor')+dot(192,30+i*30,6,'currentColor'))+repeat(4,j=>dot(120,15+j*30,6)),
 'lab-5':repeat(76,i=>dot(120+Math.sin(i*2.4)*Math.sqrt(i)*10,60+Math.cos(i*2.4)*Math.sqrt(i)*6,2+i%3,i%5?'currentColor':rust)),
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
