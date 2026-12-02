(()=>{'use strict';
const body=document.body,overlay=document.querySelector('#build-overlay'),canvas=document.querySelector('#build-canvas'),ctx=canvas.getContext('2d'),label=document.querySelector('#build-label'),count=document.querySelector('#build-count'),bar=document.querySelector('#build-bar'),flight=document.querySelector('#flight'),home=document.querySelector('#home'),scene=[...document.querySelectorAll('.scene')],hud=document.querySelector('.hud'),nav=hud.querySelector('nav');const reduce=matchMedia('(prefers-reduced-motion: reduce)');let running=false,handle=0,start=0,W=0,H=0,dpr=1;const duration=6200;const clamp=v=>Math.max(0,Math.min(1,v)),ease=v=>{v=clamp(v);return v*v*(3-2*v)},ramp=(t,a,b)=>ease((t-a)/(b-a));
// All targets are relative to the real animated DOM elements, not fixed screen coordinates.
// Measure the projected quadrilateral, not the axis-aligned bounding box.
const lerpPoint=(a,b,k)=>[a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k];
let cornerCache=new WeakMap();
function computeCorners(el){
 const r=el.getBoundingClientRect(),rect=[[r.left,r.top],[r.right,r.top],[r.right,r.bottom],[r.left,r.bottom]];
 const card=el.closest('.scene');if(!card)return rect;
 const style=getComputedStyle(card);if(style.transform==='none'||typeof DOMMatrix==='undefined')return rect;
 const [ox,oy,oz=0]=style.transformOrigin.split(/\s+/).map(parseFloat);
 const matrix=new DOMMatrix(style.transform);
 let lx=0,ly=0,node=el;
 while(node!==card){const parent=node.offsetParent;if(!parent)return rect;lx+=node.offsetLeft+parent.clientLeft;ly+=node.offsetTop+parent.clientTop;node=parent;}
 const w=el.offsetWidth,h=el.offsetHeight;
 const projected=[[lx,ly],[lx+w,ly],[lx+w,ly+h],[lx,ly+h]].map(([x,y])=>{
  const q=matrix.transformPoint(new DOMPoint(x-ox,y-oy,-oz,1));
  return [q.x/q.w+ox,q.y/q.w+oy];
 });
 if(projected.some(p=>!p.every(Number.isFinite)))return rect;
 // Align the transformed local coordinates to the browser's viewport bounds.
 const dx=r.left-Math.min(...projected.map(p=>p[0])),dy=r.top-Math.min(...projected.map(p=>p[1]));
 return projected.map(([x,y])=>[x+dx,y+dy]);
}
function corners(el){if(!cornerCache.has(el))cornerCache.set(el,computeCorners(el));return cornerCache.get(el);}
const at=(el,u,v)=>()=>{const q=corners(el),p=lerpPoint(lerpPoint(q[0],q[1],u),lerpPoint(q[3],q[2],u),v);return [Math.max(6,Math.min(W-6,p[0])),Math.max(6,Math.min(H-6,p[1]))]};const edge=(u,v)=>()=>[W*u,H*v];const title=home.querySelector('h1'),copy=home.querySelector('.lead'),cta=home.querySelector('.cta');
const workers=[
{name:'Architect',color:'#a3ffa8',key:[[0,edge(-.04,.25)],[520,at(home,0,0)],[840,at(home,1,0)],[1160,at(home,1,1)],[1480,at(home,0,1)],[1800,at(home,0,0)],[2250,edge(-.06,.62)]]},
{name:'Layout',color:'#c9e58c',key:[[190,edge(1.04,.18)],[760,at(scene[2],0,0)],[890,at(scene[2],1,0)],[1020,at(scene[2],1,1)],[1150,at(scene[2],0,1)],[1280,at(scene[2],0,0)],[1750,at(scene[1],0,0)],[1875,at(scene[1],1,0)],[2000,at(scene[1],1,1)],[2125,at(scene[1],0,1)],[2250,at(scene[1],0,0)],[2700,at(home,.97,.97)],[3150,edge(1.06,.7)]]},
{name:'Typography',color:'#b5ffb7',key:[[1100,edge(.1,1.06)],[1800,at(title,0,.25)],[2720,at(title,1,.25)],[3000,at(copy,0,.5)],[3500,at(copy,1,.5)],[3910,at(cta,.5,.5)],[4450,edge(.1,1.06)]]},
{name:'Geometry',color:'#e8d695',key:[[400,edge(1.06,.8)],[880,at(home,.76,.15)],[1950,at(home,.78,.45)],[2450,at(home,.92,.70)],[3150,at(home,.63,.80)],[3700,edge(1.06,.8)]]},
{name:'Navigation',color:'#a1e0a8',key:[[2250,edge(.5,-.06)],[2800,at(nav,0,.5)],[3360,at(nav,1,.5)],[3740,at(document.querySelector('.mode'),.5,.5)],[4100,at(document.querySelector('.rail'),.5,.5)],[4650,edge(1.05,.3)]]},
{name:'Motion',color:'#8cfaaf',key:[[2650,edge(.48,1.06)],[3280,at(home,.5,1)],[4050,at(home,.5,1)],[4600,at(home,.5,.05)],[5250,at(home,.5,.05)],[5700,edge(.48,-.07)]]}];
function resize(){W=innerWidth;H=innerHeight;dpr=Math.min(devicePixelRatio||1,W<700?1.15:1.5);canvas.width=W*dpr;canvas.height=H*dpr;ctx.setTransform(dpr,0,0,dpr,0,0)}window.addEventListener('resize',resize);
function position(a,t){const k=a.key;if(t<=k[0][0])return k[0][1]();if(t>=k.at(-1)[0])return k.at(-1)[1]();let i=1;while(t>k[i][0])i++;const v=ease((t-k[i-1][0])/(k[i][0]-k[i-1][0])),x=k[i-1][1](),y=k[i][1]();return [x[0]+(y[0]-x[0])*v,x[1]+(y[1]-x[1])*v];}
function cursor(a,t){const first=a.key[0][0],end=a.key.at(-1)[0];if(t<first||t>end)return;const [x,y]=position(a,t),fade=1-ramp(t,end-200,end);ctx.save();ctx.globalAlpha=fade*.40;ctx.lineWidth=1;ctx.strokeStyle=a.color;ctx.beginPath();for(let k=0;k<9;k++){const [xx,yy]=position(a,Math.max(first,t-(8-k)*34));if(k===0)ctx.moveTo(xx,yy);else ctx.lineTo(xx,yy)}ctx.stroke();ctx.globalAlpha=fade;ctx.fillStyle=a.color;ctx.strokeStyle='#06100a';ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+2,y+19);ctx.lineTo(x+7,y+13);ctx.lineTo(x+13,y+16);ctx.lineTo(x+10,y+8);ctx.closePath();ctx.fill();ctx.stroke();ctx.font='600 11px monospace';const tw=ctx.measureText(a.name).width+16,xx=x+12>W-tw?x-tw-8:x+13,yy=Math.min(H-22,y+14);ctx.fillStyle=a.color;ctx.fillRect(xx,yy,tw,21);ctx.fillStyle='#071209';ctx.fillText(a.name,xx+8,yy+14);const pulse=(t-first)%730;if(pulse<290){ctx.globalAlpha=fade*(1-pulse/290)*.6;ctx.strokeStyle=a.color;ctx.beginPath();ctx.arc(x,y,6+pulse/15,0,Math.PI*2);ctx.stroke();}ctx.restore();}
function outline(el,c,t,a,b,end){
 const progress=clamp((t-a)/(b-a))*4,alpha=(1-ramp(t,end,end+350))*.65;if(!progress||!alpha)return;
 const q=corners(el),whole=Math.min(4,Math.floor(progress)),partial=progress-whole;
 ctx.save();ctx.globalAlpha=alpha;ctx.strokeStyle=c;ctx.fillStyle=c;ctx.setLineDash([4,5]);ctx.beginPath();ctx.moveTo(...q[0]);
 for(let i=1;i<=whole;i++)ctx.lineTo(...q[i%4]);
 let tip=q[whole%4];if(whole<4&&partial>0){tip=lerpPoint(q[whole],q[(whole+1)%4],ease(partial));ctx.lineTo(...tip);}
 if(whole===4)ctx.closePath();ctx.stroke();ctx.setLineDash([]);
 for(let i=0;i<=Math.min(whole,3);i++){const [x,y]=q[i];ctx.fillRect(x-2,y-2,4,4);}
 if(whole<4)ctx.fillRect(tip[0]-2,tip[1]-2,4,4);ctx.restore();
}
function update(ts){if(!running)return;const t=ts-start;if(t>=duration){finish();return;}const k=clamp(t/duration),phase=t<700?'PLANNING · 6 AGENTS':t<1800?'ASSEMBLING STRUCTURE':t<2900?'LAYOUT & GEOMETRY':t<4000?'TYPESETTING CONTENT':t<5300?'COMPOSING MOTION':'BUILD COMPLETE';if(label.textContent!==phase)label.textContent=phase;count.textContent=String(Math.floor(k*100)).padStart(2,'0')+'%';bar.style.width=k*100+'%';body.style.setProperty('--world-build',ramp(t,520,2300));body.style.setProperty('--hud-build',ramp(t,2800,3500));const pitch=String(52*(1-ramp(t,4050,5300)));if(body.dataset.buildPitch!==pitch)body.dataset.buildPitch=pitch;scene.slice(0,4).forEach((el,i)=>{let a=i===0?520:800+i*170,b=i===0?1800:2000+i*130;el.style.setProperty('--build-clip',(100*(1-ramp(t,a,b)))+'%');el.style.setProperty('--text-build',ramp(t,i===0?1850:2200+i*100,i===0?3500:3500+i*110));el.style.setProperty('--title-build',(100*(1-ramp(t,i===0?1800:2100+i*100,i===0?2720:3200+i*90)))+'%');});
cornerCache=new WeakMap();ctx.clearRect(0,0,W,H);const fade=1-ramp(t,4000,5600);ctx.save();ctx.globalAlpha=fade*.15;ctx.strokeStyle='#70c877';ctx.lineWidth=.5;ctx.beginPath();for(let i=0;i<W;i+=32){ctx.moveTo(i,0);ctx.lineTo(i,H);}for(let i=0;i<H;i+=32){ctx.moveTo(0,i);ctx.lineTo(W,i);}ctx.stroke();ctx.restore();outline(home,'#a3ffa8',t,520,1800,2300);outline(scene[2],'#c9e58c',t,760,1280,1900);outline(scene[1],'#c9e58c',t,1750,2250,2700);outline(title,'#b5ffb7',t,1800,2720,3100);outline(copy,'#b5ffb7',t,3000,3500,3750);outline(nav,'#a1e0a8',t,2800,3360,3900);workers.forEach(a=>cursor(a,t));overlay.style.opacity=String(1-ramp(t,5700,6200));handle=requestAnimationFrame(update);}
function finish(){const wasRunning=running;running=false;cancelAnimationFrame(handle);overlay.hidden=true;overlay.style.opacity='1';body.classList.remove('assembling');delete body.dataset.buildPitch;body.style.removeProperty('--world-build');body.style.removeProperty('--hud-build');scene.forEach(el=>['--build-clip','--text-build','--title-build'].forEach(p=>el.style.removeProperty(p)));flight.inert=false;hud.inert=false;if(wasRunning){window.scrollTo({top:0,behavior:'instant'});requestAnimationFrame(()=>window.scrollTo({top:0,behavior:'instant'}));}}
function launch(){if(reduce.matches){finish();return;}window.scrollTo({top:0,behavior:'instant'});history.replaceState(null,'',location.pathname+location.search);body.classList.add('assembling');body.dataset.buildPitch='52';flight.inert=true;hud.inert=true;overlay.hidden=false;label.textContent='PLANNING · 6 AGENTS';count.textContent='00%';bar.style.width='0%';resize();running=true;start=performance.now();handle=requestAnimationFrame(update);}
document.addEventListener('keydown',e=>{if(running&&e.key==='Escape'){e.preventDefault();finish();}});reduce.addEventListener('change',e=>{if(e.matches)finish()});if(body.classList.contains('assembling'))launch();else finish();
})();
