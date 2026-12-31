// The owner's panel. Being on this page gives nobody any power: the database rules only accept changes from people listed in "admins".
import {initializeApp} from 'firebase/app';
import {getAuth,GoogleAuthProvider,signInWithPopup,signInWithCredential,signInWithEmailAndPassword,onAuthStateChanged,signOut,sendPasswordResetEmail} from 'firebase/auth';
import {getFirestore,doc,collection,getDoc,getDocs,getCount,query,where,orderBy,limit,writeBatch,serverTimestamp,Timestamp} from 'firebase/firestore/lite';
const app=initializeApp(__CONFIG__),auth=getAuth(app),db=getFirestore(app),users=collection(db,'users'),list=async q=>(await getDocs(q)).docs.map(d=>({id:d.id,...d.data()}));
const logged=(b,what)=>{b.set(doc(collection(db,'log')),{by:auth.currentUser.uid,what:what.slice(0,300),at:serverTimestamp()});return b.commit()};
window.AD={
  onUser:f=>onAuthStateChanged(auth,f),google:()=>signInWithPopup(auth,new GoogleAuthProvider()),token:t=>signInWithCredential(auth,GoogleAuthProvider.credential(t)),login:(e,p)=>signInWithEmailAndPassword(auth,e,p),out:()=>signOut(auth),forgot:e=>sendPasswordResetEmail(auth,e),
  isAdmin:u=>getDoc(doc(db,'admins',u)).then(s=>s.exists()),
  config:()=>getDoc(doc(db,'app','config')).then(s=>s.exists()?s.data():{}),
  setConfig:(c,what)=>{const b=writeBatch(db);b.set(doc(db,'app','config'),c);return logged(b,what)},
  counts:async()=>{const n=q=>getCount(q).then(s=>s.data().count),since=h=>query(users,where('at','>=',Timestamp.fromMillis(Date.now()-h*36e5)));return Promise.all([n(users),n(since(24)),n(since(168)),n(query(users,where('ban','==',true)))])},
  contact:u=>getDoc(doc(db,'contacts',u)).then(s=>s.exists()?s.data().email:''),
  reset:async(p,email)=>{await sendPasswordResetEmail(auth,email);await logged(writeBatch(db),`${p.pid} password link sent`)},
  recent:()=>list(query(users,orderBy('at','desc'),limit(20))),
  find:async t=>{if(t.includes('@')){const l=await list(query(collection(db,'contacts'),where('email','==',t.toLowerCase()),limit(5)));return(await Promise.all(l.map(c=>getDoc(doc(db,'users',c.id))))).filter(s=>s.exists()).map(s=>({id:s.id,...s.data()}))}
    const n=t.replace(/\s/g,'');return /^\d{10}$/.test(n)?list(query(users,where('pid','==',n),limit(5))):list(query(users,orderBy('name'),where('name','>=',t),where('name','<',t+'\uf8ff'),limit(20)))},
  edit:(p,ch,what)=>{const b=writeBatch(db);b.update(doc(db,'users',p.id),{...ch,rev:(p.rev||0)+1});return logged(b,what)},
  reports:()=>list(query(collection(db,'reports'),orderBy('at','desc'),limit(50))),
  player:u=>getDoc(doc(db,'users',u)).then(s=>s.exists()?{id:s.id,...s.data()}:null),
  done:r=>{const b=writeBatch(db);b.delete(doc(db,'reports',r.id));return logged(b,`report closed: ${r.name}, ${r.why}`)},
  log:()=>list(query(collection(db,'log'),orderBy('at','desc'),limit(20)))
};
