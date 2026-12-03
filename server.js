// SUSPECT - murder mystery multiplayer server (Node + ws)
const http=require('http'),fs=require('fs'),path=require('path');
const {WebSocketServer}=require('ws');
const HASPUB=fs.existsSync(path.join(__dirname,'public','map.js'));
const PUB=HASPUB?path.join(__dirname,'public'):__dirname;
const ML=require(path.join(PUB,'map.js'));const MAPS={};for(const id of ML.ids)MAPS[id]=ML.build(id);let M=MAPS.classic;
const PORT=process.env.PORT||3000;
const MIME={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css','.png':'image/png'};
const srv=http.createServer((req,res)=>{let p=decodeURIComponent(req.url.split('?')[0]);if(p=='/')p='/index.html';if(!HASPUB&&p!='/index.html'&&p!='/map.js'){res.writeHead(404);return res.end('not found')}
 const f=path.join(PUB,path.normalize(p));if(!f.startsWith(PUB)){res.writeHead(403);return res.end()}
 fs.readFile(f,(e,d)=>{if(e){res.writeHead(404);return res.end('not found')}res.writeHead(200,{'Content-Type':MIME[path.extname(f)]||'application/octet-stream'});res.end(d)})});
const wss=new WebSocketServer({server:srv});

const MAXP=8,ROUND=300,KILLCD=25;
const MODES={
 classic:{title:'Classic',desc:'1 imposter. Everyone has a gun. A wrong shot kills you both.',imps:1,round:300,killcd:25},
 duo:{title:'Double Trouble',desc:'2 imposters who know each other. Crew must find them both.',imps:2,round:300,killcd:25},
 sheriff:{title:'Sheriff',desc:'Only ONE crewmate (the Sheriff) has a gun. If the Sheriff dies, the imposter wins.',imps:1,sheriff:1,round:300,killcd:25},
 blitz:{title:'Blitz',desc:'Short 2:30 round and a fast-killing imposter. No time to waste.',imps:1,round:150,killcd:10},
 frenzy:{title:'Frenzy',desc:'2 imposters with a fast kill timer and a short 3:20 round. Pure chaos.',imps:2,round:200,killcd:12},
 infection:{title:'Infection',desc:'No guns. Anyone the imposter knifes becomes an infected imposter too. Survive until time runs out.',imps:1,round:240,killcd:25,infect:1,nogun:1,last:1},
 hideseek:{title:'Hide & Seek',desc:'No guns. The Seeker is frozen for 10 seconds, then hunts with extra speed and radar pings. Hide until time runs out!',imps:1,round:240,killcd:3,nogun:1,last:1,freeze:10,speed:1.35,ping:12},
 shapeshifter:{title:'Shapeshifter',desc:'The imposter can press E to disguise as a random living crewmate for 14 seconds. Killing breaks the disguise.',imps:1,round:300,killcd:22,shape:1},
 proph:{title:'Prop Hunt',desc:'Hiders look like props! Stand still and blend in. The Seeker is frozen 10s, has 12 bullets and gets a radar ping every 25s.',imps:1,round:240,killcd:6,prop:1,seekAmmo:12,noknife:1,last:1,freeze:10,ping:25},
 turbo:{title:'Turbo',desc:'Everyone moves 40% faster. Chaos at full speed.',imps:1,round:240,killcd:18,speed:1.4,all:1},
 masked:{title:'Masked Ball',desc:'Name tags are hidden. You only know people by colour and hat. Trust nobody.',imps:1,round:300,killcd:22},
 deputies:{title:'Deputies',desc:'Three crewmates are Deputies with guns. If all the Deputies die, the imposter wins. A wrong shot kills the shooter.',imps:1,round:300,killcd:25,sheriff:3},
 predator:{title:'Predator',desc:'The imposter is 50% faster but has a long kill cooldown. Crew are armed.',imps:1,round:300,killcd:30,speed:1.5},
 shields:{title:'Shields Up',desc:'Every crewmate starts with a shield that blocks one bullet or knife.',imps:1,round:300,killcd:25,shield:1},
 triple:{title:'Triple Threat',desc:'3 imposters hunt the crew. Stick together and shoot carefully.',imps:3,round:270,killcd:22},
 haunted:{title:'Haunted',desc:'Ghosts can haunt every 3 seconds and spook the living. Dead players still matter.',imps:1,round:300,killcd:22,boo:3},
 chaos:{title:'Chaos',desc:'Every 30 seconds a random event hits: lights out, speed boost, free shields, radar reveal or an orb burst.',imps:1,round:300,killcd:22,chaos:1},
 suddendeath:{title:'Sudden Death',desc:'Only 90 seconds, 2 imposters and a fast kill timer. Survive the clock!',imps:2,round:90,killcd:6},
 outbreak:{title:'Outbreak',desc:'Anyone the imposter knifes becomes an imposter too, but everyone has a gun. A wrong shot kills both.',imps:1,round:240,killcd:25,infect:1},
 molasses:{title:'Molasses',desc:'Everyone moves 30% slower. Every chase is a slow-motion nightmare.',imps:1,round:300,killcd:22,speed:.7,all:1},
 detective:{title:'Detective',desc:'One crewmate is the Detective and gets an automatic radar sweep every 12 seconds. Protect them!',imps:1,round:300,killcd:25,det:12},
 paparazzi:{title:'Paparazzi',desc:'Every 20 seconds everyone is revealed on the map for a few seconds. No hiding.',imps:1,round:300,killcd:20,reveal:20},
 juggernaut:{title:'Juggernaut',desc:'The imposter has a shield that comes back every 25 seconds. Hit them twice!',imps:1,round:300,killcd:25,impShield:25},
 orbrush:{title:'Orb Rush',desc:'Shield and speed orbs spawn constantly. Grab them!',imps:1,round:300,killcd:22,rush:1},
 traitor:{title:'Traitor',desc:'Halfway through the round a random crewmate secretly becomes a second imposter.',imps:1,round:300,killcd:22,traitor:1},
 fog:{title:'Fog of War',desc:'Thick fog. You can barely see past a few steps.',imps:1,round:300,killcd:22},
 mime:{title:'Mime',desc:'No chat! Public chat is disabled and the bots stay silent. Use emotes and the map.',imps:1,round:300,killcd:22,mute:1},
 mystery:{title:'Mystery',desc:'A random mode is picked every round. Surprise!',imps:1,round:300,killcd:25},
 trigger:{title:'Trigger Happy',desc:'Everyone has a gun and the bots shoot at the slightest suspicion. Misfires everywhere.',imps:1,round:240,killcd:20,trig:45},
 tiny:{title:'Tiny Town',desc:'Everyone is tiny. Hide in plain sight.',imps:1,round:300,killcd:22},
 giant:{title:'Giants',desc:'Everyone is giant and easy to spot.',imps:1,round:300,killcd:22},
 drunk:{title:'Drunk',desc:'Your controls are reversed. Good luck walking straight.',imps:1,round:300,killcd:22},
 doublebarrel:{title:'Double Barrel',desc:'Everyone gets exactly TWO bullets.',imps:1,round:240,killcd:18,ammo:2},
 icerink:{title:'Ice Rink',desc:'Everything is slippery. You slide when you walk.',imps:1,round:300,killcd:22},
 wanted:{title:'Wanted',desc:"Every 15 seconds the imposter shows on everyone's map, but the imposter is 20% faster.",imps:1,round:300,killcd:20,wanted:15,speed:1.2},
 vip:{title:'VIP Protection',desc:'One crewmate is the VIP with a shield. If the VIP dies, the imposter wins.',imps:1,round:300,killcd:20,vip:1},
 marathon:{title:'Marathon',desc:'A long 8 minute round with 2 imposters and slow kill cooldowns.',imps:2,round:480,killcd:35},
 doppel:{title:'Doppelganger',desc:'Name tags are hidden AND the imposter can shapeshift with E. Nobody is who they seem.',imps:1,round:300,killcd:22,shape:1},
 wildwest:{title:'Wild West',desc:'A fast 3:00 showdown. Everyone gets exactly ONE bullet. Make it count.',imps:1,round:180,killcd:15,ammo:1},
 blackout:{title:'Blackout',desc:'The lights are out. You can only see what is close to you.',imps:1,round:300,killcd:20},
 team2:{title:'Duos 2v2',desc:'Two teams of 2, everyone armed. Shoot the other team. Shooting your teammate kills YOU.',imps:0,round:180,killcd:99,team:2},
 team3:{title:'Squads 3v3',desc:'Two teams of 3, everyone armed. Last team standing wins. Friendly fire kills the shooter.',imps:0,round:210,killcd:99,team:3}};
const MAPINFO=ML.ids.map(id=>({id,title:ML.titles[id]})),MODEINFO=Object.entries(MODES).map(([id,m])=>({id,title:m.title,desc:m.desc,team:m.team||0}));
function allowedModes(g){const a=g.rules&&g.rules.allowed,all=Object.keys(MODES).filter(k=>k!='mystery');const l=a&&a.length?all.filter(k=>a.includes(k)):all;return l.length?l:all}
function cleanRules(r){const c=(v,a,b)=>Math.max(a,Math.min(b,v));let kc=Math.round(+r.killcd||0);if(kc>0)kc=c(kc,5,60);return{speed:Math.round(c(+r.speed||1,.6,1.6)*10)/10,killcd:kc,imps:[1,2,3].includes(+r.imps)?+r.imps:0,allowed:Array.isArray(r.allowed)&&r.allowed.length?r.allowed.filter(k=>MODES[k]&&k!='mystery').slice(0,80):null}}
function mem(g,b){g.mem=g.mem||{};const k=b.name.toLowerCase();return g.mem[k]||(g.mem[k]={acc:{},help:{},shot:{}})}
function memStart(g){const hum=g.players.filter(p=>!p.bot);let said=0;
 for(const b of g.players){if(!b.bot)continue;const m=mem(g,b);
  for(const q of g.players){if(q===b)continue;const a=(m.acc[q.name]||0)+(m.shot[q.name]||0)*2;if(a>0)b.sus[q.id]=Math.min(45,a*14)}
  if(said>=2||Math.random()>.7)continue;
  const shotBy=hum.find(q=>(m.shot[q.name]||0)>0),accBy=hum.find(q=>(m.acc[q.name]||0)>0),helpBy=hum.find(q=>(m.help[q.name]||0)>0);
  if(shotBy){said++;say(g,b,rnd([`${shotBy.name}, you shot me last time. I haven't forgotten 😤`,`hey ${shotBy.name}, remember when you shot me? I do.`]),6+Math.random()*10)}
  else if(accBy){said++;say(g,b,rnd([`${accBy.name} accused me last round... I'm watching you 👀`,`still salty ${accBy.name} called me sus earlier 😒`]),6+Math.random()*10)}
  else if(helpBy){said++;say(g,b,rnd([`thanks for backing me up last time ${helpBy.name} 🙏`,`${helpBy.name} you're cool, I trust you 🙂`]),6+Math.random()*10)}}}
function killcam(g,p,by,how){try{const dn=q=>q.disg?((g.players.find(z=>z.id==q.disg)||q).name):q.name;const kc={by:by.id,byName:dn(by),vic:p.id,vicName:p.name,how,room:area(p),vx:Math.round(p.x*10),vz:Math.round(p.z*10),frames:(g.hist||[]).slice(-20),names:Object.fromEntries(g.players.map(q=>[q.id,[dn(q),q.color]]))};g.lastKill=kc;if(!p.bot&&p.ws)send(p,{t:'killcam',kc})}catch(e){console.error('killcam',e)}}
function teamTarget(g,b,alive){if(g.t<6)return null;let best=null,bd=1e9;for(const o of alive){if(!o.alive||o.team===b.team)continue;const d=dist(b,o),sn=b.seen[o.id];if(!(canSee(b,o)||(sn&&g.t-sn.t<18)||g.t>40))continue;if(d<bd){bd=d;best=o}}return best}
function rollPublic(g){g.map=rnd(ML.ids);g.mode=rnd(['classic','classic',...Object.keys(MODES)])}
const canShoot=(g,p)=>{const c=MODES[g.mode]||{};if(c.nogun)return false;if(c.seekAmmo)return p.role=='imp'&&p.ammo>0;if(c.ammo&&!(p.ammo>0))return false;return !c.sheriff||p.role=='sheriff'};
const COLORS=['#e8403a','#3a7ae8','#3cc850','#f2c230','#a058e8','#f08a30','#30d0d0','#f478b8'];
const BOTN=['Blocky','Nova','Pixel','Bacon','Turbo','Nugget','Ziggy','Captain','Waffles','Sprout','Muffin','Rex','Jelly','Biscuit','Ninja','Pickles','Taco','Bolt','Coco','Dino'];
const DIFF={easy:{aim:1.7,sus:10,cd:1.3},normal:{aim:1,sus:0,cd:1},hard:{aim:.65,sus:-8,cd:.8}},DF=g=>DIFF[g.diff]||DIFF.normal;
const HATS=['cap','crown','tophat','party','halo'];
const games=new Map();let NID=1;
const rnd=a=>a[Math.random()*a.length|0];
function newCode(){let c;do{c=Math.random().toString(36).slice(2,7).toUpperCase()}while(c.length<5||games.has(c));return c}
function botCount(h,on){if(h<=1)return MAXP-1;if(!on)return 0;return Math.max(0,Math.min(3,MAXP-h))}
function newGame(priv){const g={code:newCode(),priv,players:[],botsOn:true,state:'lobby',host:null,t:0,bodies:[],chatQ:[],countdown:priv?null:15,map:'classic',mode:'classic',score:{},log:[],dark:0,rounds:3,roundNo:0,diff:'normal',rules:{speed:1,killcd:0,imps:0,allowed:null}};if(!priv)rollPublic(g);games.set(g.code,g);return g}
const humans=g=>g.players.filter(p=>!p.bot);
function mkP(name,ws,bot){return{id:NID++,name,ws,bot,color:'#fff',x:0,z:0,ry:0,alive:true,role:'crew',sus:{},hs:{},seen:{},found:new Set(),path:[],cd:0,aimT:0,chatT:6+Math.random()*15,lastShot:-9,idle:0,repath:0}}
function send(p,o){if(p.ws&&p.ws.readyState==1)p.ws.send(JSON.stringify(o))}
function bc(g,o){const s=JSON.stringify(o);for(const p of g.players)if(p.ws&&p.ws.readyState==1)p.ws.send(s)}
function fillBots(g){g.players=g.players.filter(p=>!p.bot);let n=botCount(g.players.length,g.botsOn);const tm=(MODES[g.mode]||{}).team;if(tm){const hu=g.players.length;n=(g.botsOn||hu<=1)?Math.max(0,tm*2-hu):0}const used=new Set(g.players.map(p=>p.name.toLowerCase()));
 const usedBase=new Set([...used].map(n=>n.replace(/[0-9]+$/,'')));
 const keep=(g.roster||[]).filter(r=>!used.has(r.name.toLowerCase())).slice(0,n);
 for(const r of keep){used.add(r.name.toLowerCase());usedBase.add(r.name.toLowerCase().replace(/[0-9]+$/,''));const bp=mkP(r.name,null,true);bp.hat=r.hat||'';g.players.push(bp)}
 for(let i=keep.length;i<n;i++){let base;do{base=rnd(BOTN)}while(usedBase.has(base.toLowerCase()));usedBase.add(base.toLowerCase());const nm=base+(Math.random()<.4?(10+Math.random()*89|0):'');used.add(nm.toLowerCase());{const bp=mkP(nm,null,true);bp.hat=Math.random()<.5?rnd(HATS):'';g.players.push(bp)}}
 g.roster=g.players.filter(p=>p.bot).map(p=>({name:p.name,hat:p.hat}));
 g.players.forEach((p,i)=>p.color=COLORS[i%COLORS.length])}
function lobbyMsg(g){bc(g,{t:'lobby',map:g.map,mode:g.mode,code:g.code,priv:g.priv,host:g.host,botsOn:g.botsOn,countdown:g.countdown==null?null:Math.ceil(g.countdown),rn:g.roundNo||0,rounds:g.rounds||3,diff:g.diff||'normal',rules:g.rules||null,players:g.players.map(p=>({id:p.id,name:p.name,bot:p.bot,color:p.color,score:g.score[p.id]||0}))})}
const area=p=>ML.areaOf(M,p.x,p.z),dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
function canSee(a,b){const d=dist(a,b);if(d>16)return false;return area(a)==area(b)||d<5}

function start(g){if(g.mode=='mystery'){g.mode0='mystery';g.mode=rnd(allowedModes(g))}
g.M=MAPS[g.map]||MAPS.classic;M=g.M;const cfg=Object.assign({},MODES[g.mode]||MODES.classic),R=g.rules||{};if(R.imps&&!cfg.team)cfg.imps=R.imps;g.round=cfg.round;g.killcd=R.killcd||cfg.killcd;fillBots(g);g.state='play';g.t=0;g.bodies=[];g.chatQ=[];g.hist=[];g.hf=0;g.lastKill=null;
 const lob=M.rooms.find(r=>r.name==M.spawn)||M.rooms[0];
 g.players.forEach((p,i)=>{const a=i/g.players.length*Math.PI*2;Object.assign(p,{x:lob.cx+Math.cos(a)*3.5,z:lob.cz+Math.sin(a)*3.5,ry:0,alive:true,role:'crew',sus:{},hs:{},seen:{},found:new Set(),path:[],knows:null,order:null,aimT:0,victim:null,follow:null,stay:0,cd:0,lastShot:-9,idle:1+Math.random()*3,chatT:8+Math.random()*15,disg:0,disgUntil:0,team:'',sfT:0,prop:'',det:0,detT:5,shT:0,ammo:cfg.ammo||0})});g.pingT=cfg.ping?(cfg.freeze||0)+3:0;
 g.lastKnife=null;g.roundNo=(g.roundNo||0)+1;g.log=[];g.dark=0;g.orbs=[];g.orbT=12;g.oid=1;g.players.forEach(p=>{p.st={kills:0,hits:0,mis:0,blocks:0,orbs:0,boos:0};p.abT=20;p.shield=false});
 const pool=g.players.slice(),nImp=cfg.team?0:Math.max(1,Math.min(cfg.imps,Math.floor((pool.length-1)/2))),imps=[];
 for(let i=0;i<nImp;i++){const k=pool.splice(Math.random()*pool.length|0,1)[0];k.role='imp';k.cd=cfg.freeze||Math.min(15,g.killcd);if(k.bot&&cfg.freeze)k.cd=0;imps.push(k)}g.imp=imps.length?imps[0].id:0;if(cfg.team){const ps=g.players.slice().sort(()=>Math.random()-.5);ps.forEach((p,i)=>{p.team=i%2?'B':'A';p.color=p.team=='A'?'#e8403a':'#3a7ae8'});const rA=M.rooms[0],rB=M.rooms[M.rooms.length-1];let ia=0,ib=0;for(const p of g.players){const r=p.team=='A'?rA:rB,i=p.team=='A'?ia++:ib++,an=i*2.1;p.x=r.cx+Math.cos(an)*1.8;p.z=r.cz+Math.sin(an)*1.8}}
 if(cfg.sheriff){for(let i=0;i<cfg.sheriff&&pool.length>=2;i++){const k=pool.splice(Math.random()*pool.length|0,1)[0];k.role='sheriff'}}
 if(cfg.seekAmmo)imps.forEach(k=>k.ammo=cfg.seekAmmo);if(cfg.prop)g.players.forEach(p=>{p.prop=p.role=='imp'?'':rnd(['barrel','crate','plant','tank'])});g.chT=25;g.reveT=cfg.reveal||0;g.wT=cfg.wanted||0;g.vipId=0;g.vipT=20;g.traitorDone=false;if(cfg.det){const d=rnd(pool.filter(p=>p.role=='crew'));if(d)d.det=1}if(cfg.vip){const v=rnd(pool.filter(p=>p.role=='crew'));if(v){g.vipId=v.id;v.shield=true}}if(cfg.impShield)imps.forEach(k=>{k.shield=true;k.shT=0});
 for(const p of g.players)send(p,{t:'start',you:p.id,role:p.role,cd:p.role=='imp'?(cfg.freeze||Math.min(15,g.killcd)):0,freeze:p.role=='imp'?(cfg.freeze||0):0,ammo:p.ammo||0,time:g.round,map:g.map,mode:g.mode,mates:cfg.team?g.players.filter(q=>q!==p&&q.team==p.team).map(q=>q.id):p.role=='imp'?imps.filter(q=>q!==p).map(q=>q.id):[],team:p.team||'',spd:R.speed||1,rules:R,players:g.players.map(q=>({id:q.id,name:q.name,bot:q.bot,color:q.color,x:q.x,z:q.z,hat:q.hat||'',skin:q.bot?'':(q.skin||''),prop:q.prop||''}))});if(cfg.shield)for(const p of g.players)if(p.role!='imp'){p.shield=true;bc(g,{t:'shield',id:p.id,on:1})}
 for(const p of g.players)if(p.shield&&(cfg.vip||cfg.impShield))bc(g,{t:'shield',id:p.id,on:1});
 for(const p of g.players)if(p.det&&!p.bot)send(p,{t:'chat',sys:1,text:`🕵️ You are the Detective! A radar sweep runs every ${cfg.det} seconds.`});
 if(cfg.vip&&g.vipId){const v=g.players.find(p=>p.id==g.vipId);if(v)sys(g,`🛡️ ${v.name} is the VIP! If they die, the imposter wins.`)}
 if(g.mode0)sys(g,`🎲 Mystery! This round is: ${cfg.title}`);
 sys(g,`🏁 Round ${g.roundNo} of ${g.rounds||3}`);if(cfg.team)sys(g,'⏱ Weapons unlock in 6 seconds. Find the other team!');if(cfg.team)sys(g,`⚔️ 🔴 Red: ${g.players.filter(p=>p.team=='A').map(p=>p.name).join(', ')}  ·  🔵 Blue: ${g.players.filter(p=>p.team=='B').map(p=>p.name).join(', ')}`);if(R.speed!=1||R.killcd||R.imps)sys(g,`⚙️ Custom rules: speed x${R.speed||1}${R.killcd?' · kill cooldown '+R.killcd+'s':''}${R.imps&&!cfg.team?' · '+R.imps+' imposter(s)':''}`);try{memStart(g)}catch(e){console.error('mem',e)}if(cfg.sheriff)sys(g,cfg.sheriff>1?`⭐ ${cfg.sheriff} crewmates are Deputies. Only they have guns.`:'⭐ One crewmate is the Sheriff. Only they have a gun.')}
function board(g,winner){const rows=g.players.filter(p=>p.st).map(p=>{const imp=p.role=='imp',won=(MODES[g.mode]||{}).team?winner==p.team:(winner=='imp')==imp,s=p.st;
  const pts=Math.max(0,(won?50:0)+s.kills*25+s.hits*40+(p.alive?15:0)-s.mis*20);g.score[p.id]=(g.score[p.id]||0)+pts;
  return{id:p.id,name:p.name,color:p.color,bot:p.bot,team:p.team||'',role:p.role,alive:p.alive,won,kills:s.kills+s.hits,mis:s.mis,pts,total:g.score[p.id],title:'',_s:s}}).sort((a,b)=>b.pts-a.pts);
 for(const [k,t] of [['kills','🔪 Cold-Blooded'],['hits','🎯 Sharpshooter'],['mis','💥 Trigger Happy'],['blocks','🛡️ Lucky Charm'],['orbs','✨ Orb Hunter'],['boos','👻 Spooky']]){let best=null;for(const r of rows)if(r._s[k]>0&&!r.title&&(!best||r._s[k]>best._s[k]))best=r;if(best)best.title=t}
 for(const r of rows)delete r._s;return rows}
function end(g,winner,why){if(g.state!='play')return;g.state='end';g.dark=0;const imps=g.players.filter(p=>p.role=='imp');let bd=[];try{bd=board(g,winner)}catch(e){console.error('board',e)}
 const fin=(g.roundNo||1)>=(g.rounds||1);const stand=fin?g.players.filter(p=>p.st).map(p=>({id:p.id,name:p.name,color:p.color,bot:p.bot,total:g.score[p.id]||0})).sort((a,b)=>b.total-a.total):null;
 bc(g,{t:'end',winner,why,imp:g.imp,impName:imps.length?imps.map(p=>p.name).join(' & '):'(left)',board:bd,log:(g.log||[]).slice(-10),dur:Math.round(g.t),mode:g.mode,kc:g.lastKill||null,rn:g.roundNo,rounds:g.rounds,final:fin,stand});
 setTimeout(()=>{if(!games.has(g.code)||g.state!='end')return;g.state='lobby';if(g.mode0){g.mode=g.mode0;g.mode0=null}if(fin){g.score={};g.roundNo=0}g.countdown=g.priv?null:15;if(!g.priv)rollPublic(g);fillBots(g);lobbyMsg(g)},fin?15000:9000)}
function checkWin(g){if(g.state!='play')return;if((MODES[g.mode]||{}).team){const A=g.players.filter(p=>p.alive&&p.team=='A').length,B=g.players.filter(p=>p.alive&&p.team=='B').length;if(!A||!B){if(!A&&!B)return end(g,'T','Everybody fell. Draw!');return end(g,A?'A':'B',`${A?'Red':'Blue'} team is the last one standing!`)}return}const imps=g.players.filter(p=>p.role=='imp'),ai=imps.filter(p=>p.alive);
 if(!ai.length)return end(g,'crew',imps.length>1?'All the imposters are dead.':imps.length?'The imposter is dead.':'The imposter left the game.');
 if((MODES[g.mode]||{}).vip&&g.vipId){const vp=g.players.find(p=>p.id==g.vipId);if(vp&&!vp.alive)return end(g,'imp','The VIP is dead. The crew failed to protect them.')}
 if((MODES[g.mode]||{}).sheriff){const shs=g.players.filter(p=>p.role=='sheriff');if(shs.length&&shs.every(p=>!p.alive))return end(g,'imp',shs.length>1?'All the Deputies are dead. Nobody can stop the imposter.':'The Sheriff is dead. Nobody can stop the imposter.')}
 if(g.players.filter(p=>p.alive&&p.role!='imp').length<=((MODES[g.mode]||{}).last?0:ai.length))end(g,'imp',`${ai.map(p=>p.name).join(' & ')} eliminated the crew.`)}
function sabotage(g,p){if(g.state!='play'||g.mode=='blackout'||g.dark>0||!p.alive||p.role!='imp'||g.t<(p.abT||0))return;g.dark=10;p.abT=g.t+45;if(!p.bot)send(p,{t:'abilcd',v:45});bc(g,{t:'lights',on:false});sys(g,'💡 The lights went out!')}
function radar(g,p){if(g.state!='play'||!p.alive||p.role=='imp'||g.t<(p.abT||0))return;p.abT=g.t+40;send(p,{t:'abilcd',v:40});send(p,{t:'scan',ids:g.players.filter(q=>q!==p&&q.alive&&dist(p,q)<20).map(q=>q.id)})}
function collect(g,p,o){const i=g.orbs.indexOf(o);if(i<0)return;g.orbs.splice(i,1);bc(g,{t:'orbgone',id:o.id});if(p.st)p.st.orbs++;
 if(o.kind=='shield'){p.shield=true;bc(g,{t:'shield',id:p.id,on:1})}
 if(!p.bot)send(p,{t:'got',kind:o.kind})}
function orbTick(g,dt){g.orbT-=dt;if(g.orbT<=0){const rush=(MODES[g.mode]||{}).rush;g.orbT=rush?5+Math.random()*4:18+Math.random()*10;if(g.orbs.length<(rush?7:3)){const used=new Set(g.orbs.map(o=>o.room)),rs=M.rooms.filter(r=>!used.has(r.name)),r=rnd(rs.length?rs:M.rooms);
  const o={id:g.oid++,kind:rnd(['shield','speed']),room:r.name,x:r.cx+(Math.random()-.5)*6,z:r.cz+(Math.random()-.5)*6};g.orbs.push(o);bc(g,{t:'orb',id:o.id,kind:o.kind,x:o.x,z:o.z})}}
 for(const p of g.players)if(p.bot&&p.alive)for(const o of g.orbs.slice())if(Math.hypot(o.x-p.x,o.z-p.z)<1.8){collect(g,p,o);break}}
function boo(g,p,x,z){if(g.state!='play'||p.alive||g.t<(p.abT||0)||!isFinite(x)||!isFinite(z))return;{const bc_=(MODES[g.mode]||{}).boo||15;p.abT=g.t+bc_;send(p,{t:'abilcd',v:bc_})}let n=0;
 for(const q of g.players)if(q.alive&&Math.hypot(q.x-x,q.z-z)<9){n++;if(!q.bot)send(q,{t:'boo'});bc(g,{t:'emote',id:q.id,e:1});if(q.bot&&Math.random()<.6)say(g,q,rnd(['did something just touch me?!','I think there is a ghost here 👻','ahh!! who is there??','spooky...']))}
 if(n&&p.st)p.st.boos++;send(p,{t:'booed',n})}
function sys(g,text){bc(g,{t:'chat',sys:1,text})}
function teamSay(g,b,text,delay){if(!b||typeof text!='string'||!text)return;g.chatQ.push({at:g.t+(delay==null?.7+Math.random()*1.3:delay),id:b.id,text,team:1})}
function say(g,b,text,delay){if((MODES[g.mode]||{}).mute)return;if(!b||typeof text!='string'||!text)return;g.chatQ.push({at:g.t+(delay==null?1+Math.random()*2.5:delay),id:b.id,text})}

function logEv(g,how,p,by,a){const t=Math.round(g.t);let x;
 if(how=='knife'){x=`🔪 ${by.name} killed ${p.name} in ${a}`;if(by.st)by.st.kills++}
 else if(how=='shot'){if(p.role=='imp'){x=`🎯 ${by.name} shot the imposter ${p.name}`;if(by.st)by.st.hits++}else x=`💥 ${by.name} shot innocent ${p.name}`}
 else{x=`☠️ ${p.name} died from the misfire`;if(p.st)p.st.mis++}
 (g.log=g.log||[]).push({t,text:x})}
function traitor(g){const v=rnd(g.players.filter(p=>p.alive&&p.role=='crew'));if(!v)return;v.role='imp';v.cd=12;v.victim=null;v.knows=null;v.order=null;v.follow=null;v.path=[];if(v.shield){v.shield=false;bc(g,{t:'shield',id:v.id,on:0})}
 for(const w of g.players)w.sus&&(w.sus[v.id]=0);send(v,{t:'infected',cd:12,tr:1});send(v,{t:'chat',sys:1,text:"🐍 You are the TRAITOR! You are an imposter now. Don't give yourself away."});
 for(const q of g.players)if(q.role=='imp'&&q.ws&&q!==v)send(q,{t:'chat',sys:1,text:`🐍 ${v.name} is the Traitor and joined your team!`})}
function clearDisg(g,p){if(!p.disg)return;p.disg=0;p.sfT=g.t+10;bc(g,{t:'disg',id:p.id,as:0})}
function shift(g,p){if(g.state!='play'||!p.alive||p.role!='imp'||!(MODES[g.mode]||{}).shape)return;if(p.disg)return clearDisg(g,p);
 if(g.t<(p.sfT||0)){if(!p.bot)send(p,{t:'chat',sys:1,text:`🎭 Shapeshift ready in ${Math.ceil(p.sfT-g.t)}s`});return}
 const v=rnd(g.players.filter(q=>q.alive&&q.role!='imp'));if(!v)return;p.disg=v.id;p.disgUntil=g.t+14;bc(g,{t:'disg',id:p.id,as:v.id});if(!p.bot)send(p,{t:'chat',sys:1,text:`🎭 You look like ${v.name} for 14 seconds. Killing breaks the disguise.`})}
function infect(g,p,by){p.role='imp';p.cd=22;p.victim=null;p.knows=null;p.order=null;p.follow=null;p.path=[];const a=area(p);
 if(by&&by.st)by.st.kills++;g.lastKnife={by:by.id,t:g.t,x:p.x,z:p.z};if(p.shield){p.shield=false;bc(g,{t:'shield',id:p.id,on:0})}
 (g.log=g.log||[]).push({t:Math.round(g.t),text:`🧟 ${by.name} infected ${p.name} in ${a}`});
 send(p,{t:'infected',cd:22});send(p,{t:'chat',sys:1,text:'🧟 You are infected! You are an imposter now. Kill the crew with Q.'});
 for(const q of g.players)if(q.role=='imp'&&q.ws&&q!==p)send(q,{t:'chat',sys:1,text:`🧟 ${p.name} was infected and joined your team!`});
 for(const w of g.players)if(w.bot&&w.alive&&w!==by&&w!==p&&w.role!='imp'&&canSee(w,p)&&dist(w,p)<12){w.knows=by;w.sus[by.id]=300;say(g,w,rnd([`${by.name} INFECTED ${p.name}!!`,`${p.name} turned!! ${by.name} is the imposter!`,`I SAW IT!! ${by.name} got ${p.name}`]),.5+Math.random())}
 for(const w of g.players)if(w.bot&&w.alive&&w.role!='imp'&&(w.knows===p||(w.sus[p.id]||0)>0)){w.sus[p.id]=0;if(w.knows===p)w.knows=null}}
function die(g,p,how,by){if(!p.alive)return;if(p.disg)clearDisg(g,p);if(by&&by!==p&&by.disg)clearDisg(g,by);if(how=='knife'&&by&&p.role!='imp'&&(MODES[g.mode]||{}).infect){infect(g,p,by);return}
 p.alive=false;const a=area(p);if(how=='knife'&&by)g.lastKnife={by:by.id,t:g.t,x:p.x,z:p.z};g.bodies.push({id:p.id,name:p.name,x:p.x,z:p.z,a,t:g.t});try{logEv(g,how,p,by||p,a)}catch(e){}
 if(how=='knife'&&by)for(const w of g.players)if(w.bot&&w.alive&&w!==by&&w.role!='imp'&&canSee(w,p)&&dist(w,p)<12&&Math.random()<.7)bc(g,{t:'emote',id:w.id,e:1});
 bc(g,{t:'dead',id:p.id,by:by?by.id:0,how,x:p.x,z:p.z});if(by&&by!==p&&(how=='knife'||how=='shot'))killcam(g,p,by,how);if(p.bot&&by&&!by.bot&&by!==p&&how=='shot'&&p.role!='imp'){const mm=mem(g,p);mm.shot[by.name]=Math.min(3,(mm.shot[by.name]||0)+1)}
 if(how=='knife')for(const w of g.players)if(w.bot&&w.alive&&w!==by&&w.role!='imp'&&canSee(w,p)&&dist(w,p)<12){w.knows=by;w.sus[by.id]=300;say(g,w,rnd([`${by.name} JUST KILLED ${p.name} IN ${a.toUpperCase()}!!`,`I SAW IT!! ${by.name} is the imposter!`,`${by.name} stabbed ${p.name}!! get them!`]),.5+Math.random())}}
function shoot(g,s,t){if(g.state!='play'||!s.alive||!t||!t.alive||s===t||!canShoot(g,s))return;if((MODES[g.mode]||{}).team&&g.t<6)return;if(g.t-s.lastShot<.8||dist(s,t)>40)return;s.lastShot=g.t;
 bc(g,{t:'shot',from:s.id,to:t.id});{const wc=MODES[g.mode]||{};if(wc.ammo||wc.seekAmmo){s.ammo=Math.max(0,(s.ammo||0)-1);if(!s.bot)send(s,{t:'ammo',n:s.ammo})}}
 if(t.shield){t.shield=false;if(t.st)t.st.blocks++;bc(g,{t:'shield',id:t.id,on:0});sys(g,`🛡️ ${t.name}'s shield absorbed a bullet!`);return}
 if(s.role=='imp'&&((MODES[g.mode]||{}).ammo||(MODES[g.mode]||{}).seekAmmo)){if(t.role=='imp')return;die(g,t,'shot',s);return checkWin(g)}
 if((MODES[g.mode]||{}).team){if(t.team!==s.team){if(s.st)s.st.hits++;die(g,t,'shot',s);sys(g,`🎯 ${s.name} took down ${t.name}!`);return checkWin(g)}die(g,s,'misfire',s);sys(g,`💥 ${s.name} shot teammate ${t.name} and died.`);return checkWin(g)}
 if(t.role=='imp'){if(!s.bot)for(const bb of g.players)if(bb.bot&&bb.role!='imp'&&bb!==t){const mm=mem(g,bb);mm.help[s.name]=Math.min(5,(mm.help[s.name]||0)+1)}die(g,t,'shot',s);if(!g.players.some(p=>p.role=='imp'&&p.alive))return end(g,'crew',`${s.name} shot the imposter, ${t.name}!`);sys(g,`🎯 ${s.name} shot an imposter, ${t.name}! There is still one left...`);return checkWin(g)}
 if((MODES[g.mode]||{}).sheriff){die(g,s,'misfire',s);sys(g,`💥 Sheriff ${s.name} shot ${t.name}, who was innocent, and died.`);return checkWin(g)}
 die(g,t,'shot',s);die(g,s,'misfire',s);sys(g,`💥 ${s.name} shot ${t.name}, who was innocent. They both died.`);checkWin(g)}
function blockKnife(g,k,v){v.shield=false;if(v.st)v.st.blocks++;bc(g,{t:'shield',id:v.id,on:0});k.cd=8;if(!k.bot)send(k,{t:'cd',v:8});sys(g,`🛡️ ${v.name}'s shield blocked a knife!`)}
function knife(g,k,v){if(g.state!='play'||(MODES[g.mode]||{}).noknife||!k.alive||k.role!='imp'||k.cd>0||!v||!v.alive||v===k||dist(k,v)>3)return;if(v.shield)return blockKnife(g,k,v);die(g,v,'knife',k);k.cd=g.killcd||KILLCD;send(k,{t:'cd',v:g.killcd||KILLCD});checkWin(g)}

// ---------- bot brain: answers questions from what each bot actually saw ----------
const ago=(g,t)=>{const s=Math.round(g.t-t);return s<5?'just now':s+'s ago'};
function topSus(g,b){let top=null,ts=25;for(const o of g.players){if(o===b||!o.alive)continue;const s=(b.knows===o?999:0)+(b.sus[o.id]||0);if(s>ts){ts=s;top=o}}return top}
const QUICK=/where (is|are) (everyone|everybody|all|the others|the crew|people)|who is the imposter|^(i ?am|i ?m|im)\s+(in|at)\b|^(a |the )?(dead )?(body|corpse) (in|at)\b|what do you know|follow me|stay here|^(i ?am|i ?m|im) innocent/;
function quickReply(g,b,from,low,lie,a){
 if(/\b(remember me|do you remember|grudge|forgive|last round|last time|who do you trust|do you trust me)\b/.test(low)){const m=mem(g,b),f=from.name,sh=m.shot[f]||0,ac=m.acc[f]||0,hp=m.help[f]||0;
  if(sh)return rnd([`you shot me, ${f}. Yes I remember 😤`,`${f}... you shot me last time. not cool`]);
  if(ac&&!hp)return rnd([`you accused me before ${f}. I'm keeping an eye on you 👀`,`yeah ${f}, you called me sus once`]);
  if(hp)return rnd([`yeah ${f}, you backed me up. I trust you 🙂`,`of course ${f}, you vouched for me`]);
  return rnd(["no drama between us so far","you seem alright to me","clean record so far"])}
 if(/where (is|are) (everyone|everybody|all|the others|the crew|people)/.test(low)){
  const l=Object.entries(b.seen).filter(([,s])=>g.t-s.t<60).map(([id,s])=>({p:g.players.find(q=>q.id==+id),s})).filter(x=>x.p&&x.p.alive&&x.p!==b&&x.p!==from);
  if(!l.length)return rnd([`I'm in ${a}, haven't seen anyone else`,`no idea, I'm by myself in ${a}`,`only me in ${a} rn`]);
  return `I'm in ${a}. I saw `+l.slice(0,4).map(x=>`${x.p.name} in ${x.s.a}`).join(', ')}
 const room=findRoom(low);
 if(room&&/^(a |the )?(dead )?(body|corpse) (in|at)\b/.test(low)){
  if(lie)return rnd(['wait what?? who?','omg who did it?!',"where?? I didn't see anything",'no way... who was near there?']);
  const known=g.bodies.find(x=>b.found.has(x.id)&&x.a==room.name);
  if(known)return `yeah I saw it, ${known.name} is dead in ${room.name}`;
  pathTo(b,room.cx,room.cz);b.check=room.name;b.idle=6;b.follow=null;b.stay=0;
  return rnd([`omg on my way to ${room.name}!`,`checking ${room.name} now`,`${room.name}?! coming`])}
 if(room&&/^(i ?am|i ?m|im)\s+(in|at)\b/.test(low)){
  if(a==room.name)return rnd([`I'm in ${a} too, I see you`,`same, I'm in ${a} as well`,`yep I'm here in ${a} with you`]);
  const l=seenIn(g,b,room);
  if(!lie&&Math.random()<.45){pathTo(b,room.cx,room.cz);b.idle=5;b.follow=null;b.stay=0;return rnd([`ok coming to ${room.name}`,`on my way to ${room.name}`])}
  return `ok, you're in ${room.name}. I'm in ${a}`+(l.length?`, saw ${l.slice(0,2).map(x=>x.p.name).join(' and ')} there earlier`:'')}
 return null}
function answer(g,b,from,low,others){
 const lie=b.role=='imp',a=area(b),fake=()=>rnd(g.players.filter(p=>p.alive&&p!==b&&p.role!='imp'));
 const tgt=others[0];
 {const qr=quickReply(g,b,from,low,lie,a);if(qr)return qr}
 const ex=extra(g,b,from,low,others);if(ex)return ex;
 const sm=smart(g,b,from,low,others);if(sm)return sm;
 if(/^(hi|hey|hello|yo|sup|hii+|howdy|hola)\b/.test(low))return rnd([`hey ${from.name}!`,'yo','hi 👋',`sup ${from.name}`]);
 if(/thank|thx|ty\b/.test(low))return rnd(['np!','anytime','👍']);
 if(/are you (the )?(imp|killer|murder)|is it you|did you (do it|kill)|r u (the )?imp|you('re| are) (the )?imp|you('re| are) sus/.test(low))return rnd(lie?["no?? I've been doing my rounds","why would it be me","I'm literally innocent bro",`nah, I bet it's ${(fake()||from).name}`]:["no! I'm crew 😭","not me, I swear","I'm innocent, I've been in "+a,"it's not me, ask anyone"]);
 if(tgt&&/(is|was) .*(imp|killer|sus|safe|innocent|crew|trust)|(trust|clear|suspect)/.test(low)){const s=(b.knows===tgt?999:0)+(b.sus[tgt.id]||0);
  if(lie)return tgt.role=='imp'?'idk':rnd([`${tgt.name} has been acting weird tbh`,`I don't trust ${tgt.name}`,`${tgt.name}?? kinda sus yeah`]);
  if(s>200)return `YES. I SAW ${tgt.name} kill someone!!`;if(s>60)return `${tgt.name} is really sus to me`;if(s>20)return `a little sus maybe`;return rnd([`I think ${tgt.name} is safe`,`${tgt.name} seems fine to me`,`no idea about ${tgt.name} yet`])}
 if(tgt&&/where|seen|see|saw|last|find/.test(low)){if(!tgt.alive)return `${tgt.name} is dead...`;const s=b.seen[tgt.id];
  if(lie&&Math.random()<.4)return `last saw ${tgt.name} in ${rnd(M.rooms).name}`;return s?`last saw ${tgt.name} in ${s.a}, ${ago(g,s.t)}`:`haven't seen ${tgt.name} at all`}
 if(/where (are|r) (you|u)|where you at|wya|where are y/.test(low))return rnd([`I'm in ${a}`,`${a}`,`in ${a} rn`]);
 if(/who.*(with|see|saw|seen)|see anyone|seen anyone|saw anyone/.test(low)){const l=Object.entries(b.seen).filter(([,s])=>g.t-s.t<30).map(([id])=>g.players.find(p=>p.id==+id)).filter(p=>p&&p.alive&&p!==b);
  return l.length?`recently I saw ${l.map(p=>p.name).join(', ')}`:'nobody, been alone for a while 😬'}
 if(/who.*(imp|killer|did it|did this|kill|murder|sus)|^who\b.{0,12}$|who is it|who could it be|whodunit|which one|any (idea|clue)|suspect|thoughts|what do you think|your guess|guess|tell me who/.test(low)){if(lie){const f=fake();return f?rnd([`I think it's ${f.name}`,`${f.name} for sure`,`${f.name} keeps disappearing...`]):'idk'}
  const t=topSus(g,b);return t?(b.knows===t?`it's ${t.name}! I SAW IT`:`my guess is ${t.name}`):rnd(['no clue yet','idk, no evidence','nobody stands out yet'])}
 if(/body|bodies|dead|died|who.*(dead|died|gone)/.test(low)){const l=g.bodies.filter(x=>b.found.has(x.id));const all=g.bodies.length;
  return l.length?`I found ${l.map(x=>x.name+' in '+x.a).join(', ')}`:all?`${all} dead so far, I haven't found any bodies myself`:'nobody died yet'}
 if(/\btime\b|how long|minute|clock/.test(low)){const s=Math.max(0,Math.ceil((g.round||ROUND)-g.t));return `${Math.floor(s/60)}:${String(s%60).padStart(2,'0')} left`}
 if(/how many|alive|players|people left|us left/.test(low)){const n=g.players.filter(p=>p.alive).length;return `${n} of us alive`}
 if(/\b(follow|come|help me|protect|stick with)\b/.test(low)){b.follow=from;b.followT=25;b.path=[];return rnd(['coming!','on my way','ok I\'ll stick with you','got your back'])}
 if(/\b(stay|wait|stop|stand)\b/.test(low)){b.follow=null;b.stay=5;b.path=[];return rnd(['ok waiting','staying here','👍'])}
 if(tgt&&/shoot|kill|get|attack/.test(low)){if(lie)return `ok I'll watch ${tgt.name}`;b.sus[tgt.id]=(b.sus[tgt.id]||0)+30;return (b.sus[tgt.id]||0)>69?`on it 🔫`:`I'm not sure about ${tgt.name} yet...`}
 if(/what.*(doing|up)|wyd/.test(low))return b.victim||b.knows?'hunting 👀':b.follow?`following ${b.follow.name}`:`walking around ${a}`;
 if(/lol|lmao|haha|😂/.test(low))return rnd(['lol','😂','LMAO']);
 if(/innocent|not me|trust me/.test(low))return rnd(lie?['ok I believe you','sure 👍']:(b.sus[from.id]||0)>40?['hmm idk...','prove it',"that's what the imposter would say"]:['ok I trust you','alright','👍']);
 if(/how are|how r u|you ok/.test(low))return rnd(['scared lol','fine, just paranoid','ok so far']);
 if(/\bname\b|who are you/.test(low))return `I'm ${b.name}`;
 if(/\b(yes|yeah|yep)\b/.test(low))return rnd(['ok','alright','👍']);if(/\bno\b|nope|nah/.test(low))return rnd(['ok...','fair','hmm']);
 return fallback(g,b,from,low,tgt)}
// ---- language helpers: slang, typos, nicknames ----
const SLANG={u:'you',ya:'you',yu:'you',r:'are',ur:'your',wya:'where are you',wyd:'what are you doing',imp:'imposter',impostor:'imposter',imposters:'imposter',impo:'imposter',killer:'imposter',murderer:'imposter',sussy:'sus',suspicious:'sus',sussus:'sus',
 wat:'what',wut:'what',wht:'what',whos:'who is',wheres:'where is',whats:'what is',hows:'how is',ppl:'people',rn:'right now',idk:'i dont know',pls:'please',plz:'please',bc:'because',cuz:'because',coz:'because',y:'why',
 n:'and',thx:'thanks',ty:'thanks',k:'ok',kk:'ok',okay:'ok',ded:'dead',kiled:'killed',kild:'killed',sawn:'saw',seen:'saw',bodys:'bodies',corpse:'body',gonna:'going to',wanna:'want to',lets:'let us',im:'i am',dont:'do not',didnt:'did not',isnt:'is not',
 hes:'he is',shes:'she is',theyre:'they are',bro:'bro',bruh:'bro',dude:'bro',yall:'everyone',guys:'everyone',everybody:'everyone',all:'everyone',hru:'how are you',gg:'good game',wp:'well played',brb:'be right back',tbh:'honestly',fr:'for real',ngl:'honestly'};
Object.assign(SLANG,{yo:'yo',hi:'hi',hii:'hi',hiii:'hi',helo:'hello',hallo:'hello',hey:'hey',heyy:'hey',sup:'sup',wassup:'sup',whatsup:'sup',wsp:'sup',gm:'hi',
 wher:'where',were:'where',whre:'where',wherre:'where',whr:'where',wer:'where',hwo:'how',hw:'how',wo:'who',whoo:'who',hoo:'who',wy:'why',whi:'why',wen:'when',wn:'when',
 imposer:'imposter',imoster:'imposter',impster:'imposter',imposta:'imposter',impasta:'imposter',sussy:'sus',suss:'sus',sussi:'sus',sketchy:'sus',shady:'sus',weird:'sus',fishy:'sus',
 kil:'kill',kll:'kill',stab:'kill',stabbed:'killed',murdered:'killed',slain:'killed',offed:'killed',eliminated:'killed',deceased:'dead',died:'died',dies:'died',passed:'died',
 cafe:'cafeteria',caf:'cafeteria',kitch:'kitchen',elec:'electrical',electric:'electrical',sec:'security',med:'medbay',stor:'storage',lob:'lobby',gar:'garage',
 ok:'ok',okk:'ok',oki:'ok',okie:'ok',yea:'yes',yeah:'yes',yep:'yes',yup:'yes',ye:'yes',nah:'no',nope:'no',naw:'no',
 tho:'though',thru:'through',abt:'about',bout:'about',smth:'something',sth:'something',sum1:'someone',some1:'someone',any1:'anyone',ne1:'anyone',every1:'everyone',evry:'every',
 2:'to',4:'for',b4:'before',l8r:'later',gr8:'great',m8:'mate',w:'with',wit:'with',wif:'with',w8:'wait',hold:'wait',chill:'wait',
 omw:'on my way',otw:'on my way',np:'no problem',nvm:'never mind',lmk:'let me know',ikr:'i know right',smh:'disappointed',istg:'i swear',ong:'i swear',deadass:'for real',
 noob:'noob',nub:'noob',newb:'noob',bot:'bot',bots:'bot',npc:'bot',ai:'bot',
 cmon:'come on',c:'see',cya:'bye',bai:'bye',gtg:'bye',g2g:'bye',ttyl:'bye',
 pls:'please',plss:'please',plez:'please',thnx:'thanks',thank:'thanks',thankyou:'thanks',tysm:'thanks',
 dum:'dumb',stoopid:'stupid',ez:'easy',rip:'dead',f:'dead',oof:'dead',
 kinda:'kind of',sorta:'sort of',gotta:'got to',lemme:'let me',gimme:'give me',dunno:'i dont know',ion:'i dont',
 alive:'alive',living:'alive',remaining:'alive',left:'left',
 together:'together',group:'together',squad:'together',team:'together',
 whodidit:'who did it',whoisit:'who is it',whomst:'who',whom:'who',wht:'what',wha:'what',whta:'what',waht:'what',hbu:'how about you',wbu:'how about you',
 sussin:'sus',suspect:'suspect',suspicous:'sus',suspicios:'sus',sussie:'sus',sussyy:'sus',killers:'imposter',murder:'kill',kiling:'killing',
 bodie:'body',bodyy:'body',corps:'body',ghost:'dead',ghosts:'dead',
 plz:'please',pleas:'please',helpp:'help',hlp:'help',halp:'help',sos:'help',
 frfr:'for real',srsly:'seriously',rly:'really',realy:'really',sooo:'so',soo:'so',ofc:'of course',obv:'obviously',obvi:'obviously',def:'definitely',prob:'probably',probs:'probably',
 dw:'do not worry',ig:'i guess',iirc:'i think',imo:'i think',imho:'i think',afaik:'i think',jk:'joking',jw:'just wondering',
 bruv:'bro',bestie:'bro',fam:'bro',homie:'bro',buddy:'bro',man:'bro',
 sry:'sorry',soz:'sorry',srry:'sorry',mb:'my bad',
 hlo:'hello',helloo:'hello',heya:'hey',hai:'hi',
 goin:'going',comin:'coming',doin:'doing',nothin:'nothing',somethin:'something',talkin:'talking',lookin:'looking',
 yourself:'you',urself:'you',yours:'your',youre:'you are',ure:'you are',
 werent:'were not',wasnt:'was not',cant:'can not',wont:'will not',couldnt:'could not',shouldnt:'should not',
 tf:'the',wtf:'what',omg:'wow',omfg:'wow',wow:'wow',woah:'wow',whoa:'wow'});
Object.assign(SLANG,{
 // Dutch
 hoi:'hi',doei:'bye',bedankt:'thanks',dankje:'thanks',dankjewel:'thanks',alsjeblieft:'please',wie:'who',waar:'where',waarom:'why',hoe:'how',wanneer:'when',welke:'which',
 dood:'dead',dode:'dead',gedood:'killed',vermoord:'killed',moordenaar:'imposter',dader:'imposter',verrader:'imposter',verdacht:'sus',onschuldig:'innocent',
 vertrouw:'trust',vertrouwen:'trust',hulp:'help',kom:'come',volg:'follow',volgen:'follow',blijf:'wait',wacht:'wait',schiet:'shoot',levend:'alive',lichaam:'body',lijk:'body',
 keuken:'kitchen',veilig:'safe',ja:'yes',nee:'no',jij:'you',jou:'you',jouw:'your',ik:'i',mij:'me',hier:'here',daar:'there',iemand:'someone',iedereen:'everyone',niemand:'nobody',tijd:'time',
 // Spanish / German / French
 quien:'who',donde:'where',cuando:'when',como:'how',muerto:'dead',muerta:'dead',asesino:'imposter',sospechoso:'sus',inocente:'innocent',ayuda:'help',ayudame:'help',sigueme:'follow',gracias:'thanks',vivo:'alive',cuerpo:'body',hola:'hello',adios:'bye',
 warum:'why',tot:'dead',hilfe:'help',danke:'thanks',nein:'no',qui:'who',pourquoi:'why',mort:'dead',tueur:'imposter',merci:'thanks',oui:'yes',non:'no',aide:'help',salut:'hi',bonjour:'hello',
 // more English synonyms
 traitor:'imposter',culprit:'imposter',criminal:'imposter',faker:'imposter',snake:'imposter',backstabber:'imposter',
 murders:'kill',murdering:'kill',murderer:'imposter',slaughtered:'killed',assassinated:'killed',executed:'killed',butchered:'killed',eliminate:'kill',terminate:'kill',destroy:'kill',
 death:'dead',dying:'dead',perished:'died',croaked:'died',lifeless:'dead',
 spotted:'saw',noticed:'saw',witnessed:'saw',watched:'saw',
 dodgy:'sus',shifty:'sus',strange:'sus',odd:'sus',suspicion:'sus',untrustworthy:'sus',
 harmless:'innocent',blameless:'innocent',legit:'innocent',
 greetings:'hello',hiya:'hi',ayo:'yo',yoo:'yo',hullo:'hello',morning:'hi',evening:'hi',
 absolutely:'yes',indeed:'yes',affirmative:'yes',negative:'no',nay:'no',
 appreciate:'thanks',cheers:'thanks',assist:'help',rescue:'help',join:'follow',tail:'follow',accompany:'follow',
 weet:'know',zie:'see',remain:'stay',freeze:'stay',halt:'stop',fire:'shoot',blast:'shoot',timer:'time',seconds:'time',mins:'minute',survivors:'alive',whose:'who'});
const SLK=c=>Object.prototype.hasOwnProperty.call(SLANG,c)?SLANG[c]:null;
const KEYW=new Set(['you','hey','hi','yo','who','why','what','where','when','how','help','yes','no','lol','please','sus','bro','hello','sorry','thanks','dead','kill','body','imposter','alive','here','there','wait','stop','follow','shoot','trust','safe','come','go','ok','sup','bye']);
const FUZZ=['imposter','kitchen','cafeteria','storage','security','garage','medbay','electrical','innocent','anyone','everyone','someone','bodies','suspect'];
function fuzz(w,skip){if(w.length<6||skip.has(w)||FUZZ.includes(w))return w;for(const f of FUZZ){if(f[0]!=w[0])continue;if(lev(w,f)<=(f.length>=7?2:1))return f}return w}
function norm(t,g){const skip=new Set();if(g)for(const p of g.players){const n=p.name.toLowerCase();skip.add(n);skip.add(n.replace(/[0-9]+$/,''))}
 return t.toLowerCase().replace(/(.)\1{2,}/g,'$1$1').replace(/[^a-z0-9?!' ]/g,' ').split(/\s+/).filter(Boolean).map(w=>{const p=(w.match(/[?!]+$/)||[''])[0],c=w.replace(/[?!']/g,'');if(skip.has(c))return c+p;let m=SLK(c);if(m==null&&!KEYW.has(c)){const one=c.replace(/(.)\1+/g,'$1');if(KEYW.has(one))m=one;else if(SLK(one)!=null)m=SLK(one)}return (m!=null?m:fuzz(c,skip))+p}).join(' ')}
