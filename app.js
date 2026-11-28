(() => {
'use strict';
const W=9,H=8,DIRS=[[0,1],[0,-1],[-1,0],[1,0],[-1,1],[1,1],[-1,-1],[1,-1]];
const canvas=document.getElementById('board'),ctx=canvas.getContext('2d');
let state,history=[],mode='move',orient='h',busy=false,recommendation=null,boardFlipped=false,aiPaused=false;
const key=(x,y)=>`${x},${y}`;
function fresh(){return {p:[[4,0],[4,7]],walls:[8,8],h:new Set(),v:new Set(),turn:0,depth:0}}
function edgeBlocked(s,x,y,dx,dy){
 // Walls are two-edge barriers. Check both constituent edges, not just the
 // anchor square: this is the important second-half collision check.
 if(dx===0&&dy===1) return s.h.has(key(x,y)) || s.h.has(key(x-1,y));
 if(dx===0&&dy===-1) return s.h.has(key(x,y-1)) || s.h.has(key(x-1,y-1));
 if(dx===1&&dy===0) return s.v.has(key(x,y)) || s.v.has(key(x,y-1));
 if(dx===-1&&dy===0) return s.v.has(key(x-1,y)) || s.v.has(key(x-1,y-1));
 return true;
}
const inside=(x,y)=>x>=0&&x<W&&y>=0&&y<H;
function pawnLegal(s,dx,dy){const [x,y]=s.p[s.turn],opp=s.p[1-s.turn],tx=x+dx,ty=y+dy;if(!inside(tx,ty))return false;
 if(dx===0||dy===0){if(edgeBlocked(s,x,y,dx,dy))return false;if(tx!==opp[0]||ty!==opp[1])return true;const jx=tx+dx,jy=ty+dy;return inside(jx,jy)&&!edgeBlocked(s,tx,ty,dx,dy)}
 for(const [jd,sd] of [[ [dx,0],[0,dy] ],[[0,dy],[dx,0]]]){const [jx,jy]=jd,[sx,sy]=sd,mx=x+jx,my=y+jy;if(mx!==opp[0]||my!==opp[1]||edgeBlocked(s,x,y,jx,jy))continue;const px=mx+jx,py=my+jy;if(inside(px,py)&&!edgeBlocked(s,mx,my,jx,jy))continue;const lx=mx+sx,ly=my+sy;if(inside(lx,ly)&&!edgeBlocked(s,mx,my,sx,sy))return true}return false}
function dest(s,d){const [x,y]=s.p[s.turn],o=s.p[1-s.turn],[dx,dy]=d;if(x+dx===o[0]&&y+dy===o[1]&&(dx===0||dy===0))return [x+2*dx,y+2*dy];return [x+dx,y+dy]}
function pathExists(s,start,goal){const q=[start],seen=new Set([key(...start)]);for(let i=0;i<q.length;i++){const [x,y]=q[i];if(y===goal)return true;for(const [dx,dy] of [[0,1],[0,-1],[1,0],[-1,0]]){const nx=x+dx,ny=y+dy,k=key(nx,ny);if(inside(nx,ny)&&!edgeBlocked(s,x,y,dx,dy)&&!seen.has(k)){seen.add(k);q.push([nx,ny])}}}return false}
function wallOverlap(s,x,y,o){if(o==='h')return s.h.has(key(x,y))||s.h.has(key(x-1,y))||s.h.has(key(x+1,y))||s.v.has(key(x,y));return s.v.has(key(x,y))||s.v.has(key(x,y-1))||s.v.has(key(x,y+1))||s.h.has(key(x,y))}
function wallLegal(s,x,y,o){if(x<0||x>=W-1||y<0||y>=H-1||s.walls[s.turn]<=0||wallOverlap(s,x,y,o))return false;const set=o==='h'?s.h:s.v,k=key(x,y);set.add(k);const ok=pathExists(s,s.p[0],H-1)&&pathExists(s,s.p[1],0);set.delete(k);return ok}
function legalActions(s){if(winner(s)!==-1)return [];const a=[];DIRS.forEach(d=>{if(pawnLegal(s,...d))a.push({t:'p',d})});for(let y=0;y<H-1;y++)for(let x=0;x<W-1;x++)for(const o of ['h','v'])if(wallLegal(s,x,y,o))a.push({t:'w',x,y,o});return a}
function winner(s){if(s.p[0][1]===H-1)return 0;if(s.p[1][1]===0)return 1;return -1}
function apply(s,a){const n={p:s.p.map(p=>p.slice()),walls:s.walls.slice(),h:new Set(s.h),v:new Set(s.v),turn:1-s.turn,depth:s.depth+1};if(a.t==='p'){const [x,y]=dest(s,a.d);n.p[s.turn]=[x,y]}else{(a.o==='h'?n.h:n.v).add(key(a.x,a.y));n.walls[s.turn]--}return n}
function dist(s,player){const start=s.p[player],goal=player===0?H-1:0,q=[[...start,0]],seen=new Set([key(...start)]);for(let i=0;i<q.length;i++){const [x,y,d]=q[i];if(y===goal)return d;for(const [dx,dy] of [[0,1],[0,-1],[1,0],[-1,0]]){const nx=x+dx,ny=y+dy,k=key(nx,ny);if(inside(nx,ny)&&!edgeBlocked(s,x,y,dx,dy)&&!seen.has(k)){seen.add(k);q.push([nx,ny,d+1])}}}return 99}
function evaluate(s,me){const win=winner(s);if(win===me)return 1000;if(win===1-me)return -1000;const my=dist(s,me),opp=dist(s,1-me);return (opp-my)*1.6+(s.walls[me]-s.walls[1-me])*.12}
function actionText(a){
 if(!a)return 'No legal move';
 if(a.t==='p'){
  const [x,y]=dest(state,a.d);
  return `Move to row ${H-y}, column ${x+1}`;
 }
 // User-facing coordinates are counted from the top-left of the visible board.
 if(a.o==='h'){
  const upperRow=H-2-a.y, lowerRow=upperRow+1;
  return `Place a horizontal wall above squares (row ${lowerRow+1}, column ${a.x+1}) and (row ${lowerRow+1}, column ${a.x+2})`;
 }
 const topRow=H-a.y-2, bottomRow=topRow+1, rightCol=a.x+2;
 return `Place a vertical wall to the left of squares (row ${topRow+1}, column ${rightCol}) and (row ${bottomRow+1}, column ${rightCol})`;
}
function winChanceFromBlueScore(score){return 100/(1+Math.exp(-score/4.8))}
function engineUrl(){return 'https://blockade-neural-engine.onrender.com'}
function serialState(){return {p:state.p,walls:state.walls,h:[...state.h],v:[...state.v],turn:state.turn,depth:state.depth}}
function setEvalBar(blueChance,source='heuristic'){
 const p=Math.max(0,Math.min(100,blueChance));
 document.getElementById('evalBlue').style.height=p+'%';document.getElementById('evalRed').style.height=(100-p)+'%';
 document.getElementById('evalLabel').textContent=(p>=55?'Blue +'+(p-50).toFixed(0):p<=45?'Red +'+(50-p).toFixed(0):'Even position')+' · '+source;
}
async function callNeural(endpoint,timeoutMs=10000){const url=engineUrl();if(!url)throw new Error('No neural engine server address has been saved.');const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),timeoutMs);try{const response=await fetch(url+endpoint,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({state:serialState(),simulations:Number(document.getElementById('simulations').value)}),signal:controller.signal});if(!response.ok)throw new Error('Engine server returned HTTP '+response.status);return await response.json()}catch(err){if(err.name==='AbortError')throw new Error('Neural engine timed out after '+Math.round(timeoutMs/1000)+' seconds');throw err}finally{clearTimeout(timer)}}

