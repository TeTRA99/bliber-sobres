(()=>{'use strict';
// Lo que trae el link es solo la receta: qué dibujo, sobre qué papel y con qué
// pintura en cada zona. Con eso se pinta todo acá, en el teléfono del que abre,
// y de la página se piden solo las láminas de ese sobre.
const D=JSON.parse(document.getElementById('data').textContent),$=i=>document.getElementById(i);
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
// El idioma del teléfono del que abre; si no es uno de los tres, el del link.
const L=(navigator.languages||[navigator.language]).map(l=>String(l).slice(0,2).toLowerCase()).find(l=>D.text[l])||D.lang;
const T=(k,o={})=>D.text[L][k].replace(/\{(\w+)\}/g,(m,q)=>o[q]);
document.documentElement.lang=L;document.title=T('title');
const file=f=>D.root+f+'?v='+D.art;
const clean=(t,n=12)=>[...String(t??'').normalize('NFC').replace(/[^\p{L}\p{M}\p{N} ]/gu,'').replace(/\s+/g,' ')].slice(0,n).join('').trim();
// Hasta donde siguen las letras: un chat puede pegarle un punto al final.
let broken=false;const linked=(()=>{const h=location.hash.slice(1);if(!h)return null;try{return sobreCodec(D.ids).decode(h.match(/^[0-9A-Za-z]+/)[0])}catch{broken=true;return null}})();
// Sin link se abre un sobre de muestra.
const SAMPLE={n:'',k:0,c:[
  ['dinos_trex','oil_yellow',['giraffe',null,'#f44336','#4caf50','#ff9800','#ff9800','#ffcf8a','#b7d334','#ffcf8a','#b7d334','#4caf50','#4caf50','#ffcf8a','#4caf50','#ffcf8a'],0],
  ['sea_octopus','oil_blue',['#ffb3d1','glitter_aqua','glitter_aqua','#fff59d','#fff59d','#ff4f9a','#ff4f9a','#9c4ddb','#9c4ddb'],0],
  ['space_rocket','night_sky',['#f44336','glitter_gold','metal_silver','glitter_gold','#f44336','metal_copper','#f44336','metal_copper','glitter_gold','lava','#ffe234'],0],
  ['animals_lion','oil_red',['glitter_gold','#ffcf8a','#e65100','#e65100','#ffe234','#ff9800','#5d3a1a','#ffe3cc','#a9703f','#a9703f'],0],
  ['unicorns_dragon','stars_lilac',['metal_gold','metal_gold','diamond_blue','metal_gold','metal_gold','holo_mermaid','holo_mermaid','diamond_blue','metal_gold','diamond_blue'],1]]};
const got=linked||SAMPLE,recipe=got.c,who=clean(got.n),skin=got.k%5;
// Lo que falta en navegadores de antes de 2022.
if(!CanvasRenderingContext2D.prototype.roundRect)CanvasRenderingContext2D.prototype.roundRect=function(x,y,w,h,r){const[a,b,c,d]=Array.isArray(r)?r:[r,r,r,r];
  this.moveTo(x+a,y);this.lineTo(x+w-b,y);this.arcTo(x+w,y,x+w,y+b,b);this.lineTo(x+w,y+h-c);this.arcTo(x+w,y+h,x+w-c,y+h,c);this.lineTo(x+d,y+h);this.arcTo(x,y+h,x,y+h-d,d);this.lineTo(x,y+a);this.arcTo(x,y,x+a,y,a);this.closePath()};
const W=800,H=1000,pic=s=>new Promise((ok,no)=>{const i=new Image;i.onload=()=>ok(i);i.onerror=no;i.src=s});
const cv=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
const hex=h=>[1,3,5].map(i=>parseInt(h.substr(i,2),16));
const TONES={metal_gold:'#e0ac1e',metal_silver:'#bcc3cb',metal_copper:'#c96b3a'},KIND=p=>p.startsWith('metal_')?1:p.startsWith('holo_')?2:p.startsWith('diamond_')?3:p.startsWith('glitter_')?4:0;
const HOLO={holo_rainbow:['#ff5fa8','#ffe45c','#3fd8e8'],holo_pearl:['#ffc4e1','#c9f3e0','#c4dcff'],holo_mermaid:['#19c8b9','#7b5cf0','#ff6fc2']};
const RAMP=/^ramp_/;
// Los cinco brillos del álbum: la misma carta en otros colores, para que ninguno
// parezca valer más. Es ShineLook, de card_art.dart en la app: lo que cambie acá
// cambia allá. mat es el material de atrás, que va en lugar del papel (2 metal, 3
// galaxia, 4 tornasol, 5 diamante), y tile, su textura, a z veces su tamaño.
const LOOK={
  rainbow:{edge:['#ff5fa8','#ffe45c','#3fd8e8','#8f7bff'],name:['#ff5fa8','#ffe45c','#3fd8e8','#8f7bff','#ff5fa8','#ffe45c','#3fd8e8'],across:true,ink:'#2a1248',tones:['#ff5fa8','#ffe45c','#3fd8e8'],glints:['#ffffff','#fff6c4'],mat:4,tile:'grano',z:1.6},
  gold:{edge:['#c98500','#ffe9a0','#e0a012','#fff6cf'],name:['#ffee9a','#ffc928','#e08a00'],ink:'#4a2600',tones:['#9c6a06','#e0ac1e','#fff3b8'],glints:['#ffffff','#fff3b0'],mat:2,tile:'grano',z:1.6},
  galaxy:{edge:['#5b32d6','#3fd8e8','#9a6bff','#ff5fd0'],name:['#9df0ff','#9a8bff','#ff6fd0'],ink:'#170a40',tones:['#7a4dff','#2fc8f0','#ff4fb4'],glints:['#ffffff','#ffe98a'],mat:3,tile:'galaxia',z:1.6},
  mermaid:{edge:['#1fc4b4','#b6fff0','#a98bff','#ff9bd6'],name:['#a6ffec','#3fd9c6','#9a7bff'],ink:'#0b3450',tones:['#19c8b9','#7b5cf0','#ff6fc2'],glints:['#ffffff','#bffff2'],mat:4,tile:'grano',z:1.6},
  diamond:{edge:['#6fb4f5','#ffffff','#8fd0ff','#e4f4ff'],name:['#d8f2ff','#7cc8ff','#3f8cf0'],ink:'#0c2c62',tones:['#8fe9ff','#ffc4f0','#fff3b0'],glints:['#ffffff','#ddf4ff'],mat:5,tile:'diamante',z:1}};
// Los paquetes de color claro, por su color: los números, en el mismo tono más
// oscuro, y la franja del paquete. Su «Pintado por…» va en violeta. Lo mismo está
// en card_art.dart de la app (opción 3 de la lámina 103).
const CLEAR={'#ffc928':{num:'#b57f00',strip:'#ffffff'},'#d4f23d':{num:'#719000',strip:'#ffc933'}};
const tiles={},pixels=(img,w,h)=>{const c=cv(w,h),x=c.getContext('2d',{willReadFrequently:true});x.drawImage(img,0,0,w,h);return x.getImageData(0,0,w,h).data};

// Lo que va impreso en la carta: marco, nombre y el logo chiquito en un rincón.
let toucan,name,mark;
// Dos modelos: la común, con la tabla de cómo está pintada, y la especial, con
// el dibujo entero y el marco de su brillo. Cuál toca lo dice la receta, no la
// pintura: rare es 0, 1 (la de un link «a»: arcoíris sobre su papel) o un brillo.
// El logo, con un borde blanco finito que lo engorda apenas.
let stamp;
function seal(){const w=212,h=Math.round(w*mark.height/mark.width),m=6,s=cv(w+m*2,h+m*2),g=s.getContext('2d'),r=cv(w+m*2,h+m*2),x=r.getContext('2d');
  g.drawImage(mark,m,m,w,h);g.globalCompositeOperation='source-in';g.fillStyle='#fff';g.fillRect(0,0,s.width,s.height);
  for(let k=0;k<16;k++)x.drawImage(s,Math.cos(k*Math.PI/8)*2.5,Math.sin(k*Math.PI/8)*2.5);x.drawImage(mark,m,m,w,h);return r}
function dress(a,paints,rare){const frame=cv(W,H),g=frame.getContext('2d'),F=(px,f='Fredoka',w=600)=>`${w} ${px}px "${f}","Trebuchet MS",sans-serif`;
  const fit=(t,px,room,f,w)=>{do g.font=F(px,f,w);while(g.measureText(t).width>room&&--px>20);return px};
  const logo=(y,shade)=>{g.save();if(shade){g.shadowColor='#1a0b33c0';g.shadowBlur=10;g.shadowOffsetY=4}g.drawImage(stamp,W-40-stamp.width,y-stamp.height/2);g.restore()};
  const used=new Set(paints.filter(p=>p)).size,tot=a.area.reduce((x,y)=>x+y,0),lit=Math.round(100*a.area.reduce((x,y,i)=>x+(paints[i]&&KIND(paints[i])?y:0),0)/tot),look=LOOK[rare]||LOOK.rainbow,ink=rare?look.ink:'#2a1248',light=CLEAR[a.color.toLowerCase()],by=who?T('by',{who}):'';
  const box=(x,y,w,h,q)=>{g.beginPath();g.roundRect(x,y,w,h,q)},say=(t,x,y,px,c,al='left',f='Fredoka',w=600)=>{g.font=F(px,f,w);g.fillStyle=c;g.textAlign=al;g.fillText(t,x,y);g.textAlign='left'};
  const emb=(x,y,q)=>{const k=q/Math.max(a.emb.width,a.emb.height);g.drawImage(a.emb,x-a.emb.width*k/2,y-a.emb.height*k/2,a.emb.width*k,a.emb.height*k)};
  const even=(l,x0,y0,x1,y1)=>{const q=g.createLinearGradient(x0,y0,x1,y1);l.forEach((c,i)=>q.addColorStop(i/(l.length-1),c));return q};
  const turning=(...at)=>even([...look.edge,...look.edge.slice(0,3)],...at);
  g.textBaseline='middle';
  if(!rare){ // común: nombre, ventana, paquete y tabla
    g.fillStyle=a.color;g.beginPath();g.roundRect(0,0,W,H,44);g.rect(34,98,W-68,518);g.fill('evenodd');
    g.fillStyle=ink;box(0,0,W,98,[44,44,0,0]);g.fill();const q=fit(a.name,62,W-340);say(a.name,46,52,q,'#fff');logo(51);
    g.fillStyle=light?light.strip:'#ffc933';g.fillRect(34,610,W-68,56);say(a.pack,56,639,fit(a.pack,34,W-280),ink);
    g.fillStyle='#fff';g.beginPath();g.arc(W-112,612,70,0,7);g.fill();g.lineWidth=8;g.strokeStyle=ink;g.stroke();emb(W-112,612,100);
    const rows=[[T('paints'),used],[T('areas'),paints.length],[T('shine'),T('percent',{n:lit})]],gap=8,top=686,rh=70;
    rows.forEach(([t,v],i)=>{const y=top+i*(rh+gap),m=y+rh/2+1;g.fillStyle=i%2?'#ffffffd8':'#fff';box(34,y,W-68,rh,16);g.fill();say(t,62,m,40,ink);say(v,W-62,m,50,light?light.num:a.color,'right')});
    say(by,W/2,954,32,light?ink:'#fff','center','Fredoka',500)}
  else{ // especial: arte entero y el marco de su brillo
    g.fillStyle=turning(0,0,W,H);g.beginPath();g.roundRect(0,0,W,H,44);g.roundRect(26,26,W-52,H-52,26);g.fill('evenodd');g.lineWidth=4;g.strokeStyle='#ffffffc0';box(26,26,W-52,H-52,26);g.stroke();box(3,3,W-6,H-6,42);g.stroke();
    g.save();box(26,26,W-52,H-52,26);g.clip();const d=g.createLinearGradient(0,H-330,0,H);d.addColorStop(0,ink+'00');d.addColorStop(.75,ink+'d0');d.addColorStop(1,ink+'f0');g.fillStyle=d;g.fillRect(0,H-330,W,330);g.restore();
    const z=fit(a.pack,28,W-380),wd=g.measureText(a.pack).width;g.fillStyle=ink;box(46,50,wd+44,52,26);g.fill();say(a.pack,68,77,z,'#fff');logo(78,true);
    g.save();g.translate(W-124,H-150);g.beginPath();for(let k=0;k<32;k++)g.lineTo(Math.cos(k*Math.PI/16)*(k%2?72:84),Math.sin(k*Math.PI/16)*(k%2?72:84));g.closePath();g.fillStyle=turning(-80,-80,80,80);g.fill();g.lineWidth=5;g.strokeStyle='#fff';g.stroke();g.fillStyle='#fff';g.beginPath();g.arc(0,0,58,0,7);g.fill();emb(0,0,84);g.restore();
    const t=a.name.toUpperCase(),q=fit(t,136,W-310,'Lilita One',400);g.font=F(q,'Lilita One',400);g.lineJoin='round';g.lineWidth=20;g.strokeStyle=ink;g.strokeText(t,58,H-166);g.lineWidth=8;g.strokeStyle='#fff';g.strokeText(t,58,H-166);g.fillStyle=look.across?even(look.name,40,H-234,560,H-104):even(look.name,0,H-166-q*.4,0,H-166+q*.36);g.fillText(t,58,H-166);
    say(by,62,H-72,34,'#fff','left','Fredoka',500)}
  return frame}

// Lo que hay que bajar para una carta. Se pide para todas a la vez.
function load([id,paper,paints,rare]){const dir=`dibujos/${id}/`,flatPaper=D.solid[paper]||(paper=='grid'?'#ffffff':null),look=LOOK[rare];
  return Promise.all([fetch(file(dir+'datos.json')).then(r=>{if(!r.ok)throw Error(r.status);return r.json()}),pic(file(dir+'linea.webp')),pic(file(dir+'zonas.png')),pic(file(dir+'sticker.webp')),look?pic(file(`brillos/${look.tile}.webp`)):flatPaper?null:pic(file(`papeles/${paper}.webp`)),
    ...[...new Set(paints)].filter(p=>p&&p[0]!='#'&&!TONES[p]&&!HOLO[p]&&!tiles[p]).map(async p=>{tiles[p]=pixels(await pic(file(`pinturas/${p}.webp`)),256,256)})])}
// Pinta un dibujo desde su receta y deja las capas de la carta.
async function paint([,paper,paints,rare],[a,line,map,em,sheet]){
  const flatPaper=D.solid[paper]||'#ffffff',w=a.w,h=a.h,n=w*h;
  a.name=a.name[L];a.pack=a.pack[L];a.emb=em;
  const m=pixels(map,w,h),lab=new Uint8Array(n);for(let i=0;i<n;i++)lab[i]=Math.round(m[i*4]/3);
  const col=new ImageData(w,h),o=col.data,rel=new Uint8Array(n*4),kind=new Uint8Array(n),tint=new Uint8Array(n);
  // Cada tornasol con sus colores: el cuerpo puede ser de uno y la cara de otro.
  const used=[...new Set(paints.filter(p=>p&&HOLO[p]))].slice(0,3),holo=[0,1,2].flatMap(i=>HOLO[used[i]||'holo_rainbow']);
  const P=paints.map((p,i)=>p?{k:KIND(p),f:Math.max(0,used.indexOf(p))*100,t:tiles[p],ramp:RAMP.test(p)&&a.span[i],c:hex(TONES[p]||(p[0]=='#'?p:'#ffffff'))}:{k:0,f:0,c:[255,255,255]});
  // Distancia al borde de cada zona con relieve, para inflarla como un globo.
  const R=17,d=new Float32Array(n);
  // Van sin listas adentro: son 600.000 puntos y un teléfono viejo lo nota.
  let relief=false;for(let i=0;i<n;i++){const p=P[lab[i]-1];if(p&&(p.k==1||p.k==2)){d[i]=99;relief=true}}
  if(relief){const near=(i,j,s)=>{const v=lab[j]==lab[i]?d[j]+s:s;if(v<d[i])d[i]=v};
    for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){const i=y*w+x;if(d[i]){near(i,i-1,1);near(i,i-w,1);near(i,i-w-1,1.41);near(i,i-w+1,1.41)}}
    for(let y=h-2;y>0;y--)for(let x=w-2;x>0;x--){const i=y*w+x;if(d[i]){near(i,i+1,1);near(i,i+w,1);near(i,i+w+1,1.41);near(i,i+w-1,1.41)}}
    for(let i=0;i<n;i++)if(d[i]){const u=Math.min(1,d[i]/R);d[i]=Math.sqrt(1-(1-u)**2)*R}}
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x,l=lab[i],p=P[l-1],q=i*4;
    if(p){if(p.t){const t=p.ramp?Math.max(0,Math.min(255,Math.round((y-p.ramp[0])/Math.max(1,p.ramp[1]-p.ramp[0])*255)))*1024:((y&255)*256+(x&255))*4;o[q]=p.t[t];o[q+1]=p.t[t+1];o[q+2]=p.t[t+2]}
      else{o[q]=p.c[0];o[q+1]=p.c[1];o[q+2]=p.c[2]}
      o[q+3]=255;kind[i]=p.k*60;tint[i]=p.f}
    else if(l)o[q]=o[q+1]=o[q+2]=o[q+3]=255;
    let gx=0,gy=0;if(d[i]&&x>2&&x<w-3&&y>2&&y<h-3){gx=(d[i-3]-d[i+3])/6;gy=(d[i-3*w]-d[i+3*w])/6}
    rel[q]=128+Math.max(-1,Math.min(1,gx/1.6))*127;rel[q+1]=128+Math.max(-1,Math.min(1,gy/1.6))*127;rel[q+3]=255}
  const flat=cv(w,h),fx=flat.getContext('2d');fx.putImageData(col,0,0);fx.drawImage(line,0,0,w,h);
  // Dos capas: lo suelto (estrellas, burbujas) y el resto. Cada una con su
  // borde blanco de figurita. El suelto se aparta un poco del dibujo.
  const fits=rare?[Math.min(680,700/h*w),400,436,1.16]:[Math.min(680,488/h*w),400,355,1],S=fits[0]/w,ox=fits[1]-fits[0]/2,oy=fits[2]-h*S/2,wide=fits[3];
  // Una vuelta del tornasol es un mosaico de 512 del dibujo entero, que se
  // conoce por sus zonas: las mismas franjas que en la hoja pintada.
  const turn=(a.full||w*1.5)/(fits[0]*512);
  const place=(g,from,el)=>{g.save();if(el){const cy=el.c[1]*S;g.translate(ox,oy+(cy-h*S/2)*(wide-1))}else g.translate(ox,oy);g.scale(S,S);
    if(el){g.beginPath();el.s.forEach(([x,y])=>g.lineTo(x,y));g.clip()}g.drawImage(from,0,0,w,h);g.restore()};
  const cut=(from,loose)=>{const c=cv(W,H),g=c.getContext('2d');if(loose)a.loose.forEach(e=>place(g,from,e));else{const b=cv(w,h),x=b.getContext('2d');x.drawImage(from,0,0);x.globalCompositeOperation='destination-out';a.loose.forEach(e=>{x.beginPath();e.s.forEach(([u,v])=>x.lineTo(u,v));x.closePath();x.fill();x.lineWidth=4;x.stroke()});place(g,b)}return c};
  const rim=c=>{const s=cv(W,H),g=s.getContext('2d');g.drawImage(c,0,0);g.globalCompositeOperation='source-in';g.fillStyle='#fff';g.fillRect(0,0,W,H);const r=cv(W,H),x=r.getContext('2d');for(let k=0;k<28;k++)x.drawImage(s,Math.cos(k*Math.PI/14)*10,Math.sin(k*Math.PI/14)*10);x.drawImage(c,0,0);return r};
  const raw=(arr,one,two)=>{const im=new ImageData(w,h),u=im.data;if(one)for(let i=0;i<n;i++){const q=i*4;u[q]=arr[i];u[q+1]=two[i];u[q+3]=255}else u.set(arr);const c=cv(w,h);c.getContext('2d').putImageData(im,0,0);return c};
  const both=(from)=>{const c=cv(W,H),g=c.getContext('2d');g.drawImage(cut(from,false),0,0);return c};
  const soft=c=>{const s=cv(50,62),g=s.getContext('2d');g.drawImage(c,2,2,46,58);return s};
  const fig=rim(cut(flat,false));
  const loose=rim(cut(flat,true));
  const RC=raw(rel),KC=raw(kind,true,tint);
  const frame=dress(a,paints,rare);
  const bg=cv(W,H),b=bg.getContext('2d'),look=LOOK[rare];
  // Con brillo, su material en lugar del papel, desde la esquina: ahí busca el
  // programa de abajo las escamas del diamante.
  if(look)for(let y=0,s=512*look.z;y<H;y+=s)for(let x=0;x<W;x+=s)b.drawImage(sheet,x,y,s,s);
  else if(sheet)b.drawImage(sheet,0,0,W,H);else{b.fillStyle=flatPaper;b.fillRect(0,0,W,H)}
  if(paper=='grid'&&!look)for(let k=1,s=W/22;k*s<H;k++){const bold=k%5==0;b.fillStyle=bold?'#a9d6ee':'#cde8f6';const q=bold?2:1.2;b.fillRect(k*s,0,q,H);b.fillRect(0,k*s,W,q)}
  const unit=l=>l.flatMap(c=>hex(c).map(v=>v/255)),{edge,tones,glints,z}=look||LOOK.rainbow;
  return{name:a.name,rare:look?look.mat:rare?1:0,light:{H:unit(holo),E:unit(edge),N:unit(tones),G:unit(glints)},tile:512*z,bands:[turn,-(ox+oy)*turn],shiny:!!look||P.some(p=>p.k),tex:[bg,fig,loose,frame,both(RC),both(KC),cutK(cut,KC),soft(fig),soft(loose)]}}
