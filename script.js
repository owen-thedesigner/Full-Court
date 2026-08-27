const DATA_URL='https://raw.githubusercontent.com/wkoverfield/nba2kapi/main/nba2k-all-players.json';
const ALL_TIME_TEAMS=['Atlanta Hawks','Boston Celtics','Brooklyn Nets','Charlotte Hornets','Chicago Bulls','Cleveland Cavaliers','Dallas Mavericks','Denver Nuggets','Detroit Pistons','Golden State Warriors','Houston Rockets','Indiana Pacers','Los Angeles Clippers','Los Angeles Lakers','Memphis Grizzlies','Miami Heat','Milwaukee Bucks','Minnesota Timberwolves','New Orleans Pelicans','New York Knicks','Oklahoma City Thunder','Orlando Magic','Philadelphia 76ers','Phoenix Suns','Portland Trail Blazers','Sacramento Kings','San Antonio Spurs','Toronto Raptors','Utah Jazz','Washington Wizards'];
const POSITIONS=['PG','SG','SF','PF','C'];
let allTimePlayers=[],loaded=false,spinning=false,rotation=0,rerollsLeft=1,currentTeam='',currentChoices=[];
let roster={PG:null,SG:null,SF:null,PF:null,C:null};
const $=id=>document.getElementById(id);
const spinButton=$('spin-btn'),wheel=$('wheel'),wheelEra=$('wheel-era'),wheelTeam=$('wheel-team');

function normalize(raw){
  let p=raw.positions??raw.position??raw.pos??[];
  if(!Array.isArray(p))p=String(p).split(/[\/,|]/);
  p=p.map(x=>{x=String(x).toUpperCase().trim();if(x.includes('POINT'))return'PG';if(x.includes('SHOOT'))return'SG';if(x.includes('SMALL'))return'SF';if(x.includes('POWER'))return'PF';if(x.includes('CENTER'))return'C';return POSITIONS.includes(x)?x:null}).filter(Boolean);
  const rawTeam=String(raw.team??raw.teamName??raw.team_name??'').trim();
  const team=rawTeam.replace(/^All[- ]?Time\s*/i,'').trim();
  const type=String(raw.teamType??raw.team_type??raw.type??'').toLowerCase();
  const alltime=type.includes('allt')||/^all[- ]?time/i.test(rawTeam);
  return {name:String(raw.name??raw.playerName??raw.player_name??'').trim(),team,overall:Number(raw.overall??raw.rating??raw.ovr??0),positions:p,alltime};
}

async function loadData(){
  try{
    spinButton.disabled=true;wheelEra.textContent='LOADING';
    const r=await fetch(DATA_URL);if(!r.ok)throw Error('load failed');
    const d=await r.json();const a=Array.isArray(d)?d:(d.data||d.players||[]);
    // Only players explicitly identified as All-Time. Current-team players are excluded.
    allTimePlayers=a.map(normalize).filter(p=>p.name&&p.overall>0&&p.positions.length&&p.alltime&&ALL_TIME_TEAMS.includes(p.team));
    if(!allTimePlayers.length)throw Error('No all-time players found');
    loaded=true;wheelEra.textContent='ALL-TIME';wheelTeam.textContent='SPIN';spinButton.disabled=false;
  }catch(e){console.error(e);wheelEra.textContent='ERROR';wheelTeam.textContent='RELOAD';}
}
function size(){return Object.values(roster).filter(Boolean).length}
function drafted(p){return Object.values(roster).some(x=>x&&x.name===p.name)}
function open(p){return p.positions.filter(x=>!roster[x])}
function eligible(team){return allTimePlayers.filter(p=>p.team===team&&!drafted(p)&&open(p).length)}
function teams(){return ALL_TIME_TEAMS.filter(t=>eligible(t).length)}
function rand(a){return a[Math.floor(Math.random()*a.length)]}
function short(t){return t.replace('Los Angeles ','').replace('Golden State ','').replace('San Antonio ','').replace('New Orleans ','').replace('Oklahoma City ','').replace('Philadelphia ','').replace('Portland Trail ','').replace('Sacramento ','').replace('Minnesota ','').replace('Washington ','').toUpperCase()}

