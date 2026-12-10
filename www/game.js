/* Void Heist prototype: The Inverted Treasury. Three.js r128, no build step. */
{
const $=id=>document.getElementById(id);
if(!window.THREE){$('startBtn').textContent='The 3D engine could not load. Reopen the page to try again.';$('startBtn').disabled=true}
else{
const T3=THREE;
const W=24,HX=12,L=60,H=10,FALL=.9,RANGE=11.5,FOV=1.75,UPR=8.5,PI=Math.PI;
const rnd=(a,b)=>a+Math.random()*(b-a),clamp=(v,a,b)=>v<a?a:v>b?b:v;
const wrap=a=>{while(a>PI)a-=2*PI;while(a<-PI)a+=2*PI;return a};
const turnTo=(c,t,m)=>c+clamp(wrap(t-c),-m,m);
const fine=matchMedia('(pointer:fine)').matches;if(fine)document.body.classList.add('fine');

/* ---------- audio ---------- */
let ac=null,muted=false,master=null,sfx=null,amb=null,revIn=null,tapeIn=null,noiseBuf=null,ambN=null,nillN=null,alertLvl=0,clickT=1,ambUpd=0,stepSignP=0,stepSignG=0;
try{muted=localStorage.getItem('vh-mute')==='1'}catch(e){}
function initAudio(){if(ac){resumeAC();return}
 try{ac=new(window.AudioContext||window.webkitAudioContext)()}catch(e){ac=null;return}
 const comp=ac.createDynamicsCompressor();comp.threshold.value=-16;comp.knee.value=12;comp.ratio.value=4;comp.connect(ac.destination);
 master=AU.gain(muted?0:.9);master.connect(comp);sfx=AU.gain(1);sfx.connect(master);amb=AU.gain(0);amb.connect(master);
 const rev=ac.createConvolver();rev.buffer=makeIR(4.2,2.3);revIn=AU.gain(1);revIn.connect(rev);const revOut=AU.gain(.6);rev.connect(revOut);revOut.connect(master);
 noiseBuf=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate);{const d=noiseBuf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}
 tapeIn=buildTape();startAmbient();const sh=$('sndHint');if(sh)sh.classList.add('hide');resumeAC()}
function resumeAC(){if(ac&&ac.state==='suspended'&&ac.resume){try{const r=ac.resume();if(r&&r.catch)r.catch(()=>{})}catch(e){}}}
function makeIR(sec,decay){const n=ac.sampleRate*sec|0,b=ac.createBuffer(2,n,ac.sampleRate);for(let c=0;c<2;c++){const d=b.getChannelData(c);for(let i=0;i<n;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/n,decay)}return b}
const AU={osc(type,f){const o=ac.createOscillator();o.type=type;o.frequency.value=f;return o},bq(type,f,q){const b=ac.createBiquadFilter();b.type=type;b.frequency.value=f;if(q!==undefined)b.Q.value=q;return b},
 gain(v){const g=ac.createGain();g.gain.value=v;return g},noise(rate){const s=ac.createBufferSource();s.buffer=noiseBuf;s.loop=true;if(rate)s.playbackRate.value=rate;return s},
 env(g,t,a,peak,d){g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(peak,t+a);g.gain.exponentialRampToValueAtTime(.0001,t+a+d)},
 pan(v){if(ac.createStereoPanner){const p=ac.createStereoPanner();p.pan.value=v;return p}return ac.createGain()},
 chain(...n){for(let i=0;i<n.length-1;i++)n[i].connect(n[i+1]);return n[n.length-1]},
 curve(fn){const c=new Float32Array(1024);for(let i=0;i<1024;i++)c[i]=fn(i/511.5-1);return c}};
function tone(f,d,type,vol,to,delay){if(!ac||muted)return;try{const t=ac.currentTime+(delay||0),o=ac.createOscillator(),g=ac.createGain();o.type=type||'sine';o.frequency.setValueAtTime(f,t);if(to)o.frequency.exponentialRampToValueAtTime(to,t+d);g.gain.setValueAtTime(vol||.1,t);g.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(g);g.connect(sfx);o.start(t);o.stop(t+d+.05)}catch(e){}}
/* Tamsin's tape: lo-fi bit crush, wobbling delay (wow and flutter bend the pitch), darkening feedback */
function buildTape(){const inp=AU.gain(1),hp=AU.bq('highpass',280,.7),lp=AU.bq('lowpass',2600,.9),crush=ac.createWaveShaper();crush.curve=AU.curve(x=>Math.round(x*20)/20);
 const d=ac.createDelay(1.5);d.delayTime.value=.3;const fb=AU.gain(.5),fbLp=AU.bq('lowpass',1600,.7),out=AU.gain(.9),send=AU.gain(.25);
 const wow=AU.osc('sine',.8),wowG=AU.gain(.0045),flut=AU.osc('sine',7.3),flutG=AU.gain(.0008);AU.chain(wow,wowG,d.delayTime);AU.chain(flut,flutG,d.delayTime);wow.start();flut.start();
 AU.chain(inp,hp,lp,crush);crush.connect(out);crush.connect(d);AU.chain(d,fbLp,fb,d);d.connect(out);out.connect(sfx);AU.chain(out,send,revIn);return inp}
/* Sable: high sine sweep 2000 to 400 Hz, a hiss of high noise, sharp decay */
function sfxPhase(){if(!ac||muted)return;const t=ac.currentTime;
 const o=AU.osc('sine',2000),g=AU.gain(0);o.frequency.setValueAtTime(2000,t);o.frequency.exponentialRampToValueAtTime(400,t+.12);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.34,t+.004);g.gain.setTargetAtTime(.0001,t+.012,.055);AU.chain(o,g,sfx);const s=AU.gain(.18);g.connect(s);s.connect(revIn);o.start(t);o.stop(t+.3);
 const n=AU.noise(),hp=AU.bq('highpass',5500,.8),ng=AU.gain(0);AU.env(ng,t,.002,.28,.09);AU.chain(n,hp,ng,sfx);n.start(t,Math.random()*1.5);n.stop(t+.14)}
/* Tamsin: a rewinding tape and a detuned motif run through the tape chain */
function sfxEcho(){if(!ac||muted)return;const t=ac.currentTime;
 const n=AU.noise(1.6),bp=AU.bq('bandpass',1600,2.2),g=AU.gain(0);n.playbackRate.setValueAtTime(1.6,t);n.playbackRate.exponentialRampToValueAtTime(.45,t+.5);bp.frequency.setValueAtTime(1600,t);bp.frequency.exponentialRampToValueAtTime(420,t+.5);AU.env(g,t,.02,.45,.5);AU.chain(n,bp,g,tapeIn);n.start(t,Math.random()*1.5);n.stop(t+.6);
 [[523.25,0],[392,.13],[466.16,.26]].forEach(([f,dl])=>{const o=AU.osc('triangle',f),og=AU.gain(0);o.detune.value=-35+Math.random()*10;o.detune.linearRampToValueAtTime(-70,t+dl+.3);AU.env(og,t+dl,.015,.22,.28);AU.chain(o,og,tapeIn);o.start(t+dl);o.stop(t+dl+.35)})}
/* Nill: 40 Hz sub with slow pitch and level movement, low-passed noise, a long reverb tail */
function sfxNill(dur){if(!ac||muted)return;stopNill();const t=ac.currentTime,end=t+dur;
 const o=AU.osc('sine',40),lfo=AU.osc('sine',.6),lfoG=AU.gain(2.2);AU.chain(lfo,lfoG,o.frequency);
 const vca=AU.gain(.85),am=AU.osc('sine',2.7),amG=AU.gain(.15);AU.chain(am,amG,vca.gain);
 const sat=ac.createWaveShaper();sat.curve=AU.curve(x=>Math.tanh(x*2.4));
 const g=AU.gain(0);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.6,t+.35);g.gain.setValueAtTime(.6,Math.max(t+.4,end-.7));g.gain.exponentialRampToValueAtTime(.0001,end+.3);
 AU.chain(o,vca,sat,g);g.connect(sfx);const send=AU.gain(.7);g.connect(send);send.connect(revIn);
 const n=AU.noise(),lp=AU.bq('lowpass',240,.8),ng=AU.gain(0);ng.gain.setValueAtTime(.0001,t);ng.gain.exponentialRampToValueAtTime(.18,t+.5);ng.gain.setValueAtTime(.18,Math.max(t+.55,end-.8));ng.gain.exponentialRampToValueAtTime(.0001,end+.3);AU.chain(n,lp,ng);ng.connect(sfx);const ns=AU.gain(.9);ng.connect(ns);ns.connect(revIn);
 const k=AU.osc('sine',90),kg=AU.gain(0);k.frequency.exponentialRampToValueAtTime(32,t+.4);AU.env(kg,t,.005,.5,.5);kg.connect(sfx);const ks=AU.gain(.8);AU.chain(k,kg);kg.connect(ks);ks.connect(revIn);
 const nodes=[o,lfo,am,n,k];nodes.forEach(x=>{x.start(t);x.stop(end+.45)});nillN={nodes,g,ng}}
function stopNill(){if(!nillN||!ac)return;const t=ac.currentTime;try{for(const p of[nillN.g.gain,nillN.ng.gain]){p.cancelScheduledValues(t);p.setTargetAtTime(.0001,t,.1)}nillN.nodes.forEach(x=>{try{x.stop(t+.5)}catch(e){}})}catch(e){}nillN=null}
/* footsteps on the metal deck; the echo's copy goes through the tape, lower and filtered */
function sfxStep(run,ghost){if(!ac||muted)return;const t=ac.currentTime,v=(run?.16:.06)*(ghost?1.2:1),dest=ghost?tapeIn:sfx;
 const n=AU.noise(ghost?.82:1),bp=AU.bq('bandpass',ghost?850:1500+Math.random()*700,ghost?1.6:1.1),g=AU.gain(0);AU.env(g,t,.003,v,.07);AU.chain(n,bp,g,dest);n.start(t,Math.random()*1.5);n.stop(t+.1);
 const o=AU.osc('sine',ghost?100:130),og=AU.gain(0);o.frequency.exponentialRampToValueAtTime(55,t+.08);AU.env(og,t,.002,v*1.4,.09);AU.chain(o,og,dest);o.start(t);o.stop(t+.12);
 if(run&&!ghost){const m=AU.osc('triangle',2400+Math.random()*800),mg=AU.gain(0);AU.env(mg,t,.001,.025,.05);AU.chain(m,mg,dest);m.start(t);m.stop(t+.07)}}
/* ambience: a low drone, distant metal clicks, a tension layer and an alarm throb that follow how alert the guards are */
function startAmbient(){const t=ac.currentTime,lp=AU.bq('lowpass',150,1.2),dr=AU.gain(.11),o1=AU.osc('sawtooth',55),o2=AU.osc('sawtooth',55.4),o3=AU.osc('sine',27.5),sub=AU.gain(.35);
 o1.connect(lp);o2.connect(lp);lp.connect(dr);AU.chain(o3,sub,dr);const lfo=AU.osc('sine',.05),lfoG=AU.gain(40);AU.chain(lfo,lfoG,lp.frequency);
 const t1=AU.osc('triangle',155.56),t2=AU.osc('sawtooth',220),tbp=AU.bq('bandpass',600,2),tg=AU.gain(0),trem=AU.osc('sine',5.5),tremG=AU.gain(0);t1.connect(tbp);t2.connect(tbp);tbp.connect(tg);AU.chain(trem,tremG,tg.gain);
 const th=AU.osc('square',46),thLp=AU.bq('lowpass',260,1),thG=AU.gain(0),thL=AU.osc('sine',2.2),thLG=AU.gain(0);AU.chain(th,thLp,thG);AU.chain(thL,thLG,thG.gain);
 dr.connect(amb);tg.connect(amb);thG.connect(amb);const ds=AU.gain(.15);dr.connect(ds);ds.connect(revIn);
 [o1,o2,o3,lfo,t1,t2,trem,th,thL].forEach(o=>o.start(t));ambN={lp,dr,tg,tremG,thG,thLG}}
function metalClick(){if(!ac||muted)return;const t=ac.currentTime,n=1+(Math.random()<.35?Math.random()*3|0:0),p=AU.pan(rnd(-.9,.9)),send=AU.gain(.7);p.connect(amb);p.connect(send);send.connect(revIn);
 for(let i=0;i<n;i++){const tt=t+i*rnd(.06,.16),s=AU.noise(),bp=AU.bq('bandpass',rnd(2200,6500),rnd(8,20)),g=AU.gain(0);AU.env(g,tt,.001,rnd(.5,.9)*(1+alertLvl*.6),rnd(.03,.08));AU.chain(s,bp,g,p);s.start(tt,Math.random()*1.5);s.stop(tt+.14)}
 if(Math.random()<.4){const o=AU.osc('sine',rnd(700,2100)),g=AU.gain(0);AU.env(g,t,.002,.03,.6);AU.chain(o,g,p);o.start(t);o.stop(t+.7)}}
/* main menu music: a slow generative synth track in A minor (pads, plucked arpeggio, bass pulse, hats, a riser every 8 bars) */
let mus=null;const MUS={bpm:88,prog:[[57,60,64,67],[53,57,60,64],[48,52,55,59],[55,59,62,65]]},mtof=m=>440*Math.pow(2,(m-69)/12);
function startMusic(){if(!ac||mus)return;const out=AU.gain(0),lp=AU.bq('lowpass',2600,.5),rs=AU.gain(.45),dl=ac.createDelay(2),fb=AU.gain(.38),dlp=AU.bq('lowpass',1800,.6),dOut=AU.gain(.5);
 out.connect(master);out.connect(rs);rs.connect(revIn);lp.connect(out);dl.delayTime.value=60/MUS.bpm*.75;AU.chain(dl,dlp,fb,dl);dl.connect(dOut);dOut.connect(out);
 out.gain.setTargetAtTime(.75,ac.currentTime,1.2);mus={out,lp,dl,step:0,next:ac.currentTime+.15};mus.timer=setInterval(musTick,40)}
function musTick(){if(!mus||!ac)return;const sp=60/MUS.bpm/4;while(mus.next<ac.currentTime+.25){musStep(mus.step,mus.next);mus.step++;mus.next+=sp}}
function musStep(n,t){const bar=Math.floor(n/16),ch=MUS.prog[Math.floor(bar/2)%4],s=n%16;
 if(n%32===0)musPad(ch,t);
 if(s%4===0){const r=ch[0]-24<29?ch[0]-12:ch[0]-24;musBass(r,t,s===0?.3:.16)}
 if(s%4===2)musHat(t,.045);if(s%8===6&&Math.random()<.5)musHat(t+.04,.03);
 const pat=[0,1,2,3,2,1,4,3],k=pat[s%8],note=k<4?ch[k]+12:ch[0]+24;if(bar>=2&&Math.random()<(s%2?.5:.85))musPluck(note,t,s===0?.1:.07);
 if(s===0&&bar%8===7)musRiser(t)}
function musPad(ch,t){const dur=60/MUS.bpm*8,g=AU.gain(0),f=AU.bq('lowpass',600,.8);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.055,t+1.6);g.gain.setValueAtTime(.055,t+dur-.4);g.gain.exponentialRampToValueAtTime(.0001,t+dur+1.6);
 f.frequency.setValueAtTime(500,t);f.frequency.linearRampToValueAtTime(1400,t+dur*.6);f.frequency.linearRampToValueAtTime(600,t+dur+1.5);AU.chain(f,g,mus.lp);
 for(const m of ch)for(const d of[-9,9]){const o=AU.osc('sawtooth',mtof(m));o.detune.value=d;o.connect(f);o.start(t);o.stop(t+dur+1.7)}}
function musBass(m,t,v){const o=AU.osc('triangle',mtof(m)),g=AU.gain(0);AU.env(g,t,.012,v,.38);AU.chain(o,g,mus.lp);o.start(t);o.stop(t+.45)}
function musPluck(m,t,v){const o=AU.osc('triangle',mtof(m)),f=AU.bq('lowpass',2600,1),g=AU.gain(0);AU.env(g,t,.004,v,.22);AU.chain(o,f,g,mus.lp);g.connect(mus.dl);o.start(t);o.stop(t+.3)}
function musHat(t,v){const n=AU.noise(),hp=AU.bq('highpass',8000,.7),g=AU.gain(0);AU.env(g,t,.001,v,.03);AU.chain(n,hp,g,mus.lp);n.start(t,Math.random()*1.5);n.stop(t+.06)}
function musRiser(t){const d=60/MUS.bpm*4,n=AU.noise(),bp=AU.bq('bandpass',300,3),g=AU.gain(0);bp.frequency.setValueAtTime(300,t);bp.frequency.exponentialRampToValueAtTime(4000,t+d);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.06,t+d*.9);g.gain.exponentialRampToValueAtTime(.0001,t+d);AU.chain(n,bp,g,mus.lp);n.start(t);n.stop(t+d+.05)}
function stopMusic(){if(!mus)return;const m=mus;mus=null;clearInterval(m.timer);const t=ac.currentTime;m.out.gain.cancelScheduledValues(t);m.out.gain.setTargetAtTime(0,t,.35);setTimeout(()=>{try{m.out.disconnect()}catch(e){}},3000)}
function uiBlip(){if(!ac||muted)return;tone(1400,.045,'square',.022);tone(2100,.07,'sine',.03,0,.025)}
function updateAmbient(dt){if(!ac||!ambN)return;const playing=state==='play';let target=0;
 if(!playing&&!mus)startMusic();else if(playing&&mus)stopMusic();
 if(playing){let m=0;for(const g of guards)if(g.alive)m=Math.max(m,g.s);target=alarmT>0?1:m/100}
 alertLvl+=(target-alertLvl)*Math.min(1,dt*2);
 if(playing){clickT-=dt;if(clickT<=0){metalClick();clickT=rnd(.5,3)*(1-alertLvl*.65)}}
 ambUpd-=dt;if(ambUpd>0)return;ambUpd=.1;const t=ac.currentTime,ten=Math.max(0,alertLvl-.2)/.8,al=alarmT>0&&playing?1:0;
 amb.gain.setTargetAtTime(playing?1:0,t,.5);if(mus)mus.out.gain.setTargetAtTime(state==='paused'?.4:.75,t,.6);ambN.lp.frequency.setTargetAtTime(150+alertLvl*650,t,.4);ambN.dr.gain.setTargetAtTime(.11+alertLvl*.07,t,.4);
 ambN.tg.gain.setTargetAtTime(ten*.05,t,.4);ambN.tremG.gain.setTargetAtTime(ten*.05,t,.4);ambN.thG.gain.setTargetAtTime(al*.07,t,.25);ambN.thLG.gain.setTargetAtTime(al*.07,t,.25)}