const cutK=(cut,k)=>cut(k,true);

// La carta: una sola pasada que junta las capas según la inclinación.
const glc=cv(W,H);const gl=glc.getContext('webgl2',{alpha:true,premultipliedAlpha:true,preserveDrawingBuffer:true});
const VS=`#version 300 es
in vec2 p;out vec2 v;void main(){v=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0,1);}`;
// Es shaders/card.frag de la app: las dos dibujan la misma carta, y lo que cambia
// en una cambia en la otra. Va de arriba para abajo y no calcula lo tapado: un
// teléfono viejo lo nota.
const FS=`#version 300 es
precision highp float;in vec2 v;out vec4 o;
uniform sampler2D bg,fig,loo,frm,rel,kin,lkin,sf,sl,fl;uniform vec2 t;uniform float time,rare,tile;uniform vec2 bands;
// Los colores del tornasol pintado, del borde, de lo de atrás y de los destellos.
uniform vec3 H[9],E[4],N[3],G[2];
const float T=6.2831853;
vec3 turning(vec3 a,vec3 b,vec3 c,float u){float q=fract(u)*3.;vec3 r=mix(a,b,smoothstep(0.,1.,q));r=mix(r,c,smoothstep(1.,2.,q));return mix(r,a,smoothstep(2.,3.,q));}
float box(vec2 u){return step(0.,u.x)*step(0.,u.y)*step(u.x,1.)*step(u.y,1.);}
vec3 lit(vec3 c,vec2 kind,vec2 u,vec2 slope){float k=kind.r;
  vec2 L=normalize(vec2(-.55,-.8)+t*1.6);
  float along=(u.x*.8+u.y)*.95+.07*(slope.x+slope.y)-(t.x+t.y)*.5+.44;float band=.5+.5*sin(T*along);
  if(k>.15&&k<.6){
    if(k<.35){vec3 dk=c*vec3(.66,.58,.5),br=mix(c,vec3(1.,.98,.88),.82);c=mix(mix(c,dk,.38),c,smoothstep(0.,.5,band));c=mix(c,br,.8*smoothstep(.72,1.,band));}
    else{int w=kind.g<.2?0:kind.g<.6?3:6;float b=dot(u,vec2(800.,1000.))*bands.x+bands.y+.08*(slope.x+slope.y)+.12*(slope.x-slope.y)-(t.x+t.y)*.58;c=turning(H[w],H[w+1],H[w+2],b);band=.5+.5*sin(T*b);c=mix(c,vec3(1),.35*smoothstep(.8,1.,band));}
    c*=.97+.06*fract(sin(floor(u.y*700.)*12.99)*437.5);
    float f=dot(slope,L);c*=1.-.5*clamp(-f,0.,1.);c+=(1.-c)*clamp(pow(clamp(f,0.,1.),1.5)*.9+.3*smoothstep(.96,1.,band),0.,1.);
  }else if(k>.6){
    vec3 f=texture(fl,u*vec2(3.2,4.)).rgb;vec2 look=f.rg*2.-1.;
    float a=dot(look,t*5.)+f.b*T+time*.25;float s=pow(.5+.5*sin(a),k>.8?26.:12.);
    c=mix(c,vec3(1),s*(k>.8?.9:.85)*step(k>.8?.35:.0,f.b));c*=.96+.12*look.x;
  }return c;}
// Una capa con su pintura iluminada. Las líneas, oscuras, quedan como están.
vec4 shone(vec4 f,vec2 k,vec2 u,vec2 slope){if(f.a<=0.||k.r<=.1)return f;vec3 c=f.rgb/f.a;return vec4(mix(c,lit(c,k,u,slope),smoothstep(.2,.45,max(c.r,max(c.g,c.b))))*f.a,f.a);}
// Destellos de cuatro puntas, uno por casilla, que van y vienen por turnos. Ni en
// el borde ni abajo, donde está el nombre. El azar sale de las escamas.
vec2 sparks(vec2 p){
  vec2 cell=floor(p/100.)+.5;vec3 luck=texture(fl,cell*vec2(.1371,.2813)).rgb;vec2 mid=(cell+(luck.rg-.5)*.5)*100.;
  float on=max(0.,sin(luck.b*31.4+time*(1.1+1.3*luck.g)+dot(luck.rg*2.-1.,t)*7.));
  vec2 room=vec2(400.,340.)-abs(mid-vec2(400.,380.));on*=(2.-on)*smoothstep(30.,60.,min(room.x,room.y));
  vec2 away=abs(p-mid);float big=12.+38.*luck.r*luck.r,reach=big*on+.01,far=away.x+away.y+2.*sqrt(away.x*away.y);
  float star=1.-smoothstep(reach*.7,reach,far),glow=on*.017*big*max(0.,1.-dot(away,away)*.0009);
  return vec2(max(star,glow*glow),step(.55,luck.g));}
// Lo de atrás en una carta con brillo: un material de la app, con la luz encima.
vec3 behind(vec2 u){
  vec2 p=u*vec2(800.,1000.);float lean=t.x+t.y,sway=.02*sin(T*(1.3*u.x-.6*u.y)+1.);vec3 c=texture(bg,u).rgb;
  float wide=.5+.5*sin(T*((u.x*.8+u.y)*.92+sway-lean*.5-.27));
  if(rare<2.5){ // oro cepillado, con una franja ancha de luz
    vec3 g=mix(mix(N[1],N[0],.62),N[1],smoothstep(0.,.5,wide));g=mix(g,N[2],.82*smoothstep(.66,1.,wide));g*=.88+.24*c.r;
    return g+(1.-g)*.34*smoothstep(.95,1.,wide);}
  if(rare<3.5){ // galaxia: las nubes se encienden una tras otra
    float along=(u.x*.7-u.y)*.8+sway*2.+lean*.45,glow=.5+.5*sin(T*(along*1.3+.1));
    return c*(1.+.35*glow)+turning(N[0],N[1],N[2],along)*(1.-c)*(.10+.30*glow*glow);}
  if(rare<4.5){ // arcoíris y sirena: una lámina tornasolada
    float along=(u.x*.8+u.y)*.92+sway*1.5-lean*.55+.02,band=.5+.5*sin(T*along);
    return mix(turning(N[0],N[1],N[2],along),vec3(1),.42*smoothstep(.7,1.,band))*(.88+.24*c.r);}
  // Diamante: cada escama destella con su propia inclinación, algunas en color.
  vec3 f=texture(fl,p/tile).rgb;vec2 look=f.rg*2.-1.;float flash=.5+.5*sin(dot(look,t*6.)+f.b*T+time*.35);
  c*=1.+.3*dot(look,t);c+=(1.-c)*vec3(.6,.8,1.)*smoothstep(.48,1.,wide)*(.25+.75*f.b);
  float s=flash*flash*flash*flash;return mix(c,mix(vec3(1),turning(N[0],N[1],N[2],f.b*7.),.5),s*s*s*s);}
void main(){
  vec2 z=v-.5;vec4 fr=texture(frm,v);
  if(rare>.5){vec2 q=abs(z)*vec2(800.,1000.)-vec2(356.,456.);float e=44.-length(max(q,0.))-min(max(q.x,q.y),0.),on=smoothstep(5.5,7.,e)*(1.-smoothstep(22.,23.5,e));
    if(on>0.){float u=dot(v*vec2(800.,1000.),vec2(800.,1000.))/1640000.*1.5+(t.x+t.y)*.45,h=fract(u)*4.;
      vec3 c=h<1.?mix(E[0],E[1],h):h<2.?mix(E[1],E[2],h-1.):h<3.?mix(E[2],E[3],h-2.):mix(E[3],E[0],h-3.);
      fr.rgb=mix(fr.rgb,c*fr.a,on);}}
  vec4 d=vec4(0);float inside=smoothstep(.0,.0025,.5-.029-abs(z.x))*smoothstep(.0,.002,.5-.0235-abs(z.y));
  if(fr.a<.998&&inside>0.){
    vec2 uf=z-t*.004+.5;vec4 f=texture(fig,uf)*box(uf);
    if(f.a>0.)f=shone(f,texture(kin,uf).rg,uf,(texture(rel,uf).rg*255.-128.)/127.*1.6);
    if(f.a<.998){
      vec2 ul=z-t*.014+.5;vec4 l=texture(loo,ul)*box(ul);
      if(l.a>0.)l=shone(l,texture(lkin,ul).rg,ul,vec2(0));
      if(l.a<.998){
        vec2 ub=z*.95+.5+t*.016,a=(uf-vec2(.008,.013)-t*.010)*vec2(.92,.935)+vec2(.04,.032),b=(ul-vec2(.010,.016)-t*.014)*vec2(.92,.935)+vec2(.04,.032);
        vec3 c=rare>1.5?behind(ub):texture(bg,ub).rgb;
        c*=1.-.34*texture(sf,a).a*box(a);c*=1.-.26*texture(sl,b).a*box(b);
        // Los destellos están más cerca que lo de atrás: se corren más.
        if(rare>1.5&&v.y<.75){vec2 s=sparks((v-t*.012)*vec2(800.,1000.));c=mix(c,mix(G[0],G[1],s.y),s.x);}
        d=vec4(c,1.);}
      d=l+d*(1.-l.a);}
    d=(f+d*(1.-f.a))*inside;}
  d=fr+d*(1.-fr.a);
  float g=max(0.,1.-abs(z.x*.8+z.y*.6-t.x*.9-t.y*.7+.55)*3.4);d.rgb+=(d.a-d.rgb)*g*g*.22;
  // La luz que cruza la carta con brillo cuando gira a un lado o vuelve: en la
  // app la pone LiveCardPainter. Con la carta derecha queda afuera.
  if(rare>1.5&&t.x!=0.){float s=(dot(z*vec2(800.,1000.),vec2(.8,.6))-sign(t.x)*(2.1*abs(t.x)-1.05)*800.)/384.+.5;
    d.rgb+=(d.a-d.rgb)*(.55*clamp(min(s/.28,(.68-s)/.26),0.,1.)+.4*clamp(min((s-.76)/.1,(1.-s)/.14),0.,1.));}
  o=d;}`;