function updateRoster(){
  const list=$('roster-list');list.innerHTML='';
  POSITIONS.forEach(pos=>{const p=roster[pos],d=document.createElement('div');if(p){d.className='roster-player';d.innerHTML=`<span class="pos">${pos}</span><span class="name">${p.name}</span><span class="ovr">${p.overall}</span>`}else{d.className='empty-slot';d.innerHTML=`<span>${pos}</span><p>Need a ${pos==='C'?'Center':pos==='PG'?'Point Guard':pos==='SG'?'Shooting Guard':pos==='SF'?'Small Forward':'Power Forward'}</p>`}list.appendChild(d)});
  $('roster-count').textContent=`${size()} / 5`;
  const ps=Object.values(roster).filter(Boolean);$('rating').textContent=ps.length?Math.round(ps.reduce((s,p)=>s+p.overall,0)/ps.length):0;
}
function spinTeam(){
  if(!loaded||spinning)return;const ts=teams();if(!ts.length)return;
  spinning=true;spinButton.disabled=true;rotation+=1440+Math.floor(Math.random()*1800);wheel.style.transform=`rotate(${rotation}deg)`;wheelEra.textContent='SPINNING';wheelTeam.textContent='???';
  const preview=setInterval(()=>wheelTeam.textContent=short(rand(ts)),100);
  setTimeout(()=>{clearInterval(preview);currentTeam=rand(ts);currentChoices=eligible(currentTeam).sort((a,b)=>b.overall-a.overall).slice(0,6);wheelEra.textContent='ALL-TIME';wheelTeam.textContent=short(currentTeam);spinning=false;spinButton.disabled=false;showPlayers()},2600);
}
function showPlayers(){
  $('game-screen').classList.add('hidden');$('player-screen').classList.remove('hidden');$('result-heading').textContent=`ALL-TIME ${currentTeam}`;$('pick-number').textContent=size()+1;
  const b=$('reroll-btn');b.disabled=rerollsLeft<=0;b.textContent=rerollsLeft?`← REROLL (${rerollsLeft} LEFT)`:'NO REROLLS LEFT';
  const g=$('player-grid');g.innerHTML='';currentChoices.forEach(p=>{const c=document.createElement('div');c.className='player-card';c.innerHTML=`<div class="player-team">ALL-TIME ${currentTeam}</div><div class="player-main"><div class="player-position">${p.positions.join(' / ')}</div><div class="player-name">${p.name}</div></div><div class="player-bottom"><div class="player-label">ALL-TIME OVR</div><div class="player-ovr">${p.overall}<small> OVR</small></div></div>`;c.onclick=()=>draft(p);g.appendChild(c)});
}
function draft(p){
  if(drafted(p))return;const options=open(p);if(!options.length)return;
  const pos=options.includes(p.positions[0])?p.positions[0]:options[0];roster[pos]={...p,selectedPosition:pos,draftTeam:currentTeam};updateRoster();
  if(size()===5){$('player-screen').classList.add('hidden');$('finished-screen').classList.remove('hidden');prepare()}else{$('player-screen').classList.add('hidden');$('game-screen').classList.remove('hidden')}
}