/* ---------- renderer and graphics levels ---------- */
const renderer=new T3.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
renderer.shadowMap.type=T3.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false;
$('game').appendChild(renderer.domElement);
const QL={low:{name:'Low',pr:1,glow:false,msaa:false,shadow:0,refl:false},high:{name:'High',pr:2,glow:true,msaa:true,shadow:0,refl:false},ultra:{name:'Ultra',pr:2,min:1.25,glow:true,msaa:true,shadow:2048,refl:true}};
const ORDER=['low','high','ultra'];
let qName=fine?'ultra':'high';try{const s=localStorage.getItem('vh-q');if(QL[s])qName=s}catch(e){}
const canGlow=!!(T3.EffectComposer&&T3.UnrealBloomPass&&T3.RenderPass&&T3.ShaderPass);
const aniso=Math.min(8,renderer.capabilities.getMaxAnisotropy());
const scene=new T3.Scene();scene.background=new T3.Color(0x04060d);scene.fog=new T3.Fog(0x04060d,28,120);
const camera=new T3.PerspectiveCamera(62,1,.1,500);camera.layers.enable(1);
scene.add(new T3.HemisphereLight(0x6f8cff,0x1a1020,.55));scene.add(new T3.AmbientLight(0x30406a,.3));
const GradeShader={uniforms:{tDiffuse:{value:null},uTime:{value:0},uRes:{value:new T3.Vector2(1,1)},uAlarm:{value:0},uSim:{value:0}},
 vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`uniform sampler2D tDiffuse;uniform float uTime;uniform float uAlarm;uniform float uSim;uniform vec2 uRes;varying vec2 vUv;
 void main(){vec2 c=vUv-.5;float r=dot(c,c);vec2 o=c*r*.02;
  vec3 col=vec3(texture2D(tDiffuse,vUv+o).r,texture2D(tDiffuse,vUv).g,texture2D(tDiffuse,vUv-o).b);
  col=(col-.5)*1.08+.5;float l=dot(col,vec3(.299,.587,.114));col=mix(vec3(l),col,1.15);
  col*=1.-r*.8;col=mix(col,col*vec3(1.3,.72,.72),clamp(uAlarm*r*1.8,0.,1.));col=mix(col,col*vec3(.82,1.04,1.16)+vec3(0.,.01,.018),uSim*.7);col*=1.-uSim*.07*step(.5,fract(gl_FragCoord.y*.25));
  col+=(fract(sin(dot(floor(vUv*uRes)+fract(uTime)*91.,vec2(12.9898,78.233)))*43758.5453)-.5)*.028;
  gl_FragColor=vec4(max(col,0.),1.);}`};
let composer=null,bloom=null,grade=null,fxaa=null,pr=1;
const v2=new T3.Vector2();
function buildComposer(){if(!canGlow)return;const q=QL[qName];if(composer){composer.renderTarget1.dispose();composer.renderTarget2.dispose()}
 renderer.getDrawingBufferSize(v2);const opts={format:T3.RGBAFormat,minFilter:T3.LinearFilter,magFilter:T3.LinearFilter};let rt;
 if(q.msaa&&renderer.capabilities.isWebGL2&&T3.WebGLMultisampleRenderTarget){rt=new T3.WebGLMultisampleRenderTarget(v2.x,v2.y,opts);rt.samples=4}else rt=new T3.WebGLRenderTarget(v2.x,v2.y,opts);
 composer=new T3.EffectComposer(renderer,rt);composer.addPass(new T3.RenderPass(scene,camera));
 bloom=new T3.UnrealBloomPass(new T3.Vector2(v2.x,v2.y),.85,.55,.6);composer.addPass(bloom);
 grade=new T3.ShaderPass(GradeShader);composer.addPass(grade);
 fxaa=null;if(!(rt.isWebGLMultisampleRenderTarget)&&T3.FXAAShader){fxaa=new T3.ShaderPass(T3.FXAAShader);composer.addPass(fxaa)}}

/* ---------- level layout (x: -12..12, z: 0..60, ceiling deck at y=10) ---------- */
const obs=[];
function ob(cx,cz,w,d,mask,kind,o){o=o||{};obs.push({x0:cx-w/2,x1:cx+w/2,z0:cz-d/2,z1:cz+d/2,cx,cz,w,d,mask,kind,sight:o.sight!==undefined?o.sight:(mask&1)>0,tall:!!o.tall,phase:!!o.phase})}
for(const z of[16,28,40])for(const x of[-6,6])ob(x,z,2,2,3,'pillar',{tall:true});
ob(0,21,5,1.2,1,'case',{phase:true});ob(0,33,5,1.2,1,'case',{phase:true});
ob(-9.5,22,1.2,5,1,'case',{phase:true});ob(9.5,30,1.2,5,1,'case',{phase:true});ob(-9.5,39,1.2,4,1,'case',{phase:true});
for(const z of[14,27,39])ob(0,z,3,3,2,'chand');
ob(6,23.5,8,.8,2,'pipe',{phase:true});ob(-6,34,8,.8,2,'pipe',{phase:true});ob(-9,44.5,6,.8,2,'pipe',{phase:true});
const VZ=48;
ob(-10.5,VZ,3,1,1,'wallF',{tall:true});ob(-8,VZ,2,.5,1,'laser',{sight:false,phase:true});ob(-4.3,VZ,5.4,1,1,'wallF',{tall:true});ob(6.8,VZ,10.4,1,1,'wallF',{tall:true});
ob(-2.5,VZ,19,1,2,'wallC',{tall:true});ob(10.6,VZ,2.8,1,2,'wallC',{tall:true});
ob(0,55,2,2,3,'core',{sight:false});ob(-6,55,2,2,1,'gold',{phase:true});ob(6,55,2,2,1,'gold',{phase:true});
const wires=[{x0:-12,x1:-7,z:30.5,lastT:-9,mats:[]},{x0:7,x1:12,z:36.5,lastT:-9,mats:[]}];
const lamps=[[0,14],[0,27],[0,39]];
function isLit(x,z,layer){if(layer===0){for(const[a,b]of lamps)if((x-a)**2+(z-b)**2<11.6)return true;return x*x+(z-55)**2<14.4}for(const[a,b]of lamps)if((x-a)**2+(z-b)**2<8.4)return true;return false}

/* ---------- procedural high-resolution surfaces ---------- */
function cv(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c}
function tex(c,rx,ry){const t=new T3.CanvasTexture(c);t.wrapS=t.wrapT=T3.RepeatWrapping;t.repeat.set(rx||1,ry||1);t.anisotropy=aniso;return t}
function ctex(w,h,draw,rx,ry){const c=cv(w,h);draw(c.getContext('2d'),w,h);return tex(c,rx,ry)}
function normalFrom(hc,k){const w=hc.width,h=hc.height,src=hc.getContext('2d').getImageData(0,0,w,h).data,c=cv(w,h),x=c.getContext('2d'),img=x.createImageData(w,h),d=img.data;
 for(let y=0;y<h;y++){const y0=((y-1+h)%h)*w,y1=((y+1)%h)*w,yc=y*w;for(let i=0;i<w;i++){const xl=(i-1+w)%w,xr=(i+1)%w;const dx=(src[(yc+xr)*4]-src[(yc+xl)*4])/255*k,dy=(src[(y1+i)*4]-src[(y0+i)*4])/255*k,l=Math.sqrt(dx*dx+dy*dy+1),o=(yc+i)*4;d[o]=(-dx/l*.5+.5)*255;d[o+1]=(dy/l*.5+.5)*255;d[o+2]=(1/l*.5+.5)*255;d[o+3]=255}}
 x.putImageData(img,0,0);return c}
function surf(S,o){const C=cv(S,S),Hh=cv(S,S),R=cv(S,S),G=cv(S,S),c=C.getContext('2d'),h=Hh.getContext('2d'),r=R.getContext('2d'),g=G.getContext('2d');
 c.fillStyle=o.base;c.fillRect(0,0,S,S);h.fillStyle='#808080';h.fillRect(0,0,S,S);r.fillStyle='#8a8a8a';r.fillRect(0,0,S,S);g.fillStyle='#000';g.fillRect(0,0,S,S);
 const n=o.n,p=S/n,b=Math.max(2,Math.round(S*.01));
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){const x=i*p,y=j*p,gr=c.createLinearGradient(x,y,x+p,y+p);gr.addColorStop(0,o.a);gr.addColorStop(1,o.b);c.fillStyle=gr;c.fillRect(x+b,y+b,p-2*b,p-2*b);
  for(let k=0;k<5;k++){const v=118+k*9,q=b+k*b*.5;h.fillStyle=`rgb(${v},${v},${v})`;h.fillRect(x+q,y+q,p-2*q,p-2*q)}
  r.fillStyle=o.gloss;r.fillRect(x+2*b,y+2*b,p-4*b,p-4*b);
  if(o.panel)o.panel(c,h,r,g,x,y,p,b,i,j);
  if(o.rivet)for(const[u,v]of[[x+3*b,y+3*b],[x+p-3*b,y+3*b],[x+3*b,y+p-3*b],[x+p-3*b,y+p-3*b]]){h.fillStyle='#d8d8d8';h.beginPath();h.arc(u,v,b*.75,0,7);h.fill();c.fillStyle=o.rivet;c.beginPath();c.arc(u,v,b*.75,0,7);c.fill()}}
 g.strokeStyle=o.glow;g.lineWidth=Math.max(2,b*.5);h.fillStyle='#262626';
 for(let k=0;k<=n;k++){const v=k*p;g.beginPath();g.moveTo(v,0);g.lineTo(v,S);g.moveTo(0,v);g.lineTo(S,v);g.stroke();h.fillRect(v-b*.6,0,b*1.2,S);h.fillRect(0,v-b*.6,S,b*1.2)}
 for(let k=0;k<S*2;k++){c.fillStyle=`rgba(200,220,255,${(Math.random()*.05).toFixed(3)})`;c.fillRect(Math.random()*S,Math.random()*S,1.5,1.5)}
 for(let k=0;k<(o.scratch||0);k++){const x=Math.random()*S,y=Math.random()*S,l=Math.random()*S*.07,a=Math.random()*PI;c.strokeStyle='rgba(170,200,240,.07)';r.strokeStyle='rgba(230,230,230,.45)';h.strokeStyle='rgba(100,100,100,.35)';for(const q of[c,r,h]){q.lineWidth=1;q.beginPath();q.moveTo(x,y);q.lineTo(x+Math.cos(a)*l,y+Math.sin(a)*l);q.stroke()}}
 return{C,Hh,R,G}}
function maps(sf,rx,ry,k){return{map:tex(sf.C,rx,ry),normalMap:tex(normalFrom(sf.Hh,k),rx,ry),roughnessMap:tex(sf.R,rx,ry),emissiveMap:tex(sf.G,rx,ry)}}
const grille=(c,h,r,x,y,p,col)=>{for(let k=0;k<9;k++){const yy=y+p*.22+k*p*.064;h.fillStyle='#454545';h.fillRect(x+p*.2,yy,p*.6,p*.03);c.fillStyle=col;c.fillRect(x+p*.2,yy,p*.6,p*.03);r.fillStyle='#b0b0b0';r.fillRect(x+p*.2,yy,p*.6,p*.03)}};
const FL=maps(surf(1024,{n:2,base:'#04070e',a:'#101b31',b:'#070c19',gloss:'#3c3c3c',rivet:'#3a4a66',glow:'#2fc8ff',scratch:260,panel:(c,h,r,g,x,y,p,b,i,j)=>{
 if((i+j)%2===0)grille(c,h,r,x,y,p,'#02050a');else{h.fillStyle='#aaaaaa';h.fillRect(x+p*.3,y+p*.3,p*.4,p*.4);c.fillStyle='#0d1729';c.fillRect(x+p*.3,y+p*.3,p*.4,p*.4);g.fillStyle='#1d86b8';g.fillRect(x+p*.31,y+p*.69,p*.38,b*.8);g.fillStyle='#ff8a2a';g.fillRect(x+p*.64,y+p*.34,b*1.4,b*1.4)}}}),W/4,L/4,3);
