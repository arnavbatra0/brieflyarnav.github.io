// Briefly, Arnav II. All of the site's own scripts, in one file. GSAP is loaded before it.
const ASSETS=document.body.dataset.assets.replace(/\/*$/,'/'),VOICE=(document.body.dataset.voice||'').replace(/\/*$/,'/').replace(/^\/$/,'');
const COMMA=document.querySelector('.mark .comma').outerHTML;
// A picture that is a title card (one flat colour in all four corners and most of the edges, so ruled lines are fine) is shown whole on that colour, not cropped.
function titleCards(box){box.querySelectorAll('.pic img').forEach(i=>{const look=()=>{try{const c=document.createElement('canvas'),x=c.getContext('2d',{willReadFrequently:true});c.width=60;c.height=40;x.drawImage(i,0,0,60,40);const at=[[1,1],[58,1],[1,38],[58,38],[30,1],[30,38],[1,20],[58,20]].map(p=>x.getImageData(...p,1,1).data);const same=a=>[0,1,2].every(k=>Math.abs(a[k]-at[0][k])<14);if(Math.max(...at[0].slice(0,3))>48&&at.slice(0,4).every(same)&&at.filter(same).length>5){i.parentNode.classList.add('card');i.parentNode.style.setProperty('--card',`rgb(${[...at[0]].slice(0,3)})`)}}catch{}};i.complete&&i.naturalWidth?look():i.addEventListener('load',look,{once:true})})}

// Small WebGL2 helper: one full-size shader, with an optional second pass for sparks.
window.GLX=(cv,frag,extra)=>{const gl=cv.getContext('webgl2',{alpha:true,premultipliedAlpha:true,antialias:false,powerPreference:'low-power'});if(!gl)return null;
const sh=(t,s)=>{const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);return o};
// Preparing the painting can take seconds on a first visit, so it happens in the background: nothing here waits for the answer.
const quiet=gl.getExtension('KHR_parallel_shader_compile');let made=false;const prepared=()=>{if(made)return true;if(quiet&&!gl.getProgramParameter(main.p,quiet.COMPLETION_STATUS_KHR))return false;if(!gl.getProgramParameter(main.p,gl.LINK_STATUS))console.error(gl.getProgramInfoLog(main.p));return made=true};
const prog=(v,f)=>{const p=gl.createProgram();gl.attachShader(p,sh(gl.VERTEX_SHADER,v));gl.attachShader(p,sh(gl.FRAGMENT_SHADER,f));gl.linkProgram(p);const u={};return{p,u:n=>u[n]??=gl.getUniformLocation(p,n)}};
const H='#version 300 es\nprecision highp float;\n',N='float hh(vec2 p){uvec2 q=uvec2(ivec2(floor(p)))*uvec2(1597334673u,3812015801u);uint n=(q.x^q.y)*1597334673u;n^=n>>15;n*=2246822519u;n^=n>>13;return float(n)*(1./4294967295.);}uniform sampler2D nz;float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return textureLod(nz,(i+f+.5)/256.,0.).r;}float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*ns(p);p=mat2(1.6,1.2,-1.2,1.6)*p+7.1;a*=.5;}return s;}\n';
const main=prog(H+'void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0,1);}',H+N+'uniform vec2 res;uniform float time,dpr,dark;out vec4 o;\n'+frag);
// The same random numbers as hh(), worked out once here and kept in a small picture. The painting is then much quicker to prepare.
const grain=new Uint8Array(65536);for(let y=0;y<256;y++)for(let x=0;x<256;x++){const a=Math.imul(x,1597334673),b=Math.imul(y,3812015801);let n=Math.imul(a^b,1597334673);n^=n>>>15;n=Math.imul(n,2246822519);n^=n>>>13;grain[y*256+x]=(n>>>0)/4294967295*255}
{const t=gl.createTexture();gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,t);gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);gl.texImage2D(gl.TEXTURE_2D,0,gl.R8,256,256,0,gl.RED,gl.UNSIGNED_BYTE,grain);gl.pixelStorei(gl.UNPACK_ALIGNMENT,4);for(const[k,v]of[[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.REPEAT],[gl.TEXTURE_WRAP_T,gl.REPEAT]])gl.texParameteri(gl.TEXTURE_2D,k,v)}
const none=gl.createVertexArray(),G={gl,H,N,prog,main,w:0,h:0,dpr:1,
 tex(unit,img){const t=gl.createTexture();gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([200,200,200,255]));for(const[k,v]of[[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.MIRRORED_REPEAT],[gl.TEXTURE_WRAP_T,gl.MIRRORED_REPEAT]])gl.texParameteri(gl.TEXTURE_2D,k,v);if(img){const i=new Image;i.onload=()=>{gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,t);try{gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,i);}catch{G.fail?.();return}G.ready=1;G.once()};i.src=img}return t}};
let q=1,pace=16,seen=0,last=0,raf=0,t0=performance.now();const calm=matchMedia('(prefers-reduced-motion:reduce)');
G.once=()=>{if(!raf)raf=requestAnimationFrame(frame)};
function frame(now){raf=0;if(!cv.isConnected){gl.getExtension('WEBGL_lose_context')?.loseContext();return}
 if(!prepared()){setTimeout(G.once,50);return}
 // If this phone falls behind, paint with fewer dots. Smooth matters more than sharp here.
 const dt=now-last;last=now;if(G.shown&&dt<250){pace+=(dt-pace)*.08;if(++seen>24&&pace>23&&q>.5){q*=.82;seen=0;pace=17}}
 const r=cv.getBoundingClientRect(),d=Math.min(devicePixelRatio||1,innerWidth<760?1.5:1.35)*q,w=Math.round(cv.clientWidth*d),h=Math.round(cv.clientHeight*d);if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h}G.w=cv.clientWidth;G.h=cv.clientHeight;G.dpr=d;
 const on=r.bottom>0&&r.top<innerHeight;if(on){gl.viewport(0,0,w,h);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);gl.disable(gl.BLEND);gl.useProgram(main.p);gl.bindVertexArray(none);gl.uniform2f(main.u('res'),G.w,G.h);gl.uniform1f(main.u('dpr'),d);const T=calm.matches?8:(now-t0)/1000;gl.uniform1f(main.u('time'),T);gl.uniform1f(main.u('dark'),document.documentElement.dataset.theme==='dark'?1:0);extra.set(G,T,calm.matches);gl.drawArrays(gl.TRIANGLES,0,3);if(G.ready&&!G.shown){G.shown=1;extra.shown?.()}extra.after?.(G,T,calm.matches)}
 if(!calm.matches&&on)raf=requestAnimationFrame(frame)}
addEventListener('scroll',G.once,{passive:true});addEventListener('resize',G.once);document.addEventListener('click',()=>setTimeout(G.once,30));G.once();return G};

// The holiday season: it turns itself on and off by the reader's own date. Out of season none of this is loaded into the painting.
// Christmas, 20 to 30 December: snow, snowman, cottage and the lit tree. New Year, 31 December to 2 January: the year in stars, then the first sunrise.
// Winter, 3 January to 5 February: the snow stays; the tree and the snowman are gone.
// Mustard, 6 February to 10 March: the fields are in yellow flower.
// Monsoon, 27 June to 25 September (the Met Department's normal dates for Delhi): soft rain, low clouds, mist and rings in the water.
// To try another day: ?date=2026-12-25
const TODAY=(()=>{const q=new URLSearchParams(location.search).get('date'),d=q?new Date(q+'T12:00'):new Date;return isNaN(d)?new Date:d})();
const SEASON=(()=>{const m=TODAY.getMonth()+1,d=TODAY.getDate();return m===12&&d>=20&&d<=30?'christmas':m===12&&d===31||m===1&&d<=2?'newyear':m===1||m===2&&d<=5?'winter':m===2||m===3&&d<=10?'mustard':m===6&&d>=27||m===7||m===8||m===9&&d<=25?'monsoon':''})(),WET=SEASON==='monsoon',BLOOM=SEASON==='mustard',SNOWY=!!SEASON&&!WET&&!BLOOM;
const NY=SEASON==='newyear',GREETING=NY?'Happy New Year':'';
document.body.classList.toggle('snowy',SNOWY);
const YEAR=(()=>{const P=['5,0 9.5,4 9.5,12 4.5,16 .5,11.5 .5,4.5 5,0','1.5,3 5.5,0 5,16','.5,3.5 5,0 9.5,4 6,9 .5,16 10,15.5','1,1.5 6,0 9,4 4.5,7.5 9.5,11.5 5.5,16 .5,14','7,16 7,0 .5,10.5 10,10.5','9,0 2,.5 1,7 6.5,6.5 9.5,11 5.5,16 .5,14.5','8,0 2.5,6 .5,11.5 4.5,16 9.5,12 5.5,7.5 1.2,9.5','.5,0 9.5,.5 3.5,16','5,7.5 1,4 5,0 9,4 5,7.5 9.5,12 5,16 .5,12 5,7.5','9,6 4,8 .5,4 4.5,0 9,3.5 9,6 7,16'],
 t=TODAY,y=String(t.getFullYear()+(t.getMonth()>5?1:0)),o=[];[...y].forEach((c,i)=>{const p=P[c].split(' ').map(s=>s.split(',').map(Number)),X=-.2425+i*.1325,at=a=>[X+a[0]*.00875,.205+a[1]*.00875+[.006,-.004,.005,-.006][i%4]];for(let j=1;j<p.length;j++)o.push(...at(p[j-1]),...at(p[j]))});return new Float32Array(o)})();
const RAIN={hush:'1.',fade:'.64,.94',under:'',over:'if(photo<.5)k=monsoon(k,v,p,s,night);',decl:`
float rain(vec2 p){float a=0.;for(int i=0;i<3;i++){float f=float(i),w=mix(34.,13.,f/2.),len=mix(210.,95.,f/2.),x=p.x+p.y*.11+f*71.,id=floor(x/w),h=hh(vec2(id,f*17.+3.)),y=p.y/len-time*mix(3.1,2.1,f/2.)*(.85+.3*h)+h*31.,cell=floor(y),r=hh(vec2(id+f*9.,cell)),fx=fract(x/w)-.2-.6*r,fy=fract(y);
 a+=step(.50,r)*smoothstep(mix(1.05,.70,f/2.)/w,.0,abs(fx))*smoothstep(.0,.35,fy)*smoothstep(.62,.50,fy)*mix(.42,.20,f/2.);}return a;}
float rings(vec2 v){float a=0.;for(int i=0;i<3;i++){float f=float(i);vec2 q=vec2(v.x*ratio,v.y*3.4)*mix(17.,30.,f/2.)+f*7.3,id=floor(q),c=fract(q)-.5;float h=hh(id+f*13.),t=fract(time*(.42+.25*h)+h*9.),e=length(c-(vec2(hh(id+5.),hh(id+8.))-.5)*.4);a+=smoothstep(.05,.0,abs(e-t*.42))*(1.-t)*step(.35,hh(id+floor(time*(.42+.25*h)+h*9.)));}return a;}
vec3 monsoon(vec3 k,vec2 v,vec2 p,vec2 s,float nt){float l=dot(k,vec3(.3,.59,.11)),land=smoothstep(.60,.68,v.y),up=1.-smoothstep(.50,.635,v.y);
 k=mix(k,vec3(l)*mix(vec3(.90,.98,1.06),vec3(.80,.92,1.15),nt),.62);k*=mix(vec3(.86),vec3(.80,1.04,.84),land);
 float a=fb(vec2(v.x*3.1+time*.010,v.y*6.5)),b=fb(vec2(v.x*8.-time*.016,v.y*17.+a*3.)),d=smoothstep(.26,.66,a*.68+b*.32+(.30-v.y)*.42);
 vec3 cl=mix(mix(vec3(.33,.37,.43),vec3(.70,.73,.76),smoothstep(.22,.74,b*.6+a*.4)),mix(vec3(.060,.078,.130),vec3(.185,.220,.330),smoothstep(.25,.75,b*.6+a*.4)),nt);
 k=mix(k,cl,up*(.55+.40*d));float g=length((v-sun)*vec2(ratio,1.)*vec2(.8,1.25));k+=(1.-lost)*mix(vec3(1.,.80,.58)*.26,vec3(.62,.74,1.)*.17,nt)*exp(-g*4.6)*(.75+.5*b);
 vec3 mist=mix(vec3(.72,.76,.79),vec3(.17,.205,.30),nt);k=mix(k,mist,(exp(-pow((v.y-.615)/.040,2.))*.62+.10*land)*(.7+.6*a));
 k+=rings(v)*smoothstep(.70,.80,v.y)*mix(vec3(.24),vec3(.18,.22,.31),nt);
 return k+rain(p)*mix(vec3(.46,.49,.52),vec3(.40,.47,.63),nt)*(.75+.25*s.y);}
`};
const FLOWERS={hush:'lost',fade:'.62,.93',under:'if(photo<.5)c=mustard(c,v);',over:'if(photo<.5)k=mix(k,moonlit(c,v),night*smoothstep(.640,.668,v.y));',decl:`
// The field at night: soft gold under the moon, with blue mist between the rows, so nothing turns grey or black.
vec3 moonlit(vec3 c,vec2 v){float l=dot(c,vec3(.3,.59,.11)),d=clamp((v.y-.640)/.36,0.,1.),lit=smoothstep(.06,.80,l);
 float path=exp(-pow(abs(v.x-sun.x)*ratio/(.10+d*.42),2.)),mist=fb(vec2(v.x*3.+time*.012,v.y*9.));
 vec3 base=mix(vec3(.205,.225,.365),vec3(.090,.104,.170),smoothstep(0.,.85,d)),bloom=mix(vec3(.330,.330,.400),vec3(.205,.205,.260),d);
 vec3 k=mix(base,bloom,lit*.62);k+=path*(vec3(.52,.435,.20)*lit+vec3(.075,.070,.060))*mix(1.,.62,d);
 return mix(k,vec3(.250,.270,.415),clamp(.80*exp(-d*7.)+(mist-.40)*.55*(1.-d),0.,.85));}
vec3 mustard(vec3 c,vec2 v){
 // no haystacks in a flowering field
 vec2 a=abs(v-vec2(.3985,.650))-vec2(.040,.068),b=abs(v-vec2(.231,.665))-vec2(.0185,.034);c=mix(c,texture(pic,v+vec2(.088,0)).rgb,smoothstep(.008,.0,max(a.x,a.y*.6)));c=mix(c,texture(pic,v+vec2(.046,0)).rgb,smoothstep(.006,.0,max(b.x,b.y*.6)));
 float land=smoothstep(.640,.664,v.y+(fb(vec2(v.x*46.,v.y*20.))-.47)*.020);if(land<.001)return c;
 // rows of plants, painted from the back to the front; each row stands nearer and larger than the one behind it
 float d=clamp((v.y-.640)/.36,0.,1.),L=d+.045,near=smoothstep(.015,.17,d),t=log(L/.045)*13.;float gust=ns(vec2((v.x-.6)*ratio/L*.8-time*.17,t*.35)),n=fb(vec2((v.x-.6)*ratio/L*1.6,t*.30)+4.);
 vec3 gold=vec3(.86,.655,.13),f=mix(gold*(.90+.16*n),mix(vec3(.11,.14,.04),vec3(.30,.31,.08),n),near*.92);
 for(int i=0;i<6;i++){float r=ceil(t)+float(i),Lr=.045*exp(r/13.),y=(Lr-L)/(Lr*.27),x=(v.x-.60)*ratio/Lr*25.+hh(vec2(r,3.))*37.+(gust-.5)*.55*y*y;
  float id=floor(x),a=hh(vec2(id,r)),b=hh(vec2(id+41.,r+7.)),cx=.5+(a-.5)*.42,top=.62+.30*b,dx=fract(x)-cx,fl=ns(vec2(x*9.,y*8.5)+r*7.3)*.65+ns(vec2(x*19.,y*17.)+r*3.1)*.35;
  f=mix(f,f*vec3(.80,.82,.74),near*.55*smoothstep(top+.22,top-.25,y));
  f=mix(f,mix(vec3(.17,.23,.06),vec3(.36,.42,.12),y),near*.75*smoothstep(.10,.03,abs(dx+(y-.5)*.10*(a-.5)))*step(y,top)*step(.05,y));
  float m=smoothstep(.10,.38,1.-length(vec2(dx/.46,(y-top)/.30))+(fl-.55)*1.55)*step(.10,hh(vec2(id+9.,r+3.)));
  f=mix(f,mix(vec3(.66,.44,.05),vec3(.99,.84,.30),clamp(.42+(y-top)*1.7+(fl-.5)*1.3,0.,1.)),m*mix(.5,.95,near));}
 f*=.88+.20*gust+.24*exp(-abs(v.x-sun.x)*4.)*(1.-d*.7);f*=mix(1.,.66,smoothstep(.55,1.,d));
 f=mix(f,vec3(.86,.70,.50),.50*exp(-d*18.));
 return mix(c,f*.90,land);}
`};
const SNOW=!SEASON?{decl:'',hush:'lost',under:'',over:'',fade:'.56,.90'}:WET?RAIN:BLOOM?FLOWERS:{hush:NY?'1.':'lost',fade:'.65,.92',
under:'if(photo<.5)c=season(snowOn(noHay(c,u),u),v);',
over:'if(photo<.5){k=hearth(k,v,night);'+(NY?'k=sunrise(k,v);k=mix(k,yearStars(k,v),1.-smoothstep(5.6,8.4,since));':SEASON==='christmas'?'k=tree(k,v);':'')+'}k=mix(k,vec3(.97,.98,1.),flakes(p)*.92);',
decl:`
uniform float since,segn;uniform vec4 seg[34];
float flakes(vec2 p){float s=0.;for(int i=0;i<8;i++){float f=float(i)/7.,g=mix(118.,27.,pow(f,.8));vec2 q=p+f*137.;q.y-=time*mix(62.,17.,f);q.x+=sin(time*.35+f*5.+p.y*.006)*mix(24.,7.,f)-time*mix(13.,4.,f);vec2 id=floor(q/g),c=(q/g-id-.5)*g;float r=mix(4.6,1.15,pow(f,.6))*(.55+.6*hh(id+9.));c-=(vec2(hh(id+31.),hh(id+57.))-.5)*g*.75;s+=smoothstep(r,r*mix(.05,.35,f),length(c))*mix(.80,.62,f);}return min(s,1.);}
vec3 snowOn(vec3 c,vec2 u){float l=dot(c,vec3(.3,.59,.11)),n=fb(u*vec2(70.,120.)),big=fb(u*vec2(7.,34.));
 vec3 sn=mix(vec3(.47,.52,.67),vec3(.80,.81,.87),smoothstep(.02,.30,l*.75+n*.08+(big-.45)*.22));
 float in1=0.,in2=0.,hay=0.,dp=0.;
 float g=smoothstep(.662,.682,u.y+(n-.5)*.012),dk=1.-smoothstep(.36,.48,l);
 float blades=smoothstep(.72,.84,u.y)*smoothstep(.46,.62,n)*.22;
 float cap=(1.-smoothstep(.030,.066,dp+(n-.5)*.06))*.92*dk;
 float hill=smoothstep(.605,.640,u.y)*(1.-g)*dk*(.88+.3*(n-.5));sn=mix(sn,vec3(.50,.53,.66)+(l-.2)*.5,(1.-g)*(1.-hay)*.75);
 sn=mix(sn,mix(vec3(.88,.88,.92),vec3(.60,.65,.80),smoothstep(.36,.44,u.x)*in1+smoothstep(.222,.244,u.x)*in2)+(n-.5)*.10,hay);return mix(c,sn,clamp(mix(g*(.95-blades)+hill,cap,hay),0.,1.));}
vec3 noHay(vec3 c,vec2 u){vec2 a=abs(u-vec2(.3985,.650))-vec2(.040,.068),b=abs(u-vec2(.231,.665))-vec2(.0185,.034);
 c=mix(c,texture(pic,u+vec2(.088,0)).rgb,smoothstep(.008,.0,max(a.x,a.y*.6)));return mix(c,texture(pic,u+vec2(.046,0)).rgb,smoothstep(.006,.0,max(b.x,b.y*.6)));}
float sg(vec2 p,vec2 a,vec2 b){vec2 u=b-a;return length(p-a-u*clamp(dot(p-a,u)/dot(u,u),0.,1.));}
float ball(vec2 e,vec2 c,float r,float aa,out float sh){vec2 d=(e-c)/r;float n=ns(e*26.)*.05+ns(e*9.)*.05-.05,l=length(d)+n;vec3 N=vec3(d,sqrt(max(0.,1.-dot(d,d))));sh=smoothstep(-.35,.95,dot(N,normalize(vec3(-.80,-.42,.42))))+(ns(e*48.)-.5)*.10;return smoothstep(1.+aa/r,1.-aa/r,l);}
vec3 snowman(vec3 c,vec2 v){const float H=.138;vec2 e=(v-vec2(.702,.715))*vec2(ratio,1.)/H;if(abs(e.x)>1.1||e.y<-1.35||e.y>.2)return c;float aa=sc.y/res.y/H,s,m;
 vec3 lo=vec3(.36,.41,.58),hi=vec3(.96,.93,.90),tw=vec3(.15,.10,.09),hat=vec3(.10,.09,.12),red=vec3(.74,.10,.10);
 c=mix(c,vec3(.40,.45,.60),.55*exp(-pow((e.x-.34)/.42,2.)-pow((e.y+.005)/.055,2.)));
 c=mix(c,tw,smoothstep(aa,-aa,min(sg(e,vec2(.14,-.60),vec2(.37,-.73)),sg(e,vec2(.29,-.685),vec2(.35,-.64)))-.011));
 m=ball(e,vec2(0,-.225),.265,aa,s);c=mix(c,mix(lo,hi,s*smoothstep(-.50,-.36,e.y)*.35+s*.65),m*smoothstep(.02,-.05,e.y+(ns(e*14.)-.5)*.09));
 m=ball(e,vec2(.008,-.575),.196,aa,s);c=mix(c,mix(lo,hi,s*(.72+.28*smoothstep(-.76,-.62,e.y))),m);
 c=mix(c,tw,smoothstep(aa,-aa,min(sg(e,vec2(-.14,-.60),vec2(-.36,-.77)),min(sg(e,vec2(-.28,-.71),vec2(-.365,-.70)),sg(e,vec2(-.31,-.73),vec2(-.315,-.81))))-.011));
 for(int i=0;i<3;i++)c=mix(c,hat,smoothstep(aa,-aa,length(e-vec2(-.085+.012*abs(float(i)-1.),-.665+.085*float(i)))-.0145));
 m=ball(e,vec2(0,-.852),.138,aa,s);c=mix(c,mix(lo,hi,s),m);
 float kn=.80+.35*ns(e*vec2(70.,40.)),li=.62+.5*smoothstep(.12,-.12,e.x);float y=e.y+.742-.9*e.x*e.x;m=smoothstep(aa,-aa,max(abs(y)-.036,abs(e.x)-.135));vec2 t=e-vec2(.062+.03*sin(time*.9)*max(0.,e.y+.72),-.60);m=max(m,smoothstep(aa,-aa,max(abs(t.x)-.034,abs(t.y)-.135)));c=mix(c,red*kn*li,m);
 vec2 q=e-vec2(-.105,-.858);float h=clamp(-q.x/.155,0.,1.);m=smoothstep(aa,-aa,abs(q.y-h*.012)-.026*(1.-h))*step(q.x,.012)*step(-.155,q.x);c=mix(c,mix(vec3(.92,.45,.13),vec3(.62,.25,.10),smoothstep(-.02,.025,q.y)),m);
 c=mix(c,hat,smoothstep(aa,-aa,min(length(e-vec2(-.088,-.900)),length(e-vec2(-.018,-.905)))-.0155));
 vec2 a=mat2(.993,-.12,.12,.993)*(e-vec2(.006,-.955));m=max(smoothstep(aa,-aa,max(abs(a.x)-.158,abs(a.y)-.014)),smoothstep(aa,-aa,max(abs(a.x)-.094-.05*a.y*-.4,abs(a.y+.10)-.10)));vec3 hc=hat*(.8+.9*smoothstep(.08,-.10,a.x));hc=mix(hc,red*.75,smoothstep(aa,-aa,abs(a.y+.035)-.018));c=mix(c,hc,m);
 float top=smoothstep(aa,-aa,abs(a.y+.205-.012*ns(a*40.))-.016)*smoothstep(.10,.085,abs(a.x));float br=smoothstep(aa,-aa,abs(a.y+.018)-.010)*step(.095,abs(a.x))*smoothstep(.158,.150,abs(a.x));c=mix(c,mix(lo,hi,.75),max(top,br));return c;}
vec3 fir(vec3 c,vec2 v,float X,float base,float h,float sd){float x=(v.x-X)*ratio,t=(v.y-base)/h+1.;if(t<-.05||t>1.06||abs(x)>h*.45)return c;float n=fb(vec2(x+sd,v.y)*vec2(300.,230.)),dr=abs(x)/(h*.32*max(t,.05)+.003);
 float tt=max(0.,pow(clamp(t,0.,1.),.92)*7.-(.55*dr*dr-.3)*min(1.,t*3.)+(ns(vec2(x*110.+sd,t*8.))-.5)),ti=min(floor(tt),6.),tf=fract(tt),hw=h*.32*(ti+.35+tf*1.35)/7.35+(n-.5)*.09*h*min(1.,t*4.);
 float m=smoothstep(.0012,-.0012,abs(x)-hw)*smoothstep(-.01,.01,t)*smoothstep(1.02,.97,t+(n-.5)*.08);vec3 k=mix(vec3(.05,.09,.09),vec3(.17,.23,.20),n*tf);
 k=mix(k,mix(vec3(.50,.55,.70),vec3(.93,.92,.94),smoothstep(-hw,hw,x)),smoothstep(.75,.25,tf+(n-.5)*1.4)*.88);return mix(c,k,m);}
#define CP vec2(sc.x<.45?off.x+.178*sc.x:.398,.708)
const float CH=.092;
float win(vec2 e,vec2 p,vec2 s,float aa){return smoothstep(aa,-aa,max(abs(e.x-p.x)-s.x,abs(e.y-p.y)-s.y));}
float panes(vec2 e,float aa){return win(e,vec2(-.655,-.33),vec2(.085,.105),aa)+win(e,vec2(-.04,-.27),vec2(.10,.095),aa)+win(e,vec2(.70,-.27),vec2(.10,.095),aa);}
vec3 cottage(vec3 c,vec2 v){vec2 e=(v-CP)*vec2(ratio,1.)/CH;if(abs(e.x)>1.5||e.y<-1.7||e.y>.3)return c;float aa=sc.y/res.y/CH,n=fb(e*vec2(9.,26.)),l=ns(e*7.)*.05;vec3 wall=vec3(.36,.25,.19)*(.70+.6*n),shade=vec3(.20,.16,.19)*(.70+.6*n),lo=vec3(.45,.50,.67),hi=vec3(.96,.94,.93);
 c=mix(c,vec3(.42,.47,.62),.5*exp(-pow((e.x+.25)/1.1,2.)-pow((e.y-.02)/.07,2.)));
 float ch=win(e,vec2(.36,-1.20),vec2(.075,.19),aa);c=mix(c,vec3(.33,.22,.20)*(.7+.6*n),ch);c=mix(c,hi,win(e,vec2(.36,-1.40+l*.5),vec2(.095,.032),aa));
 float side=smoothstep(aa,-aa,max(max(-.35-e.x,e.x-.93),max(-.52-e.y,e.y-.02)));c=mix(c,wall*(.86+.14*smoothstep(-.02,.01,abs(fract(e.y*9.)-.5)-.06)),side);
 float gt=clamp((e.y+1.08)/.60,0.,1.),gl=-.65-.29*gt,gr=-.65+.30*gt;float gab=smoothstep(aa,-aa,max(max(gl-e.x,e.x-gr),max(-1.08-e.y,e.y-.02)));c=mix(c,shade*(.86+.14*smoothstep(-.02,.01,abs(fract(e.y*9.)-.5)-.06)),gab);
 c=mix(c,vec3(.15,.10,.09),win(e,vec2(.32,-.20),vec2(.10,.215),aa));
 c=mix(c,vec3(.80,.78,.78),win(e,vec2(-.655,-.33),vec2(.108,.128),aa)+win(e,vec2(-.04,-.27),vec2(.123,.118),aa)+win(e,vec2(.70,-.27),vec2(.123,.118),aa));
 float rt=(e.y+1.14)/.68,edge=.035*(ns(vec2(e.x*9.,2.))-.3);float rl=-.68+.32*rt,rr=.74+.32*rt;float roof=smoothstep(aa,-aa,max(max(rl-e.x,e.x-rr),max(-1.14-l-e.y,e.y+.46-edge)));
 c=mix(c,shade*.7,smoothstep(aa,-aa,max(max(rl-e.x,e.x-rr),max(-.5-e.y,e.y+.42-edge)))*.8);c=mix(c,mix(hi,lo,smoothstep(.25,1.05,rt+(n-.5)*.5)*.75),roof);
 float ls=sg(e,vec2(-.67,-1.12),vec2(-1.01,-.46))-.045-.012*n;c=mix(c,mix(lo,hi,.35+.3*n),smoothstep(aa,-aa,ls));
 float dr=e.y+.015-.05*ns(vec2(e.x*4.,1.))+.012*n;return mix(c,mix(lo,hi,.55+.3*n),smoothstep(-aa,aa,dr)*smoothstep(1.25,1.0,abs(e.x+.03))*smoothstep(.12,.04,e.y));}
vec3 hearth(vec3 k,vec2 v,float nt){vec2 e=(v-CP)*vec2(ratio,1.)/CH;if(abs(e.x)>3.2||e.y<-4.5||e.y>1.8)return k;float aa=sc.y/res.y/CH,g=mix(.45,1.,nt),fl=.94+.06*sin(time*1.7)*sin(time*.9+1.);
 float up=clamp((-1.42-e.y)/2.6,0.,1.),sx=.36+up*up*1.1+.22*sin(up*5.-time*.35)*up;float sm=exp(-pow((e.x-sx)/(.06+.34*up),2.))*step(e.y,-1.40)*(1.-up)*smoothstep(0.,.05,up)*(.35+1.1*fb(vec2(e.x*3.,e.y*2.2+time*.45)));k=mix(k,mix(vec3(.90,.87,.87),vec3(.58,.62,.76),nt),clamp(sm*.62,0.,1.));
 float p=clamp(panes(e,aa),0.,1.);float bars=min(min(abs(e.x+.655),abs(e.x+.04)),min(abs(e.x-.70),min(abs(e.y+.27)+step(e.x,-.4),abs(e.y+.33)+step(-.4,e.x))));vec3 W=mix(vec3(1.,.62,.24),vec3(1.,.86,.52),smoothstep(-.42,-.18,e.y))*fl;k=mix(k,W*mix(.55,1.,smoothstep(.010,.018,bars)),p);
 float h=0.;h+=exp(-length(e-vec2(-.655,-.33))*3.4)+exp(-length(e-vec2(-.04,-.27))*3.4)+exp(-length(e-vec2(.70,-.27))*3.4);float s=exp(-pow((e.x+.04)/.24,2.))+exp(-pow((e.x-.70)/.24,2.))+.7*exp(-pow((e.x+.72)/.22,2.));s*=smoothstep(.0,.07,e.y)*exp(-e.y*4.5);return k+vec3(1.,.55,.22)*(h*.30*(1.-p)+s*.50)*g*fl;}
vec3 season(vec3 c,vec2 v){c=fir(c,v,.262,.690,.070,3.);c=fir(c,v,.216,.697,.118,1.);c=fir(c,v,.241,.703,.092,7.);c=fir(c,v,.337,.700,.128,5.);return ${SEASON==='winter'?'cottage(c,v)':'snowman(cottage(c,v),v)'};}
`+(NY?`vec3 sunrise(vec3 k,vec2 v){float r=smoothstep(0.,1.,clamp((since-4.)/12.,0.,1.));vec2 S=vec2(.637,mix(.700,.500,r)),d=(v-S)*vec2(ratio,1.);float D=length(d),sky=smoothstep(.641,.631,v.y),lit=smoothstep(0.,.45,r);
 vec3 a=vec3(.95,.36,.24)*exp(-abs(v.y-.625)*9.)*exp(-abs(v.x-.637)*1.6)*.34*(1.-r*.75)+vec3(1.,.56,.24)*exp(-D*5.)*.50*mix(.3,1.,sky)+vec3(1.,.80,.50)*exp(-D*17.)*.42*sky;
 float an=atan(d.x,-d.y);a+=vec3(1.,.66,.36)*exp(-D*3.6)*smoothstep(.02,.14,D)*smoothstep(.35,.9,ns(vec2(an*4.+20.,time*.04)))*smoothstep(1.5,.7,abs(an))*.15*sky;
 k=1.-(1.-min(k,1.))*(1.-clamp(a*lit,0.,1.));return mix(k,mix(vec3(1.,.66,.28),vec3(1.,.97,.84),r),smoothstep(.0235,.0195,D)*sky);}
vec3 yearStars(vec3 k,vec2 v){vec2 q=vec2((v.x-off.x-.5*sc.x)*ratio,v.y);if(abs(q.x)>.34||v.y<.10||v.y>.48)return k;float px=sc.y/res.y;
 for(int i=0;i<int(segn);i++){vec2 A=seg[i].xy,B=seg[i].zw,ba=B-A,pa=q-A;float a=float(i),on=clamp((since-.6-a*.16)/.7,0.,1.),L=length(ba),h=clamp(dot(pa,ba)/(L*L),0.,1.);float D=length(pa-ba*h);
  k+=vec3(.70,.80,1.)*smoothstep(px*1.5,0.,D)*step(h,on)*smoothstep(.006,.011,min(h,1.-h)*L)*.42;
  for(int j=0;j<2;j++){float s=j==0?step(.01,on):step(.99,on),e=length(q-(j==0?A:B)),m=hh((j==0?A:B)*900.+500.),tw=.82+.18*sin(time*(.7+m)+m*40.);k+=vec3(.92,.95,1.)*(exp(-e*e*mix(170000.,70000.,m))*.75+exp(-e*85.)*.16)*tw*s;}}return k;}`:`vec3 tree(vec3 k,vec2 v){float lum=dot(k,vec3(.33)),h=.235,y0=.468;vec2 q=v*vec2(ratio,1.);float x=q.x-(sc.x<.62?off.x+.5*sc.x:.548)*ratio,t=(v.y-y0)/h;
 k*=1.-.30*exp(-pow(abs(x)/.075,2.)-pow((v.y-.708)/.010,2.));k+=vec3(1.,.62,.28)*exp(-length(vec2(x,(v.y-.60)*.75))*13.)*.20;
 float n=fb(vec2(x,v.y)*vec2(210.,150.)),dr=abs(x)/(h*.35*max(t,.05)+.004);float tt=max(0.,pow(clamp(t,0.,1.),.92)*8.-(.55*dr*dr-.3)*min(1.,t*3.)+(ns(vec2(x*70.,t*9.))-.5)*.9),ti=min(floor(tt),7.),tf=fract(tt),n2=ns(vec2(x*95.+ti*7.,ti*3.));
 float hw=h*.35*(ti+.35+tf*(.95+.4*n2))/8.35+(n-.5)*.018*min(1.,t*4.);float m=smoothstep(.0016,-.0016,abs(x)-hw)*smoothstep(-.005,.006,t)*smoothstep(1.,.985,t+(n-.5)*.05);
 float trunk=smoothstep(.0045,.0035,abs(x))*step(.95,t)*step(t,1.045);k=mix(k,vec3(.13,.09,.08),trunk);
 vec3 c=mix(vec3(.045,.085,.075),vec3(.15,.22,.17),smoothstep(.35,.7,n)*(.5+.5*tf));c=mix(c,c*1.7+vec3(.09,.04,.01),smoothstep(0.,hw,x)*.45);
 float sn=smoothstep(.55,.10,tf+(n-.5)*1.7)*smoothstep(.35,1.1,abs(x)/max(hw,.001)+n*.6);c=mix(c,vec3(.70,.74,.84)*mix(.55,1.,smoothstep(.1,.5,lum)),sn*.72);k=mix(k,c,m);
 for(int i=0;i<34;i++){float a=float(i),r=hh(vec2(a,11.)),yy=.06+.88*sqrt((a+.5)/34.),X=sin(a*2.4+1.)*.80*h*.35*yy*(.85+.25*r);vec2 d=vec2(x-X,v.y-(y0+h*yy+.006*cos(a*2.4)));float on=.72+.28*sin(time*(.6+r)+a*2.1),D=length(d);vec3 C=mix(vec3(1.,.70,.32),vec3(1.,.90,.66),r);k+=C*(exp(-D*230.)*.55+exp(-D*D*620000.)*1.3)*on;}
 float D=length(vec2(x,v.y-y0));k+=vec3(1.,.88,.62)*(exp(-D*95.)*.6+exp(-D*D*140000.)*1.4);return k;}`)};
// Snow on the ground at the bottom of every page, with marsh grass through it and a little snow falling.
function footSnow(){const end=document.querySelector('.end');if(!end||end.querySelector('canvas'))return;const cv=document.createElement('canvas'),x=cv.getContext('2d'),calm=matchMedia('(prefers-reduced-motion:reduce)').matches;cv.setAttribute('aria-hidden','true');end.append(cv);
 const h=n=>{const s=Math.sin(n*127.1+11.7)*43758.5453;return s-Math.floor(s)},no=t=>{const i=Math.floor(t),k=t-i;return h(i)+(h(i+1)-h(i))*k*k*(3-2*k)},fb=t=>no(t)*.6+no(t*2.7+9)*.27+no(t*7.3+4)*.13;
 let W,H,still,key='',raf=0,seen=false;const FL=Array.from({length:90},(_,i)=>({x:h(i),y:h(i+200),z:h(i+400)}));
 function ground(dark){still=document.createElement('canvas');still.width=cv.width;still.height=cv.height;const c=still.getContext('2d'),d=cv.width/W;c.scale(d,d);
  const L=dark?[['#7f8bb0','#4c577e'],['#b4bfdb','#76829f'],['#e9eef9','#a3aeca']]:[['#d3dcec','#c3cee3'],['#e3e9f4','#c6d0e5'],['#fbfcff','#ccd6e9']];
  L.forEach(([a,b],l)=>{const top=[104,78,50][l],amp=[52,44,34][l],sc=[330,250,400][l],yy=X=>H-top-(fb(X/sc+l*17+3)-.5)*amp*1.6;
   for(let i=0,n=Math.round(W/(l<2?46:70));i<n;i++){const s=i+l*300;if(h(s*3.3)<.45)continue;const X=(i+h(s))*W/n,b0=yy(X)+5;c.lineCap='round';for(let k=0;k<7;k++){const r=h(s*9+k),ht=(12+26*r)*(l?1:.7),lean=(h(s*5+k)-.42)*22;c.strokeStyle=dark?`rgba(${24+r*26},${26+r*26},${38+r*30},.9)`:`rgba(${112+r*50},${98+r*40},${78+r*30},.75)`;c.lineWidth=.7+r*.7;c.beginPath();c.moveTo(X+(k-3)*1.7,b0);c.quadraticCurveTo(X+(k-3)*1.7,b0-ht*.7,X+(k-3)*1.7+lean,b0-ht);c.stroke()}}
   c.save();c.beginPath();c.moveTo(0,H);for(let X=0;X<=W+3;X+=3)c.lineTo(X,yy(X));c.lineTo(W+3,H);c.closePath();const g=c.createLinearGradient(0,H-top-amp*.7,0,H);g.addColorStop(0,a);g.addColorStop(1,b);c.fillStyle=g;c.fill();c.clip();
   for(let i=0;i<W/16;i++){const X=h(i+l*999)*W,Y=yy(X)+(.12+h(i*1.7+l)*.9)*top,r=30+h(i*4.1)*70,up=h(i*2.3)>.5,q=c.createRadialGradient(0,0,0,0,0,r),k=up?'255,255,255':'70,84,130';q.addColorStop(0,`rgba(${k},${up?.16:.10})`);q.addColorStop(1,`rgba(${k},0)`);c.save();c.translate(X,Y);c.scale(1,.24);c.fillStyle=q;c.fillRect(-r,-r,2*r,2*r);c.restore()}
   for(let i=0;i<W*.5;i++){const X=h(i*1.9+l*77)*W;c.fillStyle='rgba(255,255,255,.5)';c.fillRect(X,yy(X)+h(i*3.7+l)*top,1,1)}c.restore()})}
 function draw(t){raf=0;if(!cv.isConnected)return;const dark=document.documentElement.dataset.theme==='dark',d=Math.min(devicePixelRatio||1,2),k=[cv.clientWidth,cv.clientHeight,dark,d].join();
  if(k!==key){key=k;W=cv.clientWidth;H=cv.clientHeight;cv.width=W*d;cv.height=H*d;ground(dark)}
  x.setTransform(1,0,0,1,0,0);x.clearRect(0,0,cv.width,cv.height);x.drawImage(still,0,0);x.setTransform(d,0,0,d,0,0);const n=Math.min(90,W/11);
  for(let i=0;i<n;i++){const f=FL[i],s=t/1000,Y=(f.y*H+s*(12+26*f.z))%H,X=(((f.x*W+Math.sin(s*.4+i)*14-s*5*f.z)%W)+W)%W;x.fillStyle=dark?'#eef2fb':'#9fb0cf';x.globalAlpha=Math.min(1,Y/(H*.45))*Math.min(1,(H-20-Y)/50<0?0:(H-20-Y)/50)*(.45+.5*f.z);x.beginPath();x.arc(X,Y,.7+1.7*f.z*f.z,0,7);x.fill()}x.globalAlpha=1;
  if(seen&&!calm)raf=requestAnimationFrame(draw)}
 const go=()=>{if(!raf)raf=requestAnimationFrame(draw)};new IntersectionObserver(e=>{seen=e[0].isIntersecting;go()}).observe(cv);new ResizeObserver(go).observe(cv);new MutationObserver(go).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});}

// The painting (marsh). sun: where the sun is, water: where it ripples, sky: where the sky ends, oy/cx: which part to show.
const ART={
 marsh:{n:'Marsh sunset',c:'Sunset over the Marsh, Martin Johnson Heade, about 1876',r:1600/788,sun:[.637,.546],water:[.83,.93],sky:.55,oy:.92,cx:.6,lift:.8}};
const art=()=>'marsh';

// The light in the painting follows the reader's own clock. ?hour=7 tries another time of day.
const HOUR=()=>{const h=new URLSearchParams(location.search).get('hour');if(h!==null)return+h;const d=new Date;return d.getHours()+d.getMinutes()/60};
const LIGHT=[[0,1,.0],[5,1,.0],[6.5,0,.75],[9,0,1],[15,0,1],[17.5,0,.15],[19,0,.0],[20.5,.8,.0],[22,1,0],[24,1,0]];
const at=h=>{for(let i=1;i<LIGHT.length;i++){const a=LIGHT[i-1],b=LIGHT[i];if(h<=b[0]){const k=(h-a[0])/(b[0]-a[0]);return[a[1]+(b[1]-a[1])*k,a[2]+(b[2]-a[2])*k]}}return[1,0]};
const FR=`uniform sampler2D pic;uniform vec2 off,sc;uniform float ratio,night,day,wake,sky,lift,sway,photo;uniform vec3 foot;uniform vec2 sun,water;uniform float lost;${SNOW.decl}
void main(){vec2 p=gl_FragCoord.xy/dpr;p.y=res.y-p.y;vec2 s=p/res,u=off+s*sc,v=u;float hush=${SNOW.hush};
 float hs=step(0.,sun.x),wat=smoothstep(water.x,water.y,u.y)*step(0.,water.x);u.x+=wat*.0042*sin(u.y*260.+time*1.3+ns(vec2(u.x*14.,time*.3))*5.);
 float gr=smoothstep(.62,.72,u.y)*(1.-smoothstep(.80,.88,u.y))*hs;u.x+=gr*.0011*sin(time*.9+u.x*36.+u.y*60.);
 u+=sway*.0022*vec2(sin(time*.8+u.y*7.+u.x*4.),cos(time*.6+u.x*8.))*smoothstep(sky,sky+.25,u.y+.12);
 float sk=sky>0.?1.-smoothstep(sky-.06,sky+.07,u.y):0.;u.x+=sk*.004*sin(time*.05+u.y*7.)*(1.-photo);
 vec3 c=texture(pic,u).rgb;if(hush>.001&&photo<.5){vec2 d=(u-sun)*vec2(ratio,1.);c=mix(c,mix(texture(pic,u-vec2(.034,0)).rgb,texture(pic,u+vec2(.034,0)).rgb,.5),smoothstep(.066,.034,length(d)));}${SNOW.under}float l=dot(c,vec3(.3,.59,.11));float ds=hs>0.?length((u-sun)*vec2(ratio,1.)):9.;
 vec3 lt=pow(c,vec3(lift));vec3 dusk=lt*1.08;dusk=mix(dusk,dusk*vec3(1.05,.985,.91),(1.-hs)*(1.-photo)*.8);dusk+=vec3(1.,.62,.30)*exp(-ds*7.)*(1.-hush)*(.30+.05*sin(time*.6));
 vec3 dy=mix(pow(c,vec3(lift*.92))*1.03,mix(pow(c,vec3(.60))*1.08,vec3(l)*1.15,.25),hs);dy+=vec3(1.,.9,.7)*exp(-ds*5.)*.28*(1.-hush);dy=mix(dy,mix(vec3(.80,.88,.93),vec3(.97,.90,.88),smoothstep(sky*.2,sky,u.y)),sk*.38*hs);
 vec3 nt=mix(vec3(l),c,.32)*mix(vec3(.40,.50,.78),vec3(.34,.42,.62),1.-hs)*.92+vec3(.012,.018,.045);nt=mix(nt,c*vec3(.50,.54,.66),photo);nt+=(1.-hush)*vec3(.72,.78,.95)*(smoothstep(.030,.024,ds)*.9+exp(-ds*8.)*.20);
 vec2 g=floor(u*vec2(330.,162.));float st=step(.9965,hh(g))*(1.-smoothstep(sky*.25,max(sky*.8,.01),u.y))*step(.01,sky)*(1.-photo);vec2 f=fract(u*vec2(330.,162.))-.5;nt+=st*smoothstep(.35,.0,length(f))*(.45+.4*sin(time*1.4+hh(g+3.)*40.));
 vec3 k=mix(mix(dusk,dy,day),nt,night);k=mix(k,vec3(1.),(1.-dark)*(1.-night)*.38*smoothstep(.17,.0,s.y));${SNOW.over}
 vec3 G=mix(vec3(1.),vec3(.059,.067,.086),dark);
 float fy=s.y*foot.x+foot.y,e=(fb(vec2(s.x*3.5+time*.015,fy*3.))-.47)*.20;float m=1.-smoothstep(${SNOW.fade},fy-foot.z+e+.05*cos((s.x-.5)*6.));o=vec4(mix(G,k,m)+(hh(p)-.5)*.012,1.)*smoothstep(0.,1.,wake);}`;
// The New Year sunrise plays once on the homepage. Everywhere else the sun is already up.
let dawn=0;const sunAge=(G,calm)=>{if(calm||document.body.dataset.view!=='home')return 20;if(!G.ready)return 0;dawn||=performance.now();return(performance.now()-dawn)/1000};
function paint(){
 // If the painting is not ready quickly, show a still copy of it and fade over when it is.
 let wait=setTimeout(()=>{wait=null;if(!cv.isConnected||shown)return;soon=document.createElement('img');soon.className='still soon';soon.alt='';soon.src=ASSETS+'img/marsh.webp';cv.after(soon)},400),soon=null,shown=false;
 const still=()=>{if(cv.isConnected)cv.outerHTML=`<img class="still" src="${ASSETS}img/marsh.webp" alt="">`};const cv=document.querySelector('#main canvas:not(.end canvas)'),id=cv.dataset.pic||art(),K=ART[id];let made=0,T0=null,mx=0,gx=0,n=null,d=0;
 const G=GLX(cv,FR,{shown(){shown=true;document.querySelector('.sit')?.classList.add('on');clearTimeout(wait);if(soon){soon.classList.add('go');setTimeout(()=>soon.remove(),1300)}},set(G,T,calm){const{gl,main}=G;if(!made){made=1;G.fail=still;G.tex(0,ASSETS+'img/marsh.webp');G.once()}if(G.ready&&T0===null)T0=T;gx+=(mx-gx)*.04;
  const dk=document.documentElement.dataset.theme==='dark',L=at(HOUR()),age=sunAge(G,calm),ez=x=>{x=Math.min(1,Math.max(0,x));return x*x*(3-2*x)},tn=NY?1-ez((age-4)/8)*(dk?.36:1):dk?1:0,td=NY?(dk?0:ez((age-9)/8)*.45):dk||L[0]>.5?0:L[1];document.body.classList.toggle('nightsky',!dk&&tn>.45);if(NY){gl.uniform1f(main.u('since'),age);gl.uniform1f(main.u('segn'),YEAR.length/4);gl.uniform4fv(main.u('seg[0]'),YEAR)}gl.uniform1f(main.u('lost'),cv.dataset.lost===undefined?0:1);if(n===null||calm){n=tn;d=td}n+=(tn-n)*.04;d+=(td-d)*.04;
  const view=(w,h)=>{const A=w/h,I=K.r;let sx=1,sy=1;if(A>I)sy=I/A;else sx=A/I;const z=A>I&&K.z||.97;sx*=z;sy*=z;return[Math.min(1-sx,Math.max(0,(A>I?K.cw||.5:K.cx)-sx/2)),(1-sy)*(SNOWY&&A>2.4&&!K.photo?.7:K.oy),sx,sy]};
  let V=view(G.w,G.h),foot=[1,0,0];const sit=SIT.now;if(sit){const a=view(sit.w,sit.h),k=sit.k,from=[a[0],a[1]+sit.y/sit.h*a[3],a[2]*G.w/sit.w,a[3]*G.h/sit.h];V=V.map((x,i)=>from[i]+(x-from[i])*k);V[0]+=Math.sin(T*.05)*.006*k;V[1]+=Math.sin(T*.037)*.004*k;foot=[G.h/sit.h*(1-k)+k,sit.y/sit.h*(1-k),k*1.05]}
  gl.uniform2f(main.u('sc'),V[2],V[3]);gl.uniform2f(main.u('off'),V[0]+gx*.008,V[1]);gl.uniform3f(main.u('foot'),...foot);gl.uniform1f(main.u('ratio'),K.r);gl.uniform2f(main.u('sun'),...(K.sun||[-1,-1]));gl.uniform2f(main.u('water'),...(K.water||[-1,-1]));for(const k of['sky','lift','sway','photo'])gl.uniform1f(main.u(k),K[k]||0);gl.uniform1f(main.u('night'),n);gl.uniform1f(main.u('day'),d);gl.uniform1f(main.u('wake'),calm?1:T0===null?0:Math.min(1,(T-T0)/.9));gl.uniform1i(main.u('pic'),0);gl.uniform1i(main.u('nz'),1)}});
 if(!G)still();onpointermove=e=>{if(e.pointerType!=='touch')mx=e.clientX/innerWidth*2-1}}

// Movement, with GSAP. Nothing inside an essay's text moves, and none of this runs for readers who ask their device for less motion.
gsap.registerPlugin(ScrollTrigger);
const LATE=performance.now()>1100;
const MOTION=(()=>{const OK='(prefers-reduced-motion: no-preference)',$=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];let ctx=null,first=true,bar,floating=false,ready=false,rests=[];
 // One line that glides to the link you point at, and rests under the page you are on.
 function glide(nav,pick){const line=document.createElement('i');line.className='glide';line.setAttribute('aria-hidden','true');nav.append(line);let shown=false;
  const go=(a,now)=>{if(!a||!a.offsetWidth){shown=false;return gsap.to(line,{autoAlpha:0,duration:.25,overwrite:true})}const v={x:a.offsetLeft,y:a.offsetTop+a.offsetHeight/2+13,scaleX:a.offsetWidth/100};if(!shown||now)gsap.set(line,v);shown=true;gsap.to(line,{...v,autoAlpha:1,duration:.5,ease:'power3.out',overwrite:true})};
  const rest=now=>go(pick&&$(pick,nav),now);const over=e=>{const a=e.target.closest('a,button');if(a&&(e.type!=='pointerover'||e.pointerType!=='touch'))go(a)};
  nav.addEventListener('pointerover',over);nav.addEventListener('focusin',e=>e.target.matches(':focus-visible')&&over(e));nav.addEventListener('pointerleave',()=>rest());nav.addEventListener('focusout',()=>rest());rest(true);return rest}
 // The menu slips away while you read down, and comes back as a small floating bar when you scroll up.
 function float(on){if(on===floating)return;floating=on;gsap.killTweensOf(bar);if(on){bar.classList.add('float');gsap.fromTo(bar,{y:-90,autoAlpha:0},{y:0,autoAlpha:1,duration:.55,ease:'power3.out'});rests[0]?.(true)}
  else gsap.to(bar,{y:-90,autoAlpha:0,duration:.3,ease:'power2.in',onComplete(){bar.classList.remove('float');gsap.set(bar,{clearProps:'transform,opacity,visibility'});if(scrollY<120)gsap.from(bar,{autoAlpha:0,duration:.4,clearProps:'opacity,visibility'});rests[0]?.(true)}})}
 function setup(){ready=true;bar=$('.bar');document.documentElement.classList.add('moving');rests=[glide($('nav',bar),'[aria-current]')];
  let last=scrollY,turn=scrollY;addEventListener('scroll',()=>{const y=scrollY,down=y>last;if((y>last)!==(last>turn))turn=last;if(y<120)float(false);else if(down&&y-turn>12)float(false);else if(!down&&turn-y>36&&y>innerHeight*.6)float(true);last=y},{passive:true});
  bar.addEventListener('pointerover',e=>{const c=e.target.closest('.mark')&&$('.mark .comma',bar);if(c&&!gsap.isTweening(c))gsap.timeline().to(c,{rotation:-14,y:-1,duration:.22,ease:'power2.out',transformOrigin:'50% 30%'}).to(c,{rotation:0,y:0,duration:.9,ease:'elastic.out(1,.45)'})});
  $('.theme',bar).addEventListener('click',()=>{gsap.fromTo($$('.theme svg',bar),{rotation:-70,scale:.6},{rotation:0,scale:1,duration:.6,ease:'back.out(1.8)'});gsap.fromTo($('.theme .word',bar),{opacity:0,y:5},{opacity:1,y:0,duration:.4,clearProps:'all'});requestAnimationFrame(()=>rests[0]?.())});
  addEventListener('resize',()=>rests.forEach(r=>r(true)));document.fonts?.ready.then(()=>rests.forEach(r=>r(true)));
  if(LATE)return;const parts=[$('.mark',bar),...$$('nav > a, nav > button',bar),$('.pill',bar)];gsap.set(parts,{transition:'none'});gsap.from(parts,{y:-14,opacity:0,duration:.7,stagger:.06,ease:'power3.out',delay:.1,clearProps:'all'})}
 // Things below the first screen rise a little as they come into view, once. Only opacity is used, never visibility, so links and the search box can always take focus.
 function rise(sel,y=26){const el=$$(sel).filter(e=>e.getBoundingClientRect().top>innerHeight);if(!el.length)return;gsap.set(el,{opacity:0,y,transition:'none'});ScrollTrigger.batch(el,{start:'top 97%',once:true,onEnter:b=>gsap.to(b,{opacity:1,y:0,duration:.8,stagger:.08,ease:'power3.out',overwrite:true,clearProps:'opacity,visibility,transform,transition'})})}
 // About: the comma tips into place, drifts a little as you scroll, and the text rises in.
 function about(){const up=(s,o)=>gsap.from(s,{y:26,opacity:0,duration:.9,stagger:.08,ease:'power3.out',clearProps:'opacity,transform',...o});
  if(!EXTRA.flew&&!LATE)gsap.from('.about .cm',{scale:.82,rotation:9,opacity:0,duration:1.5,ease:'power4.out',transformOrigin:'50% 30%'});gsap.from('.about .ph',{attr:{x:-6,y:-9,width:55,height:73.3},duration:2.4,ease:'power3.out'});if(!LATE)up('.about .hd>*',{delay:.1});
  gsap.to('.about .cm',{y:-46,ease:'none',scrollTrigger:{trigger:'.about',start:'top top',end:'+=90%',scrub:.6}});up('.about .lo>*',{scrollTrigger:{trigger:'.about .lo',start:'top 90%',once:true}})}
 function page(v){const top=$$('.hero>*:not(canvas,.still),.listhead>*,.listhead+.topics li,.find').slice(0,16);if(top.length&&!LATE)gsap.set(top,{transition:'none'}),gsap.from(top,{y:18,opacity:0,duration:.8,stagger:.05,delay:.05,ease:'power3.out',clearProps:'opacity,transform,transition'});
  rise('.cards a');rise('.rows:not(.found)>li');rise('.allbtn');rise('.next');if(v==='about')about();
  const end=$('.end'),nav=$('.end nav');if(end){rests[1]=glide(nav);const it=[$('.end>span'),...$$('a',nav)];gsap.from(it,{y:16,opacity:0,duration:.7,stagger:.06,ease:'power3.out',clearProps:'all',scrollTrigger:{trigger:end,start:'top 97%',once:true}})}
  first=false}
 return{enter(v){if(!matchMedia(OK).matches)return;ctx?.revert();if(!ready)setup();if(floating){gsap.killTweensOf(bar);floating=false;bar.classList.remove('float');gsap.set(bar,{clearProps:'transform,opacity,visibility'})}rests.length=1;rests[0]();ctx=gsap.context(()=>page(v));requestAnimationFrame(()=>ScrollTrigger.refresh())},
  results(){if(matchMedia(OK).matches)gsap.from('.found>li',{y:10,opacity:0,duration:.35,stagger:.04,ease:'power2.out',overwrite:true,clearProps:'all'})},on:()=>matchMedia(OK).matches}})();

const READ=(()=>{const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
 const store={get:k=>{try{return localStorage.getItem(k)}catch{return null}},set:(k,v)=>{try{localStorage.setItem(k,v)}catch{}}};
 const ICON={play:'<path d="M8 5.5v13l10.5-6.5z" fill="currentColor"/>',pause:'<path d="M8 6v12M16 6v12"/>',share:'<path d="M12 15V4M8 7.5 12 3.5l4 4M6 11.5H5v8.5h14v-8.5h-1"/>'};
 const icon=n=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON[n]}</svg>`;
 const SIZES=['Normal','Large','Largest'];let stop=()=>{},line=null,track=null;
 const canTalk=()=>'speechSynthesis'in window&&'SpeechSynthesisUtterance'in window;
 function size(){const b=$('.size'),p=$('.prose');let i=Math.min(2,Math.max(0,+store.get('ba-size')||0));const show=()=>{p.dataset.size=i;$('.vh',b).textContent='Text size: '+SIZES[i];b.dataset.size=i};show();b.onclick=()=>{i=(i+1)%3;store.set('ba-size',i);show();dispatchEvent(new Event('scroll'))}}
 function sources(e){const prose=$('.prose');$$('a:not([href])',prose).forEach(a=>a.replaceWith(...a.childNodes));
  $$('a[href^="http"]',prose).filter(a=>a.host!==location.host&&a.textContent.trim()&&!a.querySelector('img')).forEach((a,k)=>{const host=new URL(a.href).hostname.replace(/^www\./,''),name=a.title||a.textContent,b=document.createElement('button'),box=document.createElement('span'),block=a.closest('p,li')||a.parentNode;
   b.className='cite';b.textContent=k+1;b.setAttribute('aria-label',`Source ${k+1}: ${name}`);b.setAttribute('aria-expanded','false');b.setAttribute('aria-controls','src'+k);
   box.className='src';box.id='src'+k;box.hidden=true;box.append(`${k+1}. ${name} `);const go=document.createElement('a');go.href=a.href;go.target='_blank';go.rel='noopener';go.textContent=`Open on ${host}`;box.append(go);
   b.onclick=()=>{const open=box.hidden;box.hidden=!open;b.setAttribute('aria-expanded',open)};block.append(box);
   // Keep the number on the same line as the word before it.
   const w=document.createTreeWalker(a,NodeFilter.SHOW_TEXT);let last=null;while(w.nextNode())last=w.currentNode;const hold=document.createElement('span');hold.style.whiteSpace='nowrap';if(last){const cut=last.splitText(last.data.trimEnd().lastIndexOf(' ')+1);cut.replaceWith(hold);hold.append(cut)}else a.append(hold);hold.append(b);a.replaceWith(...a.childNodes)})}
 function shareIt(e){const b=$('.share button'),label=$('span',b),say=$('.share [role=status]'),url=e.url;let t;
  const tell=m=>{label.textContent=m;say.textContent=m;clearTimeout(t);t=setTimeout(()=>{label.textContent='Share this essay';say.textContent=''},2600)};
  const copy=async()=>{try{await navigator.clipboard.writeText(url);tell('Link copied')}catch{const i=document.createElement('textarea');i.value=url;i.style.cssText='position:fixed;opacity:0';document.body.append(i);i.select();const ok=document.execCommand('copy');i.remove();b.focus();tell(ok?'Link copied':'Couldn’t copy the link')}};
  b.onclick=async()=>{if(navigator.share&&matchMedia('(pointer:coarse)').matches){try{await navigator.share({title:e.title,url})}catch(x){if(x.name!=='AbortError')copy()}}else copy()}}
 // Device voice: an Indian English voice first, and one stored on the device before one that works over the internet.
 const voice=()=>speechSynthesis.getVoices().filter(v=>/^en/i.test(v.lang)).sort((a,b)=>rank(b)-rank(a))[0],rank=v=>(/^en[-_]IN/i.test(v.lang)?4:/^en[-_]GB/i.test(v.lang)?2:0)+(v.localService?1:0);
 function listen(e,words){const b=$('.listen');if(!b)return;const label=$('span',b);let on=false,mode='device',au=null,i=0,run=0;
  const show=(s,t)=>{on=s;b.innerHTML=s&&EXTRA.on?'<svg class="bars" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="4.5" y="5" width="3" height="14" rx="1.5"/><rect x="10.5" y="5" width="3" height="14" rx="1.5"/><rect x="16.5" y="5" width="3" height="14" rx="1.5"/></svg>':icon(s?'pause':'play');label.textContent=t||(s?'Pause':'Continue');b.append(label)},clock=s=>`${Math.floor(s/60)}:${String(Math.floor(s%60)).padStart(2,'0')}`;
  const speak=()=>{const id=++run;if(i>=words.length){i=0;return show(false,'Listen')}const u=new SpeechSynthesisUtterance(words[i]),v=voice();if(v)u.voice=v;u.lang=v?v.lang:'en-IN';u.rate=.96;u.onend=()=>{if(id===run&&on){i++;speak()}};u.onerror=()=>{if(id===run)show(false,'No voice on this browser')};speechSynthesis.speak(u)};
  const device=()=>{mode='device';if(!canTalk())return show(false,'No voice on this browser');speechSynthesis.cancel();show(true);speak()};
  const file=()=>{if(!au){au=new Audio(`${VOICE}audio/${e.slug}.mp3`);au.ontimeupdate=()=>{if(on&&au.duration)label.textContent=`Pause, ${clock(au.duration-au.currentTime)} left`};au.onended=()=>{au.currentTime=0;show(false,'Listen')};au.onpause=()=>{if(!au.ended)show(false)};au.onplay=()=>show(true);
    if('mediaSession'in navigator)navigator.mediaSession.metadata=new MediaMetadata({title:e.title,artist:'Arnav Batra',album:'Briefly, Arnav'})}
   au.play().catch(()=>{if(au?.error){au=null;device()}})};
  // A small note beside the button each time listening starts: the voice is still in beta.
  const tip=document.createElement('span');tip.className='beta';tip.textContent='Still in beta';tip.setAttribute('aria-hidden','true');b.parentNode.append(tip);let tl;
  const hint=()=>{tl?.kill();tip.style.left=b.offsetLeft+b.offsetWidth/2+'px';const m=EXTRA.on;gsap.set(tip,{xPercent:-50});tl=gsap.timeline().fromTo(tip,{opacity:0,y:m?6:0,scale:m?.92:1},{opacity:1,y:0,scale:1,duration:m?.45:.01,ease:'back.out(2)'}).to(tip,{opacity:0,y:m?-4:0,duration:m?.5:.01,ease:'power2.in'},'+=2.2')};
  b.onclick=()=>{if(on){if(mode==='file')au.pause();else{run++;speechSynthesis.cancel();show(false)}}else{hint();mode==='file'?file():device()}};
  // Is there a recording? The list is kept beside the recordings. Without one, the reader's own device reads the essay.
  if(canTalk())b.hidden=false;if(VOICE)fetch(VOICE+'index.json').then(r=>r.ok?r.json():{}).then(l=>{if(l[e.slug]&&!on&&!i){mode='file';b.hidden=false}}).catch(()=>{});
  stop=()=>{run++;on=false;tl?.kill();tip.remove();if(au){au.onpause=null;au.pause();au.removeAttribute('src');au=null}if(canTalk())speechSynthesis.cancel();stop=()=>{}}}
 function bar(){line=document.createElement('i');line.className='readline';line.setAttribute('aria-hidden','true');document.body.append(line);const p=$('.prose');track=()=>{const r=p.getBoundingClientRect(),v=innerHeight,a=r.top-v*.5,h=r.height-v*.35;line.style.transform=`scaleX(${Math.min(1,Math.max(0,-a/Math.max(1,h)))})`};addEventListener('scroll',track,{passive:true});addEventListener('resize',track);track()}
 addEventListener('pagehide',()=>stop());
 return{enter(e){stop();if(track){removeEventListener('scroll',track);removeEventListener('resize',track);track=null}line?.remove();line=null;if(!e)return;
  const words=[e.title,...$$('.prose p,.prose h2,.prose h3,.prose li').map(x=>x.textContent.trim()).filter(Boolean)];sources(e);size();shareIt(e);listen(e,words);bar()}}})();

// Search runs in the reader's browser. Nothing typed is sent anywhere.
const plain=s=>s.toLowerCase().replace(/[‘’]/g,"'").replace(/[“”]/g,'"'),safe=s=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;');
const textOf=e=>e.x;let ESSAYS=[];
function hits(q){const w=plain(q).split(/\s+/).filter(Boolean);return ESSAYS.map(e=>{const T=plain(e.t),B=plain(textOf(e)),G=plain(e.g);if(!w.every(x=>T.includes(x)||B.includes(x)||G.includes(x)))return null;
 const S=textOf(e).match(/[^.?!]+[.?!]*["”’]*\s*/g)||[],best=S.map(s=>[w.filter(x=>plain(s).includes(x)).length,s.trim()]).sort((a,b)=>b[0]-a[0])[0];return{e,n:w.filter(x=>T.includes(x)).length*3+w.filter(x=>G.includes(x)).length*2+best[0],s:best[0]?best[1]:''}}).filter(Boolean).sort((a,b)=>b.n-a.n)}