function rankActions(){
 const actions=legalActions(state), base=winChanceFromBlueScore(evaluate(state,0));
 const ranked=actions.map(a=>{
  const next=apply(state,a), score=evaluate(next,0), rating=score/1.6, chance=winChanceFromBlueScore(score);
  return {action:a,score,rating,chance,delta:chance-base,description:actionText(a)};
 });
 ranked.sort((a,b)=>state.turn===0?b.score-a.score:a.score-b.score);
 return ranked;
}
async function showAnalysis(){
 const box=document.getElementById('candidates');box.innerHTML='';document.getElementById('analysis').textContent='Analyzing position…';
 if(engineUrl()){
  try{const data=await callNeural('/analyze');renderCandidates(data.moves||[],data.blue_value,data.engine||'Neural MCTS');renderPolicy(data.policy||[]);recommendation=data.moves?.[0]?.action||data.policy?.[0]?.action||null;draw();document.getElementById('analysis').innerHTML='<strong>Neural network + Monte Carlo Tree Search</strong><br>Candidate moves are ranked using both route impact and neural search results. Route advantage estimates how much an action improves your path relative to the opponent's.';return}
  catch(err){document.getElementById('engineStatus').textContent='Neural engine connection failed: '+err.message;}
 }
 const ranked=rankActions().slice(0,5),base=winChanceFromBlueScore(evaluate(state,0));recommendation=ranked[0]?.action||null;setEvalBar(base,'heuristic');
 document.getElementById('analysis').innerHTML='<strong>Built-in heuristic analysis</strong><br>Positive ratings favor Blue; negative ratings favor Red. Win estimates are illustrative heuristics, not calibrated probabilities. Connect the neural engine server to use the trained model + MCTS.';
 ranked.forEach((item,i)=>{const b=document.createElement('button');b.className='candidate';const sign=item.rating>0?'+':'';const deltaSign=item.delta>0?'+':'';b.innerHTML=`<div class="candidate-top"><span><span class="candidate-rank">${i+1}.</span> <b>${item.description}</b></span><span class="candidate-score">${sign}${item.rating.toFixed(2)}</span></div><div class="candidate-meta"><span>Blue win estimate ${item.chance.toFixed(1)}%</span><span>${deltaSign}${item.delta.toFixed(1)} percentage points</span></div><div class="candidate-track"><span style="width:${item.chance}%"></span></div>`;b.onclick=()=>play(item.action);box.appendChild(b)});
 if(!ranked.length)box.textContent='No legal moves available.';draw();
}
function renderCandidates(moves,blueValue,engineName,allowPlay=true){
 const box=document.getElementById('candidates');box.innerHTML='';const blueChance=Math.max(0,Math.min(100,(blueValue+1)*50));setEvalBar(blueChance,engineName);
 const rootSideValue=state.turn===0?blueValue:-blueValue,rootChance=(rootSideValue+1)*50;
 moves.slice(0,5).forEach((m,i)=>{const b=document.createElement('button');b.className='candidate';const chance=Math.max(0,Math.min(100,(m.q+1)*50));const sign=m.q>0?'+':'';const delta=chance-rootChance,deltaText=(delta>0?'+':'')+delta.toFixed(1)+' pp';const pathDelta=Number(m.path_delta||0),pathLabel=(pathDelta>0?'+':'')+pathDelta+' path';b.innerHTML=`<div class="candidate-top"><span><span class="candidate-rank">${i+1}.</span> <b>${m.description}</b></span><span class="candidate-score">${sign}${m.q.toFixed(2)}</span></div><div class="candidate-meta"><span>Route advantage ${pathLabel} · ${deltaText}</span><span>${m.visits} visits</span></div><div class="candidate-track"><span style="width:${chance}%"></span></div>`;b.disabled=!allowPlay;if(allowPlay)b.onclick=()=>{if(m.action)play(m.action)};box.appendChild(b)});
}

function renderPolicy(policy,allowPlay=true){
 const box=document.getElementById('policyCandidates');box.innerHTML='';
 policy.slice(0,20).forEach((m,i)=>{const b=document.createElement('button');b.className='candidate';const pct=(Math.max(0,m.prior)*100).toFixed(2);b.innerHTML=`<div class="candidate-top"><span><span class="candidate-rank">${i+1}.</span> <b>${m.description}</b></span><span class="candidate-score">${pct}%</span></div><div class="candidate-track"><span style="width:${Math.min(100,Math.max(0,m.prior*100))}%"></span></div>`;b.title='Neural policy prior before MCTS search';b.disabled=!allowPlay;if(allowPlay)b.onclick=()=>{if(m.action)play(m.action)};box.appendChild(b)});
 if(!policy.length)box.textContent='Policy details are unavailable.';
}
function snapshot(){history.push({p:state.p.map(p=>p.slice()),walls:state.walls.slice(),h:new Set(state.h),v:new Set(state.v),turn:state.turn,depth:state.depth})}
function aiControlsTurn(gameMode,turn){
 return gameMode==='aiai'||(gameMode==='ai'&&turn===1);
}
let aiRequestId=0;
function runAiTurn(){
 const gameMode=document.getElementById('gameMode').value;
 if(aiPaused||!aiControlsTurn(gameMode,state.turn)||busy||winner(state)!==-1)return;
 const requestId=++aiRequestId, requestedTurn=state.turn;
 busy=true;draw();
 setTimeout(async()=>{
  let result=null;
  try{
   if(engineUrl()){
    try{
     const data=await callNeural('/move');
     if(data.action){const legal=legalActions(state).some(a=>a.t===data.action.t&&(a.t==='p'?a.d.join(',')===(data.action.d||[]).join(','):a.x===data.action.x&&a.y===data.action.y&&a.o===data.action.o));if(!legal)throw new Error('Engine returned an illegal or malformed action');result={action:data.action,description:data.description,rating:data.q||0,chance:((data.q||0)+1)*50,analysis:data}}
     document.getElementById('engineStatus').textContent='Connected · neural MCTS active ('+(data.simulations||'')+' simulations).';
    }catch(err){
     document.getElementById('engineStatus').textContent='Neural engine unavailable: '+err.message+' · Using built-in heuristic for this move.';
    }
   }
   if(!result){
    const ranked=rankActions(),r=ranked[0];
    if(r)result={action:r.action,description:actionText(r.action),rating:r.rating,chance:r.chance};
   }
  }catch(err){
   document.getElementById('engineStatus').textContent='AI move failed: '+err.message;
  }
  // A mode change invalidates any request already in flight. Never let an
  // old AI response make a move after control has been returned to a human.
  if(requestId!==aiRequestId)return;
  const currentMode=document.getElementById('gameMode').value;
  if(state.turn!==requestedTurn||!aiControlsTurn(currentMode,state.turn)){
   busy=false;draw();return;
  }
  if(result){
   if(result.analysis){
    renderCandidates(result.analysis.moves||[],result.analysis.blue_value,result.analysis.engine||'Neural MCTS',false);renderPolicy(result.analysis.policy||[],false);
    document.getElementById('analysis').innerHTML='<strong>AI move selected using neural MCTS</strong><br>Showing route-aware defensive and offensive rankings, with neural search information where available.';
   }
   snapshot();state=apply(state,result.action);
   if(!result.analysis)document.getElementById('analysis').innerHTML=`<strong>AI played:</strong><br>${result.description}<br>Engine value ${result.rating>=0?'+':''}${Number(result.rating).toFixed(2)} · estimated Blue chance ${Number(result.chance).toFixed(1)}%.`;
  }
  busy=false;draw();
  if(winner(state)!==-1)showWinner();
  else if(aiControlsTurn(document.getElementById('gameMode').value,state.turn))runAiTurn();
 },80);
}
function play(a){
 if(busy||winner(state)!==-1)return;
 snapshot();state=apply(state,a);recommendation=null;draw();
 if(winner(state)!==-1){showWinner();return}
 runAiTurn();
 if(document.getElementById('gameMode').value==='local')showAnalysis();
}
function showWinner(){const w=winner(state);document.getElementById('gameState').textContent=`Player ${w+1} wins`;document.getElementById('analysis').innerHTML=`<strong>Player ${w+1} wins!</strong><br>The game is over. Start a new game to play again.`}
function draw(){const dpr=window.devicePixelRatio||1,rect=canvas.getBoundingClientRect();canvas.width=Math.round(rect.width*dpr);canvas.height=Math.round(rect.height*dpr);ctx.setTransform(dpr,0,0,dpr,0,0);const cw=rect.width/W,ch=rect.height/H,gap=Math.max(5,Math.min(9,Math.min(cw,ch)*.075)),half=gap/2;ctx.clearRect(0,0,rect.width,rect.height);ctx.fillStyle='#aab8c5';ctx.fillRect(0,0,rect.width,rect.height);
 // Individual inset squares create clear, continuous gaps for wall placement.
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){ctx.fillStyle=(x+y)%2?'#e8edf2':'#dce4eb';ctx.fillRect(x*cw+half,y*ch+half,cw-gap,ch-gap)}
 // Existing walls sit inside the visible gaps between squares.
 for(const k of state.h){const [x,y]=k.split(',').map(Number);ctx.fillStyle='#34485d';const edgeRow=boardFlipped?y+1:H-1-y;ctx.fillRect(x*cw+half,edgeRow*ch-half,2*cw-gap,gap)}
 for(const k of state.v){const [x,y]=k.split(',').map(Number);ctx.fillStyle='#34485d';const topRow=boardFlipped?y:H-y-2;ctx.fillRect((x+1)*cw-half,topRow*ch+half,gap,2*ch-gap)}
 if(recommendation&&recommendation.t==='w'){ctx.fillStyle='rgba(89,158,220,.78)';if(recommendation.o==='h'){const edgeRow=boardFlipped?recommendation.y+1:H-1-recommendation.y;ctx.fillRect(recommendation.x*cw+half,edgeRow*ch-half,2*cw-gap,gap)}else{const topRow=boardFlipped?recommendation.y:H-recommendation.y-2;ctx.fillRect((recommendation.x+1)*cw-half,topRow*ch+half,gap,2*ch-gap)}}
 const legal=!busy?legalActions(state).filter(a=>a.t==='p'):[];if(mode==='move')for(const a of legal){const [x,y]=dest(state,a.d),py=boardFlipped?y:H-1-y;ctx.beginPath();ctx.fillStyle='#51b889';ctx.arc((x+.5)*cw,(py+.5)*ch,Math.min(cw,ch)*.105,0,Math.PI*2);ctx.fill()}
 if(recommendation&&recommendation.t==='p'){const [x,y]=dest(state,recommendation.d),py=boardFlipped?y:H-1-y;ctx.fillStyle='rgba(89,158,220,.42)';ctx.fillRect(x*cw+half,py*ch+half,cw-gap,ch-gap);ctx.strokeStyle='#438ac4';ctx.lineWidth=3;ctx.strokeRect(x*cw+half+2,py*ch+half+2,cw-gap-4,ch-gap-4)}
 state.p.forEach((p,i)=>{const [x,y]=p,py=boardFlipped?y:H-1-y;ctx.beginPath();ctx.fillStyle=i===0?'#2785d4':'#e65d65';ctx.arc((x+.5)*cw,(py+.5)*ch,Math.min(cw,ch)*.29,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#fff';ctx.lineWidth=2;ctx.stroke();ctx.fillStyle='#ffffff';ctx.font=`700 ${Math.max(11,Math.min(cw,ch)*.22)}px system-ui`;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(String(state.walls[i]),(x+.5)*cw,(py+.5)*ch)});
 document.getElementById('p1walls').innerHTML=`${state.walls[0]} <span class="small">walls</span>`;document.getElementById('p2walls').innerHTML=`${state.walls[1]} <span class="small">walls</span>`;const gm=document.getElementById('gameMode').value;document.getElementById('turnLabel').innerHTML=winner(state)!==-1?'Game finished':busy?'AI thinking':gm==='local'?(state.turn===0?'Player 1 · <b style="color:var(--blue)">Blue to move</b>':'Player 2 · <b style="color:var(--red)">Red to move</b>'):gm==='aiai'?'AI vs AI · '+(state.turn===0?'Blue':'Red')+' to move':(state.turn===0?'Your turn · <b style="color:var(--blue)">Player 1</b>':'AI thinking · <b style="color:var(--red)">Player 2</b>');document.getElementById('gameState').textContent=busy?'AI thinking':`Turn ${Math.floor(state.depth/2)+1}`;document.getElementById('undo').disabled=!history.length||busy;document.getElementById('recommend').disabled=busy||winner(state)!==-1;document.getElementById('analyze').disabled=busy||winner(state)!==-1;
}
function clickBoard(e){const gm=document.getElementById('gameMode').value;if(busy||(gm==='ai'&&state.turn===1)||gm==='aiai'||winner(state)!==-1)return;const r=canvas.getBoundingClientRect(),lx=e.clientX-r.left,ly=e.clientY-r.top,cw=r.width/W,ch=r.height/H;const col=Math.max(0,Math.min(W-1,Math.floor(lx/cw))),row=Math.max(0,Math.min(H-1,Math.floor(ly/ch))),y=boardFlipped?row:H-1-row;const horizontalBoundary=Math.round(ly/ch),verticalBoundary=Math.round(lx/cw),dh=Math.abs(ly/ch-horizontalBoundary),dv=Math.abs(lx/cw-verticalBoundary);if(horizontalBoundary>0&&horizontalBoundary<H&&dh<0.11&&dh<=dv){const wy=boardFlipped?horizontalBoundary-1:H-1-horizontalBoundary,wx=Math.max(0,Math.min(W-2,col)),a={t:'w',x:wx,y:wy,o:'h'};if(wallLegal(state,wx,wy,'h')){play(a);return}}if(verticalBoundary>0&&verticalBoundary<W&&dv<0.11&&dv<dh){const wx=verticalBoundary-1,wy=Math.max(0,Math.min(H-2,boardFlipped?row:H-2-row)),a={t:'w',x:wx,y:wy,o:'v'};if(wallLegal(state,wx,wy,'v')){play(a);return}}if(mode==='move'){const a=legalActions(state).find(a=>a.t==='p'&&dest(state,a.d).join(',')===`${col},${y}`);if(a)play(a)}else{const a={t:'w',x:col,y,o:orient};if(wallLegal(state,col,y,orient))play(a);else document.getElementById('analysis').textContent='That wall position is not legal. Try another anchor.'}}
canvas.addEventListener('click',clickBoard);window.addEventListener('resize',draw);
document.getElementById('moveMode').onclick=()=>setMode('move');document.getElementById('wallMode').onclick=()=>setMode('wall');document.getElementById('horizontal').onclick=()=>setOrient('h');document.getElementById('vertical').onclick=()=>setOrient('v');
function setMode(m){mode=m;document.getElementById('moveMode').classList.toggle('active',m==='move');document.getElementById('wallMode').classList.toggle('active',m==='wall');document.getElementById('hint').textContent=m==='move'?'Click a green-marked square to move.':'Click a wall anchor near the square where you want to place the barrier.';draw()}
function setOrient(o){orient=o;document.getElementById('horizontal').classList.toggle('active',o==='h');document.getElementById('vertical').classList.toggle('active',o==='v')}
document.getElementById('recommend').onclick=async()=>{await showAnalysis();};
document.getElementById('analyze').onclick=()=>{showAnalysis()};
document.getElementById('flipBoard').onclick=()=>{boardFlipped=!boardFlipped;draw();document.getElementById('flipBoard').classList.toggle('active',boardFlipped)};
document.getElementById('toggleAnalysis').onclick=()=>{const panel=document.getElementById('analysisPanel');panel.classList.toggle('collapsed');document.getElementById('toggleAnalysis').textContent=panel.classList.contains('collapsed')?'Show analysis':'Hide analysis'};
document.getElementById('gameMode').onchange=()=>{aiRequestId++;busy=false;aiPaused=false;document.getElementById('pauseAi').textContent='Pause AI';recommendation=null;document.getElementById('analysis').textContent='Game mode changed. Human controls are available for any side not assigned to AI.';document.getElementById('candidates').innerHTML='';document.getElementById('policyCandidates').innerHTML='';draw();runAiTurn();};
document.getElementById('simulations').oninput=()=>{document.getElementById('simulationValue').textContent=document.getElementById('simulations').value};
document.getElementById('pauseAi').onclick=()=>{aiPaused=!aiPaused;document.getElementById('pauseAi').textContent=aiPaused?'Resume AI':'Pause AI';if(aiPaused){aiRequestId++;busy=false;document.getElementById('analysis').textContent='AI play paused. The current board is ready to inspect.';draw()}else{draw();runAiTurn()}};
document.getElementById('undo').onclick=()=>{if(!history.length||busy)return;state=history.pop();if(document.getElementById('gameMode').value==='ai'&&state.turn===1&&history.length)state=history.pop();recommendation=null;document.getElementById('analysis').textContent='Last move undone.';document.getElementById('candidates').innerHTML='';draw()};
document.getElementById('restart').onclick=()=>{aiRequestId++;state=fresh();history=[];busy=false;aiPaused=false;document.getElementById('pauseAi').textContent='Pause AI';recommendation=null;document.getElementById('analysis').textContent='New game started.';draw();runAiTurn()};
state=fresh();setOrient('h');setEvalBar(50,'heuristic');document.getElementById('engineStatus').textContent='Neural engine: '+engineUrl();draw();
})();
