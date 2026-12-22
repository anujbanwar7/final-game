import {puzzles,checkPuzzle} from './puzzles.js';
const $=id=>document.getElementById(id);
const canvas=$('game'),ctx=canvas.getContext('2d');
const W=480,H=270,GROUND=247;
ctx.imageSmoothingEnabled=false;
const images={};
let sceneCache=null,sceneLevel=-1;
for(const [key,file] of Object.entries({student:'student_front.png',back:'student_top_down.png',monster:'monster_top_down.png',bed:'bed.png',desk:'desk.png',floor:'bedroom_floor.png',phone:'phone.png',controller:'game_controller.png',hazardBed:'distraction-bed.webp',hazardPhone:'distraction-phone.webp',hazardController:'distraction-controller.webp'})){
 const img=new Image();img.onload=()=>{sceneCache=null;};img.src='./assets/'+file;images[key]=img;
}
const stages=[
 {name:'Study Guardian',time:170,platforms:[[0,247,480],[48,215,119],[180,180,106],[301,149,77],[389,116,91]],stars:[[124,202],[224,167],[353,136]],monsters:[{x:270,y:247,l:210,r:410,s:.55}],checkpoint:[209,180],powerups:[['time',100,215],['shield',313,149]]},
 {name:'Late Night Escape',time:165,platforms:[[0,247,480],[30,213,109],[153,178,117],[282,202,82],[350,165,79],[391,113,89]],stars:[[112,200],[220,165],[398,152]],monsters:[{x:310,y:247,l:220,r:430,s:.68}],checkpoint:[193,178],powerups:[['shield',248,178],['life',332,202],['time',365,165]]},
 {name:'The Distraction',time:165,platforms:[[0,247,480],[35,209,94],[141,178,94],[140,231,95],[246,202,98],[258,141,80],[348,170,82],[392,108,88]],stars:[[94,196],[287,189],[372,157]],monsters:[{x:299,y:247,l:215,r:430,s:.8},{x:299,y:202,l:260,r:333,s:.55}],checkpoint:[192,178],powerups:[['time',111,209],['shield',282,141],['life',410,170]]},
 {name:'The Sleep Trap',time:160,platforms:[[0,247,480],[40,215,107],[158,183,104],[276,151,98],[182,111,80],[365,205,105],[394,110,86]],stars:[[115,202],[228,170],[331,138]],monsters:[{x:262,y:247,l:165,r:330,s:.83},{x:316,y:151,l:288,r:364,s:.58}],checkpoint:[191,183],powerups:[['shield',213,111],['time',298,151],['life',424,205]]},
 {name:'Final Compile',time:155,platforms:[[0,247,480],[26,211,105],[144,185,101],[257,155,94],[346,191,96],[173,112,83],[284,99,80],[387,82,93]],stars:[[97,198],[311,142],[339,86]],monsters:[{x:283,y:247,l:215,r:425,s:.9},{x:311,y:155,l:268,r:340,s:.63}],checkpoint:[185,185],powerups:[['time',114,211],['shield',211,112],['life',395,191]]}
];
const hazardPositions=[[[170,247],[55,215],[272,180]],[[175,247],[40,213],[284,202]],[[183,247],[43,209],[332,202]],[[174,247],[48,215],[369,205]],[[185,247],[33,211],[237,185]]];
const hazardTypes=[{key:'hazardBed',label:'BED',penalty:'-15s',time:15,w:33,h:47},{key:'hazardPhone',label:'PHONE',penalty:'-10s',time:10,w:14,h:24},{key:'hazardController',label:'CONTROLLER',penalty:'-1 LIFE',time:0,w:27,h:17}];
const powerInfo={time:{label:'+20s',color:'#8be8ff',icon:'◷'},shield:{label:'SHIELD',color:'#99f1d3',icon:'◆'},life:{label:'+1 LIFE',color:'#ffacd9',icon:'♥'}};
let powerups=[],shield=false,checkpoint=false;
let hazards=[],noticeTime=0;
let mode='menu',level=0,timer=150,score=0,stageStartScore=0,lives=3,stars=[],enemies=[],player={},frame=0,last=0,remaining=0,invulnerable=0,blockedTerminal=false,goalNear=false,sound=true,audio=null,server=false,busy=false,particles=[],objectiveTime=0;
let best=0;try{best=Number(localStorage.getItem('snooze-best'))||0;sound=localStorage.getItem('snooze-sound')!=='off';}catch{}
const keys=new Set(),pad=n=>String(Math.floor(Math.max(0,n))).padStart(5,'0');
const active=()=>stages[level];
fetch('./api/health',{headers:{Accept:'application/json'}}).then(r=>r.ok?r.json():null).then(data=>{server=data?.server==='express'}).catch(()=>{});
function tone(freq=480, duration=.12,type='square',volume=.035){
 if(!sound)return;
 try{audio??=new (window.AudioContext||window.webkitAudioContext)();if(audio.state==='suspended')audio.resume();let osc=audio.createOscillator(),gain=audio.createGain();osc.type=type;osc.frequency.value=freq;gain.gain.setValueAtTime(volume,audio.currentTime);gain.gain.exponentialRampToValueAtTime(.001,audio.currentTime+duration);osc.connect(gain).connect(audio.destination);osc.start();osc.stop(audio.currentTime+duration);}catch{}
}
function saveBest(){if(score>best){best=score;try{localStorage.setItem('snooze-best',String(best));}catch{}}$('best').textContent=pad(best)}
function spawn(){const [sx,sy]=checkpoint?active().checkpoint:[24,GROUND];player={x:sx,y:sy,prevX:sx,prevY:sy,w:24,h:35,vx:0,vy:0,on:true,face:1,walk:0,coyote:6,jumpBuffer:0,airJumps:1};invulnerable=1.4;blockedTerminal=false;goalNear=false;enemies=active().monsters.map(m=>({...m,prevX:m.x,dir:-1}));}
function setupHazards(){shield=false;checkpoint=false;powerups=active().powerups.map(([kind,x,y])=>({kind,x,y,used:false}));hazards=hazardTypes.map((h,i)=>({...h,x:hazardPositions[level][i][0],y:hazardPositions[level][i][1],used:false}));noticeTime=0;$('notice').classList.add('hidden');}
function makeLevel(index){level=index;setupHazards();timer=active().time;lives=3;stars=active().stars.map(([x,y])=>({x,y,got:false}));particles=[];stageStartScore=score;spawn();mode='playing';objectiveTime=3.8;$('menu').classList.add('hidden');$('dialog').classList.add('hidden');$('terminal').classList.add('hidden');$('objective').classList.remove('hidden');keys.clear();hud();tone(520);}
function start(){score=0;makeLevel(0)}
function hud(){
 $('levelNumber').textContent=String(level+1).padStart(2,'0');$('levelName').textContent=active().name;
 $('hearts').innerHTML=[0,1,2].map(i=>'<span style="opacity:'+(i<lives?1:.22)+'">♥</span>').join(' ');
 $('powerStatus').textContent=shield?'◆ SHIELD':checkpoint?'⚑ SAVED':'DOUBLE JUMP';$('powerStatus').style.color=shield?'#99f1d3':checkpoint?'#ffdf93':'#d6a9ff';
 $('stars').textContent='★ '+stars.filter(s=>s.got).length+'/3';$('score').textContent=pad(score);
 const t=Math.max(0,Math.ceil(timer));$('timer').textContent=String(Math.floor(t/60)).padStart(2,'0')+':'+String(t%60).padStart(2,'0');$('timer').style.color=t<20?'#ff8dba':'';
 for(const [i,el] of Array.from($('progress').querySelectorAll('i')).entries())el.className=(i<level||mode==='victory')?'done':i===level?'active':'';
 saveBest();
}
function panel(html){$('dialogContent').innerHTML=html;$('dialog').classList.remove('hidden');$('objective').classList.add('hidden');keys.clear();$('dialogContent').querySelector('button')?.focus()}
function button(id,handler){$(id)?.addEventListener('click',handler)}
function home(){mode='menu';score=0;level=0;setupHazards();timer=stages[0].time;lives=3;stars=stages[0].stars.map(([x,y])=>({x,y,got:false}));spawn();$('menu').classList.remove('hidden');$('dialog').classList.add('hidden');$('terminal').classList.add('hidden');$('objective').classList.add('hidden');keys.clear();hud();}
function pause(){
 if(mode==='playing'){mode='paused';panel('<span class="eyebrow">TAKE A BREATHER</span><h2>PAUSED</h2><p>Your timer and monsters are frozen.</p><button class="primary" id="resume">RESUME GAME</button><div class="row"><button class="secondary" id="retry">RESTART LEVEL</button><button class="secondary" id="quit">MAIN MENU</button></div>');button('resume',resume);button('retry',()=>{score=stageStartScore;makeLevel(level)});button('quit',home);}
 else if(mode==='paused')resume();
}
function resume(){mode='playing';$('dialog').classList.add('hidden');}
function gameover(reason){mode='gameover';saveBest();panel('<span class="eyebrow">LEVEL '+(level+1)+'</span><h2>GAME OVER</h2><p>'+reason+'</p><div class="stats">SCORE '+pad(score)+'</div><button class="primary" id="again">TRY AGAIN</button><button class="secondary" id="toMenu">MAIN MENU</button>');button('again',()=>{score=stageStartScore;makeLevel(level)});button('toMenu',home);tone(100,.4)}
function hit(reason='The Snooze Monster caught you!'){if(invulnerable>0)return;if(shield){shield=false;invulnerable=1.75;notice('SHIELD SAVED YOU!','good');tone(700,.16);hud();return;}lives--;tone(130,.25);if(lives<=0){gameover(reason);return;}spawn();hud()}
function notice(msg,kind=''){$('notice').textContent=msg;$('notice').className='notice'+(kind?' '+kind:'');noticeTime=2.4;}
function success(result){
 if(mode!=='coding')return;
 $('terminal').classList.add('hidden');score+=500+Math.floor(timer)*2;hud();tone(660,.13);setTimeout(()=>tone(880,.16),140);
 if(level===4){mode='victory';hud();panel('<span class="eyebrow">ALL FIVE LEVELS COMPLETE</span><h2>YOU BEAT SNOOZE!</h2><p>Five C++ bugs fixed. The midnight monster has been defeated.</p><div class="stats">FINAL SCORE '+pad(score)+'</div><button class="primary" id="replay">PLAY AGAIN</button><button class="secondary" id="victoryMenu">MAIN MENU</button>');button('replay',start);button('victoryMenu',home);}
 else {mode='cleared';panel('<span class="eyebrow">LEVEL '+(level+1)+' COMPLETE</span><h2>BUG FIXED!</h2><p>'+result.message+'</p><div class="stats">+500 POINTS &amp; TIME BONUS</div><button class="primary" id="next">NEXT LEVEL</button><button class="secondary" id="clearMenu">MAIN MENU</button>');button('next',()=>makeLevel(level+1));button('clearMenu',home);}
}
function updateLines(){const n=$('code').value.split('\n').length;$('lineNumbers').textContent=Array.from({length:n},(_,i)=>i+1).join('\n');$('lineNumbers').scrollTop=$('code').scrollTop}
function showOutput(text,kind=''){$('output').textContent='› '+text;$('output').className='output-box'+(kind?' '+kind:'')}
function openTerminal(){
 if(mode!=='playing')return;mode='coding';blockedTerminal=true;goalNear=false;keys.clear();$('objective').classList.add('hidden');$('terminal').classList.remove('hidden');const p=puzzles[level];
 $('puzzleLevel').textContent='LEVEL '+String(level+1).padStart(2,'0')+' / C++';$('puzzleTitle').textContent=p.title;$('puzzleBug').textContent=p.bug.toUpperCase();$('filename').textContent=p.filename;$('goal').textContent='Goal: '+p.goal;$('code').value=p.code;updateLines();showOutput('Correct the small error, then check your code.');$('checkCode').disabled=false;busy=false;$('code').focus();tone(440,.12);
}
function closeTerminal(){if(mode!=='coding'||busy)return;mode='playing';$('terminal').classList.add('hidden');blockedTerminal=true;keys.clear();}
function interact(){if(mode==='playing'&&goalNear)openTerminal();}
button('play',start);button('pause',pause);button('sound',()=>{sound=!sound;$('sound').textContent=sound?'♫':'♪×';$('sound').setAttribute('aria-pressed',String(!sound));try{localStorage.setItem('snooze-sound',sound?'on':'off')}catch{}if(sound)tone(480);});
$('sound').textContent=sound?'♫':'♪×';$('sound').setAttribute('aria-pressed',String(!sound));
button('how',()=>{panel('<span class="eyebrow">PLAYER MANUAL</span><h2>HOW TO PLAY</h2><div class="tutorial"><div><b>MOVE:</b> A/D or ←/→</div><div><b>JUMP:</b> Space, W or ↑. Press jump again in the air for a double jump.</div><div><b>COLLECT:</b> Stars give 100 points. They are optional.</div><div><b>DISTRACTIONS:</b> Bed costs 15 seconds, phone 10 seconds, controller 1 life. Each active item penalizes once per level.</div><div><b>POWER-UPS:</b> Cyan clock adds 20 seconds; green shield blocks the next life loss; pink heart restores a life (or adds 100 points if full). Touch a gold flag to save a checkpoint.</div><div><b>AVOID:</b> The snooze monster costs a life. Each level gives 3 lives.</div><div><b>DEBUG:</b> Reach the glowing computer, correct the C++ error, then check your code. The timer pauses while debugging.</div></div><button class="primary" id="manualPlay">START GAME</button><button class="secondary" id="manualBack">BACK</button>');button('manualPlay',start);button('manualBack',()=>{$('dialog').classList.add('hidden')});});
button('leader',()=>{panel('<span class="eyebrow">LOCAL ARCADE RECORD</span><h2>HIGH SCORE</h2><div class="stats">★ '+pad(best)+'</div><p>Your best score is saved on this browser.</p><button class="primary" id="recordBack">BACK</button>');button('recordBack',()=>{$('dialog').classList.add('hidden')});});
button('closeTerminal',closeTerminal);button('hint',()=>showOutput(puzzles[level].hint));button('resetCode',()=>{$('code').value=puzzles[level].code;updateLines();showOutput('Original code restored.');});
$('code').addEventListener('input',updateLines);$('code').addEventListener('scroll',()=>$('lineNumbers').scrollTop=$('code').scrollTop);
$('code').addEventListener('keydown',e=>{if(e.key==='Tab'){e.preventDefault();const ed=e.target,s=ed.selectionStart;ed.setRangeText('    ',s,ed.selectionEnd,'end');updateLines();}if((e.ctrlKey||e.metaKey)&&e.key==='Enter'){e.preventDefault();$('checkCode').click();}});
button('checkCode',async()=>{if(busy||mode!=='coding')return;busy=true;$('checkCode').disabled=true;const code=$('code').value,idx=level;let result;try{if(server){const r=await fetch('./api/check',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({level:idx,code})});if(!r.ok)throw Error('Validation failed');result=await r.json();}else result=checkPuzzle(idx,code);}catch{result=checkPuzzle(idx,code)}finally{busy=false;$('checkCode').disabled=false;}
 if(mode!=='coding'||level!==idx)return;if(result.ok){showOutput('PASS · '+result.output+'\n'+result.message,'ok');$('checkCode').disabled=true;busy=true;setTimeout(()=>{busy=false;success(result)},850);}else{showOutput('ERROR · '+result.message,'bad');tone(165,.16);}
});
const keyMap={ArrowLeft:'left',a:'left',A:'left',ArrowRight:'right',d:'right',D:'right',ArrowUp:'jump',w:'jump',W:'jump',' ':'jump',e:'interact',E:'interact',Enter:'interact'};
function press(key){if(key==='jump'&&!keys.has(key)&&mode==='playing'){player.jumpBuffer=7;}if(key==='interact')interact();keys.add(key);}
window.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();if(mode==='coding')closeTerminal();else if(mode==='menu')$('dialog').classList.add('hidden');else pause();return;}if(mode!=='playing')return;if(keyMap[e.key]){e.preventDefault();if(!e.repeat)press(keyMap[e.key]);}});window.addEventListener('keyup',e=>{if(keyMap[e.key])keys.delete(keyMap[e.key]);});window.addEventListener('blur',()=>{keys.clear();if(mode==='playing')pause()});
for(const name of ['left','right','jump','interact']){let el=$(name);el.addEventListener('pointerdown',e=>{e.preventDefault();el.setPointerCapture(e.pointerId);if(mode==='playing'){el.classList.add('pressed');press(name)}});const up=()=>{keys.delete(name);el.classList.remove('pressed')};el.addEventListener('pointerup',up);el.addEventListener('pointercancel',up);el.addEventListener('lostpointercapture',up);el.addEventListener('keydown',e=>{if(e.key==='Enter'&&mode==='playing'){e.preventDefault();press(name)}});el.addEventListener('keyup',up)}
function burst(x,y,count,color){for(let i=0;i<count;i++)particles.push({x,y,vx:(Math.random()-.5)*2,vy:-Math.random()*2,life:18+Math.random()*12,color})}
function step(){
 if(mode!=='playing')return;
 frame++;player.prevX=player.x;player.prevY=player.y;for(const e of enemies)e.prevX=e.x;timer-=1/60;if(timer<=0){timer=0;hud();gameover('Time ran out before you reached the computer.');return;}
 if(objectiveTime>0){objectiveTime-=1/60;if(objectiveTime<=0)$('objective').classList.add('hidden')}
 if(invulnerable>0)invulnerable-=1/60;if(noticeTime>0){noticeTime-=1/60;if(noticeTime<=0)$('notice').classList.add('hidden');}
 const move=(keys.has('right')?1:0)-(keys.has('left')?1:0);
 const targetV=move*2.65,accel=player.on?.62:.44;
 if(move){player.vx+=Math.max(-accel,Math.min(accel,targetV-player.vx));player.face=move;}
 else {player.vx*=player.on?.70:.88;if(Math.abs(player.vx)<.045)player.vx=0;}
 player.walk+=Math.abs(player.vx)*.09;
 if(player.on)player.coyote=6;else player.coyote=Math.max(0,player.coyote-1);
 if(player.jumpBuffer>0 && player.coyote>0){player.vy=-6.05;player.on=false;player.coyote=0;player.jumpBuffer=0;tone(350,.08);burst(player.x,player.y,4,'#e8b2ff');}
 else if(player.jumpBuffer>0&&!player.on&&player.airJumps>0){player.airJumps--;player.jumpBuffer=0;player.vy=-5.65;tone(520,.10);burst(player.x,player.y-10,9,'#9eefff');}
 else player.jumpBuffer=Math.max(0,player.jumpBuffer-1);
 player.x=Math.max(12,Math.min(W-12,player.x+player.vx));
 const oldY=player.y;player.vy=Math.min(8,player.vy+.24);player.y+=player.vy;player.on=false;
 if(player.vy>=0){let floor=null;for(const [x,y,w] of active().platforms){if(oldY<=y+.5&&player.y>=y&&player.x+8>x&&player.x-8<x+w&&(floor===null||y<floor))floor=y;}if(floor!==null){player.y=floor;player.vy=0;player.on=true;player.airJumps=1;}}
 if(player.y>H+20){hit();return}
 for(const e of enemies){e.x+=e.s*e.dir;if(e.x<e.l){e.x=e.l;e.dir=1}if(e.x>e.r){e.x=e.r;e.dir=-1}if(Math.abs(e.x-player.x)<19&&Math.abs((e.y-11)-(player.y-15))<20){hit();if(mode!=='playing')return;break;}}
 const [cx,cy]=active().checkpoint;
 if(!checkpoint&&Math.abs(player.x-cx)<26&&Math.abs(player.y-cy)<8&&player.on){checkpoint=true;notice('CHECKPOINT SAVED','good');tone(580,.13);burst(cx,cy-15,10,'#ffe19d');}
 for(const p of powerups){
   if(p.used||Math.abs(p.x-player.x)>20||Math.abs(p.y-15-(player.y-15))>23)continue;
   p.used=true;const info=powerInfo[p.kind];let message='';
   if(p.kind==='time'){timer+=20;message='+20 SECONDS';}
   else if(p.kind==='shield'){shield=true;message='SHIELD ACTIVATED';}
   else if(lives<3){lives++;message='+1 LIFE';}
   else {score+=100;message='FULL HEALTH · +100 POINTS';}
   notice(message,'good');tone(840,.15);burst(p.x,p.y-15,12,info.color);hud();
 }
 for(const h of hazards){
   if(h.used||Math.abs(h.x-player.x)>h.w*.5+8||player.y<h.y-h.h*.85||player.y-30>h.y)continue;
   if(h.key==='hazardController'&&invulnerable>0)continue;
   h.used=true;burst(h.x,h.y-h.h/2,13,'#ff7dba');notice(h.label+'! '+h.penalty);
   if(h.time){timer=Math.max(0,timer-h.time);tone(175,.25);hud();if(timer<=0){gameover('A distraction used up your remaining time.');return;}}
   else {hit('The controller cost your last life!');if(mode!=='playing')return;}
 }
 for(const s of stars){if(!s.got&&Math.abs(s.x-player.x)<18&&Math.abs(s.y-(player.y-16))<19){s.got=true;score+=100;burst(s.x,s.y,13,'#ffe389');tone(780,.13)}}
 const target=active().platforms.at(-1),tx=target[0]+target[2]-33;
 goalNear=Math.abs(player.x-tx)<31&&Math.abs(player.y-target[1])<13;
 if(!goalNear)blockedTerminal=false;
 if(goalNear&&player.on&&!blockedTerminal){openTerminal();}
 for(const p of particles){p.x+=p.vx;p.y+=p.vy;p.vy+=.08;p.life--}particles=particles.filter(p=>p.life>0);
 if(frame%8===0)hud();
}
function rect(x,y,w,h,c){ctx.fillStyle=c;ctx.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h))}
function img(name,x,y,w,h,flip=false){let im=images[name];if(!im?.complete||!im.naturalWidth)return;ctx.save();if(flip){ctx.translate(Math.round((x+w)*2)/2,Math.round(y*2)/2);ctx.scale(-1,1);ctx.drawImage(im,0,0,w,h)}else ctx.drawImage(im,Math.round(x*2)/2,Math.round(y*2)/2,Math.round(w),Math.round(h));ctx.restore()}
function pixelText(t,x,y,size,color,align='left'){ctx.fillStyle=color;ctx.font='bold '+size+'px monospace';ctx.textAlign=align;ctx.fillText(t,Math.round(x),Math.round(y));}
function glow(x,y,r,color){let g=ctx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,color);g.addColorStop(1,'transparent');ctx.fillStyle=g;ctx.fillRect(x-r,y-r,r*2,r*2)}
function star(x,y,scale=1,c='#ffdb72'){const p=[[0,-6],[2,-2],[6,-2],[3,1],[4,5],[0,3],[-4,5],[-3,1],[-6,-2],[-2,-2]];ctx.save();ctx.translate(Math.round(x),Math.round(y));ctx.scale(scale,scale);ctx.beginPath();for(let i=0;i<p.length;i++){const [a,b]=p[i];i?ctx.lineTo(a,b):ctx.moveTo(a,b)}ctx.closePath();ctx.fillStyle=c;ctx.fill();ctx.strokeStyle='#7b4229';ctx.lineWidth=1;ctx.stroke();rect(-1,-4,2,3,'#fff4b3');ctx.restore();}
function drawWindow(x,y,w,h){
 rect(x-4,y-4,w+8,h+8,'#1a0b36');rect(x-2,y-2,w+4,h+4,'#8250b8');rect(x,y,w,h,'#1c1451');
 const g=ctx.createLinearGradient(0,y,0,y+h);g.addColorStop(0,'#170c43');g.addColorStop(1,'#433070');ctx.fillStyle=g;ctx.fillRect(x,y,w,h);
 for(let i=0;i<17;i++){const sx=x+(i*29+11)%(w-5)+2,sy=y+(i*13+3)%(h-20)+3;rect(sx,sy,i%4===0?2:1,1,i%3?'#ae92e9':'#f7d1ff')}
 ctx.fillStyle='#ffdcff';ctx.beginPath();ctx.arc(x+w*.72,y+17,10,0,Math.PI*2);ctx.fill();ctx.fillStyle='#20134e';ctx.beginPath();ctx.arc(x+w*.72+5,y+12,9,0,Math.PI*2);ctx.fill();
 for(let i=0;i<9;i++){let xx=x+i*(w/9),hh=7+(i*9)%17;rect(xx,y+h-hh,w/9-1,hh,'#261748');for(let a=0;a<2;a++)if((i+a)%3!==0)rect(xx+3+a*3,y+h-hh+4,2,2,'#a175c4');}
 rect(x+w/2-2,y,4,h,'#7542ab');rect(x+w/2-2,y,1,h,'#c07beb');rect(x-5,y+h,w+10,4,'#a86ad9');
 // layered curtains
 for(let k=0;k<4;k++){rect(x-5+k*4,y-3,4,h+7-k*4,['#6c32a7','#a45ad8','#7b3ab8','#b264dd'][k]);rect(x+w+1-k*4,y-3,4,h+7-k*4,['#6c32a7','#a45ad8','#7b3ab8','#b264dd'][k]);}
 rect(x-7,y-7,w+14,4,'#a064d7');rect(x-9,y-8,5,6,'#c487ef');rect(x+w+4,y-8,5,6,'#c487ef');
}
function bookShelf(x,y,w){rect(x-3,y+w*.03+19,w+5,4,'#9a4bb5');rect(x-3,y+24,w+5,2,'#211136');for(let j=0;j<6;j++){const c=['#ae5bd3','#512da0','#7743b0','#6c3b95','#bc72cb','#482b8a'][j],bh=12+(j*5)%9;rect(x+j*6,y+19-bh,5,bh,c);rect(x+j*6+1,y+21-bh,1,bh-3,'#bb85dc55');}}
function poster(x,y){rect(x,y,34,43,'#10082d');rect(x+1,y+1,32,41,'#9f59d3');rect(x+3,y+3,28,37,'#271047');ctx.fillStyle='#8848cc';ctx.beginPath();ctx.arc(x+18,y+21,9,0,Math.PI*2);ctx.fill();ctx.save();ctx.translate(x+18,y+21);ctx.rotate(-.52);ctx.strokeStyle='#d282fb';ctx.beginPath();ctx.ellipse(0,0,16,5,0,0,Math.PI*2);ctx.stroke();ctx.restore();rect(x+7,y+7,2,2,'#e0a8fa');rect(x+25,y+34,2,2,'#e0a8fa')}
function platform(x,y,w){const colors=[['#ad62ef','#d291ff'],['#a88cf8','#e0c9ff'],['#8b6def','#c0a7ff'],['#d76cc9','#f9b8e9'],['#a85df9','#e1afff']][level];rect(x,y+2,w,10,'#170e35');rect(x,y,w,8,'#4d247c');rect(x,y,w,3,colors[0]);rect(x,y+3,w,1,colors[1]);for(let i=0;i<w;i+=12){rect(x+i,y+5,Math.min(10,w-i),2,'#7035a7');rect(x+i,y+7,Math.min(10,w-i),1,'#32145d');}}
function background(){
 const g=ctx.createLinearGradient(0,0,0,H);g.addColorStop(0,'#301359');g.addColorStop(.72,'#21103d');g.addColorStop(1,'#140a2a');ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
 for(let y=15;y<GROUND;y+=13){rect(0,y,480,1,'#120b2c35');for(let x=(y%26?0:22);x<W;x+=43)rect(x,y,1,13,'#14092d45');}
 glow(120,70,145,'#7136b326');glow(402,82,110,'#8d42e82b');
 drawWindow(84,35,125,82);bookShelf(13,23,45);bookShelf(438,27,37);poster(327,30);
 for(const [x,y] of [[291,39],[299,59],[25,72]]){rect(x,y,13,11,'#a850ae');rect(x+2,y+3,8,1,'#6c287d');rect(x+2,y+6,5,1,'#6c287d');}
 // floor furniture silhouettes and supplied pixel-art assets
 
 rect(64,224,21,23,'#452567');rect(65,222,19,4,'#a461c9');rect(70,216,9,6,'#b66ce7');glow(75,210,38,'#ffadcf24');rect(70,209,10,8,'#ffc2cb');rect(73,205,5,4,'#ffc9df');rect(74,217,2,5,'#deb8c5');
 rect(172,232,31,16,'#4b297f');rect(175,228,25,4,'#9552c6');rect(175,233,24,2,'#7b4bb0');rect(205,237,23,10,'#61399c');
 rect(402,218,20,29,'#4b277b');for(let i=0;i<5;i++){rect(403+i*4,213+(i*4)%9,3,34-(i*4)%9,['#9753c6','#6e36b2','#8258cc'][i%3])}
 // Baseboard and floor texture
 rect(0,GROUND-3,W,3,'#9251cc');rect(0,GROUND,W,H-GROUND,'#42236d');img('floor',0,GROUND,W,23);ctx.globalAlpha=.5;rect(0,GROUND,W,H-GROUND,'#30144e');ctx.globalAlpha=1;
 for(let i=0;i<5;i++)rect(0,GROUND+4+i*5,W,1,'#1a0c3c88');
 const vignette=ctx.createRadialGradient(240,125,80,240,125,265);vignette.addColorStop(0,'transparent');vignette.addColorStop(1,'#0a031a80');ctx.fillStyle=vignette;ctx.fillRect(0,0,W,H);
}
function drawDesk(x,y){
 glow(x,y-28,65,'#c360f338');img('desk',x-33,y-42,66,43);rect(x-30,y-16,60,3,'#8e5ac7');rect(x-26,y-13,5,13,'#422566');rect(x+22,y-13,5,13,'#422566');
 rect(x-18,y-48,35,25,'#1a092f');rect(x-17,y-47,33,23,'#c180fa');rect(x-14,y-44,27,17,'#37206a');rect(x-12,y-42,23,1,'#9862d1');pixelText('</>',x,y-31,10,'#ffd4ff','center');rect(x-2,y-24,4,6,'#ba81ef');rect(x-11,y-18,22,2,'#b76ae1');
 if(mode==='playing'||mode==='menu'){let sy=y-57+Math.sin(frame/10)*2;rect(x-21,sy-9,42,10,'#250e48');pixelText('DEBUG',x,sy-2,7,'#ffdd93','center');ctx.fillStyle='#ffdf8b';ctx.beginPath();ctx.moveTo(x-3,sy+1);ctx.lineTo(x+3,sy+1);ctx.lineTo(x,sy+5);ctx.fill();}
}
function drawCheckpoint(){
 const [x,y]=active().checkpoint;rect(x,y-31,2,31,checkpoint?'#9cf4cf':'#f2d18a');rect(x+2,y-31,13,9,checkpoint?'#6de1b5':'#ffcb67');rect(x+2,y-29,10,1,'#fff4bc');rect(x-4,y-1,10,2,'#d4a9e9');
 if(checkpoint)pixelText('SAVED',x,y-35,6,'#b4ffe0','center');
}
function drawPower(p){
 if(p.used)return;const info=powerInfo[p.kind],y=p.y-17+Math.sin(frame/13+p.x)*2;
 glow(p.x,y,21,info.color+'55');
 ctx.save();ctx.translate(Math.round(p.x),Math.round(y));ctx.rotate(Math.PI/4);rect(-7,-7,14,14,'#291247');rect(-6,-6,12,12,info.color);rect(-4,-4,8,8,'#351c58');ctx.restore();
 pixelText(info.icon,p.x,y+3,9,info.color,'center');pixelText(info.label,p.x,y-12,6.5,info.color,'center');
}
function drawHazard(h){
 const y=h.y-h.h;
 ctx.save();if(h.used)ctx.globalAlpha=.28;
 else {glow(h.x,h.y-h.h*.48,Math.max(20,h.w), '#ff65a43e');rect(h.x-h.w/2-2,h.y-2,h.w+4,2,'#d95eab');}
 img(h.key,h.x-h.w/2,y,h.w,h.h);
 if(!h.used){const label=h.penalty;const tw=label.length*4.4;rect(h.x-tw/2-3,y-10,tw+6,9,'#39133e');pixelText(label,h.x,y-3,6.9,'#ffc2df','center');}
 ctx.restore();
}
function drawEnemy(e,alpha){let bob=Math.sin(frame/12+e.x)*1.5,x=e.prevX+(e.x-e.prevX)*alpha,y=e.y;glow(x,y-13,23,'#9d54db45');rect(x-15,y-2,30,2,'#13082b');img('monster',x-19,y-26+bob,38,26); // give the supplied monster sprite an expressive front face
 rect(x-8,y-16+bob,6,3,'#e9b4ff');rect(x+3,y-16+bob,6,3,'#e9b4ff');rect(x-7,y-13+bob,4,1,'#c27be8');rect(x+4,y-13+bob,4,1,'#c27be8');if(level<2)pixelText('z',x+19,y-25+bob,8,'#c78ff3');}
