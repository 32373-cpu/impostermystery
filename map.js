(function(root){
// Shared maps: used by the server (bots) and the browser (rendering + collision)
const R=16,GAP=8,STEP=R+GAP,DW=4,T=.4;
// room = [name, minimap colour, floor kind, floor base colour, [4 props]]
const MAPS={
classic:{title:'Classic Ship',cols:3,rows:3,spawn:'Lobby',
 theme:{ground:['grass','#4a7a30'],fog:'#a9bccc',fogN:70,fogF:190,skyA:'#9eb8cc',skyB:'#3366a8',sun:1.6,sunC:'#ffe9cc',hemi:.65,hemiC:'#dfe8f0',hemiG:'#5a5248',wall:'#d8d2c6',trees:1,stars:0,exp:.85},
 rooms:[['Kitchen','#f0b44a','tile','#d8d0c0',['counter','table','crate','counter']],['Cafeteria','#5ab0f0','tile','#c8d8e8',['table','table','table','table']],['Lab','#8ee05a','metal','#9aa4ae',['computer','tank','computer','crate']],
  ['Storage','#c8956a','concrete','#9a948a',['crate','crate','barrel','crate']],['Lobby','#e8e4dc','wood','#9a6a42',['plant','couch','plant','couch']],['Security','#7a7ae8','carpet','#4a4e6a',['computer','computer','couch','crate']],
  ['Garage','#9a9a9a','concrete','#7a7a78',['car','barrel','crate','barrel']],['Medbay','#ff8fa0','tile','#e8e8ec',['bed','bed','tank','bed']],['Electrical','#f2d240','metal','#7a7460',['generator','barrel','generator','crate']]]},
mansion:{title:'Haunted Mansion',cols:3,rows:3,spawn:'Foyer',
 theme:{ground:['grass','#34602a'],fog:'#c8b89c',fogN:55,fogF:165,skyA:'#e0b890',skyB:'#4a4a7a',sun:1.2,sunC:'#ffc88a',hemi:.55,hemiC:'#f0d8b8',hemiG:'#4a3a30',wall:'#c9b79c',trees:1,stars:0,exp:.8},
 rooms:[['Library','#c8956a','wood','#6a4228',['table','couch','plant','table']],['Ballroom','#e8e4dc','wood','#b58a52',['plant','plant','plant','plant']],['Kitchen','#f0b44a','tile','#cfc6b4',['counter','table','crate','counter']],
  ['Study','#a058e8','carpet','#5a3a4a',['computer','table','couch','plant']],['Foyer','#e8e4dc','wood','#8a5a34',['plant','couch','plant','couch']],['Cellar','#9a9a9a','concrete','#66625c',['barrel','barrel','crate','barrel']],
  ['Bedroom','#ff8fa0','carpet','#7a4a5a',['bed','bed','couch','plant']],['Vault','#f2d240','metal','#8a8466',['crate','crate','crate','generator']],['Greenhouse','#3cc850','tile','#a8c8a0',['plant','plant','table','plant']]]},
station:{title:'Space Station',cols:4,rows:2,spawn:'Airlock',
 theme:{ground:['metal','#14171f'],fog:'#05070d',fogN:40,fogF:150,skyA:'#070a14',skyB:'#02030a',sun:.3,sunC:'#aabbff',hemi:.4,hemiC:'#8aa0d0',hemiG:'#202838',wall:'#8a93a3',trees:0,stars:1,exp:1.0},
 rooms:[['Reactor','#3cc8e8','metal','#5a6070',['generator','tank','generator','barrel']],['Hangar','#9a9a9a','concrete','#5a5a5e',['car','crate','barrel','crate']],['Mess','#f0b44a','tile','#aab4c0',['table','table','counter','table']],['Bridge','#7a7ae8','carpet','#2a3050',['computer','computer','computer','couch']],
  ['Engine','#f2d240','metal','#6a6450',['generator','barrel','generator','crate']],['Airlock','#e8e4dc','metal','#7a8490',['tank','crate','tank','crate']],['Quarters','#ff8fa0','carpet','#3a4a5a',['bed','bed','couch','bed']],['Lab','#8ee05a','tile','#c8d4dc',['computer','tank','computer','crate']]]},
arctic:{title:'Arctic Base',cols:3,rows:3,spawn:'Hub',
 theme:{ground:['concrete','#e8eef2'],fog:'#d8e4ec',fogN:50,fogF:160,skyA:'#d6e4ee',skyB:'#7aa0c8',sun:1.5,sunC:'#fff4e0',hemi:.8,hemiC:'#eaf2fa',hemiG:'#9aa8b4',wall:'#b8c4cc',trees:0,stars:0,exp:.9},
 rooms:[['Mess Hall','#f0b44a','tile','#d8d0c0',['table','table','counter','crate']],['Radio','#7a7ae8','carpet','#3a4258',['computer','computer','couch','computer']],['Generator','#f2d240','metal','#7a7460',['generator','generator','barrel','crate']],
  ['Dorms','#ff8fa0','carpet','#5a4a5a',['bed','bed','bed','couch']],['Hub','#e8e4dc','wood','#8a6a4a',['plant','couch','plant','table']],['Science','#8ee05a','tile','#c8d4dc',['tank','computer','tank','computer']],
  ['Garage','#9a9a9a','concrete','#6a6a6e',['car','barrel','crate','barrel']],['Clinic','#5ab0f0','tile','#e8e8ec',['bed','bed','tank','counter']],['Cargo','#c8956a','concrete','#8a8478',['crate','crate','crate','barrel']]]}
,
neon:{title:'Neon City',cols:3,rows:3,spawn:'Plaza',
 theme:{ground:['metal','#0c0a16'],fog:'#12081f',fogN:35,fogF:140,skyA:'#1a0a2e',skyB:'#05020c',sun:.35,sunC:'#ff7ad9',hemi:.45,hemiC:'#b080ff',hemiG:'#201030',wall:'#5a4a8a',trees:0,stars:1,exp:1.0},
 rooms:[['Arcade','#ff5ad8','carpet','#3a1a4a',['computer','computer','computer','couch']],['Nightclub','#5ab0f0','tile','#1a2a4a',['couch','table','couch','plant']],['Rooftop','#8ee05a','concrete','#4a4a58',['tank','barrel','plant','tank']],
  ['Noodle Bar','#f0b44a','wood','#6a3a22',['counter','table','counter','table']],['Plaza','#e8e4dc','tile','#6a7088',['plant','couch','plant','couch']],['Server Room','#3cc8e8','metal','#2a3040',['computer','generator','computer','generator']],
  ['Back Alley','#9a9a9a','concrete','#33333a',['barrel','crate','barrel','car']],['Casino','#f2d240','carpet','#5a1a2a',['table','table','couch','table']],['Garden','#3cc850','tile','#8ab890',['plant','plant','table','plant']]]}
};
const ids=Object.keys(MAPS);
function build(id){
 const def=MAPS[id]||MAPS.classic,rows=def.rows,cols=def.cols;
 const rooms=[],walls=[],wps=[],props=[],halls=[];
 const wp=(x,z)=>{wps.push({x,z,n:[]});return wps.length-1};
 const link=(a,b)=>{wps[a].n.push(b);wps[b].n.push(a)};
 for(let r=0;r<rows;r++)for(let c=0;c<cols;c++){const x0=c*STEP,z0=r*STEP,d=def.rooms[r*cols+c];const rm={name:d[0],color:d[1],fk:[d[2],d[3]],props:d[4],x0,z0,x1:x0+R,z1:z0+R,cx:x0+R/2,cz:z0+R/2,r,c,doors:{}};rm.wp=wp(rm.cx,rm.cz);rooms.push(rm)}
 const at=(r,c)=>rooms[r*cols+c];
 for(let r=0;r<rows;r++)for(let c=0;c<cols;c++){const a=at(r,c);
  if(c<cols-1){const b=at(r,c+1);a.doors.E=1;b.doors.W=1;halls.push({x0:a.x1,z0:a.cz-DW/2,x1:b.x0,z1:a.cz+DW/2});
   walls.push({x0:a.x1,z0:a.cz-DW/2-T,x1:b.x0,z1:a.cz-DW/2},{x0:a.x1,z0:a.cz+DW/2,x1:b.x0,z1:a.cz+DW/2+T});
   const ia=wp(a.x1-1.5,a.cz),m=wp((a.x1+b.x0)/2,a.cz),ib=wp(b.x0+1.5,b.cz);link(a.wp,ia);link(ia,m);link(m,ib);link(ib,b.wp)}
  if(r<rows-1){const b=at(r+1,c);a.doors.S=1;b.doors.N=1;halls.push({x0:a.cx-DW/2,z0:a.z1,x1:a.cx+DW/2,z1:b.z0});
   walls.push({x0:a.cx-DW/2-T,z0:a.z1,x1:a.cx-DW/2,z1:b.z0},{x0:a.cx+DW/2,z0:a.z1,x1:a.cx+DW/2+T,z1:b.z0});
   const ia=wp(a.cx,a.z1-1.5),m=wp(a.cx,(a.z1+b.z0)/2),ib=wp(b.cx,b.z0+1.5);link(a.wp,ia);link(ia,m);link(m,ib);link(ib,b.wp)}}
 for(const rm of rooms){const{x0,z0,x1,z1,cx,cz,doors}=rm;
  const hs=(a,b,za,zb,d)=>{if(!d)walls.push({x0:a,z0:za,x1:b,z1:zb});else{walls.push({x0:a,z0:za,x1:cx-DW/2,z1:zb},{x0:cx+DW/2,z0:za,x1:b,z1:zb})}};
  const vs=(xa,xb,a,b,d)=>{if(!d)walls.push({x0:xa,z0:a,x1:xb,z1:b});else{walls.push({x0:xa,z0:a,x1:xb,z1:cz-DW/2},{x0:xa,z0:cz+DW/2,x1:xb,z1:b})}};
  hs(x0-T,x1+T,z0-T,z0,doors.N);hs(x0-T,x1+T,z1,z1+T,doors.S);vs(x0-T,x0,z0,z1,doors.W);vs(x1,x1+T,z0,z1,doors.E);
  [[-1,-1],[1,-1],[1,1],[-1,1]].forEach(([sx,sz],i)=>{const k=rm.props[i];let w=2.4,d=2.4,h=1;
   if(k=='counter'){w=3.6;d=1.2;h=1.1}if(k=='table'){w=3;d=2;h=.9}if(k=='couch'){w=3;d=1.2;h=.9}if(k=='bed'){w=2;d=3.2;h=.8}if(k=='car'){w=2.4;d=4.2;h=1.5}
   if(k=='computer'){w=2.6;d=1.2;h=1.4}if(k=='tank'){w=1.8;d=1.8;h=2.4}if(k=='plant'){w=1.2;d=1.2;h=1.8}if(k=='generator'){w=2.4;d=2;h=2}if(k=='barrel'){w=1.6;d=1.6;h=1.2}if(k=='crate'){h=1.4}
   const px=cx+sx*5,pz=cz+sz*5;props.push({kind:k,x0:px-w/2,z0:pz-d/2,x1:px+w/2,z1:pz+d/2,h,room:rm.name})})
  const EX={tile:['plant','barrel'],metal:['tank','barrel'],concrete:['barrel','barrel'],wood:['plant','barrel'],carpet:['plant','tank']}[rm.fk[0]]||['plant','barrel'];
  [[-1,-1],[1,-1],[1,1],[-1,1]].forEach(([sx,sz],i)=>{const k=EX[(i+rm.r+rm.c)%2],w=k=='plant'?1.2:k=='tank'?1.8:1.6,h=k=='plant'?1.8:k=='tank'?2.4:1.2;const px=cx+sx*3.1,pz=cz+sz*3.1;props.push({kind:k,x0:px-w/2,z0:pz-w/2,x1:px+w/2,z1:pz+w/2,h,room:rm.name})})}
 const WX=cols*STEP-GAP,WZ=rows*STEP-GAP;
 return{id,title:def.title,theme:def.theme,spawn:def.spawn,rooms,walls,wps,props,halls,R,N:Math.max(cols,rows),STEP,W:Math.max(WX,WZ),WX,WZ};
}
function areaOf(M,x,z){for(const r of M.rooms)if(x>=r.x0&&x<=r.x1&&z>=r.z0&&z<=r.z1)return r.name;return'Hallway'}
const API={build,areaOf,ids,titles:Object.fromEntries(ids.map(i=>[i,MAPS[i].title]))};
if(typeof module!=='undefined'&&module.exports)module.exports=API;else root.MAPLIB=API;
})(this);
