(() => {
'use strict';
const W=9,H=8,DIRS=[[0,1],[0,-1],[-1,0],[1,0],[-1,1],[1,1],[-1,-1],[1,-1]];
const canvas=document.getElementById('board'),ctx=canvas.getContext('2d');
let state,history=[],mode='move',orient='h',busy=false,recommendation=null;
const key=(x,y)=>`${x},${y}`;
function fresh(){return {p:[[4,0],[4,7]],walls:[8,8],h:new Set(),v:new Set(),turn:0,depth:0}}
function edgeBlocked(s,x,y,dx,dy){
 // A horizontal wall spans two columns and blocks vertical movement
 // across the same row boundary in BOTH columns.
 if(dx===0&&dy===1)return s.h.has(key(x,y))||s.h.has(key(x-1,y));
 if(dx===0&&dy===-1)return s.h.has(key(x,y-1))||s.h.has(key(x-1,y-1));
 // A vertical wall spans two rows and blocks horizontal movement
 // across the same column boundary in BOTH rows.
 if(dx===1&&dy===0)return s.v.has(key(x,y))||s.v.has(key(x,y-1));
 if(dx===-1&&dy===0)return s.v.has(key(x-1,y))||s.v.has(key(x-1,y-1));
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
function aiChoose(player=state.turn){const actions=legalActions(state);if(!actions.length)return null;const level=document.getElementById('aiLevel').value;const limit=level==='quick'?24:level==='deep'?actions.length:60;let candidates=actions;if(actions.length>limit){const pawn=actions.filter(a=>a.t==='p'),walls=actions.filter(a=>a.t==='w');candidates=pawn.concat(walls.filter((a,i)=>i%Math.ceil(walls.length/Math.max(1,limit-pawn.length))===0).slice(0,limit-pawn.length))}
 let best=null,bestScore=-Infinity;for(const a of candidates){const n=apply(state,a);let score=evaluate(n,player);if(a.t==='w'){const before=evaluate(state,player);score+=(score-before)*.35}if(a.t==='p')score+=.025;if(score>bestScore){bestScore=score;best=a}}return {action:best,score:bestScore,considered:candidates.length,total:actions.length}}
function actionText(a){if(!a)return 'No legal move';if(a.t==='p'){const names=['up','down','left','right','up-left','up-right','down-left','down-right'];return `Move ${names[DIRS.findIndex(d=>d[0]===a.d[0]&&d[1]===a.d[1])]}`}return `Place ${a.o==='h'?'horizontal':'vertical'} wall at (${a.x+1}, ${a.y+1})`}
function snapshot(){history.push({p:state.p.map(p=>p.slice()),walls:state.walls.slice(),h:new Set(state.h),v:new Set(state.v),turn:state.turn,depth:state.depth})}
function play(a){if(busy||winner(state)!==-1)return;snapshot();state=apply(state,a);recommendation=null;draw();if(winner(state)!==-1){showWinner();return}if(state.turn===1){busy=true;setTimeout(()=>{const result=aiChoose();if(result){snapshot();state=apply(state,result.action);document.getElementById('analysis').innerHTML=`<strong>${actionText(result.action)}</strong><br>Route evaluation: ${result.score.toFixed(2)} · considered ${result.considered} of ${result.total} legal moves.`}busy=false;draw();if(winner(state)!==-1)showWinner()},220)}}
function showWinner(){const w=winner(state);document.getElementById('gameState').textContent=`Player ${w+1} wins`;document.getElementById('analysis').innerHTML=`<strong>Player ${w+1} wins!</strong><br>The game is over. Start a new game to play again.`}
function draw(){const dpr=window.devicePixelRatio||1,rect=canvas.getBoundingClientRect();canvas.width=Math.round(rect.width*dpr);canvas.height=Math.round(rect.height*dpr);ctx.setTransform(dpr,0,0,dpr,0,0);const cw=rect.width/W,ch=rect.height/H;ctx.clearRect(0,0,rect.width,rect.height);
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){ctx.fillStyle=(x+y)%2?'#e8edf2':'#dce4eb';ctx.fillRect(x*cw,y*ch,cw,ch);ctx.strokeStyle='#aab8c5';ctx.lineWidth=1;ctx.strokeRect(x*cw,y*ch,cw,ch)}
 // walls drawn across the shared edge between adjacent squares
 for(const k of state.h){const [x,y]=k.split(',').map(Number);ctx.fillStyle='#34485d';ctx.fillRect(x*cw+1,(H-1-y)*ch-5,2*cw-2,10)}
 for(const k of state.v){const [x,y]=k.split(',').map(Number);ctx.fillStyle='#34485d';ctx.fillRect((x+1)*cw-5,(H-y-2)*ch+1,10,2*ch-2)}
 const legal=state.turn===0&&!busy?legalActions(state).filter(a=>a.t==='p'):[];if(mode==='move')for(const a of legal){const [x,y]=dest(state,a.d);ctx.beginPath();ctx.fillStyle='#51b889';ctx.arc((x+.5)*cw,(H-y-.5)*ch,Math.min(cw,ch)*.105,0,Math.PI*2);ctx.fill()}
 if(recommendation&&recommendation.t==='p'){const [x,y]=dest(state,recommendation.d);ctx.strokeStyle='#e4a93f';ctx.lineWidth=4;ctx.beginPath();ctx.arc((x+.5)*cw,(H-y-.5)*ch,Math.min(cw,ch)*.28,0,Math.PI*2);ctx.stroke()}
 state.p.forEach((p,i)=>{const [x,y]=p;ctx.beginPath();ctx.fillStyle=i===0?'#2785d4':'#e65d65';ctx.arc((x+.5)*cw,(H-y-.5)*ch,Math.min(cw,ch)*.29,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#fff';ctx.lineWidth=2;ctx.stroke();ctx.beginPath();ctx.fillStyle='#ffffff88';ctx.arc((x+.5)*cw-cw*.07,(H-y-.5)*ch-ch*.08,Math.min(cw,ch)*.07,0,Math.PI*2);ctx.fill()});
 document.getElementById('p1walls').innerHTML=`${state.walls[0]} <span class="small">walls</span>`;document.getElementById('p2walls').innerHTML=`${state.walls[1]} <span class="small">walls</span>`;document.getElementById('turnLabel').innerHTML=winner(state)!==-1?'Game finished':state.turn===0?'Your turn · <b style="color:var(--blue)">Player 1</b>':'AI thinking · <b style="color:var(--red)">Player 2</b>';document.getElementById('gameState').textContent=busy?'AI thinking':`Turn ${Math.floor(state.depth/2)+1}`;document.getElementById('undo').disabled=!history.length||busy;document.getElementById('recommend').disabled=busy||state.turn!==0||winner(state)!==-1;
}
function clickBoard(e){if(busy||state.turn!==0||winner(state)!==-1)return;const r=canvas.getBoundingClientRect(),x=Math.floor((e.clientX-r.left)/r.width*W),row=Math.floor((e.clientY-r.top)/r.height*H),y=H-1-row;if(mode==='move'){const a=legalActions(state).find(a=>a.t==='p'&&dest(state,a.d).join(',')===`${x},${y}`);if(a)play(a)}else{const a={t:'w',x,y,o:orient};if(wallLegal(state,x,y,orient))play(a);else document.getElementById('analysis').textContent='That wall position is not legal. Try another anchor.'}}
canvas.addEventListener('click',clickBoard);window.addEventListener('resize',draw);
document.getElementById('moveMode').onclick=()=>setMode('move');document.getElementById('wallMode').onclick=()=>setMode('wall');document.getElementById('horizontal').onclick=()=>setOrient('h');document.getElementById('vertical').onclick=()=>setOrient('v');
function setMode(m){mode=m;document.getElementById('moveMode').classList.toggle('active',m==='move');document.getElementById('wallMode').classList.toggle('active',m==='wall');document.getElementById('hint').textContent=m==='move'?'Click a green-marked square to move.':'Click a wall anchor near the square where you want to place the barrier.';draw()}
function setOrient(o){orient=o;document.getElementById('horizontal').classList.toggle('active',o==='h');document.getElementById('vertical').classList.toggle('active',o==='v')}
document.getElementById('recommend').onclick=()=>{const r=aiChoose();if(!r)return;recommendation=r.action;draw();document.getElementById('analysis').innerHTML=`<strong>Suggested: ${actionText(r.action)}</strong><br>Evaluation: ${r.score.toFixed(2)} · examined ${r.considered} of ${r.total} legal moves. This is a heuristic recommendation, not the neural network's output.`};
document.getElementById('undo').onclick=()=>{if(!history.length||busy)return;state=history.pop();if(state.turn===1&&history.length)state=history.pop();recommendation=null;document.getElementById('analysis').textContent='Last turn undone.';draw()};
document.getElementById('restart').onclick=()=>{state=fresh();history=[];busy=false;recommendation=null;document.getElementById('analysis').textContent='New game started. Your move.';draw()};
state=fresh();setOrient('h');draw();
})();
