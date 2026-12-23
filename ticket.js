// Lee la foto de un ticket dentro del teléfono (no se envía a ningún servidor) y propone el gasto.
{
const GIROS=[
[/uber ?eats|rappi|didi ?food|fonda|restaur|\brest\b|caf[eé]|coffee|starbucks|globo|pizza|burger|mcdonald|carls|\bkfc\b|taco|taquer|sushi|panader|pasteler|\bvips\b|\btoks\b|sanborns|cocina|marisc|helad|nieve/i,'Comida fuera','libres'],
[/\bgas\b|gasol|magna|pemex|\bshell\b|\bmobil\b|refaccion|autozone|estacionam|parking|caseta|\biave\b|telepeaje/i,'Coche','corriente'],
[/farmacia|benavides|similares|hospital|laborator|dental|[oó]ptica|doctor/i,'Salud','corriente'],
[/petco|veterin|mascota|\bkota\b|croqueta/i,'Perros','corriente'],
[/telcel|at ?& ?t|movistar|\bbait\b|izzi|telmex|totalplay/i,'Celulares','corriente'],
[/netflix|spotify|disney|\bhbo\b|google|openai|chatgpt|linkedin|youtube/i,'Suscripciones','corriente'],
[/wal-?mart|bodega|soriana|chedraui|costco|aurrer|\bsams?\b|la comer|city market|fresko|\bheb\b|s[uú]per ?(mercado|center|ama)?\b/i,'Súper','corriente'],
[/\buber\b|\bdidi\b|cabify|\bmetro\b|\bado\b|autobus/i,'Transporte','corriente'],
[/cin[eé]polis|cinemex|ticketmaster|\bbar\b|hotel/i,'Salidas','libres'],
[/\bzara\b|\bh ?& ?m\b|bershka|pull ?& ?bear|stradivarius|liverpool|palacio de hierro|nike|adidas/i,'Otro','libres'],
[/oxxo|7-?eleven|circle k/i,'Otro','corriente']];
const MES={ene:1,feb:2,mar:3,abr:4,may:5,jun:6,jul:7,ago:8,sep:9,oct:10,nov:11,dic:12};
const pad=n=>String(n).padStart(2,'0'),iso=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const montos=l=>[...l.replace(/(\d)\s*([.,])\s*(\d{2})(?!\d)/g,'$1$2$3').matchAll(/(?<![\d.,])(\d{1,3}(?:[., ]\d{3})+|\d+)[.,](\d{2})(?![\d%])/g)].map(m=>+(m[1].replace(/\D/g,'')+'.'+m[2])).filter(n=>n>0&&n<200000);
const plano=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/(?<=[a-z])0|0(?=[a-z])/g,'o').replace(/(?<=[a-z])1|1(?=[a-z])/g,'l');
function lee(texto,hoy=new Date(),tarjetas=[]){
  const L=texto.split('\n').map(s=>s.trim()).filter(Boolean),P=L.map(plano),r={seguro:false};
  const junto=i=>{const a=montos(L[i]);return a.length?a:/\d/.test(L[i])?[]:montos(L[i+1]||'')};
  const busca=re=>{for(let i=L.length-1;i>=0;i--)if(re.test(P[i])&&!/sub ?-?tota|articul|ahorr|descuent|punto|total (de )?iva|impuest|piezas|propina/.test(P[i])){const a=junto(i);if(a.length)return a[a.length-1]}};
  const total=busca(/\bt[o0]ta[l1i]\b/)??busca(/a pagar|importe total|neto/),dado=busca(/efectiv|recibid/),cambio=busca(/cambio/);
  const calc=dado&&cambio!=null&&dado>cambio?Math.round((dado-cambio)*100)/100:null;
  if(total){r.monto=total;r.seguro=true;if(calc&&calc!==total&&dado!==total||/propina/.test(P.join(' ')))r.seguro=false}
  else if(calc)r.monto=calc;
  else{const t=L.flatMap(montos);if(t.length)r.monto=Math.max(...t)}
  for(const s of P){let m=s.match(/\b(\d{1,2})[\/.-](\d{1,2})[\/.-](20\d{2}|\d{2})\b/),d;
    if(m)d=new Date(+m[3]<100?2000+ +m[3]:+m[3],m[2]-1,m[1]);
    else if((m=s.match(/\b(\d{1,2})[\s\/.-]*(?:de )?(ene|feb|mar|abr|may|jun|jul|ago|sep|oct|nov|dic)[a-z]*[\s\/.-]*(?:de )?(20\d{2}|\d{2})\b/)))d=new Date(+m[3]<100?2000+ +m[3]:+m[3],MES[m[2]]-1,m[1]);
    else if((m=s.match(/\b(20\d{2})-(\d{2})-(\d{2})\b/)))d=new Date(m[1],m[2]-1,m[3]);
    if(d&&!isNaN(d)&&d<=hoy&&hoy-d<90*864e5){r.fecha=iso(d);break}}
  // Primero el encabezado (nombre de la tienda); si no dice nada, el resto del ticket.
  const cab=L.slice(0,6).join('\n'),g=GIROS.find(x=>x[0].test(cab))||GIROS.find(x=>x[0].test(texto));
  r.cat=g?g[1]:'Otro';r.frasco=g?g[2]:'corriente';
  const linea=L.slice(0,6).find(s=>g&&g[0].test(s))||L.slice(0,8).find(s=>(s.match(/[a-záéíóúñ]/gi)||[]).length>=4&&!/rfc|r\.f\.c|ticket|regimen|tel[:.]|fecha|calle|av\.|c\.p|sucursal|bienvenid/i.test(s));
  if(linea)r.nota=linea.replace(/[^\p{L}\p{N} &.'-]/gu,'').replace(/\s+/g,' ').trim().toLowerCase().replace(/(^|\s)(\S)/g,(a,b,c)=>b+c.toUpperCase()).slice(0,40);
  const todo=P.join('\n'),t=tarjetas.find(t=>t.fin&&new RegExp('(?<!\\d)'+t.fin+'(?!\\d)').test(L.filter((l,i)=>/[*x•#]{2,}|tarj|cta|cuenta|card|visa|master|credit/i.test(P[i])).join('\n')));
  if(t)r.con=t.id;else if((dado||cambio!=null)&&!/tarjeta|credito|debito|visa|master/.test(todo))r.con='ef';else if(/debito/.test(todo)&&!/credito/.test(todo))r.con='ef';
  return r}
// Empareja la luz y quita sombras para que el texto resalte.
async function prepara(f){
  const b=await createImageBitmap(f,{imageOrientation:'from-image'}),k=Math.min(1,2200/Math.max(b.width,b.height),1500/Math.min(b.width,b.height)),w=Math.round(b.width*k),h=Math.round(b.height*k);
  const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(b,0,0,w,h);b.close();
  const s=document.createElement('canvas');s.width=Math.max(1,w>>5);s.height=Math.max(1,h>>5);const y=s.getContext('2d');y.imageSmoothingQuality='high';y.drawImage(c,0,0,s.width,s.height);
  const o=document.createElement('canvas');o.width=w;o.height=h;const z=o.getContext('2d',{willReadFrequently:true});z.imageSmoothingQuality='high';z.drawImage(s,0,0,w,h);
  const a=x.getImageData(0,0,w,h),q=z.getImageData(0,0,w,h).data,d=a.data,G=(v,i)=>v[i]*.3+v[i+1]*.59+v[i+2]*.11;
  for(let i=0;i<d.length;i+=4){const v=Math.max(0,Math.min(255,(G(d,i)/Math.max(20,G(q,i))-.45)*380));d[i]=d[i+1]=d[i+2]=v}
  x.putImageData(a,0,0);return c}
let obrero,avance=()=>{};
const carga=()=>obrero??=(async()=>{if(!window.Tesseract)await new Promise((ok,mal)=>{const s=document.createElement('script');s.src='ocr/tesseract.min.js';s.onload=ok;s.onerror=mal;document.head.append(s)});
  const u=new URL('ocr/',location.href).href,w=await Tesseract.createWorker('spa',1,{workerPath:u+'worker.min.js',corePath:u,langPath:u,workerBlobURL:false,logger:m=>avance(m.status==='recognizing text'?m.progress:0)});
  await w.setParameters({tessedit_pageseg_mode:'4',preserve_interword_spaces:'1'});return w})().catch(e=>{obrero=null;throw e});
window.ticket={lee,async foto(f,tarjetas,p){const w=await carga();avance=p||avance;const{data}=await w.recognize(await prepara(f));return lee(data.text,new Date(),tarjetas)}};
}
