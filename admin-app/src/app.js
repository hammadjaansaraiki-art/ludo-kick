import {App} from '@capacitor/app';
import {FirebaseAuthentication} from '@capacitor-firebase/authentication';
App.addListener('backButton',()=>{if(!window.goHome())App.exitApp()});
// the panels ask for this: Google sign in with the accounts of the phone, for the Firebase project of Ludo Kick
window.googleToken=async()=>{let r;try{r=await FirebaseAuthentication.signInWithGoogle()}catch(e){const m=e?.message||'';throw/cancel/i.test(m)&&!/28444|console/i.test(m)?{code:'auth/popup-closed-by-user'}:{message:'Google ne is app ko nahi pehchana. Firebase mein com.zorapixel.admin aur us ka SHA-1 dekho. ('+m.slice(0,90)+')'}}
  const t=r.credential?.idToken;if(!t)throw{message:'Google se jawab nahi aaya, dobara koshish karo.'};return t};
window.googleOut=()=>FirebaseAuthentication.signOut().catch(()=>{});