function lev(a,b){if(Math.abs(a.length-b.length)>2)return 9;const d=[...Array(b.length+1).keys()];for(let i=1;i<=a.length;i++){let p=d[0];d[0]=i;for(let j=1;j<=b.length;j++){const t=d[j];d[j]=Math.min(d[j]+1,d[j-1]+1,p+(a[i-1]==b[j-1]?0:1));p=t}}return d[b.length]}
function findNames(g,low,from){const words=low.split(' ');const score=p=>{const n=p.name.toLowerCase(),base=n.replace(/[0-9]+$/,'');
  if(words.includes(n)||(n.length>3&&low.includes(n)))return 3;if(words.includes(base))return 2;
  if(words.some(w=>w.length>=3&&(base.startsWith(w)||(base.length>=4&&lev(w,base)<=(base.length>=5?2:1)))))return 1;return 0};
 return g.players.filter(p=>p!==from).map(p=>[p,score(p)]).filter(x=>x[1]>0).sort((a,b)=>b[1]-a[1]).map(x=>x[0])}
function findRoom(low){const r=M.rooms.find(r=>low.includes(r.name.toLowerCase()));if(r)return r;const al={kitchen:'Kitchen',cafe:'Cafeteria',caf:'Cafeteria',lab:'Lab',storage:'Storage',lobby:'Lobby',spawn:'Lobby',security:'Security',sec:'Security',garage:'Garage',med:'Medbay',medbay:'Medbay',hospital:'Medbay',elec:'Electrical',electric:'Electrical',electrical:'Electrical'};
 for(const w of low.split(' '))if(al[w])return M.rooms.find(r=>r.name==al[w]);return null}