const VF=maps(surf(512,{n:2,base:'#0a0616',a:'#22113f',b:'#0c0719',gloss:'#2e2e2e',rivet:'#6a4c99',glow:'#a46bff',scratch:90,panel:(c,h,r,g,x,y,p,b,i,j)=>{if((i+j)%2)grille(c,h,r,x,y,p,'#06030d');else{g.fillStyle='#7a4cff';g.fillRect(x+p*.45,y+p*.2,b,p*.6)}}}),W/4,3,3);
const CE=maps(surf(512,{n:2,base:'#070b15',a:'#121c30',b:'#090e1b',gloss:'#5a5a5a',rivet:'#3a4e70',glow:'#6a4cff',scratch:80,panel:(c,h,r,g,x,y,p,b,i,j)=>{if(i===j){grille(c,h,r,x,y,p,'#04070d')}else{g.fillStyle='#2fc8ff';g.fillRect(x+p*.1,y+p*.48,p*.8,b*.8)}}}),W/4,L/4,2.5);
const AR=maps(surf(512,{n:2,base:'#0a0f1b',a:'#18213a',b:'#0d1322',gloss:'#4a4a4a',rivet:'#55627a',glow:'#2fc8ff',scratch:70,panel:(c,h,r,g,x,y,p,b,i,j)=>{if(j===1){g.fillStyle='#ff7a1a';for(let k=-1;k<10;k++){const xx=x+k*p/8;g.beginPath();g.moveTo(xx,y+p*.56);g.lineTo(xx+p/16,y+p*.44);g.lineTo(xx+p/8,y+p*.44);g.lineTo(xx+p/16,y+p*.56);g.fill()}}else{h.fillStyle='#606060';h.fillRect(x+p*.15,y+p*.15,p*.7,p*.12);h.fillRect(x+p*.15,y+p*.73,p*.7,p*.12)}}}),3,1,2.5);
const PL=maps(surf(256,{n:1,base:'#0a1020',a:'#18223a',b:'#0b1120',gloss:'#3a3a3a',rivet:'#4a5a77',glow:'#000',scratch:40,panel:(c,h,r,g,x,y,p,b)=>{g.fillStyle='#35d6ff';g.fillRect(p*.46,p*.08,p*.08,p*.84);h.fillStyle='#4a4a4a';h.fillRect(p*.42,0,p*.16,p)}}),1,4,2.5);
const CR=maps(surf(256,{n:1,base:'#141a26',a:'#283144',b:'#161c29',gloss:'#5a5a5a',rivet:'#6a7690',glow:'#000',scratch:40,panel:(c,h,r,g,x,y,p,b)=>{h.fillStyle='#555';h.fillRect(0,p*.45,p,p*.1);c.fillStyle='#0e131d';c.fillRect(0,p*.45,p,p*.1);g.fillStyle='#35d6ff';g.fillRect(p*.12,p*.48,p*.3,p*.04);g.fillStyle='#ff8a2a';g.fillRect(p*.78,p*.47,p*.08,p*.06)}}),1,1,2.5);
const TXx={
 tower:ctex(256,1024,(x,w,h)=>{x.fillStyle='#000';x.fillRect(0,0,w,h);for(let i=0;i<900;i++){const c=Math.random();x.fillStyle=c<.6?'#2a8fff':c<.85?'#bfe8ff':'#ff8a2a';x.globalAlpha=Math.random()*.8+.2;x.fillRect((Math.random()*16|0)*16+3,(Math.random()*128|0)*8+2,10,3)}x.globalAlpha=1;x.fillStyle='#35d6ff';x.fillRect(0,200,w,3);x.fillStyle='#7a5cff';x.fillRect(0,700,w,3)},3,3),
 gridO:ctex(256,256,(x,s)=>{x.strokeStyle='rgba(255,130,40,.85)';x.lineWidth=2;for(let i=0;i<=s;i+=24){x.beginPath();x.moveTo(i,0);x.lineTo(i,s);x.stroke();x.beginPath();x.moveTo(0,i);x.lineTo(s,i);x.stroke()}x.strokeStyle='#ffb36a';x.lineWidth=6;x.strokeRect(3,3,s-6,s-6);x.beginPath();x.moveTo(0,0);x.lineTo(s,s);x.moveTo(s,0);x.lineTo(0,s);x.stroke()}),
 emblem:ctex(512,512,(x,s)=>{const c=s/2,hex=r=>{x.beginPath();for(let i=0;i<6;i++){const a=PI/6+i*PI/3;x.lineTo(c+Math.cos(a)*r,c+Math.sin(a)*r)}x.closePath()};x.strokeStyle='#ffc857';x.lineWidth=18;hex(220);x.stroke();x.lineWidth=8;hex(170);x.stroke();x.fillStyle='#ffc857';x.beginPath();x.moveTo(c,c-116);x.lineTo(c+80,c+12);x.lineTo(c,c+120);x.lineTo(c-80,c+12);x.closePath();x.fill();x.fillStyle='#04060d';x.beginPath();x.arc(c,c+8,28,0,7);x.fill()}),
 haze:ctex(128,128,(x,s)=>{const g=x.createRadialGradient(s/2,s/2,0,s/2,s/2,s/2);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.35,'rgba(255,255,255,.35)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,s,s)}),
 shaft:ctex(4,256,(x,w,h)=>{const g=x.createLinearGradient(0,0,0,h);g.addColorStop(0,'rgba(255,255,255,.9)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,w,h)}),
 sky:ctex(2048,1024,(x,w,h)=>{const g=x.createLinearGradient(0,0,0,h);g.addColorStop(0,'#02030a');g.addColorStop(.5,'#0a0a22');g.addColorStop(1,'#04030c');x.fillStyle=g;x.fillRect(0,0,w,h);
  for(let i=0;i<34;i++){const cx=Math.random()*w,cy=h*(.25+Math.random()*.5),rr=80+Math.random()*320,cols=['120,70,255','60,140,255','230,90,180','255,140,60'],gg=x.createRadialGradient(cx,cy,0,cx,cy,rr);gg.addColorStop(0,`rgba(${cols[i%4]},${(.05+Math.random()*.1).toFixed(2)})`);gg.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=gg;x.fillRect(cx-rr,cy-rr,rr*2,rr*2)}
  for(let i=0;i<2600;i++){x.fillStyle=`rgba(${200+Math.random()*55|0},${215+Math.random()*40|0},255,${(Math.random()*.8+.15).toFixed(2)})`;x.fillRect(Math.random()*w,Math.random()*h,Math.random()<.97?1.2:2.4,Math.random()<.97?1.2:2.4)}})
};
TXx.sky.wrapS=T3.RepeatWrapping;TXx.sky.wrapT=T3.ClampToEdgeWrapping;TXx.shaft.wrapS=TXx.shaft.wrapT=T3.ClampToEdgeWrapping;
/* environment reflections: a neon room baked into a reflection map */
{const es=new T3.Scene();es.add(new T3.Mesh(new T3.BoxGeometry(40,22,40),new T3.MeshBasicMaterial({color:0x03050b,side:T3.BackSide})));
 const strip=(w,h,d,c,x,y,z)=>{const m=new T3.Mesh(new T3.BoxGeometry(w,h,d),new T3.MeshBasicMaterial({color:c}));m.position.set(x,y,z);es.add(m)};
 for(const z of[-14,-6,2,10])strip(34,.35,.35,0x3fd8ff,0,10,z);strip(.4,5,30,0xff8a2a,-19,1,0);strip(.4,5,30,0x7a5cff,19,1,0);strip(30,.4,.4,0x2fc8ff,0,-2,-19);strip(30,3,.4,0xd06bff,0,4,19.5);strip(9,.2,9,0xe8f4ff,0,10.8,0);
 const pm=new T3.PMREMGenerator(renderer);scene.environment=pm.fromScene(es,.03).texture;pm.dispose()}

/* ---------- materials ---------- */
const std=o=>new T3.MeshStandardMaterial(o),bas=o=>new T3.MeshBasicMaterial(o);
const ADD={transparent:true,blending:T3.AdditiveBlending,depthWrite:false};
const NS=new T3.Vector2(1,1);
const M={
 floor:std({...FL,emissive:0xffffff,emissiveIntensity:.95,metalness:.65,roughness:1,normalScale:NS,envMapIntensity:1.2}),
 vault:std({...VF,emissive:0xffffff,emissiveIntensity:1,metalness:.6,roughness:1,envMapIntensity:1.3}),
 ceil:std({...CE,emissive:0xffffff,emissiveIntensity:.8,metalness:.7,roughness:1,envMapIntensity:1}),
 armor:std({...AR,emissive:0xffffff,emissiveIntensity:1,metalness:.75,roughness:1,envMapIntensity:1}),
 pillar:std({...PL,emissive:0xffffff,emissiveIntensity:1,metalness:.8,roughness:1,envMapIntensity:1.1}),
 crate:std({...CR,emissive:0xffffff,emissiveIntensity:1,metalness:.6,roughness:1}),
 steel:std({color:0x161d2c,metalness:.85,roughness:.38,envMapIntensity:1.1}),dark:std({color:0x0b0f18,metalness:.6,roughness:.55}),
 glass:std({color:0x7fb6ff,metalness:.2,roughness:.04,transparent:true,opacity:.2,depthWrite:false,envMapIntensity:2.2}),
 gold:std({color:0xe0a93e,metalness:1,roughness:.22,emissive:0x2a1800,envMapIntensity:1.4}),
 chrome:std({color:0xc8d4e8,metalness:1,roughness:.12,envMapIntensity:1.6}),
 cyan:bas({color:0x3fd8ff}),cyanSoft:bas({color:0x2aa8d8}),orange:bas({color:0xff8a2a}),violet:bas({color:0xb48cff}),white:bas({color:0xa8dcff}),lampDisc:bas({color:0x6fb8e8}),red:bas({color:0xff4057}),
 laserHaze:bas({color:0xff6a1a,opacity:.12,side:T3.DoubleSide,...ADD}),lit:bas({color:0xbfe8ff,opacity:.07,side:T3.DoubleSide,...ADD}),
 shaft:bas({map:TXx.shaft,color:0x8fd4ff,opacity:.11,side:T3.DoubleSide,...ADD}),
 beamC:bas({color:0x2fc8ff,opacity:.35,...ADD}),beamV:bas({color:0x9b6bff,opacity:.35,...ADD}),
 gridO:bas({map:TXx.gridO,opacity:.75,side:T3.DoubleSide,...ADD}),
 tower:std({color:0x0c1222,metalness:.7,roughness:.5,emissive:0xffffff,emissiveMap:TXx.tower}),
 line:new T3.LineBasicMaterial({color:0x2fc8ff}),lineV:new T3.LineBasicMaterial({color:0x9b6bff}),
 pSuit:std({color:0x182030,metalness:.35,roughness:.62}),pArmor:std({color:0x2a3549,metalness:.85,roughness:.3,envMapIntensity:1.3}),pTrim:std({color:0x0b101b,metalness:.5,roughness:.5}),pGlow:bas({color:0x3fe6ff}),pCloth:std({color:0x0f1d29,metalness:0,roughness:.92,side:T3.DoubleSide}),
 gSuit:std({color:0x1a1f2a,metalness:.3,roughness:.65}),gArmor:std({color:0x3a4356,metalness:.9,roughness:.26,envMapIntensity:1.3}),gTrim:std({color:0x10141c,metalness:.6,roughness:.4}),gGlow:bas({color:0xff7a1a}),gBoot:bas({color:0x3fb8ff}),
 ghB:std({color:0xffa24c,emissive:0x8a4000,metalness:.2,roughness:.6,transparent:true,opacity:.45,depthWrite:false,side:T3.DoubleSide}),ghA:bas({color:0xffd29a,transparent:true,opacity:.6,depthWrite:false})
};

/* ---------- geometry helpers ---------- */
const camCol=[],shadowCasters=[];
const RB=(w,h,d,r)=>T3.RoundedBoxGeometry?new T3.RoundedBoxGeometry(w,h,d,2,Math.min(r,w/2-.001,h/2-.001,d/2-.001)):new T3.BoxGeometry(w,h,d);
function mesh(g,m,x,y,z,par){const k=new T3.Mesh(g,m);k.position.set(x,y,z);(par||scene).add(k);return k}
function plane(w,h,m,x,y,z,rx,ry){const k=mesh(new T3.PlaneGeometry(w,h),m,x,y,z);k.rotation.set(rx||0,ry||0,0);return k}
function box(w,h,d,m,x,y,z,cc,round){const k=mesh(round?RB(w,h,d,round):new T3.BoxGeometry(w,h,d),m,x,y,z);if(cc)camCol.push(k);return k}
function cyl(rt,rb,h,seg,m,x,y,z,open,par){return mesh(new T3.CylinderGeometry(rt,rb,h,seg,1,!!open),m,x,y,z,par)}
function edges(geo,m,x,y,z){const e=new T3.LineSegments(new T3.EdgesGeometry(geo),m);e.position.set(x,y,z);scene.add(e);return e}
const cast=k=>{k.castShadow=true;shadowCasters.push(k);return k};

/* ---------- decks ---------- */
const floorMesh=plane(W,L,M.floor,0,0,L/2,-PI/2);floorMesh.receiveShadow=true;floorMesh.renderOrder=-2;camCol.push(floorMesh);
const vaultMesh=plane(W,12,M.vault,0,.012,54,-PI/2);vaultMesh.receiveShadow=true;vaultMesh.renderOrder=-1;
camCol.push(plane(W,L,M.ceil,0,H,L/2,PI/2));
box(W+.6,1.2,L,M.steel,0,-.66,L/2);box(W+.6,1.2,L,M.steel,0,H+.6,L/2);
let refl=null;if(T3.Reflector){refl=new T3.Reflector(new T3.PlaneGeometry(W,L),{textureWidth:512,textureHeight:512,color:0x8a9cb4,clipBias:.003});refl.rotation.x=-PI/2;refl.position.set(0,-.03,L/2);scene.add(refl)}
for(const s of[-1,1]){box(.22,.1,L,M.cyan,s*(HX+.11),.05,L/2);box(.22,.1,L,M.cyan,s*(HX+.11),H-.05,L/2);box(.06,.06,L,M.cyanSoft,s*HX,1.1,L/2);box(.06,.06,L,M.cyanSoft,s*HX,H-1.1,L/2);
 box(.07,.015,L,M.cyanSoft,s*(HX-1.3),.012,L/2);box(.07,.015,L,M.cyanSoft,s*(HX-1.3),H-.012,L/2);
 const post=new T3.CylinderGeometry(.045,.045,1.1,8),inst=new T3.InstancedMesh(post,M.chrome,42),d=new T3.Object3D();
 for(let i=0;i<21;i++)for(let k=0;k<2;k++){d.position.set(s*HX,k?H-.55:.55,i*3);d.updateMatrix();inst.setMatrixAt(i*2+k,d.matrix)}scene.add(inst)}
{const rib=new T3.BoxGeometry(W,.1,.35),inst=new T3.InstancedMesh(rib,M.steel,10),d=new T3.Object3D();for(let i=0;i<10;i++){d.position.set(0,H-.05,3+i*6);d.updateMatrix();inst.setMatrixAt(i,d.matrix)}scene.add(inst)}
for(const z of[.25,8.5])box(W,.04,.5,M.orange,0,.02,z);
camCol.push(plane(W,H,M.glass,0,H/2,L,0,PI));
for(const x of[-12,-6,0,6,12])box(.18,H,.18,M.cyan,x,H/2,L-.05);box(W,.18,.18,M.cyan,0,H/2,L-.05);
const sky=mesh(new T3.SphereGeometry(300,48,24),bas({map:TXx.sky,side:T3.BackSide,fog:false,depthWrite:false}),0,0,30);sky.renderOrder=-10;

/* ---------- hall props ---------- */
const hexG=new T3.CylinderGeometry(1.5,1.5,.45,6),ringG=new T3.TorusGeometry(1.45,.07,8,6),discG=new T3.CircleGeometry(1.2,6),knotG=new T3.TorusKnotGeometry(.18,.06,96,12),coneShaft=new T3.ConeGeometry(3.2,H-1.3,40,1,true);
const artifacts=[],spots=[],shafts=[];
for(const o of obs){const{cx,cz,w,d}=o;
 if(o.kind==='pillar'){cast(box(w,H-.8,d,M.pillar,cx,H/2,cz,1,.08));for(const y of[.2,H-.2]){box(w+.34,.4,d+.34,M.steel,cx,y,cz,0,.08);box(w+.38,.06,d+.38,M.cyan,cx,y===.2?.43:H-.43,cz)}box(w+.12,.14,d+.12,M.orange,cx,H/2,cz);
  for(let k=0;k<3;k++){cyl(.05,.05,H-1,8,M.dark,cx+(k-1)*.18,H/2,cz+(cz>0?(cx>0?-1:1):1)*0+d/2+.08,false)}}
 else if(o.kind==='case'){box(w+.1,.5,d+.1,M.steel,cx,.25,cz,0,.05);box(w+.12,.05,d+.12,M.cyan,cx,.52,cz);box(w,1.7,d,M.glass,cx,1.4,cz,0,.06);box(w+.12,.08,d+.12,M.steel,cx,2.28,cz,0,.03);edges(new T3.BoxGeometry(w,1.7,d),M.line,cx,1.4,cz);
  const n=Math.max(1,Math.round(Math.max(w,d)/1.7));for(let k=0;k<n;k++){const t=(k+.5)/n-.5,ax=cx+(w>d?t*w:0),az=cz+(d>w?t*d:0);cyl(.18,.22,.12,16,M.chrome,ax,.6,az);const a=cast(mesh(knotG,k%2?M.gold:M.chrome,ax,1.3,az));artifacts.push(a);const hz=mesh(new T3.PlaneGeometry(.9,.9),bas({map:TXx.haze,color:k%2?0xffc857:0x7fd8ff,opacity:.5,...ADD}),ax,1.3,az);artifacts.push(hz)}}
 else if(o.kind==='chand'){camCol.push(mesh(hexG,M.steel,cx,H-.5,cz));const r=mesh(ringG,M.white,cx,H-.78,cz);r.rotation.x=PI/2;const c=mesh(discG,M.lampDisc,cx,H-.74,cz);c.rotation.x=PI/2;
  for(let k=0;k<6;k++){const a=k/6*PI*2;cyl(.025,.025,.5,6,M.dark,cx+Math.cos(a)*1.2,H-.25,cz+Math.sin(a)*1.2)}
  shafts.push(mesh(coneShaft,M.shaft.clone(),cx,(H-1.3)/2,cz));
  const s=new T3.SpotLight(0xcfe9ff,1.8,22,.78,.7,1.1);s.position.set(cx,H-1.1,cz);s.target.position.set(cx,0,cz);s.shadow.bias=-.0004;s.shadow.normalBias=.02;s.shadow.camera.near=.5;s.shadow.camera.far=14;scene.add(s,s.target);spots.push(s)}
 else if(o.kind==='pipe'){box(w,.5,d,M.steel,cx,H-.25,cz,0,.06);for(const[dz,m]of[[-.22,M.cyan],[.22,M.orange],[0,M.violet]])cyl(.035,.035,w,8,m,cx,H-.56,cz+dz).rotation.z=PI/2}
 else if(o.kind==='wallF'){box(w,5,d,M.armor,cx,2.5,cz,1);box(w,.14,d+.06,M.orange,cx,4.95,cz);box(w,.3,d+.1,M.steel,cx,.15,cz)}
 else if(o.kind==='wallC'){box(w,5,d,M.armor,cx,7.5,cz,1)}
 else if(o.kind==='laser'){for(let k=0;k<6;k++)box(w,.03,.03,M.orange,cx,.35+k*.8,cz);for(const xx of[-.5,.5])box(.03,4.8,.03,M.orange,cx+xx,2.4,cz);box(w,4.8,.02,M.laserHaze,cx,2.4,cz);for(const xx of[o.x0,o.x1]){box(.24,5,.34,M.steel,xx,2.5,cz,0,.05);for(let k=0;k<6;k++)box(.26,.08,.36,M.orange,xx,.35+k*.8,cz)}}
 else if(o.kind==='gold'){box(w,.4,d,M.steel,cx,.2,cz,0,.06);box(w+.06,.05,d+.06,M.cyan,cx,.42,cz);for(let l=0;l<3;l++)for(let k=0;k<4-l;k++)cast(box(.42,.2,.9,M.gold,cx-.65+k*.43+l*.21,.55+l*.21,cz,0,.04))}}
for(const x of[-1.6,1.6])box(.16,5,.16,M.cyan,x,2.5,VZ-.56);box(3.36,.16,.16,M.cyan,0,5,VZ-.56);
box(.12,5,.12,M.cyan,7,7.5,VZ-.55);box(.12,5,.12,M.cyan,9.2,7.5,VZ-.55);box(2.3,.12,.12,M.cyan,8.1,5.06,VZ-.55);
plane(3.4,3.4,bas({map:TXx.emblem,transparent:true,depthWrite:false}),0,7.6,VZ-.53,0,PI);
const doorRings=[mesh(new T3.TorusGeometry(3.1,.09,8,6),M.cyan,0,2.6,VZ-.58),mesh(new T3.TorusGeometry(3.45,.045,8,48),M.orange,0,2.6,VZ-.58)];
{const lg=new T3.CircleGeometry(1,48),rg=new T3.RingGeometry(1.6,2.9,48);for(const[a,b]of lamps){const m=mesh(lg,M.lit,a,.02,b);m.scale.set(3.4,3.4,1);m.rotation.x=-PI/2;const r=mesh(rg,M.lit,a,H-.03,b);r.rotation.x=PI/2}}
{const s=new T3.SpotLight(0x8ff0d0,1.1,16,.9,.8,1.2);s.position.set(0,H-1,5);s.target.position.set(0,0,5);scene.add(s,s.target)}
/* tripwires */
for(const w of wires){for(const x of[w.x0+.15,w.x1-.15]){box(.26,1.5,.26,M.steel,x,.75,w.z,0,.05);box(.28,.08,.28,M.orange,x,1.5,w.z);box(.28,.08,.28,M.orange,x,.45,w.z)}for(const y of[.45,1.15]){const m=bas({color:0xff8a2a});w.mats.push(m);box(w.x1-w.x0-.3,.025,.025,m,(w.x0+w.x1)/2,y,w.z)}}
/* holo screens along the railings */
const holoC=cv(512,320),holoT=tex(holoC);holoT.wrapS=holoT.wrapT=T3.ClampToEdgeWrapping;
const holoM=bas({map:holoT,opacity:.9,side:T3.DoubleSide,...ADD});
for(const[x,z]of[[-11.6,10],[11.6,20],[-11.6,34],[11.6,44],[-11.6,52],[11.6,4]]){const p=plane(1.9,1.2,holoM,x,2.1,z,0,x<0?PI/2:-PI/2);p.rotation.x=0;cyl(.03,.03,1.4,6,M.chrome,x,.7,z)}
function drawHolo(t){const x=holoC.getContext('2d'),w=512,h=320;x.clearRect(0,0,w,h);x.fillStyle='rgba(30,140,210,.16)';x.fillRect(0,0,w,h);x.strokeStyle='#3fd8ff';x.lineWidth=5;x.strokeRect(4,4,w-8,h-8);
 x.fillStyle='#3fd8ff';x.font='700 40px Rajdhani,sans-serif';x.fillText('VAULT SECTOR 4',26,56);x.font='600 28px Rajdhani,sans-serif';x.fillText('INTEGRITY '+(96+Math.round(Math.sin(t)*3))+'%',26,96);x.fillText('GRAVITY CYCLE '+Math.max(0,Math.ceil(flipT))+'s',26,132);
 for(let i=0;i<14;i++){const v=.25+.75*Math.abs(Math.sin(t*1.3+i*.7));x.fillRect(26+i*32,h-26-v*120,20,v*120)}
 x.strokeStyle='#ff8a2a';x.lineWidth=4;x.beginPath();for(let i=0;i<=50;i++){const xx=300+i*4,yy=90+Math.sin(t*3+i*.45)*26;i?x.lineTo(xx,yy):x.moveTo(xx,yy)}x.stroke();holoT.needsUpdate=true}
/* containment core holding the shard */
const coreBeam=bas({color:0xd76bff,opacity:.55,...ADD}),coreRingM=bas({color:0xb48cff});
box(3.2,.3,3.2,M.steel,0,.15,55,0,.1);cyl(1.3,1.5,.4,40,M.chrome,0,.5,55);cyl(1.5,1.3,.4,40,M.chrome,0,H-.2,55);
camCol.push(cyl(.98,.98,H,48,std({color:0x9fd8ff,metalness:.1,roughness:.02,transparent:true,opacity:.14,side:T3.DoubleSide,depthWrite:false,envMapIntensity:2.5}),0,H/2,55,true));
cyl(.3,.3,H,24,coreBeam,0,H/2,55,true);cyl(.12,.12,H,16,bas({color:0xffe6ff}),0,H/2,55,true);
const coreRings=[1.4,3.2,5,6.8,8.6].map(y=>{const r=mesh(new T3.TorusGeometry(1.08,.045,8,64),coreRingM,0,y,55);r.rotation.x=PI/2;return r});
for(let k=0;k<4;k++){const a=k/4*PI*2+PI/4;box(.12,H-.9,.12,M.chrome,Math.cos(a)*1.12,H/2,55+Math.sin(a)*1.12)}
for(const y of[.72,H-.42]){const r=mesh(new T3.TorusGeometry(1.25,.06,8,64),M.cyan,0,y,55);r.rotation.x=PI/2}
const coreLight=new T3.PointLight(0xc070ff,1.6,16,1.1);coreLight.position.set(0,3,55);scene.add(coreLight);
{const m=mesh(new T3.CircleGeometry(1,48),M.lit,0,.025,55);m.scale.set(3.8,3.8,1);m.rotation.x=-PI/2}
/* extraction pad */
const padMat=bas({color:0x0f3a36}),colMat=bas({color:0x58f29a,opacity:.04,side:T3.DoubleSide,...ADD});
cyl(2.2,2.2,.06,64,padMat,0,.03,3);cyl(2.2,2.2,H,64,colMat,0,H/2,3,true);
const exitRing=mesh(new T3.TorusGeometry(2.2,.05,8,6),bas({color:0x58f29a}),0,.08,3);exitRing.rotation.x=PI/2;
const exitRing2=mesh(new T3.TorusGeometry(2.2,.04,8,64),bas({color:0x58f29a,opacity:.6,...ADD}),0,.5,3);exitRing2.rotation.x=PI/2;

/* ---------- the atrium beyond the decks ---------- */
for(const[x,z,r]of[[-34,10,4],[-42,38,5],[-31,68,3.5],[35,6,3.5],[43,34,5],[33,64,4],[-62,90,7],[60,88,7],[-80,40,8],[82,30,8]]){cyl(r,r,120,24,M.tower,x,0,z);for(const y of[-20,12,40])mesh(new T3.TorusGeometry(r+.8,.12,6,32),M.cyanSoft,x,y,z).rotation.x=PI/2}
for(const[x,y,z,w,d,deco]of[[-22,-6,14,10,8,'o'],[-27,4,34,12,10,'h'],[-20,14,52,9,7,'o'],[24,-4,22,10,9,'h'],[22,13,44,8,8,'o'],[28,3,64,12,10,''],[-24,-15,62,14,10,'h'],[26,-13,6,12,8,'o'],[-19,20,26,8,6,''],[20,21,10,7,6,'h']]){
 const g=RB(w,.7,d,.15);mesh(g,M.steel,x,y,z);edges(new T3.BoxGeometry(w,.7,d),deco==='o'?M.lineV:M.line,x,y,z);
 if(deco==='o'){const p=plane(3.2,2.6,M.gridO,x,y+1.65,z,0,x<0?PI/2:-PI/2);p.position.x+=x<0?w/2-.3:-w/2+.3}
 if(deco==='h'){plane(2.6,1.6,holoM,x,y+1.8,z,0,x<0?PI/2:-PI/2)}
 for(let i=0;i<2;i++){const sx=x+rnd(-w/3,w/3),sz=z+rnd(-d/3,d/3);box(.5,1.3,.32,M.gArmor,sx,y+1,sz,0,.08);box(.32,.3,.34,M.gTrim,sx,y+1.82,sz,0,.08);box(.3,.06,.06,M.gGlow,sx+(x<0?.17:-.17),y+1.84,sz).rotation.y=PI/2}}
for(let i=0;i<16;i++){const s=Math.random()<.5?-1:1;box(.12,120,.12,i%3?M.beamC:M.beamV,s*rnd(17,50),0,rnd(-5,80))}
const bigCore=new T3.Group();bigCore.position.set(0,0,95);scene.add(bigCore);
cyl(7,7,160,32,std({color:0x0c1222,metalness:.8,roughness:.4,emissive:0xffffff,emissiveMap:TXx.tower,side:T3.DoubleSide}),0,0,0,true,bigCore);
cyl(2.6,2.6,160,24,bas({color:0xd06bff,opacity:.85,...ADD}),0,0,0,true,bigCore);
const bigRings=[-30,-14,2,18,34].map((y,i)=>{const r=mesh(new T3.TorusGeometry(9+i%2*2,.25,8,96),i%2?M.violet:M.cyan,0,y,0,bigCore);r.rotation.x=PI/2;return r});
const drones=[];for(let i=0;i<7;i++){const g=new T3.Group();mesh(RB(.7,.2,.7,.08),M.steel,0,0,0,g);for(const[a,b]of[[-.45,-.45],[.45,-.45],[-.45,.45],[.45,.45]]){cyl(.24,.24,.02,20,M.cyanSoft,a,.12,b,true,g)}const l=mesh(new T3.SphereGeometry(.08,10,8),i%2?M.red:M.cyan,0,-.14,0,g);scene.add(g);drones.push({g,l,s:i%2?1:-1,r:rnd(4,10),y:rnd(-4,17),z:rnd(8,60),sp:rnd(.2,.4)*(i%2?1:-1),ph:rnd(0,6)})}
const ships=[];for(let i=0;i<5;i++){const m=box(6,.12,.12,i%2?M.beamV:M.beamC,0,rnd(18,40),rnd(70,140));ships.push({m,sp:rnd(14,26)*(i%2?1:-1),x:rnd(-120,120)})}
const dustN=520,dustP=new Float32Array(dustN*3);for(let i=0;i<dustN;i++){dustP[i*3]=rnd(-12,12);dustP[i*3+1]=rnd(0,10);dustP[i*3+2]=rnd(0,60)}
const dustG=new T3.BufferGeometry();dustG.setAttribute('position',new T3.BufferAttribute(dustP,3));
const dust=new T3.Points(dustG,new T3.PointsMaterial({color:0x9fdcff,size:.06,map:TXx.haze,opacity:.7,...ADD}));scene.add(dust);
const SPN=200,spP=new Float32Array(SPN*3).fill(-999),spV=new Float32Array(SPN*3),spL=new Float32Array(SPN);let spI=0,spT=0;
const spG=new T3.BufferGeometry();spG.setAttribute('position',new T3.BufferAttribute(spP,3));
const sparks=new T3.Points(spG,new T3.PointsMaterial({color:0xffb060,size:.09,map:TXx.haze,opacity:1,...ADD}));scene.add(sparks);
function spark(x,y,z,n,sp){for(let k=0;k<n;k++){const i=spI++%SPN;spP[i*3]=x;spP[i*3+1]=y;spP[i*3+2]=z;spV[i*3]=rnd(-1.5,1.5)*(sp||1);spV[i*3+1]=rnd(.2,2.6)*(sp||1);spV[i*3+2]=rnd(-1.5,1.5)*(sp||1);spL[i]=rnd(.4,1)}}
const spEm=[[-9,.35,VZ],[-7,4.35,VZ],...wires.flatMap(w=>[[w.x0+.15,1.15,w.z],[w.x1-.15,.45,w.z]])];

/* ---------- the void: cosmic dark with gold cracks ---------- */
const voidVS='varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
const voidFS=`precision highp float;uniform float uTime;uniform vec2 uScale;varying vec2 vUv;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+vec2(1.,1.)),f.x),f.y);}
float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<5;i++){v+=a*n(p);p*=2.03;a*=.5;}return v;}
float vor(vec2 p){vec2 i=floor(p),f=fract(p);float d1=8.,d2=8.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(float(x),float(y));vec2 o=vec2(h(i+g),h(i+g+19.1));o=.5+.4*sin(uTime*.4+6.2831*o);float d=length(g+o-f);if(d<d1){d2=d1;d1=d;}else if(d<d2){d2=d;}}return d2-d1;}
void main(){vec2 p=vUv*uScale;float t=uTime;
 vec2 q=vec2(fbm(p+vec2(0.,t*.08)),fbm(p+vec2(5.2,1.3)-t*.06));
 float s=fbm(p*1.6+q*2.4+vec2(t*.05,0.));
 vec3 col=mix(vec3(.01,.005,.03),vec3(.17,.07,.32),smoothstep(.25,.85,s));
 col+=vec3(.9,.35,.6)*pow(smoothstep(.5,.95,q.x*s*1.7),3.)*.7;
 float e=vor(p*1.4+q*1.5),e2=vor(p*4.+q*3.);
 col+=vec3(1.,.72,.32)*smoothstep(.07,0.,e)*smoothstep(.3,.7,s)*(1.6+.7*sin(t*3.+s*12.));
 col+=vec3(1.,.6,.25)*smoothstep(.035,0.,e2)*smoothstep(.45,.8,s)*.8;
 col+=vec3(step(.9965,h(floor(vUv*uScale*110.))))*.8;
 gl_FragColor=vec4(col,1.);}`;
const vTime={value:0};
const voidMat=s=>new T3.ShaderMaterial({uniforms:{uTime:vTime,uScale:{value:new T3.Vector2(s[0],s[1])}},vertexShader:voidVS,fragmentShader:voidFS,side:T3.DoubleSide});
const unitBox=new T3.BoxGeometry(1,1,1),voidDark=bas({color:0x020106,fog:false});
const vBack=mesh(unitBox,voidDark,0,0,0),vL=mesh(unitBox,voidDark,0,0,0),vR=mesh(unitBox,voidDark,0,0,0);
const vBackF=plane(W,H+2.4,voidMat([4.8,2.4]),0,0,0,0,PI),vLF=plane(L,H+2.4,voidMat([12,2.4]),0,0,0,0,PI/2),vRF=plane(L,H+2.4,voidMat([12,2.4]),0,0,0,0,-PI/2);
camCol.push(vBackF,vLF,vRF);
const vLight=new T3.PointLight(0xa06bff,0,20,1.2);scene.add(vLight);
const vShards=[];{const g=new T3.OctahedronGeometry(.2);for(let i=0;i<22;i++){const m=mesh(g,i%3?M.violet:bas({color:0xffc857}),0,0,0);m.scale.set(1,2.2,1);vShards.push({m,x:rnd(-10,10),y:rnd(.8,9.2),off:rnd(.3,2.8),sp:rnd(.6,1.6),ph:rnd(0,6)})}}

/* ---------- characters ---------- */
const HG={torso:RB(.42,.46,.25,.08),chest:RB(.36,.26,.07,.03),abdomen:RB(.32,.2,.21,.06),belt:new T3.CylinderGeometry(.19,.19,.07,20),pouch:RB(.08,.1,.06,.02),strip:new T3.BoxGeometry(.025,.2,.012),
 neck:new T3.CylinderGeometry(.065,.075,.1,14),head:new T3.SphereGeometry(.15,24,18),visor:new T3.SphereGeometry(.154,24,6,PI/2-.85,1.7,1.32,.36),hood:new T3.SphereGeometry(.21,24,16,0,PI*2,0,PI*.6),
 helmet:new T3.SphereGeometry(.19,24,18),gVisor:new T3.SphereGeometry(.194,24,6,PI/2-.95,1.9,1.3,.34),fin:RB(.035,.08,.26,.015),
 shoulder:new T3.SphereGeometry(.08,16,12),pauldron:new T3.SphereGeometry(.14,18,12,0,PI*2,0,PI*.55),upper:new T3.CylinderGeometry(.058,.05,.27,14),elbow:new T3.SphereGeometry(.052,14,10),fore:new T3.CylinderGeometry(.05,.043,.25,14),glove:RB(.085,.1,.085,.03),
 hip:new T3.SphereGeometry(.08,14,10),thigh:new T3.CylinderGeometry(.08,.066,.42,16),knee:RB(.1,.1,.1,.03),shin:new T3.CylinderGeometry(.064,.052,.4,16),boot:RB(.12,.1,.25,.04),
 pack:RB(.28,.32,.12,.04),cell:new T3.CylinderGeometry(.03,.03,.22,12),cape:new T3.PlaneGeometry(.5,.92,3,5),
 gun:RB(.07,.1,.62,.02),mag:RB(.045,.13,.07,.01),scope:new T3.CylinderGeometry(.024,.024,.15,12),barrel:new T3.BoxGeometry(.015,.015,.42)};
function makeHuman(o){const root=new T3.Group(),flip=new T3.Group(),inner=new T3.Group();root.add(flip);flip.add(inner);
 const B=o.bulky?1.15:1,add=(g,m,x,y,z,p,sx,sy,sz)=>{const k=mesh(g,m,x,y,z,p);if(sx)k.scale.set(sx,sy,sz);if(o.shadow)cast(k);return k};
 const body=new T3.Group();inner.add(body);
 add(HG.torso,o.suit,0,1.27,0,body,B,1,B);add(HG.chest,o.armor,0,1.34,.115*B,body,B,1,1);add(HG.abdomen,o.suit,0,1.03,0,body,B,1,B);add(HG.belt,o.trim,0,.93,0,body,B,1,B);
 for(const s of[-1,1]){add(HG.pouch,o.trim,.15*s*B,.92,.165,body);add(HG.strip,o.glow,.085*s,1.33,.155*B,body).rotation.z=.35*s}
 add(HG.neck,o.suit,0,1.55,0,body);
 const head=new T3.Group();head.position.y=1.7;body.add(head);
 if(o.helmet){add(HG.helmet,o.armor,0,0,0,head,1,1.05,1.1);add(HG.gVisor,o.glow,0,0,0,head,1,1.05,1.1);add(HG.fin,o.armor,0,.2,-.02,head)}
 else{add(HG.head,o.suit,0,0,0,head);add(HG.visor,o.glow,0,0,0,head);if(o.hood)add(HG.hood,o.cloth,0,.035,-.03,head,1.02,1.08,1.15)}
 if(o.pack){add(HG.pack,o.armor,0,1.27,-.19*B,body);add(HG.cell,o.glow,0,1.27,-.26*B,body)}
 const legs=[-1,1].map(s=>{const g=new T3.Group();g.position.set(.11*s*B,.96,0);body.add(g);add(HG.hip,o.suit,0,0,0,g,B,B,B);add(HG.thigh,o.suit,0,-.23,0,g,B,1,B);add(HG.strip,o.glow,0,-.22,.075*B,g,1,.9,1);
  const kn=new T3.Group();kn.position.y=-.46;g.add(kn);add(HG.knee,o.armor,0,0,.03,kn,B,1,B);add(HG.shin,o.suit,0,-.21,0,kn,B,1,B);add(HG.boot,o.boot||o.armor,0,-.43,.045,kn,B,1,1);return{g,kn}});
 const arms=[-1,1].map(s=>{const g=new T3.Group();g.position.set(.27*s*B,1.47,0);body.add(g);add(o.bulky?HG.pauldron:HG.shoulder,o.armor,0,.02,0,g,B,B,B);add(HG.upper,o.suit,0,-.15,0,g,B,1,B);
  const el=new T3.Group();el.position.y=-.29;el.rotation.x=-.25;g.add(el);add(HG.elbow,o.armor,0,0,0,el);add(HG.fore,o.suit,0,-.13,0,el,B,1,B);add(HG.strip,o.glow,0,-.13,.048,el,.8,.7,1);add(HG.glove,o.trim,0,-.29,0,el);return{g,el}});
 if(o.cape){const c=add(HG.cape,o.cloth,0,1.16,-.2*B,body);c.rotation.x=.12;if(o.back){add(HG.strip,o.glow,0,.08,-.012,c,1.2,1.6,1);for(const s of[-1,1]){add(HG.strip,o.glow,.12*s,.22,-.012,c,1,1.3,1).rotation.z=.55*s;add(HG.strip,o.glow,.235*s,-.1,-.012,c,.8,2.4,1)}add(HG.strip,o.glow,0,-.45,-.012,c,1,2.4,1).rotation.z=PI/2}}
 let gun=null;if(o.gun){gun=new T3.Group();gun.position.set(.08,1.16,.36);body.add(gun);add(HG.gun,o.trim,0,0,0,gun);add(HG.mag,o.trim,0,-.1,.05,gun);add(HG.scope,o.armor,0,.08,-.02,gun).rotation.x=PI/2;add(HG.barrel,o.glow,.042,.02,.06,gun);
  arms[0].g.rotation.set(-1.05,0,.3);arms[0].el.rotation.x=-.7;arms[1].g.rotation.set(-.8,0,-.45);arms[1].el.rotation.x=-.9}
 scene.add(root);return{root,flip,inner,body,head,legs,arms,gun,walk:0}}
function animHuman(h,sp,dt){h.walk+=dt*(3+sp*6.5);const a=Math.min(1,sp)*.7,s=Math.sin(h.walk),c=Math.cos(h.walk);
 h.legs[0].g.rotation.x=s*a;h.legs[1].g.rotation.x=-s*a;h.legs[0].kn.rotation.x=Math.max(0,c)*a*1.2;h.legs[1].kn.rotation.x=Math.max(0,-c)*a*1.2;
 if(!h.gun){h.arms[0].g.rotation.x=-s*a*.75;h.arms[1].g.rotation.x=s*a*.75;h.arms[0].el.rotation.x=-.25-Math.max(0,s)*a*.5;h.arms[1].el.rotation.x=-.25-Math.max(0,-s)*a*.5}
 h.body.position.y=a>0?Math.abs(c)*.04*a:Math.sin(h.walk*.3)*.008;h.body.rotation.y=s*a*.08;h.head.rotation.y=-s*a*.06}
const pm=makeHuman({suit:M.pSuit,armor:M.pArmor,trim:M.pTrim,glow:M.pGlow,cloth:M.pCloth,cape:true,hood:true,back:true,pack:false,shadow:true});
const gm=makeHuman({suit:M.ghB,armor:M.ghB,trim:M.ghB,glow:M.ghA,cloth:M.ghB,cape:true,hood:true});gm.root.visible=false;
const bubble=new T3.Group();bubble.position.y=.95;pm.flip.add(bubble);
{const g=new T3.OctahedronGeometry(.15);for(let i=0;i<12;i++){const a=i/12*PI*2,c=mesh(g,i%3?M.violet:bas({color:0xffc857}),Math.cos(a)*1.1,Math.sin(i*1.7)*.6,Math.sin(a)*1.1,bubble);c.scale.set(1,1.9,1)}
 mesh(new T3.SphereGeometry(1.2,32,20),bas({color:0x9b6bff,opacity:.1,side:T3.DoubleSide,...ADD}),0,0,0,bubble)}
const blob=mesh(new T3.CircleGeometry(.55,24),bas({map:TXx.haze,color:0,transparent:true,opacity:.6,depthWrite:false,side:T3.DoubleSide}),0,0,0);blob.rotation.x=-PI/2;
const shard=mesh(new T3.OctahedronGeometry(.38,1),std({color:0xe9d8ff,emissive:0x9b6bff,emissiveIntensity:1.2,metalness:.3,roughness:.08,flatShading:true,envMapIntensity:2}),0,1.6,55);shard.scale.set(1,1.4,1);
const shardHalo=mesh(new T3.PlaneGeometry(1.6,1.6),bas({map:TXx.haze,color:0xb48cff,opacity:.7,...ADD}),0,0,0,shard);
const crates=[[-4,17],[4,24],[-8,31],[8,43],[-3,40],[3,12]].map(([x,z])=>({x,z,m:cast(box(.8,.8,.8,M.crate,x,.4,z,0,.06)),layer:0,y:.4,falling:false,t:0,from:0,to:0,spin:0}));
const coneG=new T3.ConeGeometry(UPR,H-1.7,40,1,true),fanG=new T3.CircleGeometry(RANGE,40,-PI/2-FOV/2,FOV);
function makeGuard(wps,i){const h=makeHuman({suit:M.gSuit,armor:M.gArmor,trim:M.gTrim,glow:M.gGlow,boot:M.gBoot,bulky:true,helmet:true,gun:true,pack:true,shadow:true}),root=h.root;
 const fan=mesh(fanG,bas({color:0xffffff,transparent:true,opacity:.1,depthWrite:false}),0,.04,0,root);fan.rotation.x=-PI/2;
 const cone=mesh(coneG,bas({color:0xffd84a,transparent:true,opacity:.05,depthWrite:false,side:T3.DoubleSide}),0,1.7+(H-1.7)/2,0,root);cone.rotation.x=PI;cone.visible=false;const rim=mesh(new T3.RingGeometry(UPR-.18,UPR,96),bas({color:0xffc857,transparent:true,opacity:.55,depthWrite:false,side:T3.DoubleSide}),0,-(H-1.7)/2+.02,0,cone);rim.rotation.x=PI/2;
 const ec=cv(128,128),et=new T3.CanvasTexture(ec);
 const eye=new T3.Sprite(new T3.SpriteMaterial({map:et,depthTest:false,transparent:true}));eye.scale.set(1.1,1.1,1);eye.position.y=2.75;eye.renderOrder=10;eye.layers.set(1);root.add(eye);
 return{i,wps,h,root,fan,cone,ec,et}}
const guards=[[[-10,15],[-10,26],[-3,26],[-3,15]],[[9,19],[3,19],[3,36],[10,36]],[[-6,45],[6,45]],[[-4,51],[4,51],[4,58],[-4,58]]].map(makeGuard);
/* ---------- state ---------- */
let state='menu',T=0,flips=0,alerts=0,used=0,gravUp=false,flipInterval=40,flipT=40,lastBeep=-1;
let voidActive=false,voidBack=L,voidSide=0,voidDebt=0,voidSpeed=1,alarmT=0,sirenT=0,sirenHi=false,shakeT=0,flashT=0;
let yaw=0,pitch=.36,ghost=null,toastT=0,tipDone=[],frameN=0,perfN=0,perfSum=0,perfDone=false;
const P={cds:{phase:0,echo:0,bubble:0}},CD={phase:5,echo:9,bubble:14};
const input={jx:0,jy:0},keys={},rec=[],stims=[],rings=[],fades=[],tq=[];

/* ---------- guard pathfinding (A* on a 1 m grid of the floor) ---------- */
const GC=24,GR=60,N=GC*GR,stat=new Uint8Array(N);
for(let j=0;j<GR;j++)for(let i=0;i<GC;i++){const x=-HX+i+.5,z=j+.5;for(const o of obs){if(!(o.mask&1))continue;if(x>o.x0-.45&&x<o.x1+.45&&z>o.z0-.45&&z<o.z1+.45){stat[j*GC+i]=1;break}}}
function wk(i,j){if(i<0||j<0||i>=GC||j>=GR||stat[j*GC+i])return false;if(voidActive){const x=-HX+i+.5,z=j+.5;if(z>voidBack-1.2||Math.abs(x)>HX-voidSide-.8)return false}return true}
const gS=new Float32Array(N),came=new Int32Array(N),cl=new Uint8Array(N),hf=[],hn=[];
function hpush(f,n){hf.push(f);hn.push(n);let i=hf.length-1;while(i>0){const p=(i-1)>>1;if(hf[p]<=hf[i])break;[hf[p],hf[i]]=[hf[i],hf[p]];[hn[p],hn[i]]=[hn[i],hn[p]];i=p}}
function hpop(){const n=hn[0],lf=hf.pop(),ln=hn.pop();if(hf.length){hf[0]=lf;hn[0]=ln;let i=0;for(;;){const l=2*i+1,r=l+1;let m=i;if(l<hf.length&&hf[l]<hf[m])m=l;if(r<hf.length&&hf[r]<hf[m])m=r;if(m===i)break;[hf[m],hf[i]]=[hf[i],hf[m]];[hn[m],hn[i]]=[hn[i],hn[m]];i=m}}return n}
function lineOK(ax,az,bx,bz){const n=Math.ceil(Math.hypot(bx-ax,bz-az)/.35);for(let k=1;k<=n;k++){const x=ax+(bx-ax)*k/n,z=az+(bz-az)*k/n;if(!wk(Math.floor(x+HX),Math.floor(z)))return false}return true}
function findPath(sx,sz,tx,tz){
 const si=clamp(Math.floor(sx+HX),0,GC-1),sj=clamp(Math.floor(sz),0,GR-1);
 let ti=clamp(Math.floor(tx+HX),0,GC-1),tj=clamp(Math.floor(tz),0,GR-1),exact=true;
 if(!wk(ti,tj)){exact=false;let bd=1e9,bi=-1,bj=-1;for(let dj=-5;dj<=5;dj++)for(let di=-5;di<=5;di++){const d=di*di+dj*dj;if(d<bd&&wk(ti+di,tj+dj)){bd=d;bi=ti+di;bj=tj+dj}}if(bi<0)return null;ti=bi;tj=bj}
 const s=sj*GC+si,t=tj*GC+ti,hh=(i,j)=>{const a=Math.abs(i-ti),b=Math.abs(j-tj);return a+b-.5858*Math.min(a,b)};
 gS.fill(1e9);came.fill(-1);cl.fill(0);hf.length=0;hn.length=0;gS[s]=0;hpush(hh(si,sj),s);
 let found=false,it=0;
 while(hf.length&&it++<4000){const c=hpop();if(cl[c])continue;cl[c]=1;if(c===t){found=true;break}
  const ci=c%GC,cj=(c/GC)|0;
  for(let dj=-1;dj<=1;dj++)for(let di=-1;di<=1;di++){if(!di&&!dj)continue;const ni=ci+di,nj=cj+dj;if(!wk(ni,nj))continue;if(di&&dj&&(!wk(ci+di,cj)||!wk(ci,cj+dj)))continue;
   const n=nj*GC+ni;if(cl[n])continue;const ng=gS[c]+(di&&dj?1.4142:1);if(ng<gS[n]){gS[n]=ng;came[n]=c;hpush(ng+hh(ni,nj),n)}}}
 if(!found)return null;
 const pts=[];for(let c=t;c!==s&&c!==-1;c=came[c])pts.push([-HX+(c%GC)+.5,((c/GC)|0)+.5]);pts.reverse();
 if(exact){if(pts.length)pts[pts.length-1]=[tx,tz];else pts.push([tx,tz])}
 const out=[];let cx=sx,cz=sz,k=0;
 while(k<pts.length){let far=k;for(let m=Math.min(pts.length-1,k+24);m>k;m--){if(lineOK(cx,cz,pts[m][0],pts[m][1])){far=m;break}}out.push(pts[far]);cx=pts[far][0];cz=pts[far][1];k=far+1}
 return out}
function moveTo(g,tx,tz,sp,dt,chase){
 if(Math.hypot(tx-g.x,tz-g.z)<.35){g.path=null;return true}
 g.repath-=dt;
 if(!g.path||!g.pathTo||Math.hypot(g.pathTo[0]-tx,g.pathTo[1]-tz)>1.2||(chase&&g.repath<=0)){g.path=findPath(g.x,g.z,tx,tz)||[];g.pathTo=[tx,tz];g.repath=.5}
 if(!g.path.length)return true;
 const[nx,nz]=g.path[0],dx=nx-g.x,dz=nz-g.z,dd=Math.hypot(dx,dz);
 if(dd<.12){g.path.shift();return!g.path.length}
 const st=Math.min(dd,sp*dt);g.x+=dx/dd*st;g.z+=dz/dd*st;g.face=turnTo(g.face,Math.atan2(dx,dz),6*dt);return false}

/* ---------- geometry helpers ---------- */
function collide(x,z,layer,r){const m=layer?2:1;for(let pass=0;pass<2;pass++)for(const o of obs){if(!(o.mask&m))continue;const cx=clamp(x,o.x0,o.x1),cz=clamp(z,o.z0,o.z1),dx=x-cx,dz=z-cz,d2=dx*dx+dz*dz;if(d2>=r*r)continue;
 if(d2>1e-8){const d=Math.sqrt(d2);x=cx+dx/d*r;z=cz+dz/d*r}else{const a=x-o.x0,b=o.x1-x,c=z-o.z0,e=o.z1-z,mn=Math.min(a,b,c,e);if(mn===a)x=o.x0-r;else if(mn===b)x=o.x1+r;else if(mn===c)z=o.z0-r;else z=o.z1+r}}
 return[clamp(x,-HX+r,HX-r),clamp(z,r,L-r)]}
function hitObs(x,z,layer,r){const m=layer?2:1;for(const o of obs){if(!(o.mask&m))continue;if(x>o.x0-r&&x<o.x1+r&&z>o.z0-r&&z<o.z1+r)return o}return null}
function segHits(ax,az,bx,bz,o){let t0=0,t1=1;const dx=bx-ax,dz=bz-az,p=[-dx,dx,-dz,dz],q=[ax-o.x0,o.x1-ax,az-o.z0,o.z1-az];
 for(let i=0;i<4;i++){if(p[i]===0){if(q[i]<0)return false}else{const r=q[i]/p[i];if(p[i]<0){if(r>t1)return false;if(r>t0)t0=r}else{if(r<t0)return false;if(r<t1)t1=r}}}return true}
function los(ax,az,bx,bz,up){for(const o of obs){if(up?!o.tall:!((o.mask&1)&&o.sight))continue;if(segHits(ax,az,bx,bz,o))return false}return true}

/* ---------- senses, noise and alarms ---------- */
function sense(g,tx,tz,tl,isPlayer){const dx=tx-g.x,dz=tz-g.z,d=Math.hypot(dx,dz),lit=isLit(tx,tz,tl)?1.5:1,run=isPlayer&&P.running?1.35:1;
 if(tl===0){if(d<2.2)return 80;if(g.lookUp>0&&g.state!=='alert')return 0;if(d>RANGE)return 0;if(Math.abs(wrap(Math.atan2(dx,dz)-g.face))>FOV/2)return 0;if(!los(g.x,g.z,tx,tz,false))return 0;return 20*(1+(RANGE-d)/RANGE*1.6)*lit*run}
 if(g.lookUp<=0||d>UPR||!los(g.x,g.z,tx,tz,true))return 0;return 26*(1+(UPR-d)/UPR*1.2)*lit*run}
const ringGeo=new T3.RingGeometry(.9,1,48);
function ring(x,z,layer,r,col){const mat=bas({color:col||0xffffff,transparent:true,opacity:.75,side:T3.DoubleSide,depthWrite:false}),m=mesh(ringGeo,mat,x,layer?H-.06:.06,z);m.rotation.x=-PI/2;rings.push({m,mat,t:0,r})}
function noise(x,z,layer,r,str,col){ring(x,z,layer,r,col);for(const g of guards){if(!g.alive||g.state==='alert')continue;const d=Math.hypot(x-g.x,z-g.z);if(d>r)continue;g.s=Math.max(g.s,Math.min(90,g.s+str*(1-.5*d/r)));g.last={x,z,layer};if(layer===1)g.lookUp=Math.max(g.lookUp,2.5)}}
function setState(g,s){if(g.state===s)return;const p=g.state;g.state=s;g.path=null;g.look=0;g.pause=0;
 if(s==='alert'){g.lost=0;raiseAlarm(g)}else if(s==='search'&&p!=='alert')tone(520,.14,'triangle',.06,760);else if(s==='sus')tone(330,.1,'sine',.04)}
function raiseAlarm(g){if(mode==='tutorial'){tutFailPending='spotted';return}alerts++;alarmT=12;if(!voidActive)voidDebt+=3;
 toast(voidActive?'Spotted! Run and break line of sight.':'Spotted! The alarm feeds the void. Break line of sight to lose them.',3,true);
 tone(880,.15,'square',.07);tone(660,.2,'square',.07,0,.15);
 for(const o of guards)if(o!==g&&o.alive&&o.state!=='alert'&&Math.hypot(o.x-g.x,o.z-g.z)<16){o.s=Math.max(o.s,55);o.last={x:P.x,z:P.z,layer:P.layer};setState(o,'search')}}

/* ---------- HUD helpers ---------- */
function toast(m,d,urgent){if(urgent){tq.length=0;tq.push([m,d||3]);toastT=0;nextToast();return}tq.push([m,d||3.5]);if(toastT<=0)nextToast()}
function nextToast(){const n=tq.shift(),el=$('toast');if(!n){el.classList.remove('on');toastT=0;return}el.textContent=n[0];el.classList.add('on');toastT=n[1]}
function drawEye(g){const k=Math.round(g.s/4)+g.state+(g.lookUp>0?'u':'')+(g.brace>0?'b':'');if(k===g.eyeKey)return;g.eyeKey=k;
 const x=g.ec.getContext('2d'),lv=clamp(g.s/100,0,1),col=g.state==='alert'?'#ff4057':g.state==='search'?'#ff8a2a':lv>.14?'#ffc857':'#dff3ff';
 const eye=()=>{x.beginPath();x.moveTo(8,56);x.quadraticCurveTo(48,18,88,56);x.quadraticCurveTo(48,94,8,56);x.closePath()};
 x.setTransform(1,0,0,1,0,0);x.clearRect(0,0,128,128);x.setTransform(4/3,0,0,4/3,0,0);x.save();eye();x.fillStyle='rgba(4,8,18,.85)';x.fill();x.clip();x.fillStyle=col;x.fillRect(0,76-lv*40,96,96);x.restore();
 eye();x.lineWidth=5;x.strokeStyle=col;x.stroke();
 const sym=g.state==='alert'?'!':g.state==='search'?'?':'';
 if(sym){x.font='700 36px Rajdhani,sans-serif';x.textAlign='center';x.textBaseline='middle';x.lineWidth=6;x.strokeStyle='#04060d';x.strokeText(sym,48,58);x.fillStyle='#fff';x.fillText(sym,48,58)}
 else{x.fillStyle='#04060d';x.beginPath();x.arc(48,56,8,0,7);x.fill()}
 if(g.lookUp>0){x.fillStyle='#ffc857';x.beginPath();x.moveTo(48,2);x.lineTo(34,20);x.lineTo(62,20);x.closePath();x.fill()}
 g.et.needsUpdate=true}
function syncGuard(g,dt){const sp=dt>0?Math.hypot(g.x-g.px,g.z-g.pz)/dt/3.2:0;g.px=g.x;g.pz=g.z;animHuman(g.h,g.brace>0?0:sp,dt);
 g.root.position.set(g.x,0,g.z);g.root.rotation.y=g.face;g.h.inner.scale.y=g.brace>0?.88:1;const up=g.lookUp>0;g.cone.visible=up;g.fan.visible=!up&&g.brace<=0;
 g.fan.material.color.setHex(g.state==='alert'?0xff4057:g.state==='search'?0xff8a2a:g.state==='sus'?0xffc857:0xffffff);g.fan.material.opacity=g.state==='patrol'?.11:.2;drawEye(g)}
function syncPlayer(dt){pm.root.position.set(P.x,P.y,P.z);pm.flip.rotation.z=P.roll;pm.inner.rotation.y=P.roll>PI/2?-P.face:P.face;animHuman(pm,P.moving?P.spd:0,dt||0);{const sg=Math.sign(Math.sin(pm.walk));if(P.moving&&!P.falling&&sg&&sg!==stepSignP)sfxStep(P.running,false);stepSignP=sg}
 bubble.visible=P.anchor>0;bubble.rotation.y=T*1.6;const sl=P.falling?P.toLayer:P.layer;blob.position.set(P.x,sl?H-.03:.03,P.z);
 if(!P.hasShard)shard.position.set(0,1.6+Math.sin(T*2)*.12,55);shard.rotation.y=T*1.8;shardHalo.lookAt(camera.position)}
function syncVoid(){const dB=L-voidBack,s=voidSide,on=voidActive;
 vBack.visible=vBackF.visible=on&&dB>.02;vBack.scale.set(W,H+2.4,Math.max(dB,.01));vBack.position.set(0,H/2,voidBack+dB/2+.05);vBackF.position.set(0,H/2,voidBack);
 vL.visible=vR.visible=vLF.visible=vRF.visible=on&&s>.02;vL.scale.set(Math.max(s,.01),H+2.4,L);vR.scale.copy(vL.scale);vL.position.set(-HX+s/2-.05,H/2,L/2);vR.position.set(HX-s/2+.05,H/2,L/2);vLF.position.set(-HX+s,H/2,L/2);vRF.position.set(HX-s,H/2,L/2);
 vBackF.updateMatrixWorld();vLF.updateMatrixWorld();vRF.updateMatrixWorld();vLight.intensity=on?1.8:0;vLight.position.set(clamp(P.x,-6,6),5,voidBack-1.5);
 for(const v of vShards){v.m.visible=on;if(on){v.m.position.set(clamp(v.x,-HX+s+.4,HX-s-.4),v.y+Math.sin(T*v.sp+v.ph)*.4,voidBack-v.off);v.m.rotation.y=T*v.sp}}}

/* minimap */
const mapCv=$('map'),mx=mapCv.getContext('2d');
function sizeMap(){const r=mapCv.getBoundingClientRect(),d=Math.min(window.devicePixelRatio||1,2);mapCv.width=Math.max(4,Math.round(r.width*d));mapCv.height=Math.max(4,Math.round(r.height*d))}
function drawMap(){const w=mapCv.width,h=mapCv.height,sc=w/26,X=x=>(x+13)*sc,Y=z=>h/2-(z-P.z)*sc;mx.clearRect(0,0,w,h);
 mx.fillStyle='rgba(30,70,120,.45)';mx.fillRect(X(-12),Y(L),24*sc,L*sc);mx.fillStyle='rgba(120,70,220,.35)';mx.fillRect(X(-12),Y(L),24*sc,12*sc);
 if(voidActive){mx.fillStyle='rgba(140,80,240,.8)';mx.fillRect(X(-12),Y(L),24*sc,(L-voidBack)*sc);mx.fillRect(X(-12),Y(L),voidSide*sc,L*sc);mx.fillRect(X(12-voidSide),Y(L),voidSide*sc,L*sc)}
 const m=P.layer?2:1;mx.fillStyle='rgba(170,200,235,.7)';for(const o of obs){if(!(o.mask&m)||o.kind==='laser')continue;mx.fillRect(X(o.x0),Y(o.z1),(o.x1-o.x0)*sc,(o.z1-o.z0)*sc)}
 mx.strokeStyle='#ff8a2a';mx.lineWidth=Math.max(2,sc*.3);mx.beginPath();for(const v of wires){mx.moveTo(X(v.x0),Y(v.z));mx.lineTo(X(v.x1),Y(v.z))}mx.moveTo(X(-9),Y(VZ));mx.lineTo(X(-7),Y(VZ));mx.stroke();
 mx.fillStyle=P.hasShard?'#58f29a':'rgba(88,242,154,.45)';mx.beginPath();mx.arc(X(0),Y(3),2.2*sc,0,7);mx.fill();
 if(!P.hasShard){const cx=X(0),cy=Y(55),r=Math.max(4,sc*.9);mx.fillStyle='#d9c2ff';mx.beginPath();mx.moveTo(cx,cy-r);mx.lineTo(cx+r*.7,cy);mx.lineTo(cx,cy+r);mx.lineTo(cx-r*.7,cy);mx.fill()}
 for(const g of guards){if(!g.alive)continue;const gx=X(g.x),gy=Y(g.z),a=Math.atan2(-Math.cos(g.face),Math.sin(g.face));
  if(g.lookUp<=0&&g.brace<=0){mx.fillStyle=g.state==='alert'?'rgba(255,64,87,.35)':g.state==='patrol'?'rgba(255,255,255,.14)':'rgba(255,200,87,.3)';mx.beginPath();mx.moveTo(gx,gy);mx.arc(gx,gy,RANGE*sc*.55,a-FOV/2,a+FOV/2);mx.closePath();mx.fill()}
  mx.fillStyle='#ff4057';mx.beginPath();mx.arc(gx,gy,Math.max(3,sc*.55),0,7);mx.fill()}
 if(ghost){mx.fillStyle='#ffa24c';mx.beginPath();mx.arc(X(ghost.stim.x),Y(ghost.stim.z),Math.max(2.5,sc*.45),0,7);mx.fill()}
 if(marker.visible){mx.strokeStyle='#58f29a';mx.lineWidth=Math.max(2,sc*.3);mx.beginPath();mx.arc(X(marker.position.x),Y(marker.position.z),Math.max(5,sc*1.2),0,7);mx.stroke()}
 const px=X(P.x),py=Y(P.z),a=Math.atan2(-Math.cos(P.face),Math.sin(P.face)),r=Math.max(6,sc*1.1);
 mx.fillStyle='#58f29a';mx.beginPath();mx.moveTo(px+Math.cos(a)*r,py+Math.sin(a)*r);mx.lineTo(px+Math.cos(a+2.5)*r*.7,py+Math.sin(a+2.5)*r*.7);mx.lineTo(px+Math.cos(a-2.5)*r*.7,py+Math.sin(a-2.5)*r*.7);mx.closePath();mx.fill()}

/* tactical callouts */
const warnSvg='<svg viewBox="0 0 24 24"><path d="M12 3 2 21h20z"/><path d="M12 10v5M12 18v.5"/></svg>';
const callouts=[{x:-8,y:2.7,z:VZ,t:'Laser grid · phase through',c:'',layer:0,r:18,show:()=>!P.hasShard,w:1},{x:8.1,y:7.4,z:VZ,t:'Vent access',c:'cy',layer:1,r:20,show:()=>!P.hasShard},
 {x:-9.5,y:1.6,z:30.5,t:'Tripwire',c:'',layer:0,r:15,w:1},{x:9.5,y:1.6,z:36.5,t:'Tripwire',c:'',layer:0,r:15,w:1},
 {x:0,y:3.3,z:55,t:'Reality shard',c:'vi',layer:-1,r:26,show:()=>!P.hasShard},{x:0,y:2.8,z:3,t:'Extraction point',c:'gr',layer:-1,r:70,show:()=>P.hasShard},{x:0,y:0,z:0,t:'Go here',c:'gr',layer:-1,r:80,mk:1,show:()=>mode==='tutorial'&&marker.visible}];
for(const c of callouts){c.el=document.createElement('div');c.el.className='co up '+c.c;c.el.innerHTML='<span>'+(c.w?warnSvg:'')+'</span>';c.el.firstChild.appendChild(document.createTextNode(c.t));c.el.style.display='none';$('callouts').appendChild(c.el)}
const pv=new T3.Vector3();
function updateCallouts(){const vis=[];for(const c of callouts)if(c.mk){c.x=marker.position.x;c.z=marker.position.z;c.y=marker.position.y>1?H-3.2:3.2}for(const c of callouts){const ok=state==='play'&&(!c.show||c.show())&&(c.layer<0||c.layer===P.layer)&&!P.falling;const d=Math.hypot(c.x-P.x,c.z-P.z);
  if(ok&&d<c.r){pv.set(c.x,c.y,c.z).project(camera);if(pv.z<1&&Math.abs(pv.x)<1.05&&Math.abs(pv.y)<1.05){vis.push([d,c,pv.x,pv.y]);continue}}c.el.style.display='none'}
 vis.sort((a,b)=>a[0]-b[0]);vis.forEach(([d,c,x,y],i)=>{if(i>2){c.el.style.display='none';return}c.el.style.display='flex';c.el.style.transform=`translate(${((x*.5+.5)*innerWidth).toFixed(1)}px,${((-y*.5+.5)*innerHeight).toFixed(1)}px) translate(-50%,-100%)`})}
function updateHud(){
 $('flipT').textContent=flipFrozen?'Hold':Math.max(0,Math.ceil(flipT));$('flip').classList.toggle('warn',flipT<=3);$('flipBar').style.transform=`scaleX(${clamp(flipT/flipInterval,0,1).toFixed(3)})`;
 const tx=0,tz=P.hasShard?3:55;$('objName').textContent=P.hasShard?'Extraction: the docks':'The reality shard';$('objDist').textContent=Math.round(Math.hypot(P.x-tx,P.z-tz))+' m';
 let mxs=0,al=false;for(const g of guards)if(g.alive){mxs=Math.max(mxs,g.s);if(g.state==='alert')al=true}
 const dv=$('detVal');dv.className=al?'al':mxs<25?'lo':mxs<60?'md':'hi';dv.textContent=(al?'Critical':mxs<25?'Low':mxs<60?'Medium':'High')+` [${Math.round(mxs)}%]`;
 const av=$('alertVal');av.className=alarmT>0?'al':'lo';av.textContent=alarmT>0?'On':'Off';
 $('deckVal').textContent='Deck: '+(P.layer?'ceiling':'floor')+(P.running?' · noise: loud':'');
 const ev=$('extraVal');let ex='',ec='';if(P.anchor>0){ex=`Anchored ${Math.ceil(P.anchor)} s`;ec='vi'}else if(voidActive){ex=`Void ${Math.max(0,voidBack-P.z).toFixed(0)} m behind`;ec='vi'}else if(voidDebt>0){ex=`Void hunger +${voidDebt}`;ec='vi'}ev.textContent=ex;ev.className=ec;ev.style.display=ex?'':'none';
 [['ab1','phase','st1'],['ab2','echo','st2'],['ab3','bubble','st3']].forEach(([id,k,st])=>{const r=P.cds[k]/CD[k];$(id).style.setProperty('--cd',r.toFixed(3));$(id).classList.toggle('ready',r<=0);$(st).textContent=r<=0?'Ready':'Charging'});
 $('vign').classList.toggle('alarm',alarmT>0&&state==='play');$('flash').style.opacity=flashT>0?(flashT/.35*.45).toFixed(2):'0'}

/* ---------- reset ---------- */
function reset(){
 stopNill();alertLvl=0;flipFrozen=false;tut=null;tutFailPending=null;marker.visible=false;document.body.classList.remove('tutmode');$('tut').classList.add('hide');$('mo').textContent='Main objective';document.querySelectorAll('.hl').forEach(e=>e.classList.remove('hl'));
 T=0;flips=0;alerts=0;used=0;gravUp=false;flipInterval=40;flipT=40;lastBeep=-1;
 voidActive=false;voidBack=L;voidSide=0;voidDebt=0;voidSpeed=1;alarmT=0;sirenT=0;shakeT=0;flashT=0;
 Object.assign(P,{x:0,z:6.5,y:0,layer:0,falling:false,fallT:0,fromY:0,toY:0,toLayer:0,roll:0,face:0,running:false,moving:false,spd:0,anchor:0,hasShard:false,noiseT:0,dx:0,dz:1});
 P.cds={phase:0,echo:0,bubble:0};yaw=0;pitch=.36;rec.length=0;stims.length=0;
 for(const g of guards){const w=g.wps[0];Object.assign(g,{x:w[0],z:w[1],px:w[0],pz:w[1],face:0,wi:0,state:'patrol',s:0,last:null,path:null,pathTo:null,repath:0,pause:0,baseFace:0,look:0,lookUp:0,lookTimer:rnd(5,11),brace:0,lost:0,alive:true,saw:false,eyeKey:'',hold:false,blind:false});g.root.visible=true;syncGuard(g,0)}
 for(const c of crates){c.layer=0;c.y=.4;c.falling=false;c.m.position.set(c.x,c.y,c.z);c.m.rotation.set(0,rnd(0,3),0)}
 scene.add(shard);shard.position.set(0,1.6,55);shard.scale.set(1,1.4,1);shard.material.emissiveIntensity=1.2;shardHalo.material.opacity=.7;coreBeam.color.setHex(0xd76bff);coreRingM.color.setHex(0xb48cff);coreLight.color.setHex(0xc070ff);
 ghost=null;gm.root.visible=false;
 for(const o of rings){scene.remove(o.m);o.mat.dispose()}rings.length=0;for(const f of fades){scene.remove(f.obj);f.mat.dispose()}fades.length=0;
 tipDone=[];tq.length=0;toastT=0;$('toast').classList.remove('on');
 padMat.color.setHex(0x0f3a36);colMat.opacity=.04;input.jx=input.jy=0;
 syncPlayer(0);syncVoid();updateHud()}

/* ---------- crew abilities ---------- */
function usePhase(){if(state!=='play'||P.cds.phase>0||P.falling)return;
 let dx=P.dx,dz=P.dz;if(!P.moving){dx=Math.sin(P.face);dz=Math.cos(P.face)}
 let bx=P.x,bz=P.z,ok=false;
 for(let t=.25;t<=6.01;t+=.25){const x=P.x+dx*t,z=P.z+dz*t;
  if(Math.abs(x)>HX-.4||z<.4||z>L-.4)break;if(voidActive&&(z>voidBack-.8||Math.abs(x)>HX-voidSide-.8))break;
  const o=hitObs(x,z,P.layer,.38);if(o&&!o.phase)break;if(!o){bx=x;bz=z;ok=true;if(t>=4.5)break}}
 if(!ok||Math.hypot(bx-P.x,bz-P.z)<.6){toast('No room to phase that way',1.6,true);return}
 const mat=bas({color:0x5ff5ff,opacity:.5,side:T3.DoubleSide,...ADD}),m=makeHuman({suit:mat,armor:mat,trim:mat,glow:mat,cloth:mat,cape:true,hood:true});
 m.root.position.set(P.x,P.y,P.z);m.flip.rotation.z=P.roll;m.inner.rotation.y=P.roll>PI/2?-P.face:P.face;fades.push({obj:m.root,mat,t:0,dur:2.5,o:.5});
 stims.push({x:P.x,z:P.z,layer:P.layer,ttl:2.5,cap:60,rate:1.2});noise(P.x,P.z,P.layer,4,10,0x5ff5ff);
 P.x=bx;P.z=bz;P.cds.phase=CD.phase;used++;sfxPhase()}
function useEcho(){if(state!=='play'||P.cds.echo>0)return;const sm=rec.filter(r=>r.t>=T-3);if(sm.length<2)return;
 ghost={sm,k:0,start:T,t0:sm[0].t,dur:sm[sm.length-1].t-sm[0].t,nT:0};ghost.stim={x:sm[0].x,z:sm[0].z,layer:sm[0].layer,ttl:ghost.dur+1.5,cap:75,rate:1.1};stims.push(ghost.stim);
 gm.root.visible=true;M.ghB.opacity=.45;M.ghA.opacity=.6;P.cds.echo=CD.echo;used++;sfxEcho()}
function useBubble(){if(state!=='play'||P.cds.bubble>0||P.falling)return;P.anchor=6;P.cds.bubble=CD.bubble;used++;
 if(voidActive){voidBack=Math.max(voidBack-2.5,P.z+2.5);voidSide=Math.min(voidSide+.6,7);toast('Nill holds you. The void lurches closer.',2.2,true)}
 else{voidDebt+=2;toast('Nill holds you in place. The void grows hungrier.',2.4,true)}
 sfxNill(6)}

/* ---------- training simulation (tutorial) ---------- */
let mode='heist',flipFrozen=false,tut=null,tutFailPending=null,lastYaw=0,tutDone=false;try{tutDone=localStorage.getItem('vh-tut')==='1'}catch(e){}
const marker=new T3.Group();scene.add(marker);marker.visible=false;
{const r=mesh(new T3.TorusGeometry(.9,.06,8,48),bas({color:0x58f29a}),0,.06,0,marker);r.rotation.x=PI/2;
 const d=mesh(new T3.CircleGeometry(.9,48),bas({color:0x58f29a,opacity:.2,side:T3.DoubleSide,...ADD}),0,.04,0,marker);d.rotation.x=-PI/2;
 cyl(.9,.9,3.2,48,bas({color:0x58f29a,opacity:.14,side:T3.DoubleSide,...ADD}),0,1.6,0,true,marker);
 const dm=mesh(new T3.OctahedronGeometry(.22),bas({color:0x9fffc8}),0,2.6,0,marker);dm.scale.set(1,1.6,1);marker.userData.dm=dm}
const TUT=[
 {id:'hud',title:'Your screen',text:"Top left shows your goal and how close guards are to spotting you. The map sits in the corner, and your crew's abilities are the portrait tiles.",next:1,hl:['.tl','.map','#crew']},
 {id:'move',title:'Move',text:'Walk to the glowing green marker.',touch:'Drag on the left half of the screen.',key:'Use WASD or the arrow keys.',m:[0,12,0]},
 {id:'look',title:'Look around',text:'Turn the camera to look around the vault.',touch:'Drag on the right half of the screen.',key:'Drag with the mouse, or press Q and E.',check:()=>tut.d.yaw>2.2},
 {id:'run',title:'Running is loud',text:'Run to the next marker. The rings around you are noise, and guards can hear it.',touch:'Push the stick all the way to the edge.',key:'Hold Shift while you move.',m:[8.5,16,0],check:()=>tut.d.run>.6},
 {id:'guard',title:'Guards and the eye',text:'A guard sees only inside their cone. The eye above them fills as they notice something: yellow is curious, orange is searching, red is an alarm.',next:1,go(){guardOn(1,[8.5,25],PI,{hold:1,blind:1})}},
 {id:'echo',title:'Echo · Tamsin',text:'Stay in front of the guard, move around for a moment, then use Echo. Your ghost replays your last 3 seconds and the guard goes after it. In this drill the guard ignores you.',touch:'Tap the Echo tile.',key:'Press 2.',hl:['#ab2'],go(){P.cds.echo=0},check:()=>ghost&&guards[1].alive&&guards[1].state!=='patrol'},
 {id:'sneak',title:'Sneak past',text:'This guard can see you. Reach the marker without filling their eye: stay behind them and out of the light.',m:[-9.5,28.5,0],go(){guardOff(1);guardOn(0)}},
 {id:'phase',title:'Phase · Sable',text:'Orange tripwires call guards over. Face the wire and use Phase to blink straight through it.',touch:'Tap the Phase tile.',key:'Press 1.',hl:['#ab1'],m:[-9.5,33.5,0],go(){guardOff(0);P.cds.phase=0;tut.d.w=wires[0].lastT},tick(){if(wires[0].lastT!==tut.d.w){tut.d.w=wires[0].lastT;tutFailPending='wire'}}},
 {id:'flip',title:'Gravity flip',text:'Every 40 seconds gravity flips and you fall to the ceiling deck. Guards wear mag-boots, so they stay on the floor. Watch the timer at the top.',hl:['#flip'],go(){flipFrozen=false;flipT=7},check:()=>P.layer===1&&!P.falling},
 {id:'ceiling',title:'The ceiling deck',text:"Guards rarely see you up here, but a yellow arrow over their eye means they're looking up. Walk to the marker.",m:[3,44,1],go(){flipFrozen=true;guardOn(1)}},
 {id:'bubble',title:'Bubble · Nill',text:'Gravity flips back soon. Use Bubble just before the timer hits zero to stay up here for 6 more seconds.',touch:'Tap the Bubble tile.',key:'Press 3.',hl:['#ab3','#flip'],go(){guardOff(1);guardOff(2);flipFrozen=false;flipT=9;P.cds.bubble=0},check:()=>tut.d.ok},
 {id:'vault',title:'Into the vault',text:'Three ways in: the door, the laser grid you can Phase through, or the vent up on the ceiling. Take the shard from the glowing core.',go(){flipFrozen=true},check:()=>P.hasShard},
 {id:'escape',title:'Escape!',text:'Taking the shard wakes the void. Run back to the green extraction point at the docks before it reaches you. In a real heist, gravity keeps flipping while you run.',check:()=>false}];
function guardOn(i,pos,face,o){const g=guards[i],w=pos||g.wps[0];o=o||{};face=face||0;Object.assign(g,{x:w[0],z:w[1],px:w[0],pz:w[1],face,wi:0,state:'patrol',s:0,last:null,path:null,pathTo:null,repath:0,pause:0,baseFace:face,look:0,lookUp:0,lookTimer:rnd(3,6),brace:0,lost:0,alive:true,saw:false,eyeKey:'',hold:!!o.hold,blind:!!o.blind,post:[w[0],w[1]],holdFace:face});g.root.visible=true;syncGuard(g,0)}
function guardOff(i){const g=guards[i];g.alive=false;g.root.visible=false;g.state='patrol';g.s=0}
function tutStart(){mode='tutorial';flipFrozen=true;guards.forEach((g,i)=>guardOff(i));tut={i:-1,d:{},cp:null,gOn:[]};lastYaw=yaw;document.body.classList.add('tutmode');$('tut').classList.remove('hide');$('mo').textContent='Training simulation';tutNext(true)}
function tutCheckpoint(){tut.cp={x:P.x,z:P.z,layer:P.layer,gravUp,face:P.face,yaw};tut.gOn=guards.map(g=>g.alive?{x:g.x,z:g.z,face:g.face,hold:g.hold,blind:g.blind}:null)}
function tutNext(first){if(!first){tone(880,.12,'sine',.08);tone(1320,.2,'sine',.07,0,.1)}
 tut.i++;const s=TUT[tut.i];if(!s)return;tut.d={};tut.t=0;
 document.querySelectorAll('.hl').forEach(e=>e.classList.remove('hl'));(s.hl||[]).forEach(q=>document.querySelectorAll(q).forEach(e=>e.classList.add('hl')));
 if(s.go)s.go();tutCheckpoint();
 $('tutStep').textContent=`Step ${tut.i+1} of ${TUT.length}`;$('tutTitle').textContent=s.title;$('tutText').textContent=s.text;
 const how=fine?s.key:s.touch;$('tutHow').textContent=how||'';$('tutHow').style.display=how?'':'none';$('tutNext').classList.toggle('hide',!s.next);
 marker.visible=!!s.m;if(s.m){marker.position.set(s.m[0],s.m[2]?H:0,s.m[1]);marker.rotation.z=s.m[2]?PI:0}}
function tutUpdate(dt){const s=tut&&TUT[tut.i];if(!s)return;tut.t+=dt;
 tut.d.yaw=(tut.d.yaw||0)+Math.abs(wrap(yaw-lastYaw));lastYaw=yaw;if(P.running)tut.d.run=(tut.d.run||0)+dt;
 if(s.tick)s.tick();
 const near=!s.m||(Math.hypot(P.x-s.m[0],P.z-s.m[1])<1.6&&P.layer===s.m[2]&&!P.falling);
 if(s.next?tut.d.next:(near&&(!s.check||s.check())))tutNext();
 marker.userData.dm.rotation.y+=dt*2;marker.userData.dm.position.y=2.6+Math.sin(T*3)*.15}
function tutFail(){const why=tutFailPending,cp=tut.cp;tutFailPending=null;
 toast(why==='wire'?'That set off the tripwire. Go back and Phase through it.':why==='void'?'The void caught you. Try again and keep moving toward the docks.':'A guard spotted you, so this step restarts. Stay out of the view cones.',3.4,true);tone(220,.3,'triangle',.08,150);
 Object.assign(P,{x:cp.x,z:cp.z,layer:cp.layer,y:cp.layer?H:0,roll:cp.layer?PI:0,face:cp.face,falling:false,anchor:0,running:false,moving:false});gravUp=cp.gravUp;yaw=cp.yaw;lastYaw=yaw;
 alarmT=0;stims.length=0;ghost=null;gm.root.visible=false;stopNill();rec.length=0;
 tut.gOn.forEach((o,i)=>{if(o)guardOn(i,[o.x,o.z],o.face,o);else guardOff(i)});
 if(voidActive){voidBack=L;voidSide=0}const s=TUT[tut.i];if(s&&s.id==='phase'){tut.d.w=wires[0].lastT;P.cds.phase=0}if(s&&s.id==='bubble'){flipT=9;P.cds.bubble=0}}
function tutOnFlip(){const s=tut&&TUT[tut.i];if(!s||s.id!=='bubble')return;
 if(!gravUp){if(P.anchor>0)tut.d.ok=1;else{toast('You fell. Gravity will flip you back up, then try again: use Bubble just before the timer reaches zero.',4.2,true);flipT=4;P.cds.bubble=0}}else flipT=9}
function menuButtons(){if(state==='paused'){$('startBtn').textContent='Resume';$('tutBtn').textContent=mode==='tutorial'?'Skip to the real heist':'Play the tutorial';$('restartBtn').textContent=mode==='tutorial'?'Restart training':'Restart from the docks';$('restartBtn').classList.remove('hide')}
 else{$('startTitle').textContent='The Inverted Treasury';$('startBtn').textContent=tutDone?'Start the heist':'Play the tutorial';$('tutBtn').textContent=tutDone?'Replay the tutorial':'Skip to the heist';$('restartBtn').classList.add('hide')}}

/* ---------- simulation ---------- */
const tips=[[()=>T>.8,'Sneak to the vault at the far end and steal the shard.'],[()=>T>6,'Guards wear mag-boots: they stay on the floor and rarely look up.'],
 [()=>flips===0&&flipT<=3.4,'Gravity is about to flip. Hold on!'],[()=>flips>0&&P.layer===1&&!P.falling,"You're on the ceiling deck. A yellow arrow over a guard's eye means they're looking up."],
 [()=>P.z>41&&!P.hasShard,'Three ways in: the guarded door, the laser grid on the left (Phase through it) or the vent up on the right.']];
function doFlip(){gravUp=!gravUp;flips++;flipT=flipInterval;lastBeep=-1;shakeT=.6;flashT=.35;tone(180,.7,'sawtooth',.06,55);
 for(const g of guards)if(g.alive)g.brace=1.2;if(P.anchor>0&&mode!=='tutorial')toast('Bubble active: you stay put for now.',2,true);if(mode==='tutorial')tutOnFlip()}
function takeShard(){P.hasShard=true;voidActive=true;flipInterval=20;flipT=Math.min(flipT,20);voidSpeed=1+voidDebt*.05;voidBack=Math.max(L-voidDebt,P.z+4.5);voidSide=Math.min(4,voidDebt*.3);
 pm.flip.add(shard);shard.position.set(0,2.3,0);shard.scale.set(.5,.7,.5);shard.material.emissiveIntensity=.45;shardHalo.material.opacity=.18;padMat.color.setHex(0x58f29a);colMat.opacity=.16;coreBeam.color.setHex(0xff3049);coreRingM.color.setHex(0xff4057);coreLight.color.setHex(0xff3049);
 toast('Shard stolen! The void is awake and gravity now flips every 20 s. Run!',4,true);
 [523,659,784,1046].forEach((f,i)=>tone(f,.25,'triangle',.1,0,i*.09));
 if(mode==='tutorial'){voidDebt=0;voidSpeed=.6;voidBack=L;voidSide=0;flipFrozen=true;toast('Shard taken! Now run for the docks.',3,true)}}
function endGame(win,reason){if(state!=='play')return;if(mode==='tutorial'&&!win){tutFailPending=reason||'spotted';return}state='end';stopNill();
 const mm=Math.floor(T/60),ss=String(Math.floor(T%60)).padStart(2,'0');
 $('endKick').textContent=win?'Heist complete':'Heist failed';
 $('endTitle').textContent=win?'You got away with the shard':reason==='void'?'The void swallowed you':'A guard caught you';
 $('endText').textContent=win?(alerts?'Messy, but the shard is yours. Now try a run without a single alarm.':'Clean run: not one alarm. The crew is impressed.'):reason==='void'?'The void speeds up during alarms and every time Nill holds you. Keep moving toward the docks.':'Alerted guards are faster than you walk. Run, break line of sight, or wait out a chase on the ceiling deck.';
 $('stats').innerHTML=[['Time',mm+':'+ss],['Alarms',alerts],['Flips',flips],['Crew moves',used]].map(([a,b])=>`<div><b>${b}</b>${a}</div>`).join('');
 if(mode==='tutorial'){tutDone=true;try{localStorage.setItem('vh-tut','1')}catch(e){}$('endKick').textContent='Training complete';$('endTitle').textContent="You're ready for the real heist";$('endText').textContent='The real vault has four guards on patrol, gravity keeps flipping every 40 seconds, and getting caught ends the run. Good luck.';$('againBtn').textContent='Start the real heist';$('endAlt').textContent='Replay training';marker.visible=false}
 else{$('againBtn').textContent='Try again';$('endAlt').textContent='Play the tutorial'}
 $('end').classList.remove('hide');$('vign').classList.remove('alarm');for(const c of callouts)c.el.style.display='none';
 if(win)[523,659,784,1046,1318].forEach((f,i)=>tone(f,.3,'triangle',.1,0,i*.1));else tone(300,.8,'sawtooth',.08,60)}
function tripCheck(px,pz){if(P.layer!==0)return;for(const w of wires){if((pz<w.z)!==(P.z<w.z)&&P.x>w.x0&&P.x<w.x1&&T-w.lastT>2){w.lastT=T;noise(P.x,P.z,0,14,60,0xff8a2a);for(const m of w.mats)m.color.setHex(0xffffff);toast('Tripwire! Nearby guards heard that.',2.2,true);tone(1500,.12,'square',.06);tone(1100,.15,'square',.06,0,.13)}}}
function updatePlayer(dt){
 for(const k in P.cds)P.cds[k]=Math.max(0,P.cds[k]-dt);if(P.anchor>0)P.anchor=Math.max(0,P.anchor-dt);
 const gl=gravUp?1:0;if(!P.falling&&P.anchor<=0&&P.layer!==gl){P.falling=true;P.fallT=0;P.fromY=P.y;P.toLayer=gl;P.toY=gl?H:0}
 P.running=false;P.moving=false;
 if(P.falling){P.fallT=Math.min(1,P.fallT+dt/FALL);const t=P.fallT,e=t*t*(3-2*t);P.y=P.fromY+(P.toY-P.fromY)*t*t;P.roll=P.toLayer?PI*e:PI*(1-e);
  if(t>=1){P.falling=false;P.layer=P.toLayer;P.y=P.toY;P.roll=P.layer?PI:0;[P.x,P.z]=collide(P.x,P.z,P.layer,.38);tone(110,.18,'sine',.14);shakeT=Math.max(shakeT,.25)}}
 else{let ix=input.jx,iy=input.jy;
  if(keys.KeyW||keys.ArrowUp)iy+=1;if(keys.KeyS||keys.ArrowDown)iy-=1;if(keys.KeyA||keys.ArrowLeft)ix-=1;if(keys.KeyD||keys.ArrowRight)ix+=1;
  let mag=Math.hypot(ix,iy);if(mag>1){ix/=mag;iy/=mag;mag=1}
  if(mag>.08){const sg=Math.cos(P.roll)>=0?1:-1,fx=Math.sin(yaw),fz=Math.cos(yaw),rx=-Math.cos(yaw)*sg,rz=Math.sin(yaw)*sg,mx2=fx*iy+rx*ix,mz2=fz*iy+rz*ix,ml=Math.hypot(mx2,mz2)||1;
   P.running=!!(keys.ShiftLeft||keys.ShiftRight)||Math.hypot(input.jx,input.jy)>.93;const sp=P.running?5.4:3.3,px=P.x,pz=P.z;
   [P.x,P.z]=collide(P.x+mx2*sp*dt,P.z+mz2*sp*dt,P.layer,.38);tripCheck(px,pz);P.face=turnTo(P.face,Math.atan2(mx2,mz2),14*dt);P.dx=mx2/ml;P.dz=mz2/ml;P.moving=true;P.spd=P.running?1:.45+.35*mag;
   if(P.running){P.noiseT-=dt;if(P.noiseT<=0){noise(P.x,P.z,P.layer,6.5,11,0x3fe0c5);P.noiseT=.4}}}}
 rec.push({t:T,x:P.x,z:P.z,y:P.y,layer:P.layer,roll:P.roll,face:P.face,run:P.running});while(rec.length&&rec[0].t<T-3.3)rec.shift();
 if(!P.hasShard&&P.layer===0&&!P.falling&&Math.hypot(P.x,P.z-55)<1.75)takeShard();
 if(P.hasShard&&!P.falling&&Math.hypot(P.x,P.z-3)<2.2)return endGame(true);
 if(voidActive&&(P.z>voidBack-.35||Math.abs(P.x)>HX-voidSide-.3))endGame(false,'void')}
function updateCrates(dt){const gl=gravUp?1:0;let landed=false;
 for(const c of crates){if(!c.falling&&c.layer!==gl){c.falling=true;c.t=0;c.from=c.y;c.to=gl?H-.4:.4;c.spin=rnd(-3,3)}
  if(c.falling){c.t=Math.min(1,c.t+dt/(FALL*1.05));c.y=c.from+(c.to-c.from)*c.t*c.t;c.m.rotation.y+=c.spin*dt;if(c.t>=1){c.falling=false;c.layer=gl;landed=true;noise(c.x,c.z,gl,8,30,0xffc857)}}
  c.m.position.set(c.x,c.y,c.z)}
 if(landed)tone(90,.3,'sine',.12)}
function updateVoid(dt){if(voidActive){const k=(alarmT>0?1.45:1)*voidSpeed;voidBack-=1.05*k*dt;voidSide=Math.min(7,voidSide+.1*k*dt)}syncVoid()}
function updateGuards(dt){let any=false;
 for(const g of guards){if(!g.alive)continue;
  if(voidActive&&(g.z>voidBack-.3||Math.abs(g.x)>HX-voidSide-.3)){g.alive=false;g.root.visible=false;ring(g.x,g.z,0,3,0xa46bff);tone(90,.5,'sine',.1,40);continue}
  if(g.brace>0){g.brace-=dt;syncGuard(g,dt);continue}
  if(g.state!=='alert'){g.lookTimer-=dt;if(g.lookTimer<=0&&g.lookUp<=0){g.lookUp=2.2;g.lookTimer=rnd(7,13)}}
  if(g.lookUp>0)g.lookUp-=dt;
  let gain=0,cap=0,src=null,saw=false;
  if(!P.falling&&!g.blind){const r=sense(g,P.x,P.z,P.layer,true)*(mode==='tutorial'?.75:1);if(r>0){gain=r;cap=100;src={x:P.x,z:P.z,layer:P.layer};saw=true}}
  for(const s of stims){if(g.s>=s.cap)continue;const r=sense(g,s.x,s.z,s.layer,false)*s.rate;if(r>0){gain+=r;cap=Math.max(cap,s.cap);if(!src)src={x:s.x,z:s.z,layer:s.layer}}}
  if(gain>0){g.s=Math.max(g.s,Math.min(cap,g.s+gain*dt));g.last=src}else if(g.state!=='alert')g.s=Math.max(0,g.s-(g.state==='search'?3:9)*dt);
  g.saw=saw;const tf=g.last?Math.atan2(g.last.x-g.x,g.last.z-g.z):g.face;
  if(g.state==='patrol'){
   if(g.s>=18)setState(g,'sus');
   else if(g.pause>0){g.pause-=dt;g.face=g.baseFace+Math.sin(T*1.7+g.i)*.8;if(g.pause<=0){g.wi=(g.wi+1)%g.wps.length;g.path=null}}
   else if(g.hold){if(moveTo(g,g.post[0],g.post[1],1.7,dt))g.face=turnTo(g.face,g.holdFace,3*dt)}
   else{const w=g.wps[g.wi];if(moveTo(g,w[0],w[1],1.7,dt)){g.pause=1.6;g.baseFace=g.face}}}
  else if(g.state==='sus'){g.face=turnTo(g.face,tf,4*dt);if(g.s>=50)setState(g,'search');else if(g.s<8)setState(g,'patrol')}
  else if(g.state==='search'){
   if(g.s>=100)setState(g,'alert');
   else if(g.look>0){g.look-=dt;g.face=g.baseFace+Math.sin(T*2.2)*1.1;if(g.look<=0){g.s=Math.min(g.s,12);setState(g,'patrol')}}
   else if(!g.last||moveTo(g,g.last.x,g.last.z,2.7,dt)){g.look=4;g.baseFace=g.face;if(g.last&&g.last.layer===1)g.lookUp=Math.max(g.lookUp,2.5)}}
  else if(g.state==='alert'){any=true;
   if(saw)g.lost=0;else{g.lost+=dt;if(g.lost>10){g.s=70;setState(g,'search');syncGuard(g,dt);continue}}
   if(P.layer===1&&!P.falling)g.lookUp=.35;
   const lx=g.last?g.last.x:P.x,lz=g.last?g.last.z:P.z;
   if(moveTo(g,saw?P.x:lx,saw?P.z:lz,4,dt,true))g.face=turnTo(g.face,Math.atan2(P.x-g.x,P.z-g.z),5*dt);
   if(P.layer===0&&!P.falling&&Math.hypot(P.x-g.x,P.z-g.z)<1.05){syncGuard(g,dt);endGame(false,'caught');return}}
  syncGuard(g,dt)}
 if(any)alarmT=Math.max(alarmT,2)}
function updateStims(dt){for(let i=stims.length-1;i>=0;i--){stims[i].ttl-=dt;if(stims[i].ttl<=0)stims.splice(i,1)}
 if(!ghost)return;const el=T-ghost.start,tt=ghost.t0+Math.min(el,ghost.dur),sm=ghost.sm;
 while(ghost.k<sm.length-2&&sm[ghost.k+1].t<=tt)ghost.k++;
 const a=sm[ghost.k],b=sm[Math.min(ghost.k+1,sm.length-1)],f=b.t>a.t?clamp((tt-a.t)/(b.t-a.t),0,1):0;
 const x=a.x+(b.x-a.x)*f,y=a.y+(b.y-a.y)*f,z=a.z+(b.z-a.z)*f,roll=a.roll+(b.roll-a.roll)*f,moving=el<ghost.dur&&Math.hypot(b.x-a.x,b.z-a.z)>.001;
 gm.root.position.set(x,y,z);gm.flip.rotation.z=roll;gm.inner.rotation.y=roll>PI/2?-a.face:a.face;animHuman(gm,moving?(a.run?1:.7):0,dt);{const sg=Math.sign(Math.sin(gm.walk));if(moving&&sg&&sg!==stepSignG)sfxStep(a.run,true);stepSignG=sg}
 ghost.stim.x=x;ghost.stim.z=z;ghost.stim.layer=roll>PI/2?1:0;
 if(el<ghost.dur&&a.run){ghost.nT-=dt;if(ghost.nT<=0){noise(x,z,ghost.stim.layer,6.5,11,0xffa24c);ghost.nT=.4}}
 const end=ghost.dur+1.5;if(el>end){const fo=Math.max(0,1-(el-end)/.5);M.ghB.opacity=.45*fo;M.ghA.opacity=.6*fo;if(fo<=0){gm.root.visible=false;ghost=null}}}
function updateFx(dt){for(let i=rings.length-1;i>=0;i--){const o=rings[i];o.t+=dt/.7;const s=.3+(o.r-.3)*(1-(1-Math.min(o.t,1))**2);o.m.scale.set(s,s,1);o.mat.opacity=.75*Math.max(0,1-o.t);if(o.t>=1){scene.remove(o.m);o.mat.dispose();rings.splice(i,1)}}
 for(let i=fades.length-1;i>=0;i--){const f=fades[i];f.t+=dt;f.mat.opacity=f.o*Math.max(0,1-f.t/f.dur);if(f.t>=f.dur){scene.remove(f.obj);f.mat.dispose();fades.splice(i,1)}}
 for(const w of wires)if(T-w.lastT>.35)for(const m of w.mats)m.color.setHex(0xff8a2a)}
function update(dt){T+=dt;
 if(!flipFrozen){flipT-=dt;if(flipT<=3&&flipT>0){const s=Math.ceil(flipT);if(s!==lastBeep){lastBeep=s;tone(880,.12,'sine',.1)}}
 if(flipT<=0)doFlip()}
 updatePlayer(dt);if(state!=='play')return;
 updateCrates(dt);updateVoid(dt);updateGuards(dt);if(state!=='play')return;
 updateStims(dt);updateFx(dt);
 if(mode==='heist')tips.forEach((t,i)=>{if(!tipDone[i]&&t[0]()){tipDone[i]=1;toast(t[1],4.2)}});else{tutUpdate(dt);if(tutFailPending)tutFail()}
 if(toastT>0){toastT-=dt;if(toastT<=0)nextToast()}
 if(alarmT>0){alarmT-=dt;sirenT-=dt;if(sirenT<=0){sirenHi=!sirenHi;tone(sirenHi?700:540,.26,'square',.03);sirenT=.3}}
 shakeT=Math.max(0,shakeT-dt);flashT=Math.max(0,flashT-dt);syncPlayer(dt);updateHud()}

/* ---------- camera ---------- */
const ray=new T3.Raycaster(),vA=new T3.Vector3(),vB=new T3.Vector3();
function updateCamera(dt){const sg=Math.cos(P.roll)>=0?1:-1;
 if(state==='play'){if(keys.KeyQ)yaw+=2.2*dt*sg;if(keys.KeyE)yaw-=2.2*dt*sg}
 const roll=P.roll,fx=Math.sin(yaw),fz=Math.cos(yaw),sr=Math.sin(roll),ux=-Math.cos(yaw)*sr,uy=Math.cos(roll),uz=Math.sin(yaw)*sr;
 const tx=P.x+ux*1.3,ty=P.y+uy*1.3,tz=P.z+uz*1.3,cp=Math.cos(pitch)*6.2,sp=Math.sin(pitch)*6.2;
 let cx=tx-fx*cp+ux*sp,cy=ty+uy*sp,cz=tz-fz*cp+uz*sp;
 vA.set(tx,ty,tz);vB.set(cx-tx,cy-ty,cz-tz);const len=vB.length();vB.normalize();ray.set(vA,vB);ray.far=len;
 const hit=ray.intersectObjects(camCol,false)[0];if(hit){const d=Math.max(.5,hit.distance-.3);cx=tx+vB.x*d;cy=ty+vB.y*d;cz=tz+vB.z*d}
 if(shakeT>0){const a=shakeT*.25;cx+=rnd(-a,a);cy+=rnd(-a,a);cz+=rnd(-a,a)}
 camera.position.set(cx,cy,cz);camera.up.set(ux,uy,uz);camera.lookAt(tx,ty,tz)}

/* ---------- input ---------- */
const stick=$('stick'),knob=$('knob'),cvs=renderer.domElement;let joy=null,look=null;
function releaseStick(){joy=null;input.jx=input.jy=0;stick.style.display='none';stick.classList.remove('run')}
cvs.addEventListener('pointerdown',e=>{resumeAC();
 if(e.pointerType==='mouse'){look={id:e.pointerId,x:e.clientX,y:e.clientY};try{cvs.setPointerCapture(e.pointerId)}catch(_){}return}
 if(e.clientX<innerWidth*.45&&!joy){joy={id:e.pointerId,ox:e.clientX,oy:e.clientY};stick.style.left=e.clientX+'px';stick.style.top=e.clientY+'px';stick.style.display='block';knob.style.transform='';$('moveHint').style.display='none'}
 else if(!look)look={id:e.pointerId,x:e.clientX,y:e.clientY};
 e.preventDefault()});
addEventListener('pointermove',e=>{
 if(joy&&e.pointerId===joy.id){let dx=e.clientX-joy.ox,dy=e.clientY-joy.oy;const d=Math.hypot(dx,dy),R=58;if(d>R){dx*=R/d;dy*=R/d}input.jx=dx/R;input.jy=-dy/R;knob.style.transform=`translate(${dx}px,${dy}px)`;stick.classList.toggle('run',Math.hypot(input.jx,input.jy)>.93)}
 else if(look&&e.pointerId===look.id){const dx=e.clientX-look.x,dy=e.clientY-look.y;look.x=e.clientX;look.y=e.clientY;const sg=Math.cos(P.roll)>=0?1:-1;yaw-=dx*.0065*sg;pitch=clamp(pitch+dy*.004,.06,.95)}});
function endPtr(e){if(joy&&e.pointerId===joy.id)releaseStick();if(look&&e.pointerId===look.id)look=null}
addEventListener('pointerup',endPtr);addEventListener('pointercancel',endPtr);
document.addEventListener('touchmove',e=>{if(!e.target.closest||!e.target.closest('.ov'))e.preventDefault()},{passive:false});
document.addEventListener('gesturestart',e=>e.preventDefault());
addEventListener('keydown',e=>{keys[e.code]=true;
 if(state==='play'){if(e.code==='Digit1'||e.code==='KeyJ')usePhase();else if(e.code==='Digit2'||e.code==='KeyK')useEcho();else if(e.code==='Digit3'||e.code==='KeyL')useBubble();else if(e.code==='KeyP'||e.code==='Escape')pause()}
 if(e.code.startsWith('Arrow'))e.preventDefault()});
addEventListener('keyup',e=>{keys[e.code]=false});
addEventListener('blur',()=>{for(const k in keys)keys[k]=false});
for(const[id,fn]of[['ab1',usePhase],['ab2',useEcho],['ab3',useBubble]]){const b=$(id);b.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();fn()});b.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();fn()}})}
function startGame(m){mode=m==='tutorial'?'tutorial':'heist';initAudio();resumeAC();reset();if(mode==='tutorial')tutStart();state='play';$('start').classList.add('hide');$('end').classList.add('hide');last=performance.now();if(document.activeElement)document.activeElement.blur()}
function pause(){if(state!=='play')return;state='paused';stopNill();releaseStick();look=null;for(const k in keys)keys[k]=false;$('startTitle').textContent='Paused';menuButtons();$('start').classList.remove('hide');for(const c of callouts)c.el.style.display='none'}
$('startBtn').addEventListener('click',()=>{if(state==='paused'){state='play';initAudio();if(P.anchor>.3)sfxNill(P.anchor);$('start').classList.add('hide');last=performance.now();resumeAC();document.activeElement.blur()}else startGame(tutDone?'heist':'tutorial')});
$('tutBtn').addEventListener('click',()=>{if(state==='paused')startGame(mode==='tutorial'?'heist':'tutorial');else startGame(tutDone?'tutorial':'heist')});
$('tutNext').addEventListener('click',e=>{e.stopPropagation();if(tut)tut.d.next=1});
$('endAlt').addEventListener('click',()=>startGame('tutorial'));
$('restartBtn').addEventListener('click',()=>startGame(mode));$('againBtn').addEventListener('click',()=>startGame('heist'));$('pauseBtn').addEventListener('click',pause);
$('qBtn').addEventListener('click',()=>{const i=(ORDER.indexOf(qName)+1)%ORDER.length;setQuality(ORDER[i],true);perfDone=true});
$('soundBtn').addEventListener('click',()=>{initAudio();muted=!muted;try{localStorage.setItem('vh-mute',muted?'1':'0')}catch(e){}if(master)master.gain.setTargetAtTime(muted?0:.9,ac.currentTime,.05);if(muted)stopNill();$('snd').style.opacity=muted?.15:1});$('snd').style.opacity=muted?.15:1;
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
/* Android app: the back button pauses, resumes from the pause menu, or leaves the game from the main menu */
{const CA=window.Capacitor&&window.Capacitor.Plugins&&window.Capacitor.Plugins.App;if(CA&&CA.addListener)CA.addListener('backButton',()=>{if(state==='play')pause();else if(state==='paused')$('startBtn').click();else if(CA.minimizeApp)CA.minimizeApp()})}
document.addEventListener('pointerdown',()=>initAudio(),true);addEventListener('keydown',()=>initAudio(),true);
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('button');if(b&&!b.classList.contains('tile'))uiBlip()},true);
addEventListener('keydown',e=>{if(e.code==='Enter'&&state==='play'&&tut&&TUT[tut.i]&&TUT[tut.i].next)tut.d.next=1});

