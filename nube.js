// Conecta la app con Firebase: inicio de sesión con Google y datos privados por usuario.
{
const cfg=window.FIREBASE_CONFIG,COLS=['frascos','deudas','movs','config','avisos'];
let auth,fs;
if(cfg){
  firebase.initializeApp(cfg);auth=firebase.auth();fs=firebase.firestore();auth.languageCode='es';
  if(window.EMULADOR){auth.useEmulator('http://127.0.0.1:9099',{disableWarnings:true});fs.useEmulator('127.0.0.1',8080)}
  fs.enablePersistence({synchronizeTabs:true}).catch(()=>{});
}
// Sin internet Firestore guarda en el teléfono y sube después: no se bloquea la pantalla esperando.
const espera=p=>{let tarde=false;p.catch(e=>{if(tarde)window.dispatchEvent(new CustomEvent('nube-error',{detail:e}))});
  return Promise.race([p,new Promise(r=>setTimeout(()=>{tarde=true;r()},navigator.onLine?6000:300))])};
const doc=r=>({id:r.id,set:d=>espera(r.set(d)),update:d=>espera(r.update(d)),delete:()=>espera(r.delete())});
const abre=uid=>{const b=fs.collection('usuarios').doc(uid);return{
  doc:p=>doc(fs.doc(b.path+'/'+p)),
  collection:c=>({doc:i=>doc(i?b.collection(c).doc(i):b.collection(c).doc()),
    add:async d=>{const r=doc(b.collection(c).doc());await r.set(d);return r},
    onSnapshot:(ok,mal)=>b.collection(c).onSnapshot({includeMetadataChanges:true},ok,mal)})}};
window.nube={
  lista:!!cfg,
  sesion:f=>auth.onAuthStateChanged(f),
  entrar:()=>auth.signInWithPopup(new firebase.auth.GoogleAuthProvider()),
  salir:()=>auth.signOut(),
  abre,
  // Avisos del banco que deja la tarea de Gmail. Si las reglas aún no lo permiten, no pasa nada.
  buzon:(desde,f)=>fs.collection('buzon').where('fecha','>=',desde).onSnapshot(q=>f(q.docs.map(d=>({id:d.id,...d.data()}))),()=>{}),
  recibe:(uid,id,docs)=>fs.runTransaction(async t=>{const b='usuarios/'+uid+'/',r=fs.doc(b+'avisos/'+id);if((await t.get(r)).exists)return false;Object.entries(docs).forEach(([k,v])=>t.set(fs.doc(b+k),v));return true}),
  // Carga un respaldo {"coleccion/id": {...}} solo si la cuenta está vacía.
  async importa(uid,o){
    const L=Object.entries(o||{}),id=/^[\w-]{1,100}$/;
    if(!L.length||L.length>450||!L.every(([k,v])=>{const p=k.split('/');return p.length===2&&COLS.includes(p[0])&&id.test(p[1])&&v&&typeof v==='object'&&!Array.isArray(v)})||!L.some(([k])=>k.startsWith('frascos/')))throw{ui:'Ese archivo no es un respaldo de Mis frascos.'};
    const b=fs.collection('usuarios').doc(uid);
    if(!(await b.collection('frascos').limit(1).get({source:'server'})).empty)throw{ui:'Ya tienes datos guardados; no se cambió nada.'};
    const w=fs.batch();L.forEach(([k,v])=>w.set(fs.doc(b.path+'/'+k),v));await w.commit()}
};
// La app se actualiza sola: busca versión nueva al abrir y al volver a ella, y recarga cuando no interrumpe nada.
if('serviceWorker'in navigator&&(location.protocol==='https:'||location.hostname==='localhost')){
  const sw=navigator.serviceWorker,$q=s=>document.querySelector(s);let habia=!!sw.controller,ult=Date.now(),va=false;
  const ocupada=()=>$q('dialog[open]')||$q('#entrar')||$q('#resp')||$q('#toast:not([hidden])');
  const recarga=()=>{if(ocupada())return setTimeout(recarga,1500);sessionStorage.setItem('nueva','1');location.reload()};
  sw.addEventListener('controllerchange',()=>{if(!habia){habia=true;return}if(!va){va=true;recarga()}});
  sw.register('sw.js',{updateViaCache:'none'}).then(r=>{
    const busca=()=>{if(document.visibilityState==='visible'&&Date.now()-ult>6e4){ult=Date.now();r.update().catch(()=>{})}};
    document.addEventListener('visibilitychange',busca);setInterval(busca,6e5)}).catch(()=>{});
}
}
