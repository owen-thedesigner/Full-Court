const DATA_URL='https://raw.githubusercontent.com/wkoverfield/nba2kapi/main/nba2k-all-players.json';
const ALL_TIME_TEAMS=['Atlanta Hawks','Boston Celtics','Brooklyn Nets','Charlotte Hornets','Chicago Bulls','Cleveland Cavaliers','Dallas Mavericks','Denver Nuggets','Detroit Pistons','Golden State Warriors','Houston Rockets','Indiana Pacers','Los Angeles Clippers','Los Angeles Lakers','Memphis Grizzlies','Miami Heat','Milwaukee Bucks','Minnesota Timberwolves','New Orleans Pelicans','New York Knicks','Oklahoma City Thunder','Orlando Magic','Philadelphia 76ers','Phoenix Suns','Portland Trail Blazers','Sacramento Kings','San Antonio Spurs','Toronto Raptors','Utah Jazz','Washington Wizards'];
const POSITIONS=['PG','SG','SF','PF','C'];
let allTimePlayers=[],loaded=false,spinning=false,rotation=0,rerollsLeft=1,currentTeam='',currentChoices=[],seasonRunning=false;
let roster={PG:null,SG:null,SF:null,PF:null,C:null};
const $=id=>document.getElementById(id);

function normalize(raw){
 let p=raw.positions??raw.position??raw.pos??[];
 if(!Array.isArray(p))p=String(p).split(/[\/,|]/);
 p=p.map(x=>{x=String(x).toUpperCase().trim();if(x.includes('POINT'))return'PG';if(x.includes('SHOOT'))return'SG';if(x.includes('SMALL'))return'SF';if(x.includes('POWER'))return'PF';if(x.includes('CENTER'))return'C';return POSITIONS.includes(x)?x:null}).filter(Boolean);
 const rawTeam=String(raw.team??raw.teamName??raw.team_name??'').trim();
 const team=rawTeam.replace(/^All[- ]?Time\s*/i,'').trim();
 const type=String(raw.teamType??raw.team_type??raw.type??'').toLowerCase();
 const alltime=type.includes('allt')||/^all[- ]?time/i.test(rawTeam);
 return{name:String(raw.name??raw.playerName??raw.player_name??'').trim(),team,overall:Number(raw.overall??raw.rating??raw.ovr??0),positions:p,alltime};
}