/* ---------- ambient motion ---------- */
let holoClock=0;
function ambient(dt){vTime.value+=dt;const t=performance.now()/1000;dust.position.y=Math.sin(t*.25)*.35;dust.rotation.y=Math.sin(t*.05)*.02;
 exitRing.rotation.z+=dt*.6;exitRing2.position.y=.3+((t*.8)%1)*(P.hasShard?6:1.5);exitRing2.material.opacity=.6*(1-((t*.8)%1));
 coreRings.forEach((r,i)=>{r.position.y=[1.4,3.2,5,6.8,8.6][i]+Math.sin(t*1.3+i)*.25});coreBeam.opacity=P.hasShard?.35+.3*Math.abs(Math.sin(t*9)):.45+.15*Math.sin(t*3);
 doorRings[0].rotation.z+=dt*.25;doorRings[1].rotation.z-=dt*.12;bigRings.forEach((r,i)=>r.rotation.z+=dt*(i%2?.08:-.05));
 for(let i=0;i<artifacts.length;i+=2){artifacts[i].rotation.y+=dt*(.8+i*.03);artifacts[i].rotation.x=Math.sin(t+i)*.3;artifacts[i].position.y=1.3+Math.sin(t*1.4+i)*.06;artifacts[i+1].lookAt(camera.position)}
 for(const d of drones){const a=t*d.sp+d.ph;d.g.position.set(d.s*(19+d.r*(1+Math.cos(a))),d.y+Math.sin(t*.8+d.ph)*.6,d.z+Math.sin(a)*10);d.g.rotation.y=a;d.l.visible=((t*2+d.ph)%1)<.5}
 for(const s of ships){s.x+=s.sp*dt;if(s.x>140)s.x=-140;if(s.x<-140)s.x=140;s.m.position.x=s.x}
 spT-=dt;if(spT<=0){const e=spEm[Math.random()*spEm.length|0];spark(e[0],e[1],e[2],5+(Math.random()*6|0));spT=rnd(.15,.6)}
 for(let i=0;i<SPN;i++){if(spL[i]<=0){spP[i*3+1]=-999;continue}spL[i]-=dt;spV[i*3+1]-=9*dt;spP[i*3]+=spV[i*3]*dt;spP[i*3+1]+=spV[i*3+1]*dt;spP[i*3+2]+=spV[i*3+2]*dt;if(spP[i*3+1]<.02){spP[i*3+1]=.02;spV[i*3+1]*=-.35;spV[i*3]*=.6;spV[i*3+2]*=.6}}spG.attributes.position.needsUpdate=true;
 for(const sh of shafts){const d=Math.hypot(camera.position.x-sh.position.x,camera.position.z-sh.position.z);sh.material.opacity=.11*clamp((d-2.2)/3.5,0,1)}
 holoClock-=dt;if(holoClock<=0){drawHolo(t);holoClock=.2}
 if(grade){grade.uniforms.uTime.value=t;grade.uniforms.uAlarm.value=alarmT>0&&state==='play'?.6+.4*Math.sin(t*9):0;grade.uniforms.uSim.value=mode==='tutorial'?1:0}}

