(() => {
 'use strict';
 const API='https://playlab365-operations.workspace-321309.chatgpt.site';
 const VISITOR='playlabVisitorV1',SESSION='playlabSessionV1';
 const uuid=()=>crypto.randomUUID();
 let visitor=localStorage.getItem(VISITOR);if(!visitor){visitor=uuid();localStorage.setItem(VISITOR,visitor)}
 let busy=null,syncTimer=null;
 const getSession=()=>{try{return JSON.parse(localStorage.getItem(SESSION)||'null')}catch{return null}};
 async function call(path,body,keepalive=false){const r=await fetch(API+path,{method:body?'POST':'GET',headers:body?{'Content-Type':'application/json'}:{},body:body?JSON.stringify(body):undefined,keepalive,signal:AbortSignal.timeout(7000)});const data=await r.json();if(!r.ok)throw new Error(data.error||'연결을 확인해 주세요.');return data}
 function notice(message){let el=document.getElementById('platformNotice');if(!el){el=document.createElement('p');el.id='platformNotice';el.style.cssText='font-size:13px;line-height:1.6;color:#685c45;background:#fff4d8;border-radius:12px;padding:12px;margin:14px 0';(document.querySelector('main')||document.body).append(el)}el.textContent=message}
 async function ensurePlay(){let s=getSession();if(s)return s;if(busy)return busy;busy=call('/api/session',{visitor}).then(s=>{s.localStarted=Date.now();s.entries={};const records=typeof getGame==='function'?getGame().missions||{}:{};s.baselineHints=Object.fromEntries(Object.entries(records).map(([k,r])=>[k,r.hintCount||0]));localStorage.setItem(SESSION,JSON.stringify(s));return s}).finally(()=>busy=null);return busy}
 function payload(){const s=getSession();if(!s||typeof getGame!=='function')return null;const game=getGame();return {id:s.id,token:s.token,missions:Object.entries(game.missions||{}).filter(([key,r])=>s.entries?.[key]||(r.startedAt>=s.localStarted)||(r.completedAt>=s.localStarted)).map(([key,r])=>{const completed=r.completedAt>=s.localStarted?r.completedAt:null;return {id:Number(key.replace('mission','')),started:s.entries?.[key]||Math.max(r.startedAt,s.localStarted),completed,failed:!!completed&&!!r.failed,hints:Math.max(0,(r.hintCount||0)-(s.baselineHints?.[key]||0))}})}}
 async function sync(keepalive=false){const data=payload();if(!data)return;try{await call('/api/progress',data,keepalive)}catch{if(!keepalive)notice('체험은 계속할 수 있습니다. 현재 공유 기록 서버에 연결되지 않아 랭킹·통계 반영이 지연될 수 있습니다.')}}
 window.Playlab={API,call,getSession,sync,async profile(nickname,opted){const s=getSession();if(!s)throw new Error('먼저 미션을 시작한 뒤 닉네임을 등록해 주세요.');return call('/api/profile',{id:s.id,token:s.token,nickname,opted})}};
 if(typeof saveGame==='function'){const original=saveGame;window.saveGame=function(game){original(game);clearTimeout(syncTimer);syncTimer=setTimeout(()=>sync(),350)}}
 if(typeof startGame==='function'){const original=startGame;window.startGame=async function(){if(typeof playPetStationBgm==='function')playPetStationBgm();try{await ensurePlay()}catch{notice('공유 기록에 연결하지 못했습니다. 체험은 진행되지만 랭킹·통계에 반영되지 않을 수 있습니다.')}original()}}
 if(typeof resetGame==='function'){const original=resetGame;window.resetGame=function(){original();if(!localStorage.getItem('petMissionGame'))localStorage.removeItem(SESSION)}}
 document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')sync(true)});
 window.addEventListener('pagehide',()=>sync(true));
 async function init(){
  call('/api/visit',{id:uuid(),visitor,page:location.pathname}).catch(()=>{});
  const main=document.querySelector('main');if(main){const links=document.createElement('div');links.style.cssText='display:flex;justify-content:center;flex-wrap:wrap;gap:10px;margin:24px 0 0;font-size:14px';links.innerHTML='<a href="ranking.html" style="color:#5442b1;text-decoration:none;background:#f0edff;border-radius:12px;padding:10px 15px;font-weight:700">월간 랭킹</a><a href="guide.html" style="color:#5442b1;text-decoration:none;background:#f0edff;border-radius:12px;padding:10px 15px;font-weight:700">이용 안내 영상</a>';main.append(links);const privacy=document.createElement('p');privacy.style.cssText='font-size:11px;color:#888;line-height:1.6;margin:16px 0 0';privacy.innerHTML='익명 이용 통계가 수집됩니다. <a href="guide.html#privacy" style="color:inherit">수집 안내</a>';main.append(privacy)}
  if(location.pathname.endsWith('mission.html')){try{const config=await call('/api/config');const id=Number(new URLSearchParams(location.search).get('id')||1);const store=config.stores.find(s=>s.missions.includes(id));if(store&&(!store.operating||!store.active)){const gate=document.createElement('div');gate.id='missionUnavailable';gate.style.cssText='position:fixed;inset:0;z-index:10000;background:#fffaf0;display:grid;place-items:center;padding:24px;text-align:center';const box=document.createElement('div');const title=document.createElement('h1');title.textContent=store.name+' 미션 일시 중지';const p=document.createElement('p');p.textContent='운영 준비 또는 점검 중입니다. 현장 직원에게 다음 진행 방법을 안내받아 주세요.';p.style.lineHeight='1.8';const a=document.createElement('a');a.href='index.html';a.textContent='시작 화면으로';a.style.cssText='display:inline-block;padding:15px 24px;background:#222;color:white;border-radius:15px;text-decoration:none;margin-top:20px';box.append(title,p,a);gate.append(box);document.body.append(gate);return}const s=await ensurePlay();s.entries=s.entries||{};s.entries['mission'+id]=s.entries['mission'+id]||Date.now();localStorage.setItem(SESSION,JSON.stringify(s));}catch{notice('매장 운영 상태 또는 공유 기록을 확인하지 못했습니다. 현장 안내에 따라 이용해 주세요.')}}
  sync();
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();