const mark=(s,q)=>{const w=plain(q).split(/\s+/).filter(Boolean),p=plain(s),on=new Set;w.forEach(x=>{for(let i=p.indexOf(x);i>=0;i=p.indexOf(x,i+x.length))for(let j=0;j<x.length;j++)on.add(i+j)});
 let a=0,z=s.length;if(z>190){const f=Math.min(...on);a=Math.max(0,s.lastIndexOf(' ',Math.max(0,f-70))+1);z=Math.min(s.length,a+180);const k=s.lastIndexOf(' ',z);if(z<s.length&&k>f)z=k}
 let o='',open=false;for(let i=a;i<z;i++){if(on.has(i)!==open){o+=open?'</mark>':'<mark>';open=!open}o+=safe(s[i])}return(a?'…':'')+o+(open?'</mark>':'')+(z<s.length?'…':'')};
const many=n=>`${n} ${n===1?'essay':'essays'}`;
function bindSearch(q0){ESSAYS=JSON.parse(document.getElementById('essays').textContent);const f=document.querySelector('.find'),i=f.q,c=document.querySelector('.count'),r=document.querySelector('.found'),pick=document.querySelector('.pick');
 const run=()=>{const q=i.value.trim();history.replaceState(null,'',location.pathname+(q?'?q='+encodeURIComponent(q):''));if(q.length<2){r.innerHTML='';c.textContent='';pick.hidden=false;return}
  const h=hits(q);c.textContent=h.length?many(h.length):`Nothing here mentions “${q}”. Try one simpler word.`;pick.hidden=!!h.length;r.innerHTML=h.slice(0,24).map(x=>x.e.r.replace('%%',()=>x.s?mark(x.s,q):safe(x.e.x.split(' ').slice(0,24).join(' ')+'…'))).join('');const now=h.map(x=>x.e.u).join();if(now!==run.was)MOTION.results();run.was=now;titleCards(r)};
 f.onsubmit=e=>{e.preventDefault();i.blur()};i.oninput=run;i.value=q0||'';run();i.focus({preventScroll:true})}

