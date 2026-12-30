// Firebase for Ludo Kick: sign in and cloud save. The keys below are public by design; the rules in firestore.rules protect the data.
import {initializeApp} from 'firebase/app';
import {getAuth,GoogleAuthProvider,signInWithPopup,signInWithEmailAndPassword,createUserWithEmailAndPassword,sendPasswordResetEmail,onAuthStateChanged,signOut,deleteUser} from 'firebase/auth';
import {getFirestore,doc,getDoc,writeBatch,setDoc,serverTimestamp} from 'firebase/firestore/lite';
const app=initializeApp(__CONFIG__),auth=getAuth(app),db=getFirestore(app),g=new GoogleAuthProvider();g.setCustomParameters({prompt:'select_account'});
const user=u=>doc(db,'users',u),id=p=>doc(db,'ids',p),row=d=>({pid:d.pid,name:d.name,coins:d.coins,xp:d.xp,data:d.data,rev:d.rev,ban:false,at:serverTimestamp()});
window.FB={
  config:()=>getDoc(doc(db,'app','config')).then(s=>s.exists()?s.data():{}), // the owner's settings, open for everybody to read
  onUser:f=>onAuthStateChanged(auth,f),google:()=>signInWithPopup(auth,g),login:(e,p)=>signInWithEmailAndPassword(auth,e,p),join:(e,p)=>createUserWithEmailAndPassword(auth,e,p),
  forgot:e=>sendPasswordResetEmail(auth,e),out:()=>signOut(auth),
  load:u=>getDoc(user(u)).then(s=>s.exists()?s.data():null),
  first:(u,d)=>{const b=writeBatch(db);b.set(id(d.pid),{uid:u});b.set(user(u),row(d));return b.commit()}, // the ID and the account are made together, so an ID can never belong to two people
  save:(u,d)=>setDoc(user(u),row(d)),
  remove:async(u,p)=>{const c=auth.currentUser;if(Date.now()-Date.parse(c.metadata.lastSignInTime)>24e4)throw{code:'auth/requires-recent-login'};const b=writeBatch(db);b.delete(id(p));b.delete(user(u));await b.commit();await deleteUser(c)}
};