/* ---------- graphics levels ---------- */
function setQuality(name,save){qName=name;const q=QL[qName];if(save)try{localStorage.setItem('vh-q',qName)}catch(e){}
 const dpr=window.devicePixelRatio||1;pr=Math.min(Math.max(dpr,q.min||0),q.pr);
 const sh=q.shadow>0;renderer.shadowMap.enabled=sh;for(const s of spots){s.castShadow=sh;if(s.shadow.map){s.shadow.map.dispose();s.shadow.map=null}s.shadow.mapSize.set(q.shadow||512,q.shadow||512)}
 if(refl)refl.visible=q.refl;for(const m of[M.floor,M.vault]){m.transparent=q.refl;m.opacity=q.refl?.8:1}
 scene.traverse(o=>{if(o.material)(Array.isArray(o.material)?o.material:[o.material]).forEach(m=>m.needsUpdate=true)});
 dustG.setDrawRange(0,q.glow?dustN:dustN/2|0);renderer.setPixelRatio(pr);buildComposer();resize();
 $('qBtn').textContent='Graphics: '+q.name+(q.name==='Ultra'?' (sharpest)':q.name==='Low'?' (fastest)':'')}
function useGlow(){return QL[qName].glow&&composer}

/* ---------- loop ---------- */
let last=performance.now();
function resize(){const w=innerWidth,h=innerHeight;renderer.setPixelRatio(pr);renderer.setSize(w,h);camera.aspect=w/h;camera.fov=w<h?80:62;camera.updateProjectionMatrix();
 renderer.getDrawingBufferSize(v2);if(composer){composer.setSize(v2.x,v2.y);if(grade)grade.uniforms.uRes.value.set(v2.x,v2.y);if(fxaa)fxaa.uniforms.resolution.value.set(1/v2.x,1/v2.y)}
 if(refl)refl.getRenderTarget().setSize(Math.max(256,v2.x*.5|0),Math.max(256,v2.y*.5|0));sizeMap()}