// Small animations: birds, and the comma that draws itself at the end of an essay. (The logo comma's flight to About is in partials/head.hbs.)
const EXTRA=(()=>{const on=!matchMedia('(prefers-reduced-motion:reduce)').matches,me={on,get flew(){return document.documentElement.classList.contains('fly-in')}};if(!on)return me;
 // A few distant birds cross the sky, past the sun.
 let birds=0,rest=0;function flock(){cancelAnimationFrame(birds);clearTimeout(rest);const base=document.querySelector('#main canvas:not(.end canvas)');if(!base||SNOWY||WET||base.dataset.lost!==undefined)return;const c=document.createElement('canvas'),x=c.getContext('2d');c.setAttribute('aria-hidden','true');base.after(c);
  const small=innerWidth<760,B=[[0,0,1],[-26,9,.9],[-31,-10,.86],[-55,17,.8],[-60,-16,.92],[-88,6,.76]].map(([a,b,s],i)=>({a,b,s,p:i*1.7,r:6.4+i*.37})),span=small?5.2:7.5,time=small?20:26;let t0=performance.now()+4000;
  (function frame(now){if(!c.isConnected)return;if(c.getBoundingClientRect().bottom<0){rest=setTimeout(()=>frame(performance.now()),1000);return}birds=requestAnimationFrame(frame);const w=c.clientWidth,h=c.clientHeight,d=Math.min(2,devicePixelRatio||1);if(c.width!==Math.round(w*d)){c.width=Math.round(w*d);c.height=Math.round(h*d)}x.setTransform(d,0,0,d,0,0);x.clearRect(0,0,w,h);if(BLOOM&&document.documentElement.dataset.theme==='dark')return; // over the moonlit field they look like bats
   let k=(now-t0)/1000/time;if(k<0)return;if(k>1){cancelAnimationFrame(birds);const wait=70000+Math.random()*60000;t0=now+wait;rest=setTimeout(()=>frame(performance.now()),wait);return}
   // Where the sun is on this screen: the same sums as the painting itself.
   const K=ART.marsh,A=w/h;let sx=1,sy=1;if(A>K.r)sy=K.r/A;else sx=A/K.r;sx*=.97;sy*=.97;const ox=Math.min(1-sx,Math.max(0,(A>K.r?.5:K.cx)-sx/2)),oy=(1-sy)*K.oy,sun=[(K.sun[0]-ox)/sx*w,(K.sun[1]-oy)/sy*h];
   const X=-20+k*(w+130),Y=u=>sun[1]-h*.085-h*.05*Math.sin((u/w)*3.1)-(u-sun[0])/w*h*.07,dark=document.documentElement.dataset.theme==='dark',edge=Math.min(1,k*9,(1-k)*9);x.lineCap='round';x.lineJoin='round';x.strokeStyle=dark?'#05070d':'#2a1d22';
   for(const b of B){const z=small?.62:1,px=X+b.a*z+Math.sin(now/2600+b.p)*3,py=Y(X)+b.b*z+Math.sin(now/1900+b.p*2)*2.2,L=span*b.s,glide=Math.max(0,Math.sin(now/1700+b.p*1.9)),f=Math.sin(now/1000*b.r+b.p)*(1-glide*.85)+glide*.28,tip=-L*.62*f,mid=-L*(.30+.16*f);
    x.globalAlpha=(dark?.85:.72)*edge;x.lineWidth=1.25*b.s;x.beginPath();x.moveTo(px-L,py+tip);x.quadraticCurveTo(px-L*.5,py+mid,px,py);x.quadraticCurveTo(px+L*.5,py+mid,px+L*.94,py+tip);x.stroke()}})(performance.now())}
 // The comma draws itself beside the sign-off, once, when the reader reaches the end.
 function sign(){const s=document.querySelector('.sign');if(!s)return;const t=document.createElement('span');t.append(...s.childNodes);s.insertAdjacentHTML('afterbegin',COMMA);s.querySelector('path').setAttribute('pathLength','1');s.append(t);s.classList.add('draw');const o=new IntersectionObserver(e=>{if(e.some(i=>i.isIntersecting)){s.classList.add('go');o.disconnect()}},{rootMargin:'0px 0px -12% 0px'});o.observe(s)}
 me.enter=v=>{if(v==='home')flock();if(v==='essay')sign()};return me})();

