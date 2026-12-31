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
// tells the page where the camera hole is, now and whenever the phone is turned
const cut=async()=>{try{const c=await Ads.cut(),s=document.documentElement.style;let n=0;for(const k of ['ct','cl','cr']){const v=Math.ceil(c[k]||0)+'px';if((s.getPropertyValue('--'+k)||'0px')!==v){s.setProperty('--'+k,v);n=1}}if(n)dispatchEvent(new Event('resize'))}catch{}};
cut();addEventListener('cutchange',cut);addEventListener('load',cut);
App.addListener('backButton',()=>{if(!window.goBack?.())App.minimizeApp()});