let prog,U={},flakes=null;
function light(){if(gl.isContextLost()){lost=true;return}const sh=(k,s)=>{const x=gl.createShader(k);gl.shaderSource(x,s.replace(/\/\/.*/g,''));gl.compileShader(x);if(!gl.getShaderParameter(x,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(x));return x};
  prog=gl.createProgram();gl.attachShader(prog,sh(gl.VERTEX_SHADER,VS));gl.attachShader(prog,sh(gl.FRAGMENT_SHADER,FS));gl.linkProgram(prog);gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);const at=gl.getAttribLocation(prog,'p');gl.enableVertexAttribArray(at);gl.vertexAttribPointer(at,2,gl.FLOAT,false,0,0);
  ['t','time','rare','tile','bands','H','E','N','G'].forEach(n=>U[n]=gl.getUniformLocation(prog,n));['bg','fig','loo','frm','rel','kin','lkin','sf','sl','fl'].forEach((n,i)=>gl.uniform1i(gl.getUniformLocation(prog,n),i));flk=up(flakes,true,true);shown=-1;texs=[]}
// Si el teléfono se queda sin memoria suelta los dibujos: se arman otra vez.
glc.addEventListener('webglcontextlost',e=>{e.preventDefault();lost=true;losses++});glc.addEventListener('webglcontextrestored',()=>{lost=false;light();redraw()});
const up=(src,near,wrap)=>{const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,src);
  const w=wrap?gl.REPEAT:gl.CLAMP_TO_EDGE;gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,w);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,w);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,near?gl.NEAREST:gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,near?gl.NEAREST:gl.LINEAR);return t};