const JOKES=['why did the crewmate bring a ladder? to reach the next level 😂','I would tell a joke about the imposter but it might kill you','what do you call a sus potato? a spy-tato 🥔'];
function why(g,b,t){const s=b.seen[t.id];const bod=g.bodies.find(x=>b.found.has(x.id)&&s&&x.a==s.a);
 if(b.knows===t)return `because I literally saw ${t.name} kill someone`;if(bod)return `I saw ${t.name} in ${s.a} right when ${bod.name} died there`;
 if((b.sus[t.id]||0)>20)return `people keep saying it and ${t.name} was ${s?'in '+s.a:'nowhere to be seen'}`;return `I don't really think ${t.name} is sus`}
function extra(g,b,from,low,others){const tgt=others[0],a=area(b),lie=b.role=='imp';
 const room=findRoom(low);
 if(room&&/go|check|look|meet|come|head|walk|run|search|lets/.test(low)){
  if(/meet|everyone|group|together/.test(low)){for(const o of g.players)if(o.bot&&o.alive&&o.role!='imp'&&Math.random()<.7){pathTo(o,room.cx+(Math.random()-.5)*4,room.cz+(Math.random()-.5)*4);o.idle=12;o.follow=null}return rnd([`ok everyone to ${room.name}!`,`coming to ${room.name}`,`omw`,`see you in ${room.name}`,'👍'])}
  pathTo(b,room.cx,room.cz);b.check=room.name;b.idle=8;b.follow=null;return rnd([`checking ${room.name}`,`on my way to ${room.name}`,`ok going to ${room.name}`])}
 if(tgt&&/^why|why is|why do|why are|reason|how do you know|proof|evidence/.test(low))return lie?`${tgt.name} was acting weird near ${rnd(M.rooms).name}`:why(g,b,tgt);
 if(/^why|how do you know|proof|evidence/.test(low)){const t=topSus(g,b);return t?why(g,b,t):'I have no proof of anything yet'}
 if(tgt&&/how did|how .* die|what happened to|who killed/.test(low)){const bod=g.bodies.find(x=>x.id==tgt.id);if(!bod)return `${tgt.name} is still alive I think`;return b.found.has(bod.id)?`${tgt.name} got stabbed in ${bod.a}`:`I heard ${tgt.name} died in ${bod.a}, didn't see it`}
 if(/who is safe|who .* trust|who .* innocent|who .* clear/.test(low)){if(lie){const f=g.players.filter(p=>p.alive&&p!==b);return `I trust ${rnd(f).name}`}
  const safe=g.players.filter(p=>p.alive&&p!==b&&!(b.sus[p.id]>15)&&b.knows!==p&&b.seen[p.id]);return safe.length?`I think ${safe.slice(0,2).map(p=>p.name).join(' and ')} are safe`:'I trust nobody right now'}
 if(tgt&&/with|near|next to/.test(low)&&/who/.test(low)){const s=b.seen[tgt.id];if(!s)return `haven't seen ${tgt.name}`;const w=Object.entries(b.seen).filter(([id,x])=>+id!=tgt.id&&x.a==s.a&&Math.abs(x.t-s.t)<10).map(([id])=>g.players.find(p=>p.id==+id)).filter(Boolean);return w.length?`${tgt.name} was with ${w.map(p=>p.name).join(', ')}`:`${tgt.name} was alone in ${s.a}`}
 if(/what did you see|anything|saw anything|notice/.test(low)){if(b.knows)return `I saw ${b.knows.name} kill someone!!`;const f=g.bodies.filter(x=>b.found.has(x.id));if(f.length)return `found ${f[0].name} dead in ${f[0].a}`;const s=Object.entries(b.seen).sort((x,y)=>y[1].t-x[1].t)[0];const p=s&&g.players.find(q=>q.id==+s[0]);return p?`nothing weird, last saw ${p.name} in ${s[1].a}`:'nothing yet'}
 if(/where .* body|where .* dead|where did .* die/.test(low)){const f=g.bodies.filter(x=>b.found.has(x.id));return f.length?f.map(x=>`${x.name} in ${x.a}`).join(', '):g.bodies.length?'not sure where, I haven\'t found one':'no bodies yet'}
 if(/who .*(alive|still here|playing|left)|list|who is in (the )?game/.test(low)){const l=g.players.filter(p=>p.alive).map(p=>p.name);return `alive: ${l.join(', ')}`}
 if(/who .*(died|dead|killed)|who .* gone/.test(low)&&!tgt){return g.bodies.length?`dead: ${g.bodies.map(x=>x.name).join(', ')}`:'nobody died yet'}
 if(/where .*(should|do) i go|where to go|what should i do/.test(low)){const f=g.players.filter(p=>p.alive&&p!==b&&p!==from).map(p=>area(p));const crowd=f.sort((x,y)=>f.filter(v=>v==y).length-f.filter(v=>v==x).length)[0];return lie?`go check ${rnd(M.rooms).name} alone 😇`:crowd?`go where people are, ${crowd} seems busy`:'stick with me'}
 if(/where .*imposter|where .*killer/.test(low)){if(lie)return `last I saw them near ${rnd(M.rooms).name}`;const t=b.knows||topSus(g,b);if(!t)return 'if I knew I would shoot them lol';const s=b.seen[t.id];return s?`if it's ${t.name}, they were in ${s.a} ${ago(g,s.t)}`:`I think it's ${t.name} but I don't know where`}
 if(tgt&&/follow|go (to|with)|stick with|protect|guard/.test(low)&&!/me\b/.test(low)){if(!tgt.alive)return `${tgt.name} is dead...`;b.follow=tgt;b.followT=25;b.path=[];return `ok, following ${tgt.name}`}
 if(/stop following|leave me|go away|stop/.test(low)){b.follow=null;b.path=[];return rnd(['ok ok','fine 😢','bye then'])}
 if(/do you trust me|trust me\?|am i sus|is it me|you think its me/.test(low)){const s=b.sus[from.id]||0;return lie?'yeah I trust you':s>60?'honestly... you are kinda sus':s>20?'a little unsure tbh':'yeah I trust you'}
 if(/who .*(near|close|next to|around) (you|u)|anyone (with|near) you|are you alone/.test(low)){const l=g.players.filter(p=>p.alive&&p!==b&&dist(p,b)<10).map(p=>p.name);return l.length?`${l.join(', ')} ${l.length>1?'are':'is'} near me`:'nobody, I\'m alone 😬'}
 if(/how many .*(dead|died|bodies)|how many .*killed/.test(low))return `${g.bodies.length} dead so far`;
 if(tgt&&/alive|dead\?|is .* ok/.test(low))return tgt.alive?`${tgt.name} is alive${b.seen[tgt.id]?', saw them in '+b.seen[tgt.id].a:''}`:`${tgt.name} is dead 💀`;
 if(/when .*(see|saw)/.test(low)&&tgt){const s=b.seen[tgt.id];return s?`${ago(g,s.t)} in ${s.a}`:'never'}
 if(/how about you|and you\??$/.test(low))return rnd([`I'm in ${a}, all good`,'scared but alive','same lol']);
 if(/^wow|crazy|insane|no way/.test(low))return rnd(['ikr','crazy','fr']);
 if(/joking|just kidding/.test(low))return rnd(['lol','😂','ok you got me']);
 if(/\b(run|hurry|quick|fast)\b/.test(low))return rnd(['running!','going going','🏃']);
 if(/\b(hungry|food|pizza|eat)\b/.test(low))return rnd(['the Kitchen is right there lol','pizza after this round','starving']);
 if(/bored|boring/.test(low))return rnd(['wait till someone dies lol','same','then go find the imposter 😤']);
 if(/what time|what day/.test(low))return 'time to find the imposter ⏱';
 if(/\b(win|winning|lose|losing)\b/.test(low))return rnd(['we got this','crew is gonna win','not if the imposter wins first']);
 if(/what room|which room|where am i/.test(low))return `you're in ${area(from)}`;
 if(/are you (a )?bot|r you real|are you real|are you ai|robot/.test(low))return rnd(['no?? 😅','bro I\'m real','beep boop... jk','what makes you think that']);
 if(/good game|well played|nice|good job|gj|great/.test(low))return rnd(['thanks!','gg','😎','ty ty']);
 if(/sorry|my bad|oops/.test(low))return rnd(['it\'s ok','all good','forgiven 😤']);
 if(/bye|gtg|be right back|leaving/.test(low))return rnd(['bye!','cya','noo don\'t leave']);
 if(/\b(noob|bad|trash|stupid|dumb|idiot|loser|shut up|stfu)\b/.test(low))return rnd(['rude 😭','you\'re the noob','ok bro','calm down lol','that\'s mean']);
 if(/joke|funny|make me laugh/.test(low))return rnd(JOKES);
 if(/gun|weapon|knife/.test(low))return lie?'yeah I have my gun 🔫':rnd(['everyone has a gun, careful who you shoot','gun ready 🔫']);
 if(/how .* play|rules|what do i do|how does this work/.test(low))return 'find the imposter and shoot them. but if you shoot an innocent you both die!';
 if(/\b(favorite|fav)\b|\b(do you|you) like\b/.test(low))return rnd(['pizza 🍕','this game obv','not dying']);
 if(/\bold\b|\bage\b|where .* from/.test(low))return rnd(['old enough to survive','I\'m from the Lobby lol']);
 if(/role|crewmate|crew/.test(low))return lie?'crewmate obviously':'crewmate!';
 if(/scared|afraid|hide/.test(low))return rnd(['me too','stick with me','let\'s group up in Lobby']);
 if(/\b(love|ily|cute)\b/.test(low))return rnd(['❤️','aww','focus on the game lol']);
 return null}

