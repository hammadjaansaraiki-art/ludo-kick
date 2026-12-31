// Firebase for Ludo Kick: sign in and cloud save. The keys below are public by design; the rules in firestore.rules protect the data.
import {initializeApp} from 'firebase/app';
import {getAuth,GoogleAuthProvider,signInWithPopup,signInWithCredential,signInWithEmailAndPassword,createUserWithEmailAndPassword,sendPasswordResetEmail,onAuthStateChanged,signOut,deleteUser} from 'firebase/auth';
import {getFirestore,doc,getDoc,deleteDoc,writeBatch,setDoc,serverTimestamp} from 'firebase/firestore/lite';
import {getDatabase,ref,child,push,set,get,remove,onValue,onChildAdded,onChildChanged,onChildRemoved,onDisconnect,serverTimestamp as now,goOnline,goOffline} from 'firebase/database';
const app=initializeApp(__CONFIG__),auth=getAuth(app),db=getFirestore(app),g=new GoogleAuthProvider();g.setCustomParameters({prompt:'select_account'});
const user=u=>doc(db,'users',u),id=p=>doc(db,'ids',p),row=d=>({pid:d.pid,name:d.name,coins:d.coins,xp:d.xp,data:d.data,rev:d.rev,ban:false,at:serverTimestamp()});
/* Online rooms. A room holds who is here (p) and short-lived messages (e). Everybody writes only under an own key that starts with
   the account's id, and Firebase wipes that key by itself when the phone loses its connection. */
const rt=getDatabase(app,'https://ludo-kick-default-rtdb.asia-southeast1.firebasedatabase.app');goOffline(rt);let open=0;
async function join(name){
  const u=auth.currentUser;if(!u)throw{code:'signin'};open++;goOnline(rt);
  const root=ref(rt,'rooms/'+name),key=u.uid+'_'+Math.random().toString(36).slice(2,8),myP=child(root,'p/'+key),myE=child(root,'e/'+key),H={},P={},F=[],off=[],mine={};let shown=false,gone=false,skew=0,since=0;
  const quit=()=>{if(gone)return;gone=true;off.forEach(f=>f());Object.values(P).forEach(p=>p.off());setTimeout(()=>{if(--open<1){open=0;goOffline(rt)}},1500)};
  try{await Promise.race([get(child(root,'p')),new Promise((_,n)=>setTimeout(n,12000,{code:'slow'}))])}catch(e){quit();throw e}
  off.push(onValue(ref(rt,'.info/serverTimeOffset'),s=>{skew=s.val()||0}));since=Date.now()+skew-1500;
  const put=()=>set(myP,{d:JSON.stringify(mine),at:now()}).catch(()=>{}),fire=c=>{const peers=Object.values(P).map(p=>p.q);F.forEach(f=>f({peers,joined:[],left:[],updated:[],...c}))};
  const read=s=>{try{return JSON.parse(s.val().d)||{}}catch{return{}}},tell=(peer,t,data)=>(H[t]||[]).forEach(f=>f({peer,sameTab:peer===key,data}));
  off.push(onValue(ref(rt,'.info/connected'),s=>{if(s.val()&&!gone){onDisconnect(myE).remove();onDisconnect(myP).remove();if(shown)put()}}));
  off.push(onChildAdded(child(root,'p'),s=>{const k=s.key,q={peer:k,presence:read(s)};P[k]?.off();P[k]={q,off:k===key?()=>{}:onChildAdded(child(root,'e/'+k),m=>{const v=m.val();if(!v||v.at<since)return;let d;try{d=JSON.parse(v.d)}catch{return}tell(k,v.t,d)})};fire({joined:[{...q,sameTab:k===key}]})}));
  off.push(onChildChanged(child(root,'p'),s=>{const p=P[s.key];if(p){p.q={peer:s.key,presence:read(s)};fire({updated:[p.q]})}}));
  off.push(onChildRemoved(child(root,'p'),s=>{const p=P[s.key];if(p){p.off();delete P[s.key];fire({left:[p.q]})}}));
  return{on:(t,f)=>{(H[t]??=[]).push(f)},onPeers:f=>{F.push(f)},peers:()=>Object.values(P).map(p=>p.q),
    presence:async d=>{Object.assign(mine,d);shown=true;await put()},
    emit:async(t,d)=>{if(gone)return;setTimeout(tell,0,key,t,d);const m=push(myE);await set(m,{t,d:JSON.stringify(d),at:now()});setTimeout(()=>{if(!gone)remove(m).catch(()=>{})},15000)},
    leave:async()=>{if(gone)return;quit();await Promise.allSettled([remove(myP),remove(myE),onDisconnect(myP).cancel(),onDisconnect(myE).cancel()])}};
}
window.FB={
  room:{join},
  config:()=>getDoc(doc(db,'app','config')).then(s=>s.exists()?s.data():{}), // the owner's settings, open for everybody to read
  onUser:f=>onAuthStateChanged(auth,f),google:async()=>window.LK?signInWithCredential(auth,GoogleAuthProvider.credential(await LK.google())):signInWithPopup(auth,g),login:(e,p)=>signInWithEmailAndPassword(auth,e,p),join:(e,p)=>createUserWithEmailAndPassword(auth,e,p),
  forgot:e=>sendPasswordResetEmail(auth,e),out:()=>signOut(auth),
  load:u=>getDoc(user(u)).then(s=>s.exists()?s.data():null),
  first:(u,d)=>{const b=writeBatch(db);b.set(id(d.pid),{uid:u});b.set(user(u),row(d));return b.commit()}, // the ID and the account are made together, so an ID can never belong to two people
  contact:(u,email)=>setDoc(doc(db,'contacts',u),{email,at:serverTimestamp()}), // so the owner can help this player; nobody else can read it
  save:(u,d)=>setDoc(user(u),row(d)),
  report:(who,name,why)=>{const by=auth.currentUser.uid;return setDoc(doc(db,'reports',by+'_'+who),{by,who,name:String(name).slice(0,14),why,at:serverTimestamp()})}, // one report for each pair of players; only admins can read them
  remove:async(u,p)=>{const c=auth.currentUser;if(Date.now()-Date.parse(c.metadata.lastSignInTime)>24e4)throw{code:'auth/requires-recent-login'};const b=writeBatch(db);b.delete(id(p));b.delete(user(u));await b.commit();await deleteDoc(doc(db,'contacts',u)).catch(()=>{});await deleteUser(c)}
};