let flk,shown=-1,texs=[],lost=false,losses=0;
function draw(i,tx,ty){if(lost)return;const c=cards[i];
  if(shown!==i){texs.forEach(t=>gl.deleteTexture(t));gl.activeTexture(gl.TEXTURE0);texs=c.tex.map((s,k)=>up(s,k==5||k==6));shown=i;[...texs,flk].forEach((t,k)=>{gl.activeTexture(gl.TEXTURE0+k);gl.bindTexture(gl.TEXTURE_2D,t)});
    for(const n in c.light)gl.uniform3fv(U[n],c.light[n]);gl.uniform1f(U.tile,c.tile);gl.uniform2fv(U.bands,c.bands)}
  gl.uniform2f(U.t,tx,ty);gl.uniform1f(U.rare,c.rare);gl.uniform1f(U.time,calm?0:clock/1000);gl.viewport(0,0,W,H);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);gl.drawArrays(gl.TRIANGLES,0,3)}
const still=(i,c=cv(W,H))=>{const g=c.getContext('2d');draw(i,0,0);g.clearRect(0,0,W,H);g.drawImage(glc,0,0);return c};
const redraw=()=>{faces.forEach((c,i)=>still(i,c));[...$('grid').querySelectorAll('canvas')].forEach((c,i)=>still(i,c));drawn=''};