async function loadData(){
 $('spin-btn').disabled=true;$('wheel-era').textContent='LOADING';$('wheel-team').textContent='PLEASE WAIT';
 try{
  const r=await fetch(DATA_URL,{cache:'no-store'});if(!r.ok)throw Error('Player data failed');
  const d=await r.json();const a=Array.isArray(d)?d:(d.data||d.players||[]);
  // IMPORTANT: only use explicit NBA 2K All-Time versions. Never mix in current or classic versions.
  const seen=new Set();
  allTimePlayers=a.map(normalize).filter(p=>p.name&&p.overall>0&&p.positions.length&&p.alltime&&ALL_TIME_TEAMS.includes(p.team)).filter(p=>{
   const key=p.team+'|'+p.name;
   if(seen.has(key))return false;seen.add(key);return true;
  });
  if(!allTimePlayers.length)throw Error('No All-Time players found');
  loaded=true;$('wheel-era').textContent='ALL-TIME 2K';$('wheel-team').textContent='SPIN';$('spin-btn').disabled=false;
 }catch(e){console.error(e);$('wheel-era').textContent='ERROR';$('wheel-team').textContent='RELOAD PAGE';}
}
function size(){return Object.values(roster).filter(Boolean).length}
function drafted(p){return Object.values(roster).some(x=>x&&x.name===p.name)}
function open(p){return p.positions.filter(x=>!roster[x])}
function eligible(team){return allTimePlayers.filter(p=>p.team===team&&!drafted(p)&&open(p).length)}
function teams(){return ALL_TIME_TEAMS.filter(t=>eligible(t).length)}
function rand(a){return a[Math.floor(Math.random()*a.length)]}
function short(t){return t.replace('Los Angeles ','').replace('Golden State ','').replace('San Antonio ','').replace('New Orleans ','').replace('Oklahoma City ','').replace('Philadelphia ','').replace('Portland Trail ','').replace('Sacramento ','').replace('Minnesota ','').replace('Washington ','').toUpperCase()}
function getTeamOverall(){const ps=Object.values(roster).filter(Boolean);return ps.length?ps.reduce((s,p)=>s+p.overall,0)/ps.length:0}
function chemistry(){const ps=Object.values(roster).filter(Boolean);if(!ps.length)return 0;let c=82;if(new Set(ps.map(p=>p.selectedPosition)).size===5)c+=8;c+=Math.round((getTeamOverall()-90)*.5);return Math.max(70,Math.min(99,c))}
function teamStats(){const ps=Object.values(roster);if(ps.some(p=>!p))return{overall:0,offense:0,defense:0,chemistry:0};const o=getTeamOverall();return{overall:Math.round(o),offense:Math.min(99,Math.round(o+(ps[0].overall+ps[1].overall+ps[2].overall)/150)),defense:Math.min(99,Math.round(o+(ps[2].overall+ps[3].overall+ps[4].overall)/180)),chemistry:chemistry()}}
function updateRoster(){const list=$('roster-list');if(!list)return;list.innerHTML='';POSITIONS.forEach(pos=>{const p=roster[pos],d=document.createElement('div');if(p){d.className='roster-player';d.innerHTML=`<span class="pos">${pos}</span><span class="name">${p.name}</span><span class="ovr">${p.overall}</span>`}else{d.className='empty-slot';const label=pos==='C'?'Center':pos==='PG'?'Point Guard':pos==='SG'?'Shooting Guard':pos==='SF'?'Small Forward':'Power Forward';d.innerHTML=`<span>${pos}</span><p>Need a ${label}</p>`}list.appendChild(d)});$('roster-count').textContent=`${size()} / 5`;$('rating').textContent=Math.round(getTeamOverall())}
function spinTeam(){if(!loaded||spinning)return;const ts=teams();if(!ts.length)return;spinning=true;$('spin-btn').disabled=true;rotation+=1440+Math.floor(Math.random()*1800);$('wheel').style.transform=`rotate(${rotation}deg)`;$('wheel-era').textContent='SPINNING';$('wheel-team').textContent='???';const preview=setInterval(()=>{$('wheel-team').textContent=short(rand(ts))},100);setTimeout(()=>{clearInterval(preview);currentTeam=rand(ts);currentChoices=eligible(currentTeam).sort((a,b)=>b.overall-a.overall).slice(0,6);$('wheel-era').textContent='ALL-TIME 2K';$('wheel-team').textContent=short(currentTeam);spinning=false;$('spin-btn').disabled=false;showPlayers()},2600)}
function showPlayers(){$('game-screen').classList.add('hidden');$('player-screen').classList.remove('hidden');$('result-heading').textContent=`ALL-TIME ${currentTeam}`;$('pick-number').textContent=size()+1;const b=$('reroll-btn');b.disabled=rerollsLeft<=0;b.textContent=rerollsLeft?`← REROLL (${rerollsLeft} LEFT)`:'NO REROLLS LEFT';const g=$('player-grid');g.innerHTML='';currentChoices.forEach(p=>{const c=document.createElement('div');c.className='player-card';c.innerHTML=`<div class="player-team">ALL-TIME NBA 2K</div><div class="player-main"><div class="player-position">${p.positions.join(' / ')}</div><div class="player-name">${p.name}</div></div><div class="player-bottom"><div class="player-label">NBA 2K26 OVR</div><div class="player-ovr">${p.overall}<small> OVR</small></div></div>`;c.onclick=()=>draft(p);g.appendChild(c)})}
function draft(p){if(drafted(p))return;const options=open(p);if(!options.length)return;const pos=options[0];roster[pos]={...p,selectedPosition:pos,draftTeam:currentTeam};updateRoster();if(size()===5){$('player-screen').classList.add('hidden');$('finished-screen').classList.remove('hidden');prepare()}else{$('player-screen').classList.add('hidden');$('game-screen').classList.remove('hidden')}}
function prepare(){const s=teamStats();$('challenge-subtitle').textContent='Your All-Time NBA 2K starting five will play the 1995–96 Chicago Bulls 82 times. Player OVR ratings drive the matchup — no made-up season grades.';$('final-record').textContent='--–--';$('record-description').textContent='Click SIMULATE 82 GAMES to begin.';$('final-rating').textContent=s.overall;$('offense-rating').textContent=s.offense;$('defense-rating').textContent=s.defense;$('chemistry-rating').textContent=s.chemistry;const r=$('final-roster');r.innerHTML='';POSITIONS.forEach(pos=>{const p=roster[pos],d=document.createElement('div');d.className='final-player';d.innerHTML=`<small>${pos}</small><strong>${p.name}</strong><span>${p.overall}</span>`;r.appendChild(d)});$('season-results').innerHTML='';$('simulate-season-btn').disabled=false;$('simulate-season-btn').textContent='SIMULATE 82 GAMES →'}
function clamp(x,a,b){return Math.max(a,Math.min(b,x))}
function seededRandom(seed){let x=seed>>>0;return()=>{x=(x*1664525+1013904223)>>>0;return x/4294967296}}
function rosterSeed(){return Object.values(roster).map(p=>p.name+p.overall).join('|').split('').reduce((h,c)=>(h*31+c.charCodeAt(0))>>>0,2166136261)}
function simulateGame(gameNo,rng){
 const team=teamStats();
 // The opponent is fixed: the real 1995–96 Bulls challenge. Their game strength is fixed too.
 const bulls={overall:84,offense:84,defense:84,chemistry:99};
 const teamPower=team.overall*.62+team.offense*.14+team.defense*.14+team.chemistry*.10;
 const bullsPower=bulls.overall*.62+bulls.offense*.14+bulls.defense*.14+bulls.chemistry*.10;
 // Ratings create the advantage; the seeded game variance only represents normal game-to-game randomness.
 const chance=clamp(.50+(teamPower-bullsPower)*.028,.08,.92);
 const win=rng()<chance;
 let yourScore=Math.round(108+(team.offense-bulls.defense)*.55+(rng()-.5)*20);
 let bullsScore=Math.round(105+(bulls.offense-team.defense)*.55+(rng()-.5)*20);
 if(win&&yourScore<=bullsScore)yourScore=bullsScore+1+Math.floor(rng()*10);
 if(!win&&bullsScore<=yourScore)bullsScore=yourScore+1+Math.floor(rng()*10);
 return{win,yourScore:clamp(yourScore,80,145),bullsScore:clamp(bullsScore,80,145)};
}
function addGameResult(n,r,w,l){const box=$('season-results');const d=document.createElement('div');d.className=`game-result ${r.win?'win':'loss'}`;d.innerHTML=`<span>GAME ${n}/82</span><strong>${r.win?'W':'L'}</strong><span>${r.yourScore} – ${r.bullsScore}</span><small>You: ${w}–${l} | Bulls: ${l}–${w}</small>`;box.prepend(d)}
function finishSeason(w,l,b){$('final-record').textContent=`${w}–${l}`;if(w===82)$('record-description').textContent='82–0. YOU SWEPT THE 1995–96 BULLS. 🐐 Chicago finished 0–82 against your team.';else if(w>72)$('record-description').textContent=`${w}–${l}. You beat the Bulls’ historic 72-win mark. Chicago finished ${l}–${w}.`;else if(w===72)$('record-description').textContent='72–10. You matched the Bulls’ legendary win total. Chicago finished 10–72.';else $('record-description').textContent=`You finished ${w}–${l}. Chicago finished ${l}–${w}.`;seasonRunning=false;b.disabled=false;b.textContent='SIMULATE AGAIN →'}
function simulateSeason(){if(seasonRunning||size()!==5)return;seasonRunning=true;const b=$('simulate-season-btn'),out=$('season-results');b.disabled=true;b.textContent='SIMULATING...';out.innerHTML='';let w=0,l=0,n=0;const rng=seededRandom(rosterSeed());const timer=setInterval(()=>{n++;const r=simulateGame(n,rng);r.win?w++:l++;addGameResult(n,r,w,l);$('record-description').textContent=`Through Game ${n}: ${w}–${l}`;if(n===82){clearInterval(timer);finishSeason(w,l,b)}},35)}
function reroll(){if(rerollsLeft<=0||spinning)return;rerollsLeft--;currentTeam='';currentChoices=[];$('player-screen').classList.add('hidden');$('game-screen').classList.remove('hidden')}
function restart(){roster={PG:null,SG:null,SF:null,PF:null,C:null};rerollsLeft=1;currentTeam='';currentChoices=[];seasonRunning=false;$('finished-screen').classList.add('hidden');$('player-screen').classList.add('hidden');$('game-screen').classList.remove('hidden');$('wheel').style.transform='rotate(0deg)';$('wheel-era').textContent='ALL-TIME 2K';$('wheel-team').textContent='SPIN';updateRoster()}
$('spin-btn').onclick=spinTeam;$('simulate-season-btn').onclick=simulateSeason;$('reroll-btn').onclick=reroll;$('restart-btn').onclick=restart;updateRoster();loadData();