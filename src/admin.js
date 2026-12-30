// The owner's panel. Being on this page gives nobody any power: the database rules only accept changes from people listed in "admins".
import {initializeApp} from 'firebase/app';
import {getAuth,GoogleAuthProvider,signInWithPopup,signInWithEmailAndPassword,onAuthStateChanged,signOut} from 'firebase/auth';
import {getFirestore,doc,collection,getDoc,getDocs,getCount,query,where,orderBy,limit,writeBatch,serverTimestamp,Timestamp} from 'firebase/firestore/lite';
const app=initializeApp(__CONFIG__),auth=getAuth(app),db=getFirestore(app),users=collection(db,'users'),list=async q=>(await getDocs(q)).docs.map(d=>({id:d.id,...d.data()}));
const logged=(b,what)=>{b.set(doc(collection(db,'log')),{by:auth.currentUser.uid,what:what.slice(0,300),at:serverTimestamp()});return b.commit()};
window.AD={
  onUser:f=>onAuthStateChanged(auth,f),google:()=>signInWithPopup(auth,new GoogleAuthProvider()),login:(e,p)=>signInWithEmailAndPassword(auth,e,p),out:()=>signOut(auth),
  isAdmin:u=>getDoc(doc(db,'admins',u)).then(s=>s.exists()),
  config:()=>getDoc(doc(db,'app','config')).then(s=>s.exists()?s.data():{}),
  setConfig:(c,what)=>{const b=writeBatch(db);b.set(doc(db,'app','config'),c);return logged(b,what)},
  counts:async()=>{const n=q=>getCount(q).then(s=>s.data().count),since=h=>query(users,where('at','>=',Timestamp.fromMillis(Date.now()-h*36e5)));return Promise.all([n(users),n(since(24)),n(since(168)),n(query(users,where('ban','==',true)))])},
  recent:()=>list(query(users,orderBy('at','desc'),limit(20))),
  find:t=>{const n=t.replace(/\s/g,'');return /^\d{10}$/.test(n)?list(query(users,where('pid','==',n),limit(5))):list(query(users,orderBy('name'),where('name','>=',t),where('name','<',t+'\uf8ff'),limit(20)))},
  edit:(p,ch,what)=>{const b=writeBatch(db);b.update(doc(db,'users',p.id),{...ch,rev:(p.rev||0)+1});return logged(b,what)},
  log:()=>list(query(collection(db,'log'),orderBy('at','desc'),limit(20)))
};
