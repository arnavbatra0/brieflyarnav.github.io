// "Briefly, under maintenance": a full-screen notice on the homepage of the current blog. Essays opened from a shared link are not covered.
// Closing it keeps it closed until the browser tab is closed. To remove it, delete its line from Publii's Custom HTML and publish.
(()=>{const me=document.currentScript,at=f=>new URL(f,me.src).href,always=me.hasAttribute('data-always');
if(!always&&!/^\/(index\.html)?$/.test(location.pathname))return;
try{if(!always&&sessionStorage.getItem('ba-maintenance'))return}catch{}
const start=()=>{const css=document.createElement('style');css.textContent=`
@font-face{font-family:"BA Hanken";font-weight:400 500;font-display:swap;src:url("${at('maintenance.woff2')}") format("woff2")}
#ba-m{all:initial;box-sizing:border-box;position:fixed;inset:0;width:100%;height:100%;max-width:none;max-height:none;margin:0;padding:1.5rem 1.25rem;overflow:auto;border:0;color:#fff;font:400 1.125rem/1.5 "BA Hanken",system-ui,sans-serif;background:linear-gradient(#0a0c1240,#0a0c1273 45%,#0a0c12e6),url("${at('maintenance.jpg')}") 62% 60%/cover #0f1116}
#ba-m:not([open]){display:none}#ba-m[open]{display:grid;animation:ba-in .7s ease-out}#ba-m::backdrop{background:#0f1116}#ba-m *{box-sizing:border-box;margin:0;font-family:inherit;letter-spacing:inherit}
#ba-m div{margin:auto;text-align:center;max-width:36rem;padding-bottom:4vh}
#ba-m h1{font-weight:400;font-size:clamp(2.1rem,6.2vw,3.7rem);line-height:1.06;letter-spacing:-.035em;color:#fff;margin-top:2rem;text-wrap:balance;outline:0}
#ba-m p{color:#ffffffe0;margin:1rem auto 0;font-size:1.125rem;max-width:27rem;min-height:3em;text-wrap:balance}
#ba-m button{cursor:pointer;color:inherit;background:none;border:0;padding:0;font-size:1.0625rem}#ba-m button:focus-visible{outline:2px solid #fff;outline-offset:5px;border-radius:14px}
#ba-m .c{padding:.4rem 1.6rem}#ba-m .c svg{display:block;height:min(26vh,11rem);width:auto;fill:#fff;transform-origin:28% 6%;transform:rotate(23deg);animation:ba-swing 3.6s ease-in-out infinite;filter:drop-shadow(0 6px 18px #0005)}
#ba-m .c.ok svg{animation:none;transform:none;transition:transform .55s cubic-bezier(.3,1.7,.5,1)}#ba-m .c.slip svg{animation:ba-slip 1.5s ease-out,ba-swing 3.6s 1.5s ease-in-out infinite}
#ba-m .go{margin-top:1.4rem;background:#fff;color:#17120f;border-radius:99px;min-height:48px;padding:0 1.6rem}#ba-m .go:hover{background:#f3f0ea}
@keyframes ba-swing{0%,100%{transform:rotate(19deg)}50%{transform:rotate(28deg)}}@keyframes ba-slip{0%{transform:none}35%{transform:rotate(38deg)}60%{transform:rotate(12deg)}82%{transform:rotate(25deg)}100%{transform:rotate(19deg)}}@keyframes ba-in{from{opacity:0}}
@media(prefers-reduced-motion:reduce){#ba-m,#ba-m *{animation:none!important;transition:none!important}}`;document.head.append(css);
const d=document.createElement('dialog');d.id='ba-m';d.setAttribute('aria-labelledby','ba-mt');d.innerHTML=`<div><button class="c" type="button" aria-label="Straighten the comma"><svg viewBox="15.2 11.9 17.9 30" aria-hidden="true"><path d="M25.83 28.02C25 28.12 23.4 28.27 22.04 28.02C18.89 27.45 15.39 25.01 15.39 20.05C15.39 15.8 18.86 12.08 23.61 12.08C29.51 12.08 32.9 16.72 32.9 22.7C32.9 31.56 26.79 38.87 18.3 41.74L17.1 39.44C23.84 35.71 25.98 31.8 25.83 28.02Z"/></svg></button><h1 id="ba-mt" tabindex="-1" autofocus>Briefly, under maintenance</h1><p role="status">Something here didn’t add up, so I’m rebuilding it. The essays are still open.</p><button class="go" type="button">Read the essays</button></div>`;
document.body.append(d);const c=d.querySelector('.c'),p=d.querySelector('p'),first=p.textContent,say=['Thank you. That’s been bothering me.','It does that. I’m working on it.','You’re hired. Unpaid, sadly.'];let n=0,t;
c.onclick=()=>{clearTimeout(t);c.className='c ok';p.textContent=say[n++%say.length];t=setTimeout(()=>{c.className='c slip';p.textContent=first},3200)};
const old=document.documentElement.style.overflow;d.addEventListener('close',()=>{clearTimeout(t);document.documentElement.style.overflow=old;try{if(!always)sessionStorage.setItem('ba-maintenance','1')}catch{}d.remove()});d.querySelector('.go').onclick=()=>d.close();
document.documentElement.style.overflow='hidden';d.showModal()};
document.readyState==='loading'?addEventListener('DOMContentLoaded',start):start()})();