function overall(){return Object.values(roster).reduce((s,p)=>s+p.overall,0)/5}
function fitScore(){
  const ps=Object.values(roster);let fit=82;
  // Balanced lineups with strong guards, wings and bigs get a chemistry bonus.
  const avg=overall();
  const spread=Math.max(...ps.map(p=>p.overall))-Math.min(...ps.map(p=>p.overall));
  fit+=Math.max(0,8-spread*.7);
  const teamsUsed=new Set(ps.map(p=>p.draftTeam)).size;
  fit+=Math.max(0,teamsUsed-2)*1.5;
  if(ps[0].overall>=avg)fit+=2;if(ps[4].overall>=avg)fit+=2;
  return Math.round(Math.max(70,Math.min(99,fit)));
}
function teamStats(){
  const ps=Object.values(roster);const o=overall();
  const offense=Math.round(Math.min(99,o+(ps.PG.overall+ps.SG.overall+ps.SF.overall)/150));
  const defense=Math.round(Math.min(99,o+(ps.PF.overall+ps.C.overall+ps.SF.overall)/180));
  return {overall:Math.round(o),offense,defense,chemistry:fitScore()};
}
function prepare(){
  const s=teamStats();
  $('challenge-subtitle').textContent='Every result is a real head-to-head matchup: you and the 1995–96 Bulls play each other 82 times, so every win for you is a loss for Chicago.';
  $('final-record').textContent='--–--';$('record-description').textContent='Click SIMULATE 82 GAMES to begin.';$('final-rating').textContent=s.overall;$('offense-rating').textContent=s.offense;$('defense-rating').textContent=s.defense;$('chemistry-rating').textContent=s.chemistry;
  const r=$('final-roster');r.innerHTML='';POSITIONS.forEach(pos=>{const p=roster[pos],d=document.createElement('div');d.className='final-player';d.innerHTML=`<small>${pos}</small><strong>${p.name}</strong><span>${p.overall}</span>`;r.appendChild(d)});$('season-results').innerHTML='';
}
function clamp(x,a,b){return Math.max(a,Math.min(b,x))}
function num(a,b){return Math.floor(Math.random()*(b-a+1))+a}
function game(){
  const you=teamStats();
  // Fixed strength for the 1995-96 Bulls; your drafted five changes the other side.
  const bulls={overall:98,offense:99,defense:99,chemistry:99};
  const youPower=you.overall*.40+you.offense*.22+you.defense*.25+you.chemistry*.13;
  const bullsPower=bulls.overall*.40+bulls.offense*.22+bulls.defense*.25+bulls.chemistry*.13;
  const base=0.5+(youPower-bullsPower)*0.035;
  const chance=clamp(base,0.03,0.97);
  const win=Math.random()<chance;
  const yourScore=Math.round(102+(you.offense-bulls.defense)*1.5+(Math.random()-.5)*18);
  const bullScore=Math.round(102+(bulls.offense-you.defense)*1.5+(Math.random()-.5)*18);
  let ys=clamp(yourScore,80,145),bs=clamp(bullScore,80,145);
  if(win&&ys<=bs)ys=bs+num(1,12);if(!win&&bs<=ys)bs=ys+num(1,12);
  return {win,you:ys,bulls:bs,chance};
}
function simulate(){
  const b=$('simulate-season-btn');b.disabled=true;b.textContent='SIMULATING...';const out=$('season-results');out.innerHTML='';let w=0,l=0,n=0;
  const timer=setInterval(()=>{
    n++;const x=game();if(x.win)w++;else l++;
    const d=document.createElement('div');d.className='game-result '+(x.win?'win':'loss');d.innerHTML=`<span>GAME ${n}/82</span><strong>${x.win?'W':'L'}</strong><span>${x.you} – ${x.bulls}</span><small>You: ${w}–${l} | Bulls: ${l}–${w}</small>`;out.prepend(d);
    if(n===82){clearInterval(timer);$('final-record').textContent=`${w}–${l}`;const bullsW=l,bullsL=w;
      $('record-description').textContent=w===82?'82–0. YOU SWEPT THE 1995–96 BULLS — THEY FINISHED 0–82. 🐐':w>72?`${w}–${l}. You beat the Bulls’ historic 72-win mark. In this head-to-head challenge, Chicago finished ${bullsW}–${bullsL}.`:w===72?`72–10. You matched the Bulls’ legendary win total. Chicago finished 10–72 against you.`:`You finished ${w}–${l}; because every game was against Chicago, the Bulls finished ${bullsW}–${bullsL}.`;
      b.textContent='82 GAMES COMPLETE';
    }
  },35);
}
$('spin-btn').onclick=spinTeam;$('simulate-season-btn').onclick=simulate;$('reroll-btn').onclick=()=>{if(!rerollsLeft)return;rerollsLeft--;currentTeam='';currentChoices=[];$('player-screen').classList.add('hidden');$('game-screen').classList.remove('hidden')};
$('restart-btn').onclick=()=>{roster={PG:null,SG:null,SF:null,PF:null,C:null};rerollsLeft=1;currentTeam='';currentChoices=[];$('finished-screen').classList.add('hidden');$('game-screen').classList.remove('hidden');wheel.style.transform='rotate(0deg)';wheelEra.textContent='ALL-TIME';wheelTeam.textContent='SPIN';$('simulate-season-btn').disabled=false;$('simulate-season-btn').textContent='SIMULATE 82 GAMES →';updateRoster()};
updateRoster();loadData();