let cards=[],faces=[],now=0,mode='wait',tear=0,tilt=[0,0],aim=[0,0],slide=0,clock=0,seen=false,ringed=false;
const PW=600,PH=860,CUT=112;
const stage=$('stage'),pack=$('pack'),deck=$('deck'),nav=$('nav');
function size(){const r=stage.getBoundingClientRect(),ph=Math.min(r.height*.94,r.width*.84*PH/PW,680),ch=Math.min(r.height*.94,r.width*.86*H/W,700);
  const s=document.documentElement.style;s.setProperty('--ph',ph+'px');s.setProperty('--pw',ph*PW/PH+'px');s.setProperty('--ch',ch+'px');s.setProperty('--cw',ch*W/H+'px')}
const saw=[];{let s=7;const r=()=>(s=s*16807%2147483647)/2147483647;for(let x=0;x<=PW;x+=12)saw.push([x,CUT+(r()-.5)*13])}
const SKINS=[['#0fb5b0','#2fe0d0','#12aeb8','#46ead2','#0f9fb0','#075e66'],['#ec3f94','#ff8cc6','#f052a2','#ff9fd0','#d92e82','#84124c'],['#6a35c9','#a678ff','#7440d4','#b48cff','#5b2ab5','#351374'],['#1f62e0','#5fa0ff','#2a6fe8','#74b0ff','#1a55cc','#0c2f7d'],['#3fa01f','#8ddc4f','#4cae28','#9fe765','#35901a','#1d5a0c']];
function packArt(tone,count,text){
  const S=SKINS[tone]||SKINS[0],c=cv(PW,PH),g=c.getContext('2d');
  // Bordes prensados en zigzag, arriba y abajo.
  g.beginPath();for(let x=0;x<=PW;x+=20)g.lineTo(x,x/20%2?0:12);for(let x=PW;x>=0;x-=20)g.lineTo(x,PH-(x/20%2?0:12));g.closePath();g.clip();
  const b=g.createLinearGradient(0,0,PW,PH);[0,.3,.55,.78,1].forEach((a,i)=>b.addColorStop(a,S[i]));g.fillStyle=b;g.fillRect(0,0,PW,PH);
  g.save();g.translate(PW/2,590);g.fillStyle='#ffffff30';for(let i=0;i<16;i++){g.beginPath();g.moveTo(0,0);g.arc(0,0,900,i*Math.PI/8,i*Math.PI/8+Math.PI/16);g.fill()}g.restore();
  g.fillStyle='#fff';g.beginPath();g.arc(PW/2,590,172,0,7);g.fill();g.fillStyle='#ffd75c';g.beginPath();g.arc(PW/2,590,160,0,7);g.fill();
  const tw=300;g.drawImage(toucan,PW/2-tw/2-4,592-tw*toucan.height/toucan.width/2,tw,tw*toucan.height/toucan.width);
  const nw=380;g.drawImage(name,PW/2-nw/2,122,nw,nw*name.height/name.width);
  // Cuántas trae, y la firma del que lo armó, con letra de chico.
  if(count){g.save();g.translate(PW-120,PH-300);g.rotate(.14);g.fillStyle=tone==2?'#ffc933':'#7b35c1';g.beginPath();for(let k=0;k<24;k++)g.lineTo(Math.cos(k*Math.PI/12)*(k%2?54:64),Math.sin(k*Math.PI/12)*(k%2?54:64));g.fill();g.fillStyle=tone==2?'#3a1a63':'#fff';g.textAlign='center';g.textBaseline='middle';g.font='600 60px Fredoka,"Trebuchet MS",sans-serif';g.fillText(count,0,4);g.restore()}
  if(text!=null){g.save();g.translate(PW/2,PH-92);g.rotate(-.03);const said=text;let fs=62;g.textAlign='center';g.textBaseline='middle';
  do g.font=`400 ${fs}px "Gochi Hand","Trebuchet MS",cursive`;while(g.measureText(said).width>430&&(fs-=2)>30);
  const tw2=Math.max(230,g.measureText(said).width+70);g.shadowColor='#00405050';g.shadowBlur=10;g.shadowOffsetY=4;g.fillStyle='#fff';g.beginPath();g.roundRect(-tw2/2,-42,tw2,84,18);g.fill();g.shadowColor='transparent';g.fillStyle='#7b35c1';g.fillText(said,0,3);g.restore()}
  for(const y of[0,PH-46]){g.fillStyle='#00606a40';g.fillRect(0,y,PW,46);g.fillStyle='#ffffff50';for(let x=4;x<PW;x+=12)g.fillRect(x,y,4,46)}
  const sh=g.createLinearGradient(0,0,PW,0);sh.addColorStop(0,'#00405038');sh.addColorStop(.07,'#ffffff50');sh.addColorStop(.16,'#ffffff00');sh.addColorStop(.86,'#ffffff00');sh.addColorStop(.95,'#00405018');sh.addColorStop(1,'#00405048');g.fillStyle=sh;g.fillRect(0,0,PW,PH);return c}