// ---- smarter understanding: room queries, suspicions, alibis, status reports, context-aware fallback ----
function seenIn(g,b,room){return Object.entries(b.seen).filter(([id,s])=>s.a==room.name&&g.t-s.t<60).map(([id,s])=>({p:g.players.find(q=>q.id==+id),t:s.t})).filter(x=>x.p&&x.p.alive&&x.p!==b)}
function smart(g,b,from,low,others){const lie=b.role=='imp',tgt=others[0],room=findRoom(low),a=area(b);
 if(room&&/\b(who|anyone|anybody|somebody|someone|see|saw|clear|safe|people|there)\b/.test(low)&&!/\b(go|check|head|meet|walk|search|come|us)\b/.test(low)){
  const fb=g.bodies.find(x=>b.found.has(x.id)&&x.a==room.name);if(fb)return `${room.name}? I found ${fb.name} dead there`;
  if(lie)return rnd([`${room.name} is clear`,`nobody in ${room.name} I think`]);
  const l=seenIn(g,b,room);return l.length?`I saw ${l.map(x=>x.p.name).join(', ')} in ${room.name} ${ago(g,Math.max(...l.map(x=>x.t)))}`:`haven't seen anybody in ${room.name} lately`}
 if(/where (where|was|were) (you|i)\b|alibi/.test(low))return lie?`I was in ${rnd(M.rooms).name}, ask anyone`:`I was in ${a} the whole time`;
 if(tgt&&/\bwhen\b/.test(low)&&/\b(die|died|dead|killed|kill)\b/.test(low)){const bod=g.bodies.find(x=>x.id==tgt.id);
  return bod?(b.found.has(bod.id)?`${tgt.name} died ${ago(g,bod.t)} in ${bod.a}`:`I think ${tgt.name} died in ${bod.a}, not sure when`):`${tgt.name} isn't dead as far as I know`}
 if(/who (should|do|can|could) (i|we)\b.*\b(shoot|kill|trust|follow|vote|go)|who to (shoot|trust|follow)/.test(low)){
  const t=lie?null:(b.knows||topSus(g,b));return t?(b.knows===t?`shoot ${t.name}, I saw them kill`:`maybe ${t.name}, but don't shoot unless you're sure`):'nobody yet. wait for evidence, a wrong shot kills you too'}
 if(tgt&&!/\?/.test(low)&&/\b(i think|maybe|probably|pretty sure|its|it was|must be|has to be|definitely|honestly|for real)\b/.test(low)&&/\b(imposter|sus|kill|killed)\b/.test(low)&&!/\b(not|no|never)\b/.test(low)){
  const sc=(b.knows===tgt?999:0)+(b.sus[tgt.id]||0),sn=b.seen[tgt.id];
  if(lie)return rnd([`yeah ${tgt.name} seems sus`,`${tgt.name}?? could be`,`I was thinking the same`]);
  if(b.knows===tgt)return `YES!! I saw ${tgt.name} do it`;
  if(sc>60)return rnd([`I agree, ${tgt.name} is sus`,`yeah ${tgt.name} has been weird`]);
  if(sn)return `hmm, I saw ${tgt.name} in ${sn.a} ${ago(g,sn.t)}, looked normal to me`;
  return rnd([`why ${tgt.name}?`,'what makes you say that?',`got any proof on ${tgt.name}?`])}
 if(/what (do |did )?you (know|see)|what (know|see) you|any (info|news|update)|what is (going on|happening)|what happened|status|report/.test(low)){
  if(!lie&&b.knows)return `I saw ${b.knows.name} kill someone!! shoot them!`;
  const f=g.bodies.filter(x=>b.found.has(x.id)).map(x=>`${x.name} in ${x.a}`),r=Object.entries(b.seen).filter(([id,s])=>g.t-s.t<40).map(([id,s])=>{const p=g.players.find(q=>q.id==+id);return p&&p.alive&&p!==b?`${p.name} in ${s.a}`:null}).filter(Boolean);
  const parts=[];if(f.length)parts.push('found '+f.join(', '));if(r.length)parts.push('saw '+r.slice(0,3).join(', '));return parts.length?parts.join(' · '):'nothing so far, all quiet'}
 return null}
