// What only the Android app can do: Google sign in with the phone's accounts, the share sheet and the Back button.
import {registerPlugin} from '@capacitor/core';
import {App} from '@capacitor/app';
import {Share} from '@capacitor/share';
import {FirebaseAuthentication} from '@capacitor-firebase/authentication';
const Ads=registerPlugin('LudoAds'),ok=p=>p.then(r=>r?.ok===true,()=>false); // an ad that fails must never stop the game
window.LK={
  ads:{start:()=>ok(Ads.start()),reward:()=>ok(Ads.reward()),full:()=>ok(Ads.full()),strip:on=>ok(Ads.strip({on}))},
  google:async()=>{try{const r=await FirebaseAuthentication.signInWithGoogle();const t=r.credential?.idToken;if(!t)throw{code:'no-token'};return t}catch(e){throw/cancel/i.test(e?.message||'')?{code:'auth/popup-closed-by-user'}:e}},
  out:()=>FirebaseAuthentication.signOut().catch(()=>{}),
  share:text=>Share.share({text}).catch(()=>{})
};
App.addListener('backButton',()=>{if(!window.goBack?.())App.minimizeApp()});