function wrap(){const c=packArt(skin,recipe.length,who?T('from',{who}):T(recipe.length>1?'many':'one',{n:recipe.length}));
  const lower=$('body'),lg=(lower.width=PW,lower.height=PH,lower.getContext('2d'));lg.beginPath();saw.forEach(p=>lg.lineTo(...p));lg.lineTo(PW,PH);lg.lineTo(0,PH);lg.clip();lg.drawImage(c,0,0);
  pack.top=c;lower.style.cssText='top:0;filter:drop-shadow(0 14px 18px #7a4a0070)'}
function ribbon(){ // la tira de arriba: lo que ya se soltó se levanta y se enrosca
  const c=pack.top,on=$('on'),off=$('off'),x=tear*PW;
  const strip=(cn,a,b)=>{cn.width=PW;cn.height=CUT+20;const g=cn.getContext('2d');g.beginPath();g.rect(a,0,b-a,CUT+20);g.clip();
    const path=o=>{g.beginPath();g.moveTo(0,0);g.lineTo(PW,0);for(let i=saw.length-1;i>=0;i--)g.lineTo(saw[i][0],saw[i][1]+o);g.closePath()};
    g.save();path(.6);g.clip();g.drawImage(c,0,0);g.restore()};
  strip(on,x,PW);strip(off,0,x);
  off.style.transformOrigin=`${tear*100}% 100%`;off.style.transform=`translateY(${-tear*6}%) rotate(${tear*24}deg) skewX(${tear*-14}deg)`}
// Las insignias oficiales, sin cambios, solo bajo el sobre cerrado y recién
// cuando la ficha es pública (herramientas/ajustes.json). A cada teléfono, la suya.
const store=()=>{const ua=navigator.userAgent,mine=/android/i.test(ua)?'play':/iphone|ipad|ipod/i.test(ua)||(/macintosh/i.test(ua)&&navigator.maxTouchPoints>1)?'apple':null;
  for(const s of['apple','play']){if(!D[s]||(mine&&mine!=s))continue;const a=document.createElement('a');a.className='store';a.href=D[s];a.target='_blank';a.rel='noopener';const i=new Image;i.src=D.root+`tiendas/${s}-${L}.${s=='play'?'png':'svg'}`;i.alt=T(s);a.append(i);nav.append(a)}
  keeper('w');lean()};
const label=(t)=>{$('title').textContent=t;$('say').textContent=t};
const button=(t,f,cls='')=>{const b=document.createElement('button');b.className='b '+cls;b.textContent=t;b.onclick=f;nav.append(b);return b};
// «Guardar en el álbum»: el sobre pasa a Paint Time!, si está en este teléfono. Se
// llega por una dirección de la app, y a quien no la tiene le queda la página como
// estaba, con un renglón que lo dice. `?dev` es de la app que se instala a mano,
// que tiene la suya; `?ver`, de un sobre que la app mandó a abrir acá.
const Q=new URLSearchParams(location.search),APP=Q.has('dev')?['bliber-painttime-dev','com.bliber.painttime.dev']:['bliber-painttime','com.bliber.painttime'];
let noapp=Q.has('sin');if(noapp){Q.delete('sin');history.replaceState(null,'',location.pathname+(Q.size?'?'+[...Q.keys()].join('&'):'')+location.hash)}
const phone=()=>{const ua=navigator.userAgent;
  // Adentro de otra app (Instagram, Facebook) una dirección así da una pantalla de error.
  if(/; wv\)|FBA[NV]|Instagram|Line\//.test(ua))return null;
  return/android/i.test(ua)?'android':/iphone|ipad|ipod/i.test(ua)||(/macintosh/i.test(ua)&&navigator.maxTouchPoints>1)?'ios':null};
function keeper(cls=''){if(!linked||Q.has('ver')||!phone())return;
  const box=document.createElement('div'),put=(...k)=>box.replaceChildren(...k),note=t=>{const p=document.createElement('p');p.textContent=T(t);return p};
  box.id='keep';nav.append(box);if(noapp)return put(note('noapp'));
  const code=location.hash.slice(1).match(/^[0-9A-Za-z]+/)[0],link=`://sobre/${code}`;
  const droid=()=>{const back=location.origin+location.pathname+'?sin'+(Q.has('dev')?'&dev':'')+'#'+code;
    location.href=`intent${link}#Intent;scheme=${APP[0]};package=${APP[1]};S.browser_fallback_url=${encodeURIComponent(back)};end`};
  // Un iPhone sin la app pone un cartel de «dirección no válida», y no hay forma de
  // saberlo antes: se pregunta.
  const ask=()=>put(note('ask'),button(T('yes'),()=>location.href=APP[0]+link),button(T('no'),()=>{noapp=true;put(note('noapp'))},'w'));
  put(button(T('keep'),phone()=='android'?droid:ask,cls))}
// Papelitos con los colores del sobre: saltan de la rasgadura, caen y se van.
let burst=0;
function confetti(el=pack){if(calm)return;const c=$('bits'),g=c.getContext('2d'),q=Math.min(2,devicePixelRatio||1),r=el.getBoundingClientRect(),w=innerWidth,h=innerHeight,me=++burst;
  c.hidden=false;c.width=w*q;c.height=h*q;const tone=['#2fe0d0','#0fb5b0','#ff4f8b','#7b35c1','#ffffff','#ff5a4d','#3dbb57'],R=(a,b)=>a+Math.random()*(b-a),k=r.height/430;
  const bits=Array.from({length:70},(_,i)=>{const u=Math.random();return{x:r.left+r.width*u,y:r.top+r.height*.12,vx:(u-.5)*R(260,620)*k,vy:-R(260,680)*k,a:R(0,6.3),va:R(-7,7),f:R(0,6.3),vf:R(5,12),w:R(6,11)*k,h:R(9,15)*k,c:tone[i%7],s:R(0,6.3),late:R(0,.12)}});
  let was=performance.now();const t0=was;(function step(now){if(me!=burst)return;const dt=Math.min(.033,(now-was)/1000),t=(now-t0)/1000;was=now;g.setTransform(q,0,0,q,0,0);g.clearRect(0,0,w,h);
    if(t>2.8){c.hidden=true;return}
    for(const b of bits){if(t<b.late)continue;b.vx*=1-1.5*dt;b.vy+=(820*k-b.vy*1.9)*dt;b.x+=(b.vx+Math.sin(t*4+b.s)*28)*dt;b.y+=b.vy*dt;b.a+=b.va*dt;b.f+=b.vf*dt;
      g.save();g.globalAlpha=Math.max(0,Math.min(1,(2.8-t)/.7));g.translate(b.x,b.y);g.rotate(b.a);g.scale(1,Math.cos(b.f));g.fillStyle=b.c;g.fillRect(-b.w/2,-b.h/2,b.w,b.h);g.restore()}
    requestAnimationFrame(step)})(was)}
async function opened(){if(mode!='wait')return;mode='opening';$('hand').style.display='none';nav.replaceChildren();confetti();ribbon();
  const quick=calm?1:0,off=$('strip');
  off.animate([{transform:'none',opacity:1},{transform:'translate(40%,-60%) rotate(50deg)',opacity:0}],{duration:quick||700,easing:'ease-out',fill:'forwards'});
  // Con la conexión lenta puede rasgarlo antes de que lleguen las láminas.
  if(!cards.length){pack.style.transform='';label(T('wait'));try{await ready}catch{return offline()}label(T('rip'))}
  // Las cartas asoman del sobre y el sobre se va para abajo.
  deck.style.transition='none';
  deck.animate([{transform:'scale(.72) translateY(5%)'},{transform:'scale(.72) translateY(-34%)',offset:.42},{transform:'none'}],{duration:quick||1500,easing:'cubic-bezier(.4,0,.2,1)',fill:'both'});
  pack.animate([{transform:'none',opacity:1},{transform:'translateY(6%)',opacity:1,offset:.42},{transform:'translateY(130%) rotate(5deg)',opacity:1}],{duration:quick||1500,easing:'cubic-bezier(.4,0,.6,1)',fill:'forwards'}).onfinish=()=>{if(mode!='opening')return;pack.hidden=true;show(0)}}