function fallback(g,b,from,low,tgt){const room=findRoom(low),q=/\?/.test(low)||/^(who|what|where|when|why|how|is|are|do|does|did|can|could|should|will|would)\b/.test(low);
 if(tgt){if(!tgt.alive)return `${tgt.name} is dead...`;const s=b.seen[tgt.id];return s?rnd([`${tgt.name}? last saw them in ${s.a}, ${ago(g,s.t)}`,`${tgt.name} was in ${s.a} ${ago(g,s.t)}`]):`haven't seen ${tgt.name} yet`}
 if(room){const l=seenIn(g,b,room);return l.length?`in ${room.name} I saw ${l.map(x=>x.p.name).join(', ')}`:rnd([`nothing weird in ${room.name} as far as I know`,`${room.name}? haven't been looking there`])}
 const n=low.replace(/[?!]/g,'').split(' ').filter(Boolean).length;
 if(q)return rnd(['good question, no idea','not sure tbh, ask someone else',"hmm I don't know that one",'you tell me 👀','I wish I knew']);
 if(n<=2)return rnd(['hmm?','what?','yeah','ok','👀']);
 return rnd(['hmm, interesting',"I'll keep that in mind",'noted 👀','fair point','true','makes sense','ok ok'])}
function hear(g,from,text){const low=norm(text,g);const accuse=/\b(sus|imposter|kill|killed|did it|shoot|liar|murder|it was|its)\b/.test(low)&&!/\?/.test(low)&&!/\b(not|no|never|innocent|safe|trust|clean)\b/.test(low);
 const clears=/\b(innocent|safe|trust|clean|not sus|not the imposter)\b/.test(low)&&!/\?/.test(low)&&!/\b(dont|do not|cant|can not)\b/.test(low);
 const named=findNames(g,low,from);
 if(!from.bot)for(const p of named)if(p.bot){const mm=mem(g,p);if(accuse)mm.acc[from.name]=Math.min(5,(mm.acc[from.name]||0)+1);if(clears)mm.help[from.name]=Math.min(5,(mm.help[from.name]||0)+1)}
 if(accuse)for(const p of named)for(const b of g.players)if(b.bot&&b.alive&&b!==p&&b.role!='imp'){let add=Math.min(from.bot?14:24,45-(b.hs[p.id]||0));if(!from.bot){const mm=mem(g,b);if((mm.help[from.name]||0)>0)add=Math.round(add*1.4);else if((mm.acc[from.name]||0)+(mm.shot[from.name]||0)>0)add=Math.round(add*.6)}if(add>0){b.hs[p.id]=(b.hs[p.id]||0)+add;b.sus[p.id]=(b.sus[p.id]||0)+add}}
 if(clears&&!from.bot)for(const p of named)for(const b of g.players)if(b.bot&&b.alive&&b!==p&&b.role!='imp'&&b.knows!==p)b.sus[p.id]=Math.max(0,(b.sus[p.id]||0)-8);
 if(from.bot)return; // bots only answer humans (avoids endless bot chatter)
 const live=g.players.filter(b=>b.bot&&b.alive);if(!live.length)return;
 if(/\b(come|follow me|join me|over here|come over|get over here|stick with me|stay close|with me)\b/.test(low)&&!findRoom(low)&&!/\b(kill|shoot|imposter|sus|body)\b/.test(low)){
  const addr=named.filter(p=>p.bot&&p.alive),all=/\b(everyone|everybody|guys|all|team|crew)\b/.test(low);
  const pool=(addr.length?addr:live.slice().sort((x,y)=>dist(x,from)-dist(y,from)).slice(0,all?live.length:2)).filter(b=>!b.order);
  pool.forEach((b,i)=>{b.follow=from;b.followT=30;b.stay=0;b.check=null;b.victim=b.role=='imp'?null:b.victim;pathTo(b,from.x,from.z);b.idle=2;
   say(g,b,rnd(['coming!','on my way','omw 🏃',"I'm coming",'be right there','coming to you']),.8+i*.9)});
  if(pool.length)return}
 let resp=named.filter(p=>p.bot&&p.alive);const others=named.filter(p=>!resp.includes(p)||named.length>1);
 if(resp.length){const r=resp[0];const rest=named.filter(p=>p!==r);
  if(!rest.length&&/imp|sus|kill|did it|murder|liar|shoot/.test(low)&&!/\b(who|where|what|how|why|when|which|should)\b/.test(low)){say(g,r,rnd(["it wasn't me!!","what?? I was in "+area(r),"no way, I'm innocent","why me 😭","stop lying "+from.name,"I'm crew I swear"]));return}
  if(!rest.length&&/alive|are you ok|you good/.test(low)){say(g,r,rnd(["yep I'm alive lol","still alive 😅","yeah I'm good"]));return}
  if(!rest.length&&/where/.test(low)){say(g,r,rnd([`I'm in ${area(r)}`,`${area(r)}`,`in ${area(r)} rn`]));return}
  say(g,r,answer(g,r,from,low,rest.length?rest:named.filter(p=>p!==r)));return}
 if(/\?|anyone|everyone|where|who|how|what|help|follow|you|^(hi|hey|hello|yo|sup|howdy|hola)\b|joke|funny|good game|well played|thanks|sorry|bye|lol|lmao|haha|meet|check|bored|hungry|scared|win|should|trust|alive|dead|died|imposter|sus/.test(low)||named.length||(low.length>3&&Math.random()<.6)){const near=live.slice().sort((x,y)=>dist(x,from)-dist(y,from));
  const n=/everyone|guys|all/.test(low)?Math.min(3,near.length):QUICK.test(low)?Math.min(2,near.length):1;for(let i=0;i<n;i++)say(g,near[i],answer(g,near[i],from,low,named),1+i*1.2+Math.random())}}