// Sit here a while: the words drift off, the view opens out from the homepage to the whole screen in one movement, with quiet sound that can be turned off.
const SIT=(()=>{const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)],calm=()=>matchMedia('(prefers-reduced-motion:reduce)').matches;let box=null,idle=0,air=null,lock=null,show=null,leaving=false,hushed=false;const me={now:null};
 // All sound is made from noise, so nothing is downloaded. A worker does the sums, so the painting never stutters. Rain in the monsoon, wind over snow, otherwise a breeze, with crickets when it is dark.
 const SUMS=`onmessage=({data:L})=>{const R=22050;for(const[id,kind,secs,k]of L){const n=Math.floor(secs*R),out=[];for(let c=0;c<2;c++){const d=new Float32Array(n);
  if(kind==='soft'){const o=R>>1,t=new Float32Array(n+o);let v=0,m=0;for(let i=0;i<n+o;i++){v=v*k+(Math.random()*2-1)*(1-k);t[i]=v}for(let i=0;i<n;i++){d[i]=i<o?t[i]*Math.sqrt(i/o)+t[n+i]*Math.sqrt(1-i/o):t[i];m=Math.max(m,Math.abs(d[i]))}for(let i=0;i<n;i++)d[i]/=m}
  if(kind==='drops')for(let j=0;j<1500;j++){const at=Math.floor(Math.random()*(n-450)),f=1400+Math.random()*3600,a=.03+Math.pow(Math.random(),5)*.3;for(let i=0;i<400;i++)d[at+i]+=a*Math.exp(-i/55)*Math.sin(i*f*6.283/R)}
  if(kind==='crickets')[[4150,.62,.8],[4480,.83,.35],[3890,1.07,.55]].forEach(([f,every,pan],q0)=>{for(let t=.2+q0*.27;t<secs-.4;t+=every*(1+Math.random()*.25)){if(Math.random()<.18)continue;for(let q=0;q<3;q++){const at=Math.floor((t+q*.045)*R),len=Math.floor(.027*R),a=.5*(c?pan:1-pan);for(let i=0;i<len;i++)d[at+i]+=a*Math.pow(Math.sin(i/len*3.1416),2)*Math.sin(i*f*6.283/R)}}});
  out.push(d)}postMessage([id,out],out.map(x=>x.buffer))}postMessage(null)}`;
 function sound(){const C=new(window.AudioContext||webkitAudioContext),all=C.createGain(),lim=C.createDynamicsCompressor();all.gain.value=0;all.connect(lim).connect(C.destination);C.resume?.().catch?.(()=>{});
  const filt=(type,f,q=.7)=>{const x=C.createBiquadFilter();x.type=type;x.frequency.value=f;x.Q.value=q;return x},gain=v=>{const g=C.createGain();g.gain.value=v;return g},slow=(param,by,...hz)=>hz.forEach(h=>{const o=C.createOscillator(),g=gain(by/hz.length);o.frequency.value=h;o.connect(g).connect(param);o.start()});
  const jobs=[],then=[],play=(kind,secs,k,...chain)=>{jobs.push([then.length,kind,secs,k]);then.push(chain)},wind=(level,f)=>{const b=filt('bandpass',f,.55),g=gain(level);slow(g.gain,level*.6,.061,.103);slow(b.frequency,f*.35,.047,.083);play('soft',9,.971,b,g)};
  if(WET){play('soft',7,.12,filt('highpass',320),filt('lowpass',3000,.4),gain(.22));play('soft',6,.98,filt('lowpass',320),gain(.20));play('drops',8,0,gain(.22))}
  else if(SNOWY){wind(.42,260);wind(.10,900)}
  else{wind(.40,340);wind(.07,2100);if(document.documentElement.dataset.theme==='dark'||HOUR()<6||HOUR()>19)play('crickets',11,0,gain(.06))}
  const ready=new Promise(done=>{const w=new Worker(URL.createObjectURL(new Blob([SUMS],{type:'text/javascript'})));w.onmessage=({data})=>{if(!data){w.terminate();return done()}const[id,ch]=data,b=C.createBuffer(2,ch[0].length,22050);ch.forEach((x,c)=>b.copyToChannel(x,c));const s=C.createBufferSource();s.buffer=b;s.loop=true;[s,...then[id],all].reduce((x,y)=>(x.connect(y),y));s.start()};w.postMessage(jobs)});
  let want=0;const to=(v,secs)=>{want=v;ready.then(()=>{if(want!==v)return;const t=C.currentTime;all.gain.cancelScheduledValues(t);all.gain.setValueAtTime(all.gain.value,t);all.gain.linearRampToValueAtTime(v,t+secs)})};
  return{ready,on(){to(.8,3)},off(){to(0,1.2)},end(){to(0,1.3);setTimeout(()=>C.close(),1700)},hide(h){h?C.suspend():C.resume()}}}
 const wakeUp=()=>{if(!box||leaving)return;box.classList.remove('still-now');clearTimeout(idle);idle=setTimeout(()=>{if(box&&!$('button:focus-visible',box))box.classList.add('still-now')},5200)};
 const awake=async()=>{try{if(box&&!document.hidden)lock=await navigator.wakeLock?.request('screen')}catch{}};
 const words=()=>$$('.hero>*:not(canvas,.still)'),below=()=>$$('.cards>a,.allbtn,.end'),fliers=()=>$$('.hero>canvas').slice(1);
 function open(){if(box)return;const cv=$('.hero>canvas');if(!cv)return;const r=cv.getBoundingClientRect(),root=document.documentElement,bar=innerWidth-root.clientWidth;leaving=false;
  box=document.createElement('dialog');box.className='sitting';box.setAttribute('aria-label','Sit here a while');box.innerHTML=`<p class="hush" tabindex="-1" autofocus>${'Stay as long as you like.'.split(' ').map(w=>`<span>${w}</span>`).join(' ')}</p><div class="ways"><button type="button" class="hear" aria-pressed="false"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z"/><path class="w" d="M15.5 9.5a4 4 0 0 1 0 5"/><path class="w" d="M18 7a7.5 7.5 0 0 1 0 10"/></svg><span>Sound off</span></button><button type="button" class="leave">Back to the essays</button></div>`;document.body.append(box);
  me.now={k:0,w:r.width,h:r.height,y:-r.top};root.style.overflow='hidden';document.body.style.paddingRight=bar?bar+'px':'';document.body.classList.add('sitting-now');box.showModal();dispatchEvent(new Event('resize'));
  // The sound starts by itself, softly. If the reader turns it off, it stays off until they leave the page.
  let on=false;const hear=$('.hear',box),turn=v=>{on=v;try{air??=sound();on?air.on():air.off();hear.setAttribute('aria-pressed',on);$('span',hear).textContent=on?'Sound on':'Sound off'}catch{hear.remove()}};hear.onclick=()=>{turn(!on);hushed=!on};if(!hushed)turn(true);$('.leave',box).onclick=()=>history.state?.sit?history.back():close();
  box.addEventListener('cancel',e=>{e.preventDefault();$('.leave',box).click()});for(const e of['pointermove','pointerdown','keydown','focusin'])box.addEventListener(e,wakeUp);history.pushState({sit:1},'');awake();show?.kill();
  if(calm()){me.now.k=1;gsap.set([...words(),...below(),'.bar'],{opacity:0});wakeUp();return}
  const W=$$('.hush span',box),B=$$('.ways button',box);gsap.set([...words(),...below(),$('.bar')],{transition:'none'});gsap.set(W,{opacity:0,y:12});gsap.set(B,{opacity:0,y:26});
  show=gsap.timeline().to(words().reverse(),{y:-26,opacity:0,duration:.75,stagger:.07,ease:'power2.in'},0).to('.bar',{y:-22,opacity:0,duration:.7,ease:'power2.in'},.05).to(below(),{y:70,opacity:0,duration:.95,stagger:.05,ease:'power2.in'},0).to(fliers(),{opacity:0,duration:.5},0)
   .to(me.now,{k:1,duration:3,ease:'power2.inOut'},.25).to(fliers(),{opacity:1,duration:1.4},3.2).to(W,{opacity:1,y:0,duration:1.3,stagger:.11,ease:'power2.out'},2.1).to(B,{opacity:1,y:0,duration:1.1,stagger:.13,ease:'power3.out',onComplete:wakeUp},2.9).to(W,{opacity:0,y:-10,duration:1.2,stagger:.07,ease:'power1.in'},7)}
 function close(){if(!box||leaving)return;leaving=true;clearTimeout(idle);air?.end();air=null;lock?.release?.().catch(()=>{});lock=null;show?.kill();box.classList.remove('still-now');const all=[...words(),...below(),$('.bar')];
  const done=()=>{const b=box;box=null;me.now=null;document.body.classList.remove('sitting-now');document.documentElement.style.overflow='';document.body.style.paddingRight='';b.close();b.remove();gsap.set([...all,...fliers()],{clearProps:'opacity,transform,transition'});dispatchEvent(new Event('resize'));$('.sit')?.focus({preventScroll:true})};
  if(calm())return done();
  show=gsap.timeline({onComplete:done}).to($$('.ways button',box),{opacity:0,y:18,duration:.45,stagger:.05,ease:'power2.in'},0).to($$('.hush span',box),{opacity:0,duration:.4},0).to(fliers(),{opacity:0,duration:.4},0).to(me.now,{k:0,duration:1.9,ease:'power2.inOut'},.1).to(words(),{y:0,opacity:1,duration:.95,stagger:.07,ease:'power3.out'},1.05).to('.bar',{y:0,opacity:1,duration:.9,ease:'power3.out'},1.05).to(below(),{y:0,opacity:1,duration:1,stagger:.05,ease:'power3.out'},1.05)}
 addEventListener('popstate',()=>close());document.addEventListener('visibilitychange',()=>{air?.hide(document.hidden);awake()});
 return Object.assign(me,{ready(){const b=$('.sit');if(!b)return;b.onclick=open;$('.hero').addEventListener('click',e=>{if(e.target.tagName==='CANVAS'&&b.classList.contains('on'))open()})},sound})})();