function stackUp(){deck.replaceChildren(...faces.map((f,i)=>{const d=document.createElement('div');d.className='card';d.style.zIndex=20-i;d.append(f);return d}));lay()}
const N=()=>cards.length,slot=k=>{k=Math.min(k,4);return k?`translate(${k*2.2}%,${k*1.4}%) rotate(${k*2.2}deg) scale(${1-k*.02})`:'none'};
function lay(){[...deck.children].forEach((d,i)=>{const k=(i-now+N())%N();d.classList.toggle('live',mode=='cards'&&k==0);d.style.zIndex=20-k;d.style.pointerEvents=k?'none':'auto';if(k||mode!='cards')d.style.transform=slot(mode=='cards'?k:0)})}
// La carta que sale va para el lado del dedo y vuelve por abajo del mazo.
function around(d,from,to,x){if(calm)return;const side=x>0?1:-1,away=`translate(${side*104}%,2%) rotate(${side*7}deg)`;
  d.animate([{transform:`translate(${x*.55}px,0%) rotate(${x*.02}deg)`,zIndex:40,easing:'ease-out'},{transform:away,zIndex:40,offset:.48},{transform:away,zIndex:0,offset:.481,easing:'ease-in-out'},{transform:slot(to),zIndex:0}],{duration:520})}
function show(i,step=0,x=0){const was=now,prev=deck.children[now];if(prev.firstChild===glc)glc.replaceWith(faces[now]);
  mode='cards';now=i;slide=0;deck.hidden=false;$('grid').hidden=true;lay();
  if(step>0&&N()>1)around(prev,0,N()-1,x);
  deck.children[i].replaceChildren(glc);if(i==N()-1)seen=true;
  $('title').textContent=T('of',{i:i+1,n:N()});$('say').textContent=cards[i].name;
  if(!calm){aim=[.5,-.3];tilt=[-.5,.3];setTimeout(()=>{if(!held)aim=[0,0]},650)}
  nav.replaceChildren();saver(i);const end=i==N()-1&&!ringed;
  if(seen)button(T('all'),()=>all(),end?'':'w');if(!end&&N()>1)button(T('next'),()=>next());lean()}
const next=(x=0)=>now==N()-1&&!ringed?all(x):show((now+1)%N(),1,x);
let spots=[];
function fan(){const g=$('grid'),big=parseFloat(document.documentElement.style.getPropertyValue('--cw')),r=stage.getBoundingClientRect(),n=N(),w=Math.min(r.width*.43,r.height*.5,300),step=n<2?0:Math.min(w*.95,(r.width-w*1.22)/(n-1)),turn=n<2?0:Math.min(8,26/(n-1));
  spots=[...g.children].map((b,i)=>{const k=i-(n-1)/2,at={x:k*step,y:(k*k-(n-1)**2/8)*w*.055,turn:k*turn,w,z:w/big};b.style.setProperty('--at',`translate(-50%,-50%) translate(${at.x}px,${at.y}px) rotate(${at.turn}deg) scale(${at.z})`);return at})}
// El mazo se abre en abanico: cada carta sale de donde estaba, con su tamaño,
// y la de arriba sigue desde donde la soltó el dedo, enderezándose.
function all(x=0){const g=$('grid'),from=deck.getBoundingClientRect(),cw=from.width,top=now,[ta,tb]=tilt;if(deck.children[now]?.firstChild===glc)glc.replaceWith(faces[now]);mode='all';ringed=true;deck.hidden=true;g.hidden=false;
  g.replaceChildren(...cards.map((c,i)=>{const b=document.createElement('button');b.setAttribute('aria-label',c.name);const k=cv(W,H);k.getContext('2d').drawImage(faces[i],0,0);b.append(k);b.onclick=()=>pick(i,b);return b}));
  label(who?T('pack',{who}):T('yours'));nav.replaceChildren();keeper();button(T('again'),restart,'w');
  size();fan();if(calm)return;const r=stage.getBoundingClientRect(),dx=from.left+from.width/2-r.left-r.width/2,dy=from.top+from.height/2-r.top-r.height/2,ms=850;
  [...g.children].forEach((b,i)=>{const p=spots[i],k=(i-top+N())%N(),q=Math.min(k,4),z=cw*p.z/p.w,me=i==top;
    const pose=(x,y,z,u,v,t,s,a,c)=>`translate(-50%,-50%) translate(${x}px,${y}px) scale(${z}) translate(${u}%,${v}%) rotate(${t}deg) scale(${s}) perspective(1100px) rotateY(${a}deg) rotateX(${c}deg)`;
    b.animate([{transform:pose(dx+(me?x*.55:0),dy,z,q*2.2,q*1.4,me?x*.02:q*2.2,1-q*.02,me?ta*12:0,me?-tb*10:0)},{transform:pose(p.x,p.y,1,0,0,p.turn,p.z,0,0)}],{duration:ms,easing:'cubic-bezier(.45,0,.2,1)'});
    b.animate([{zIndex:20-k},{zIndex:i+1}],{duration:200,easing:'step-end'})});
  // El brillo de la de arriba también vuelve a su lugar, sin saltar.
  const g2=g.children[top].firstChild.getContext('2d'),t0=performance.now();(function ease(t){if(mode!='all')return;const u=Math.min(1,Math.max(0,(t-t0)/ms)),v=(1-u)**2;draw(top,ta*v,tb*v);g2.clearRect(0,0,W,H);g2.drawImage(glc,0,0);if(u<1)requestAnimationFrame(ease)})(t0)}
// Y al revés: la elegida crece desde su lugar en el abanico hasta el mazo.
function pick(i,b){const q=b.getBoundingClientRect(),{w,turn}=spots[i];show(i);size();if(calm)return;
  const d=stage.getBoundingClientRect(),dx=q.left+q.width/2-d.left-d.width/2,dy=q.top+q.height/2-d.top-d.height/2;
  deck.animate([{transform:`translate(${dx}px,${dy}px) scale(${w/deck.offsetWidth}) rotate(${turn}deg)`},{transform:'translate(0px,0px) scale(1) rotate(0deg)'}],{duration:480,easing:'cubic-bezier(.3,0,.2,1)'})}
function restart(){for(const e of[pack,deck,$('strip')])e.getAnimations().forEach(a=>a.cancel());mode='wait';burst++;$('bits').hidden=true;tear=0;now=0;seen=ringed=false;aim=[0,0];held=null;
  nav.replaceChildren();$('grid').hidden=true;deck.hidden=false;pack.hidden=false;deck.style.transform='scale(.72)';lay();$('hand').style.display='';wrap();ribbon();label(T('rip'));store()}
// La especial va última en el sobre, para que sea la sorpresa.
async function build(){const c=[],all=[...recipe].sort((x,y)=>(x[3]?1:0)-(y[3]?1:0)),got=await Promise.all(all.map(load));
  // Entre carta y carta se deja respirar a la pantalla: el sobre se ve y se mueve.
  const breathe=()=>new Promise(r=>setTimeout(r,30));
  for(const[i,r]of all.entries()){await breathe();c.push(await paint(r,got[i]))}
  const f=[],before=losses;for(const i of c.keys()){await breathe();cards=c;f.push(still(i));cards=[]}
  cards=c;shown=-1;faces=f;if(losses!=before&&!lost)redraw();now=0;stackUp()}
// Guardar: la carta sola, en un PNG, con el nombre de la app abajo.
async function picture(i){const c=cv(1000,1330),g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,1000,1330);g.fillStyle='#ffc933';g.fillRect(40,40,920,1130);
  g.save();g.shadowColor='#7a4a0070';g.shadowBlur=30;g.shadowOffsetY=12;g.drawImage(faces[i],92,75,848*.96,1060);g.restore();
  const t=toucan,n=mark;g.drawImage(t,44,1186,126*t.width/t.height,126);g.drawImage(n,196,1190,118*n.width/n.height,118);
  return new Promise(r=>c.toBlob(r,'image/png'))}