function nearestWp(x,z){const ar=ML.areaOf(M,x,z);let best=0,bd=1e9;for(let i=0;i<M.wps.length;i++){const w=M.wps[i];const d=Math.hypot(w.x-x,w.z-z)+(ML.areaOf(M,w.x,w.z)==ar?0:60);if(d<bd){bd=d;best=i}}return best}
function pathTo(b,x,z){const s=nearestWp(b.x,b.z),e=nearestWp(x,z),prev=new Map([[s,-1]]),q=[s];
 while(q.length){const c=q.shift();if(c==e)break;for(const n of M.wps[c].n)if(!prev.has(n)){prev.set(n,c);q.push(n)}}
 const pts=[];let c=e;while(c!=null&&c!=-1){pts.unshift({x:M.wps[c].x,z:M.wps[c].z});c=prev.get(c)}pts.push({x,z});while(pts.length>=2&&Math.hypot(b.x-pts[1].x,b.z-pts[1].z)<Math.hypot(pts[0].x-pts[1].x,pts[0].z-pts[1].z)&&clearLine(b.x,b.z,pts[1].x,pts[1].z))pts.shift();b.path=pts}
function idleChat(g,b,alive){if(Math.random()<.15)bc(g,{t:'emote',id:b.id,e:rnd([0,2,3])});
 const a=area(b),r=rnd(alive)||b;let top=null,ts=30;for(const o of alive){const s=b.sus[o.id]||0;if(s>ts){ts=s;top=o}}
 if(top&&b.role!='imp'&&Math.random()<.6)return say(g,b,rnd([`${top.name} is acting kinda sus`,`I don't trust ${top.name}`,`keep an eye on ${top.name} 👀`,`${top.name} where were you??`]),0);
 if(b.role=='imp'&&Math.random()<.3)return say(g,b,rnd([`${r.name} is sus ngl`,`${r.name} was following me...`,`I think it's ${r.name}`]),0);
 say(g,b,rnd([`${a} is clear`,`anyone in ${a}?`,`where is everyone??`,`I'm in ${a}`,`this is sus...`,`stick together guys`,`gun ready 🔫`,`who is it 👀`,`I trust ${r.name}`,`${r.name} where are you?`,`so quiet...`,`I'm scared lol`]),0)}