function render(dt){ambient(dt);updateCamera(dt);if(renderer.shadowMap.enabled)renderer.shadowMap.needsUpdate=true;if(useGlow())composer.render(dt);else renderer.render(scene,camera);if(state==='play'){updateCallouts();if(frameN++%2===0)drawMap()}}
function frame(now){requestAnimationFrame(frame);let raw=(now-last)/1000;last=now;if(!(raw>0))raw=0;const dt=Math.min(raw,.05);
 if(state==='play'){update(dt);if(!perfDone&&raw<.5){perfSum+=raw;if(++perfN>=120){const avg=perfSum/perfN;perfN=0;perfSum=0;const i=ORDER.indexOf(qName);
  if(avg>.036&&i>0){setQuality(ORDER[i-1],false);toast('Graphics lowered to '+QL[qName].name+' to keep things smooth. Change it in the pause menu.',4)}else perfDone=true}}}
 updateAmbient(dt);render(dt)}
addEventListener('resize',resize);setQuality(qName,false);reset();drawMap();menuButtons();
window.VH={startTut:()=>startGame('tutorial'),tut:()=>tut&&{i:tut.i,id:TUT[tut.i]&&TUT[tut.i].id,d:tut.d,mode,flipFrozen},next:()=>{if(tut)tut.d.next=1},music:()=>!!mus,audio:()=>({ac,amb,sfx}),sfx:{phase:sfxPhase,echo:sfxEcho,nill:sfxNill,step:sfxStep,click:metalClick},start:startGame,step:(dt,n)=>{for(let i=0;i<(n||1)&&state==='play';i++)update(dt)},render:()=>render(0),P,guards,input,keys,use:{phase:usePhase,echo:useEcho,bubble:useBubble},setYaw:v=>{yaw=v},setQuality,
 info:()=>({T:+T.toFixed(2),flipT:+flipT.toFixed(2),gravUp,voidActive,voidBack:+voidBack.toFixed(2),alerts,state,q:qName,pr,P:{x:+P.x.toFixed(2),z:+P.z.toFixed(2),layer:P.layer,hasShard:P.hasShard},guards:guards.map(g=>({x:+g.x.toFixed(2),z:+g.z.toFixed(2),s:Math.round(g.s),st:g.state,alive:g.alive}))})};
if(!window.__noLoop)requestAnimationFrame(frame);

}
}