function saver(i){const b=button(T('save'),async()=>{b.disabled=true;const name=T('file')+'-'+(i+1)+'.png';let said=T('save');
    try{const data=await picture(i),f=new File([data],name,{type:'image/png'});
      if(navigator.canShare?.({files:[f]})&&matchMedia('(pointer:coarse)').matches){await navigator.share({files:[f]});said=T('done')}
      else{const a=document.createElement('a'),u=URL.createObjectURL(data);a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),9000);said=T('saved')}}catch(e){said=e?.name=='AbortError'?T('save'):T('unsaved')}
    b.textContent=said;b.disabled=false;setTimeout(()=>b.textContent=T('save'),2200)},'w')}
// El sensor, medido desde cómo se tiene el teléfono al empezar.
let rest=null,sensing=false,refused=false;
const ask=()=>window.DeviceOrientationEvent?.requestPermission||window.DeviceMotionEvent?.requestPermission;
const feel=e=>{if(e.beta==null||e.gamma==null)return;if(!sensing){sensing=true;$('lean')?.remove()}
  const R=Math.PI/180,x=Math.cos(e.beta*R)*Math.sin(e.gamma*R),y=Math.sin(e.beta*R),q=(window.orientation??screen.orientation?.angle??0)*R;
  const g=[x*Math.cos(q)+y*Math.sin(q),y*Math.cos(q)-x*Math.sin(q)];rest??=g;rest=rest.map((r,k)=>r+(g[k]-r)*.0012);
  if(!held&&(mode=='cards'||mode=='wait'))aim=g.map((v,k)=>Math.max(-1,Math.min(1,(v-rest[k])*2.8)))};
// iPhone pide permiso, y solo en el instante de un toque. En los demás el sensor
// ya anda solo: el botón sale recién si pasó un momento sin noticias suyas.
function lean(){if(!probed||sensing||refused||calm||!ask()||!matchMedia('(pointer:coarse)').matches||$('lean'))return;
  const no=()=>{refused=true;const b=$('lean');if(b){b.disabled=true;b.textContent=T('nolean')}};
  const b=button(T('lean'),()=>{
    // Sin ninguna espera entre el toque y este pedido.
    let r;try{r=ask().call(window.DeviceOrientationEvent.requestPermission?DeviceOrientationEvent:DeviceMotionEvent)}catch{return no()}
    r.then(v=>{if(v!='granted')return no();setTimeout(()=>{if(!sensing)no()},1500)}).catch(no)},'w');b.id='lean'}
let probed=false;if(!calm&&matchMedia('(pointer:coarse)').matches){addEventListener('deviceorientation',feel);setTimeout(()=>{probed=true;if(mode=='wait'||mode=='cards')lean()},700)}

let held=null;
stage.addEventListener('pointerdown',e=>{if(mode!='wait'&&mode!='cards')return;held={x:e.clientX,y:e.clientY,t0:tear,at:performance.now()};
  // Rasga solo si empieza en la franja de arriba, y no más allá de la rasgadura.
  if(mode=='wait'){const q=pack.getBoundingClientRect(),u=(e.clientX-q.left)/q.width,v=(e.clientY-q.top)/q.height;held.rip=v>-.1&&v<.3&&u>-.15&&u<Math.min(.8,tear+.45)}stage.setPointerCapture(e.pointerId)});
stage.addEventListener('pointermove',e=>{const r=stage.getBoundingClientRect();
  if(mode=='wait'){aim=[(e.clientX-r.left)/r.width*2-1,(e.clientY-r.top)/r.height*2-1].map(v=>v*.6);
    if(held){const q=pack.getBoundingClientRect(),go=e.clientX-held.x,off=Math.abs(e.clientY-held.y),t=held.t0+(go-8)/(q.width*.72);
      // De izquierda a derecha, más o menos derecho.
      if(held.rip&&go>8&&off<Math.max(40,go*.7)&&t>tear){tear=Math.min(1,t);$('hand').style.display='none';ribbon();if(tear>=1){held=null;opened()}}}}
  else if(mode=='cards'){const w=deck.offsetWidth;if(held){slide=e.clientX-held.x;aim=[slide/w*2,(e.clientY-held.y)/w*2].map(v=>Math.max(-1,Math.min(1,v)))}
    else if(e.pointerType=='mouse')aim=[(e.clientX-r.left-r.width/2)/w*1.6,(e.clientY-r.top-r.height/2)/w*1.3].map(v=>Math.max(-1,Math.min(1,v)))}});
const drop=()=>{if(!held)return;const fast=performance.now()-held.at<350,s=slide,w=deck.offsetWidth;held=null;if(mode=='wait'){if(tear<.15){tear=0;ribbon();$('hand').style.display=''}return}
  slide=0;aim=[0,0];if(mode!='cards'||N()<2||Math.abs(s)<w*(fast?.12:.32))return;
  next(s)};
stage.addEventListener('pointerup',drop);stage.addEventListener('pointercancel',drop);stage.addEventListener('pointerleave',()=>{if(!held&&!sensing)aim=[0,0]});
pack.addEventListener('click',e=>{if(e.detail==0&&mode=='wait'){tear=1;opened()}});
addEventListener('keydown',e=>{if(mode!='cards'||N()<2)return;if(e.key=='ArrowRight')next();if(e.key=='ArrowLeft')next(1)});
new ResizeObserver(()=>{size();if(mode=='all')fan()}).observe(stage);
// Todo descansa a los 20 segundos sin toques ni movimiento, y el destello solo,
// que no necesita más, va a 30 cuadros por segundo.
let awake=0,was=0,drawn='';for(const e of['pointerdown','pointermove','keydown'])addEventListener(e,()=>awake=performance.now(),{passive:true});
function tick(t){const go=[0,1].map(k=>(aim[k]-tilt[k])*.12);tilt=tilt.map((v,k)=>v+go[k]);const[a,b]=tilt,moving=Math.abs(go[0])+Math.abs(go[1])>.0012;if(moving&&sensing)awake=Math.max(awake,t-15000);
  if(mode=='wait')pack.style.transform=calm?'':`rotateY(${a*10}deg) rotateX(${-b*8}deg)`;
  else if(mode=='cards'&&!document.hidden){const alive=cards[now].shiny&&!calm&&t-awake<20000,pose=[now,a.toFixed(3),b.toFixed(3),slide|0].join();
    if(pose!=drawn||shown!=now||(alive&&t-was>32)){if(alive)clock+=Math.min(50,t-was);was=t;drawn=pose;draw(now,a,b);
      const d=deck.children[now];if(d)d.style.transform=`perspective(1100px) translateX(${slide*.55}px) rotateZ(${slide*.02}deg)`+(calm?'':` rotateY(${a*12}deg) rotateX(${-b*10}deg)`)}}
  requestAnimationFrame(tick)}
addEventListener('hashchange',()=>location.reload());
const sorry=t=>{mode='sorry';label(t);$('title').style.fontSize='clamp(26px,6vmin,40px)';pack.hidden=deck.hidden=true;nav.replaceChildren();document.body.dataset.ready=1};
const offline=()=>{sorry(T('offline'));button(T('retry'),()=>location.reload())};
let ready;
(async()=>{size();label(T('rip'));pack.setAttribute('aria-label',T('rip'));
  if(broken)return sorry(T('broken'));if(!gl)return sorry(T('old'));
  pack.style.visibility='hidden';
  try{await Promise.race([Promise.all([document.fonts.load('600 40px Fredoka'),document.fonts.load('40px "Gochi Hand"'),document.fonts.load('40px "Lilita One"')]),new Promise(r=>setTimeout(r,2500))])}catch{}
  try{[toucan,name,mark,flakes]=await Promise.all(['tucan','nombre','nombre-linea','destellos'].map(f=>pic(file(`marca/${f}.webp`))))}catch{return offline()}
  stamp=seal();light();wrap();ribbon();store();deck.style.transform='scale(.72)';pack.style.visibility='';requestAnimationFrame(tick);
  // El sobre ya se ve y se puede rasgar mientras llegan sus láminas.
  ready=build();ready.then(()=>document.body.dataset.ready=1,e=>{console.warn(e);if(mode=='wait')offline()})})();
})();