function draw(alpha){
 ctx.setTransform(2,0,0,2,0,0);ctx.imageSmoothingEnabled=false;
 // Cache the detailed static scenery. This avoids dozens of repeated gradients,
 // hundreds of tiny rects and full-size furniture draws on every frame.
 if(!sceneCache||sceneLevel!==level){
   background();for(const [x,y,w] of active().platforms)if(y!==GROUND)platform(x,y,w);
   sceneCache=document.createElement('canvas');sceneCache.width=canvas.width;sceneCache.height=canvas.height;
   sceneCache.getContext('2d').drawImage(canvas,0,0);sceneLevel=level;
 }else ctx.drawImage(sceneCache,0,0,W,H);
 let t=active().platforms.at(-1);drawDesk(t[0]+t[2]-33,t[1]);
 for(const s of stars)if(!s.got){const y=s.y+Math.sin(frame/15+s.x)*2;glow(s.x,y,17,'#ffcf6f3f');star(s.x,y,1.3);if((frame+Math.floor(s.x))%35<12)rect(s.x+9,y-8,2,2,'#fff1b6')}
 drawCheckpoint();for(const p of powerups)drawPower(p);
 for(const h of hazards)drawHazard(h);
 for(const e of enemies)drawEnemy(e,alpha);
 if(player.x!==undefined){
   const x=player.prevX+(player.x-player.prevX)*alpha,base=player.prevY+(player.y-player.prevY)*alpha;
   const bob=player.on&&Math.abs(player.vx)>.15?Math.abs(Math.sin(player.walk))*1.5:0;
   rect(x-12,base-1,24,2,'#140729');if(shield){glow(x,base-21,27,'#9bf3d660');ctx.strokeStyle='#8cf1cb';ctx.lineWidth=1;ctx.beginPath();ctx.ellipse(x,base-20,17,23,0,0,Math.PI*2);ctx.stroke();}
   // Subtle invulnerability pulse rather than hard flicker.
   if(mode==='playing'&&invulnerable>0)ctx.globalAlpha=.72+.28*Math.sin(frame/5)**2;
   img('student',x-14,base-bob-40,28,40,player.face<0);ctx.globalAlpha=1;
 }
 for(const p of particles){ctx.globalAlpha=Math.min(1,p.life/15);rect(p.x,p.y,2,2,p.color);ctx.globalAlpha=1}
 if(mode==='menu'){pixelText('★',45,125,13,'#d990f5');pixelText('★',410,156,12,'#dfb1ff');}
}
function loop(now){const elapsed=last?Math.min((now-last)/1000,.10):0;last=now;remaining+=elapsed;while(remaining>=1/60){if(mode==='playing')step();else if(mode==='menu')frame++;remaining-=1/60;}draw(mode==='playing'?Math.min(1,remaining*60):1);requestAnimationFrame(loop)}
home();requestAnimationFrame(loop);
