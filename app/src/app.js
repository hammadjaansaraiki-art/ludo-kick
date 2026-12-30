// What only the Android app can do: Google sign in with the phone's accounts, the share sheet and the Back button.
import {App} from '@capacitor/app';
import {Share} from '@capacitor/share';
import {FirebaseAuthentication} from '@capacitor-firebase/authentication';
window.LK={
  google:async()=>{try{const r=await FirebaseAuthentication.signInWithGoogle();const t=r.credential?.idToken;if(!t)throw{code:'no-token'};return t}catch(e){throw/cancel/i.test(e?.message||'')?{code:'auth/popup-closed-by-user'}:e}},
  out:()=>FirebaseAuthentication.signOut().catch(()=>{}),
  share:text=>Share.share({text}).catch(()=>{})
};
App.addListener('backButton',()=>{if(!window.goBack?.())App.minimizeApp()});