// ---------- imposter team chat: private channel + orders for bot imposters ----------
function fleeAfterKill(g,b){const fr=rnd(M.rooms.filter(r=>r.name!=area(b)));if(fr)pathTo(b,fr.cx+(Math.random()-.5)*4,fr.cz+(Math.random()-.5)*4);b.idle=4}
function strike(g,b,v){if(v.shield)blockKnife(g,b,v);else die(g,v,'knife',b);b.cd=(18+Math.random()*8)*((g.killcd||25)/25)*DF(g).cd;checkWin(g)}
function teamHear(g,from,text){const raw=text.toLowerCase(),low=norm(text,g);
 const mates=g.players.filter(p=>p.bot&&p.alive&&p.role=='imp'&&p!==from);if(!mates.length)return;
 const names=findNames(g,low,from),addressed=mates.filter(m=>names.includes(m)),who=addressed.length?addressed:mates;
 const victims=names.filter(p=>!who.includes(p));
 for(const b of who){
  const crew=g.players.filter(p=>p.alive&&p!==b&&p.role!='imp'),cdTxt=b.cd>0?`my kill is ready in ${Math.ceil(b.cd)}s`:'my kill is ready';
  if(/sacrific|take the fall|give yourself up|\bdecoy\b|\bdistract|die for (me|us)|take one for the team|throw yourself|go out with a bang|blow yourself/.test(raw)){
   if(!crew.length){teamSay(g,b,'nobody left to sacrifice myself for');continue}
   b.order={type:'sac',until:g.t+35,t0:g.t};b.victim=null;b.follow=null;b.stay=0;
   teamSay(g,b,rnd(["ok, I'll take the fall. make it count 😈","fine, I'm going in. you stay hidden","for the team! distracting them now"]));continue}
  if(/double[ -]?kill|kill (it |him |her |them )?together|both (of us )?kill|team ?kill|tag ?team|same time|two kills|2 kills/.test(raw)){
   if(b.cd>15){teamSay(g,b,`I can't, ${cdTxt}`);continue}
   const tv=victims.find(v=>v.alive&&v.role!='imp');
   b.order={type:'dbl',pid:from.id,tid:tv?tv.id:0,until:g.t+40,t0:g.t};b.victim=null;b.follow=null;b.stay=0;
   teamSay(g,b,tv?`double kill! I'm taking ${tv.name}, you strike first and I follow right after`:rnd(["double kill, I'm in. you go first, I hit right after","ok, I'm staying close. when you strike I strike","ready. kill someone and I'll take another one"]));continue}
  if(/\b(stop|cancel|abort|nevermind|never mind|wait|hold on|hold|stand down|chill|lay low|hide|relax|calm down|not now)\b/.test(raw)){
   b.order=null;b.victim=null;b.stay=12;b.path=[];teamSay(g,b,rnd(['ok, laying low','waiting. say when','chilling 😎']));continue}
  if(/\b(kill|stab|knife|murder|eliminate|take out|get rid of|finish|assassinate|end)\b/.test(raw)){
   const tv=victims[0];
   if(tv){
    if(!tv.alive){teamSay(g,b,`${tv.name} is already dead`);continue}
    if(tv.role=='imp'){teamSay(g,b,`${tv.name} is on our team lol`);continue}
    b.order={type:'kill',tid:tv.id,until:g.t+60,t0:g.t,force:/\b(now|asap|quick|quickly|hurry|right now|fast|dont care|do not care)\b/.test(raw)};b.victim=null;b.follow=null;b.stay=0;
    teamSay(g,b,rnd([`on it, ${tv.name} is mine`,`going for ${tv.name}${b.cd>0?' ('+cdTxt+')':''}`,`ok, hunting ${tv.name} 🔪`]))}
   else{
    const c=crew.sort((x,y)=>dist(b,x)-dist(b,y))[0];
    if(!c){teamSay(g,b,'there is nobody left to kill');continue}
    b.order={type:'kill',tid:c.id,until:g.t+60,t0:g.t,force:/\b(now|asap|quick|quickly|hurry|right now|fast)\b/.test(raw)};b.victim=null;b.follow=null;b.stay=0;
    teamSay(g,b,rnd([`no name? ok, I'll take ${c.name}, the closest`,`going for ${c.name}`,`${c.name} it is 🔪`]))}
   continue}
  if(/\b(come|kom|komm|ven|follow|volg|stay close|join me|over here|with me)\b/.test(raw)){b.order={type:'come',pid:from.id,until:g.t+45,t0:g.t};b.victim=null;b.follow=null;b.stay=0;pathTo(b,from.x,from.z);teamSay(g,b,rnd(['coming','omw','ok, right behind you']));continue}
  if(/cooldown|\bcd\b|ready|can you kill|your kill/.test(raw)){teamSay(g,b,cdTxt);continue}
  if(/where (are|r) you|your (room|location)/.test(raw)){teamSay(g,b,`I'm in ${area(b)}`);continue}
  if(/where is everyone|who is (alive|left)|who'?s (alive|left)|who is around|who is near/.test(raw)){const l=crew.slice(0,4).map(p=>`${p.name} (${area(p)})`);teamSay(g,b,l.length?'alive crew: '+l.join(', '):'nobody left');continue}
  if(/help|commands|what can you|what do you do/.test(raw)){teamSay(g,b,'tell me: "kill NAME" · "double kill" · "sacrifice yourself" · "follow me" · "stop"');continue}
  teamSay(g,b,rnd(['got it 👍',"I'm listening boss",'ok 😈','say "kill NAME", "double kill" or "sacrifice"']))}}
function impOrder(g,b,alive){const o=b.order;if(!o)return null;if(g.t>o.until||!b.alive){b.order=null;return null}
 const crew=alive.filter(v=>v.role!='imp'),wit=v=>crew.some(x=>x!==v&&dist(x,b)<6);
 if(o.type=='kill'){const v=crew.find(x=>x.id==o.tid);if(!v){b.order=null;teamSay(g,b,'target is gone, I am free again');return null}
  if(dist(b,v)<1.8&&b.cd<=0&&(!wit(v)||o.force||g.t-o.t0>15)){strike(g,b,v);b.order=null;teamSay(g,b,rnd([`${v.name} is down 🔪`,'done','got them']),1.5);fleeAfterKill(g,b);return{hold:true}}
  return{goal:v,spd:b.cd>0?3.4:5.6}}
 if(o.type=='dbl'){const pr=g.players.find(p=>p.id==o.pid);if(!pr||!pr.alive){b.order=null;return null}
  const lk=g.lastKnife;
  if(!o.armed){if(lk&&lk.by==pr.id&&lk.t>=o.t0){o.armed=true;o.hit=g.t;o.lk={x:lk.x,z:lk.z}}
   else{const tv=o.tid?crew.find(x=>x.id==o.tid):null;if(tv)return dist(b,tv)>2.5?{goal:tv,spd:5.2}:{hold:true};return dist(b,pr)>5?{goal:pr,spd:4.6}:{hold:true}}}
  let v=o.vid?crew.find(x=>x.id==o.vid):null;
  if(!v){const t0=o.tid?crew.find(x=>x.id==o.tid):null;v=t0||crew.filter(x=>Math.hypot(x.x-o.lk.x,x.z-o.lk.z)<18).sort((x,y)=>dist(b,x)-dist(b,y))[0]||crew.sort((x,y)=>dist(b,x)-dist(b,y))[0];if(!v){b.order=null;return null}o.vid=v.id}
  if(dist(b,v)<1.8&&b.cd<=0){strike(g,b,v);b.order=null;teamSay(g,b,'DOUBLE KILL 😈',1);fleeAfterKill(g,b);return{hold:true}}
  if(g.t-o.hit>12){b.order=null;teamSay(g,b,"couldn't reach anyone in time");return null}
  return{goal:v,spd:5.6}}
 if(o.type=='come'){const pr=g.players.find(p=>p.id==o.pid);if(!pr||!pr.alive){b.order=null;return null}return dist(b,pr)>3?{goal:pr,spd:5.2}:{hold:true}}
 if(o.type=='sac'){
  if(o.done)return{hold:true};
  const v=crew.sort((x,y)=>dist(b,x)-dist(b,y))[0];if(!v){b.order=null;return null}
  if(dist(b,v)<2.2){o.done=true;o.until=g.t+25;b.path=[];
   if(b.cd<=0){strike(g,b,v);teamSay(g,b,'go go go, I got one more! 🫡',1)}
   else{say(g,b,rnd(["it was me. I'm the imposter.","I did it. come and get me","you got me, it's me!"]),.4);for(const w of crew)if(w.bot&&canSee(w,b)){w.knows=b;w.sus[b.id]=300}teamSay(g,b,'they know it is me now. good luck 🫡',1)}
   return{hold:true}}
  return{goal:v,spd:5.6}}
 return null}

function solidsOf(){return M._sol||(M._sol=M.walls.concat(M.props))}
function botCollide(x,z){const r=.4;for(const w of solidsOf()){const nx=Math.max(w.x0,Math.min(x,w.x1)),nz=Math.max(w.z0,Math.min(z,w.z1)),dx=x-nx,dz=z-nz,d=Math.hypot(dx,dz);if(d<r&&d>1e-6){x=nx+dx/d*r;z=nz+dz/d*r}else if(d<=1e-6){x+=.05}}return[x,z]}
function hideRoam(b){if(b.hidSet){b.hidSet=false;b.stay=18+Math.random()*30;return}const pr=rnd(M.props);if(!pr)return;const w=(pr.x1-pr.x0)/2;pathTo(b,(pr.x0+pr.x1)/2+(Math.random()<.5?-1:1)*(w+.9),(pr.z0+pr.z1)/2);b.hidSet=true}
function chaos(g){const ev=rnd(['dark','speed','shield','reveal','orbs']);
 if(ev=='dark'){if(g.dark>0)return;g.dark=8;bc(g,{t:'lights',on:false});sys(g,'🌪️ CHAOS: the lights went out!')}
 else if(ev=='speed'){for(const p of g.players){if(!p.alive)continue;if(p.bot)p.boostT=g.t+8;else send(p,{t:'got',kind:'speed'})}sys(g,'🌪️ CHAOS: everyone is faster for a few seconds!')}
 else if(ev=='shield'){for(const p of g.players)if(p.alive&&!p.shield){p.shield=true;bc(g,{t:'shield',id:p.id,on:1})}sys(g,'🌪️ CHAOS: everyone got a shield!')}
 else if(ev=='reveal'){for(const p of g.players)if(!p.bot&&p.alive)send(p,{t:'scan',ids:g.players.filter(q=>q!==p&&q.alive).map(q=>q.id)});sys(g,'🌪️ CHAOS: radar reveal! Everyone shows on the map.')}
 else{for(let i=0;i<3;i++){const r=rnd(M.rooms),o={id:g.oid++,kind:rnd(['shield','speed']),room:r.name,x:r.cx+(Math.random()-.5)*6,z:r.cz+(Math.random()-.5)*6};g.orbs.push(o);bc(g,{t:'orb',id:o.id,kind:o.kind,x:o.x,z:o.z})}sys(g,'🌪️ CHAOS: orbs dropped around the map!')}}
function clearLine(x0,z0,x1,z1){const d=Math.hypot(x1-x0,z1-z0),n=Math.max(1,Math.ceil(d/.45)),sol=solidsOf();for(let i=1;i<n;i++){const x=x0+(x1-x0)*i/n,z=z0+(z1-z0)*i/n;for(const w of sol)if(x>w.x0-.4&&x<w.x1+.4&&z>w.z0-.4&&z<w.z1+.4)return false}return true}
function freeSpot(r){const sol=solidsOf();for(let i=0;i<14;i++){const x=r.x0+1.2+Math.random()*Math.max(.1,r.x1-r.x0-2.4),z=r.z0+1.2+Math.random()*Math.max(.1,r.z1-r.z0-2.4);if(!sol.some(w=>x>w.x0-.7&&x<w.x1+.7&&z>w.z0-.7&&z<w.z1+.7))return{x,z}}return{x:r.cx,z:r.cz}}
function pickRoam(b,g){b.vis=b.vis||{};let best=null,bv=1e9;for(let i=0;i<3;i++){const r=rnd(M.rooms),v=b.vis[r.name]==null?-1:b.vis[r.name];if(v<bv){bv=v;best=r}}const p=freeSpot(best);pathTo(b,p.x,p.z)}
function botTick(g,b,dt){if(!b.alive)return;if(b.role=='imp'&&g.t<((MODES[g.mode]||{}).freeze||0))return;const alive=g.players.filter(p=>p.alive&&p!==b);
 for(const o of alive)if(canSee(b,o))b.seen[o.id]={a:area(o),t:g.t};
 for(const body of g.bodies){if(b.found.has(body.id))continue;
  if(Math.hypot(body.x-b.x,body.z-b.z)<6&&ML.areaOf(M,body.x,body.z)==area(b)){b.found.add(body.id);
   const sus=Object.entries(b.seen).filter(([id,s])=>s.a==body.a&&g.t-s.t<45&&+id!=body.id).map(([id])=>g.players.find(p=>p.id==+id)).filter(p=>p&&p.alive&&p!==b);
   if(b.role=='imp'){if(!body.rep&&Math.random()<.6){body.rep=1;const fr=alive.filter(p=>p.role!='imp');const v=rnd(fr);say(g,b,`${body.name} is dead in ${body.a}!! I think ${v?v.name:'someone'} did it`)}}
   else{for(const s of sus)b.sus[s.id]=(b.sus[s.id]||0)+(sus.length==1?55:28);
    if(!body.rep){body.rep=1;say(g,b,`I found ${body.name}'s body in ${body.a}! `+(sus.length?`I saw ${sus.map(s=>s.name).join(' and ')} around there.`:`I didn't see anyone...`))}}}}
 if(b.role=='imp'){b.tipT=(b.tipT==null?12+Math.random()*10:b.tipT)-dt;if(b.tipT<=0){b.tipT=22+Math.random()*18;if(g.players.some(p=>p.role=='imp'&&!p.bot&&p.ws)&&!b.order){const cr=alive.filter(v=>v.role!='imp'),lone=cr.filter(v=>!cr.some(o=>o!==v&&dist(o,v)<6.5));const v=lone.sort((x,y)=>dist(b,x)-dist(b,y))[0];if(v)teamSay(g,b,rnd([`${v.name} is alone in ${area(v)} 👀`,`easy target: ${v.name} in ${area(v)}`,`${v.name} is isolated in ${area(v)}. want me to take them?`]),0);else if(cr.length>1)teamSay(g,b,rnd(['everyone is grouped up, patience','too many eyes right now','waiting for a gap...']),0)}}}
 b.chatT-=dt;if(b.chatT<=0){b.chatT=20+Math.random()*30;idleChat(g,b,alive)}
 if(b.role=='imp'&&(MODES[g.mode]||{}).shape&&!b.disg&&g.t>=(b.sfT||0)&&Math.random()<dt*.12)shift(g,b);
 let goal=null,spd=3.6,hold=false;b.vis=b.vis||{};b.vis[area(b)]=g.t;
 if(b.role=='imp'){b.cd-=dt;const od=impOrder(g,b,alive);if(od){goal=od.goal||null;spd=od.spd||spd;hold=!!od.hold}
  else if(b.cd<=0){if(b.victim&&!b.victim.alive)b.victim=null;
   const iso=v=>!alive.some(o=>o!==v&&o.role!='imp'&&dist(o,v)<6.5);
   if(!b.victim){const c=alive.filter(v=>v.role!='imp'&&dist(b,v)<30&&iso(v)).sort((x,y)=>dist(b,x)-dist(b,y))[0];if(c)b.victim=c}
   if(b.victim){const v=b.victim;if(!iso(v))b.victim=null;else if(dist(b,v)<1.8){if(!alive.some(o=>o!==v&&o.role!='imp'&&dist(o,b)<6)){if(v.shield)blockKnife(g,b,v);else die(g,v,'knife',b);b.cd=(18+Math.random()*8)*((g.killcd||25)/25)*DF(g).cd;b.victim=null;{const fr=rnd(M.rooms.filter(r=>r.name!=area(b)));pathTo(b,fr.cx+(Math.random()-.5)*4,fr.cz+(Math.random()-.5)*4);b.idle=4}checkWin(g);return}}else{goal=v;spd=4.4}}}}
 else{if(b.knows&&!b.knows.alive)b.knows=null;let tgt=(MODES[g.mode]||{}).team?teamTarget(g,b,alive):b.knows;
  if(!tgt&&!(MODES[g.mode]||{}).team){let bs=(((MODES[g.mode]||{}).sheriff?89:69)-((MODES[g.mode]||{}).trig||0))+DF(g).sus;for(const o of alive){const s=b.sus[o.id]||0;if(s>bs){bs=s;tgt=o}}}
  if(tgt&&canShoot(g,b)){if(canSee(b,tgt)&&dist(b,tgt)<18){b.aimT+=dt;b.path=[];b.ry=Math.atan2(tgt.x-b.x,tgt.z-b.z);if(b.aimT>(b.knows?1.2:(MODES[g.mode]||{}).team?1.8:2.6)*DF(g).aim){b.aimT=0;shoot(g,b,tgt)}return}b.aimT=0;goal=tgt;spd=4.2}}
 if(b.check&&area(b)==b.check&&b.path.length<=1){const c=b.check;b.check=null;if(!g.bodies.some(x=>x.a==c&&b.found.has(x.id)))say(g,b,rnd([`${c} is clear`,`nobody dead in ${c}`,`checked ${c}, all good`]))}
 if(!goal&&b.follow){b.followT-=dt;if(!b.follow.alive||b.followT<=0)b.follow=null;else if(dist(b,b.follow)>3){goal=b.follow;spd=4.6}else{hold=true;if(!b.path.length&&((b.fw=(b.fw||0)+dt)>3)){b.fw=0;b.path=[{x:b.follow.x+(Math.random()-.5)*4,z:b.follow.z+(Math.random()-.5)*4}];spd=2.6}}}
 if(!goal&&b.stay>0){b.stay-=dt;b.path=[];return}
 if(b.sideT>0)b.sideT-=dt;
 if(goal){b.repath-=dt;if((b.repath<=0||!b.path.length)&&!(b.sideT>0)){b.repath=1;if(dist(b,goal)<2.5||((area(b)==area(goal)||dist(b,goal)<6)&&clearLine(b.x,b.z,goal.x,goal.z)))b.path=[{x:goal.x,z:goal.z}];else pathTo(b,goal.x,goal.z)}}
 else if(!b.path.length&&!hold){b.idle-=dt;if(b.idle<=0){if((MODES[g.mode]||{}).prop&&b.role!='imp')hideRoam(b);else pickRoam(b,g);b.idle=1+Math.random()*3}}
 if(b.path.length){const p=b.path[0],dx=p.x-b.x,dz=p.z-b.z,d=Math.hypot(dx,dz);if(d<.3)b.path.shift();else{const s=Math.min(d,spd*(((b.role=='imp'||(MODES[g.mode]||{}).all)&&(MODES[g.mode]||{}).speed)||1)*(g.t<(b.boostT||0)?1.4:1)*((g.rules&&g.rules.speed)||1)*dt),ox=b.x,oz=b.z;b.x+=dx/d*s;b.z+=dz/d*s;b.ry=Math.atan2(dx,dz);[b.x,b.z]=botCollide(b.x,b.z);if(Math.hypot(b.x-ox,b.z-oz)<s*.25){b.stuckT=(b.stuckT||0)+dt;if(b.stuckT>1.2){b.stuckT=0;const w=M.wps[nearestWp(b.x,b.z)];b.path=[{x:w.x,z:w.z}];b.idle=.4}}else b.stuckT=0}}
 b.pw=(b.pw||0)+dt;if(b.pw>=1.5){const mv=Math.hypot(b.x-(b.px==null?b.x:b.px),b.z-(b.pz==null?b.z:b.pz));b.px=b.x;b.pz=b.z;b.pw=0;
  if(b.path.length&&mv<1.2&&!(goal&&dist(b,goal)<3)&&!hold){for(const da of [1.57,-1.57,2.4,-2.4,3.14]){const a=b.ry+da,q={x:b.x+Math.sin(a)*3,z:b.z+Math.cos(a)*3};if(clearLine(b.x,b.z,q.x,q.z)){b.path=[q];b.sideT=1;break}}}}}

setInterval(()=>{const dt=.1;for(const g of games.values()){if(g.M)M=g.M;
 if(g.state=='lobby'){if(!g.priv&&humans(g).length){const before=Math.ceil(g.countdown);g.countdown-=dt;if(Math.ceil(g.countdown)!=before)lobbyMsg(g);if(g.countdown<=0)start(g)}}
 else if(g.state=='play'){g.t+=dt;g.hf=(g.hf||0)+1;if(g.hf%2==0){(g.hist=g.hist||[]).push({t:+g.t.toFixed(1),p:g.players.filter(p=>p.alive).map(p=>[p.id,Math.round(p.x*10),Math.round(p.z*10)])});if(g.hist.length>24)g.hist.shift()}
  for(const p of g.players){if(p.bot)botTick(g,p,dt);else if(p.role=='imp')p.cd-=dt;if(g.state!='play')break}
  if(g.state!='play')continue;
  orbTick(g,dt);
  if(g.dark>0){g.dark-=dt;if(g.dark<=0){g.dark=0;bc(g,{t:'lights',on:true})}}
  else if(g.mode!='blackout'&&g.t>20&&Math.random()<.004){const ib=g.players.find(p=>p.bot&&p.alive&&p.role=='imp');if(ib)sabotage(g,ib)}
  g.chatQ=g.chatQ.filter(m=>{if(m.at>g.t)return true;const b=g.players.find(p=>p.id==m.id);if(b&&b.alive){if(m.team){for(const p of g.players)if(p.role=='imp'&&p.ws)send(p,{t:'chat',id:b.id,name:b.name,color:b.color,text:m.text,team:1})}else{bc(g,{t:'chat',id:b.id,name:b.name,color:b.color,text:m.text});try{hear(g,b,m.text)}catch(e){console.error('hear',e)}}}return false});
  {const pc=MODES[g.mode]||{};for(const p of g.players)if(p.disg&&g.t>=p.disgUntil)clearDisg(g,p);
   if(pc.traitor&&!g.traitorDone&&g.t>=g.round/2){g.traitorDone=true;traitor(g)}
   if(pc.impShield)for(const p of g.players)if(p.role=='imp'&&p.alive&&!p.shield){p.shT=(p.shT||0)+.1;if(p.shT>=pc.impShield){p.shT=0;p.shield=true;bc(g,{t:'shield',id:p.id,on:1})}}
   if(pc.det)for(const p of g.players)if(p.det&&p.alive&&!p.bot){p.detT-=.1;if(p.detT<=0){p.detT=pc.det;const ids=g.players.filter(q=>q!==p&&q.alive&&dist(p,q)<22).map(q=>q.id);send(p,{t:'scan',ids});send(p,{t:'chat',sys:1,text:`🕵️ Sweep: ${ids.length} ${ids.length==1?'person':'people'} nearby`})}}
   if(pc.reveal){g.reveT-=.1;if(g.reveT<=0){g.reveT=pc.reveal;for(const p of g.players)if(!p.bot&&p.alive)send(p,{t:'scan',ids:g.players.filter(q=>q!==p&&q.alive).map(q=>q.id)});sys(g,'📸 PAPARAZZI: everyone is on the map!')}}
   if(pc.wanted){g.wT-=.1;if(g.wT<=0){g.wT=pc.wanted;const ii=g.players.filter(p=>p.role=='imp'&&p.alive);for(const p of g.players)if(p.alive&&p.role!='imp'){if(p.bot){for(const i of ii)p.sus[i.id]=(p.sus[i.id]||0)+45}else send(p,{t:'scan',ids:ii.map(i=>i.id)})}sys(g,'🚨 WANTED: the imposter is on everyone\'s map!')}}
   if(pc.vip&&g.vipId){g.vipT-=.1;if(g.vipT<=0){g.vipT=35;const vp=g.players.find(p=>p.id==g.vipId);if(vp&&vp.alive)for(const k of g.players)if(k.role=='imp'&&k.alive){if(k.bot){k.order={type:'kill',tid:vp.id,until:g.t+30,t0:g.t,force:true};k.victim=null;k.follow=null;k.stay=0}else{send(k,{t:'scan',ids:[vp.id]});send(k,{t:'chat',sys:1,text:`🛡️ The VIP is ${vp.name}`})}}}}
   if(pc.chaos){g.chT-=.1;if(g.chT<=0){g.chT=25+Math.random()*10;chaos(g)}}
   if(pc.ping&&g.state=='play'&&g.t>(pc.freeze||0)){g.pingT-=.1;if(g.pingT<=0){g.pingT=pc.ping;for(const sk of g.players.filter(p=>p.role=='imp'&&p.alive)){const hs=g.players.filter(p=>p.alive&&p.role!='imp').sort((a,b)=>dist(sk,a)-dist(sk,b));if(!hs.length)break;const hv=hs[0];
     if(sk.bot){sk.order={type:'kill',tid:hv.id,until:g.t+25,t0:g.t,force:true};sk.victim=null;sk.follow=null;sk.stay=0}else{send(sk,{t:'scan',ids:[hv.id]});send(sk,{t:'chat',sys:1,text:`📡 Radar ping: the nearest hider is ${hv.name}`})}}}}}
  if(g.t>=(g.round||ROUND)&&(MODES[g.mode]||{}).team){const A=g.players.filter(p=>p.alive&&p.team=='A').length,B=g.players.filter(p=>p.alive&&p.team=='B').length;end(g,A>B?'A':B>A?'B':'T',A==B?"Time ran out. It's a draw!":`Time ran out. ${A>B?'Red':'Blue'} has more players left.`)}else if(g.t>=(g.round||ROUND))end(g,'crew',(MODES[g.mode]||{}).freeze?'Time ran out. The hiders survived!':(MODES[g.mode]||{}).infect?'Time ran out. The survivors made it!':'Time ran out. The imposter failed.');
  bc(g,{t:'s',time:Math.max(0,Math.ceil((g.round||ROUND)-g.t)),p:g.players.map(p=>[p.id,Math.round(p.x*100)/100,Math.round(p.z*100)/100,Math.round(p.ry*100)/100,p.alive?1:0])})}}},100);

wss.on('connection',ws=>{let me=null,g=null;
 const leave=()=>{if(!g||!me)return;const gg=g;g=null;gg.players=gg.players.filter(p=>p!==me);
  if(!humans(gg).length){games.delete(gg.code);return}
  if(gg.host==me.id)gg.host=humans(gg)[0].id;
  if(gg.state=='lobby'){fillBots(gg);lobbyMsg(gg)}else{bc(gg,{t:'left',id:me.id});sys(gg,`${me.name} left the game.`);if(gg.state=='play')checkWin(gg);lobbyMsg(gg)}};
 ws.on('message',raw=>{let m;try{m=JSON.parse(raw)}catch(e){return}
  if(m.t=='quick'||m.t=='create'||m.t=='join'){leave();
   const name=String(m.name||'').replace(/[<>&"]/g,'').trim().slice(0,16)||'Player'+(Math.random()*999|0);let gg;
   if(m.t=='quick')gg=[...games.values()].find(x=>!x.priv&&x.state=='lobby'&&humans(x).length<MAXP)||newGame(false);
   else if(m.t=='create')gg=newGame(true);
   else{gg=games.get(String(m.code||'').trim().toUpperCase());if(!gg)return ws.send(JSON.stringify({t:'err',msg:'No server found with that code.'}));if(humans(gg).length>=MAXP)return ws.send(JSON.stringify({t:'err',msg:'That server is full (8/8).'}))}
   g=gg;me=mkP(name,ws,false);me.hat=HATS.includes(m.hat)?m.hat:'';me.skin=(m.skin==='noob2'||m.skin==='spider')?m.skin:'';send(me,{t:'you',id:me.id,maps:MAPINFO,modes:MODEINFO});
   if(g.state=='lobby'){g.players=g.players.filter(p=>!p.bot);g.players.push(me);if(!g.host||!g.players.some(p=>p.id==g.host))g.host=me.id;fillBots(g);lobbyMsg(g)}
   else{me.alive=false;me.color='#bbbbbb';g.players.push(me);send(me,{t:'spectate',code:g.code,map:g.map,mode:g.mode})}
   return}
  if(!g||!me)return;if(g.M)M=g.M;
  if(m.t=='ping'){send(me,{t:'pong',ts:+m.ts||0});return}
  if(m.t=='opts'&&g.host==me.id&&g.priv&&g.state=='lobby'){if(MAPS[m.map])g.map=m.map;if([1,3,5,7,10].includes(+m.rounds))g.rounds=+m.rounds;if(DIFF[m.diff])g.diff=m.diff;if(MODES[m.mode])g.mode=m.mode;if(m.rules&&typeof m.rules=='object')g.rules=cleanRules(m.rules);lobbyMsg(g)}
  else if(m.t=='bots'&&g.host==me.id&&g.priv&&g.state=='lobby'){g.botsOn=!!m.on;fillBots(g);lobbyMsg(g)}
  else if(m.t=='start'&&g.host==me.id&&g.state=='lobby')start(g);
  else if(m.t=='pos'&&g.state=='play'&&me.alive&&!(me.role=='imp'&&g.t<((MODES[g.mode]||{}).freeze||0))){const x=+m.x,z=+m.z;if(isFinite(x)&&isFinite(z)){me.x=Math.max(-2,Math.min(M.W+2,x));me.z=Math.max(-2,Math.min(M.W+2,z));me.ry=+m.ry||0}}
  else if(m.t=='shoot'){if(+m.id===0){const c=MODES[g.mode]||{};if(c.seekAmmo&&g.state=='play'&&me.alive&&me.role=='imp'&&me.ammo>0&&g.t-me.lastShot>=.8){me.lastShot=g.t;me.ammo--;send(me,{t:'ammo',n:me.ammo})}}else shoot(g,me,g.players.find(p=>p.id==m.id))}
  else if(m.t=='kill')knife(g,me,g.players.find(p=>p.id==m.id));
  else if(m.t=='abil'){if(!me.alive)boo(g,me,+m.x,+m.z);else if(me.role=='imp'){if((MODES[g.mode]||{}).shape)shift(g,me);else sabotage(g,me)}else radar(g,me)}
  else if(m.t=='orb'&&g.state=='play'&&me.alive){const o=(g.orbs||[]).find(q=>q.id==m.id);if(o&&Math.hypot(o.x-me.x,o.z-me.z)<3)collect(g,me,o)}
  else if(m.t=='mping'&&g.state=='play'&&me.alive){const nw=Date.now();if(nw-(me.lastPing||0)<2000)return;me.lastPing=nw;bc(g,{t:'mping',id:me.id,name:me.name,color:me.color,x:me.x,z:me.z,a:area(me)})}
  else if(m.t=='emote'&&g.state=='play'&&me.alive){const e=m.e|0;if(e<0||e>3)return;const nw=Date.now();if(nw-(me.lastEmo||0)<1200)return;me.lastEmo=nw;bc(g,{t:'emote',id:me.id,e})}
  else if(m.t=='ichat'){const text=String(m.text||'').replace(/[<>]/g,'').trim().slice(0,120);if(!text||g.state!='play'||me.role!='imp')return;const nw=Date.now();if(nw-(me.lastChat||0)<350)return;me.lastChat=nw;
   for(const p of g.players)if(p.role=='imp'&&p.ws)send(p,{t:'chat',id:me.id,name:me.name,color:me.color,text,team:1});try{teamHear(g,me,text)}catch(e){console.error('teamHear',e)}}
  else if(m.t=='chat'&&(MODES[g.mode]||{}).mute&&g.state=='play'){send(me,{t:'chat',sys:1,text:'🤐 Chat is disabled in Mime mode.'})}
  else if(m.t=='chat'){const text=String(m.text||'').replace(/[<>]/g,'').trim().slice(0,120);if(!text)return;const nw=Date.now();if(nw-(me.lastChat||0)<350)return;me.lastChat=nw;
   if(g.state=='play'&&!me.alive){for(const p of g.players)if(!p.bot&&!p.alive)send(p,{t:'chat',id:me.id,name:me.name,color:me.color,text,dead:1})}
   else{const dv=(me.disg&&g.players.find(q=>q.id==me.disg))||me;bc(g,{t:'chat',id:me.id,name:dv.name,color:dv.color,text});if(g.state=='play')try{hear(g,me,text)}catch(e){console.error('hear',e)}}}});
 ws.on('close',leave)});
srv.listen(PORT,()=>console.log('SUSPECT server on http://localhost:'+PORT));

process.on('uncaughtException',e=>console.error('uncaught',e));process.on('unhandledRejection',e=>console.error('unhandled',e));