// Start the page.
(()=>{const root=document.documentElement,$=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)],v=document.body.dataset.view;
 const label=()=>{$$('.theme').forEach(b=>{b.setAttribute('aria-label',root.dataset.theme==='dark'?'Switch to light':'Switch to dark');$('.word',b).textContent=root.dataset.theme==='dark'?'Light':'Dark'});$('meta[name=theme-color]').content=root.dataset.theme==='dark'?'#0f1116':'#ffffff'};label();
 $$('.theme').forEach(b=>b.onclick=()=>{root.dataset.theme=root.dataset.theme==='dark'?'light':'dark';try{localStorage.setItem('ba-theme',root.dataset.theme)}catch{}label()});
 // Email links. Not every computer opens a mail app, so a tap on a button also copies the address and shows it.
 $$('[data-mail]').forEach(a=>{const to=a.dataset.mail+'@'+a.dataset.at,button=a.classList.contains('ghost'),was=a.textContent;a.href='mailto:'+to;if(!button){a.textContent=to;return}let t;a.addEventListener('click',()=>{navigator.clipboard?.writeText(to).catch(()=>{});a.textContent=to;clearTimeout(t);t=setTimeout(()=>a.textContent=was,6000)})});
 // The star on the homepage line leads down to its note.
 $('.star')?.addEventListener('click',e=>{e.preventDefault();const n=$('#volume'),calm=matchMedia('(prefers-reduced-motion:reduce)').matches;n.focus({preventScroll:true});scrollTo({top:document.documentElement.scrollHeight,behavior:calm?'auto':'smooth'});if(!calm)gsap.fromTo(n,{x:0},{keyframes:{x:[0,5,0]},duration:1.1,delay:.9,ease:'power2.out'})});
 // Long lists show 12 essays, then a button for the rest.
 const box=$('[data-more]'),k=box?[...box.children]:[];if(k.length>12){k.slice(12).forEach(x=>x.hidden=true);const b=document.createElement('button');b.className='morebtn';b.textContent=`Show the other ${k.length-12}`;b.onclick=()=>{k.forEach(x=>x.hidden=false);b.remove();$('a',k[12]).focus()};box.after(b)}
 titleCards(document);
 // About: the small photo is there at once; swap in a sharper one when it has loaded. Other pages fetch the small one when they are idle.
 const ph=$('.about .ph[data-md]');if(ph){const i=new Image;i.onload=()=>ph.setAttribute('href',i.src);i.src=innerWidth<=760?ph.dataset.md:ph.dataset.xl}
 else if(!navigator.connection?.saveData)addEventListener('load',()=>setTimeout(()=>{const u=$('.bar').dataset.photo;if(u)new Image().src=u},800));
 // The picture you tap grows into the essay's own picture.
 addEventListener('click',e=>{const a=e.target.closest('a');if(!a||e.defaultPrevented)return;const p=$('[data-art]',a);$$('[data-art]').forEach(x=>x.style.viewTransitionName='none');if(p&&!a.closest('.topics'))p.style.viewTransitionName='art'});
 addEventListener('pageshow',e=>{if(e.persisted){$$('[data-art],.comma,.cm').forEach(x=>x.style.viewTransitionName='')}});
 addEventListener('keydown',e=>{if(e.key==='/'&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!/INPUT|TEXTAREA/.test(document.activeElement.tagName)){e.preventDefault();location.href=$('[data-nav=search]').href}});
 if(v==='essay'){const a=$('.read');READ.enter({slug:a.dataset.slug,url:a.dataset.url,title:$('h1',a).textContent})}
 if(v==='search')bindSearch(new URLSearchParams(location.search).get('q'));
 if(SNOWY)footSnow();if($('#main canvas:not(.end canvas)'))paint();MOTION.enter(v);EXTRA.enter?.(v);if(v==='home')SIT.ready()})();
