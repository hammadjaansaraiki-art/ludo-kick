import {App} from '@capacitor/app';
App.addListener('backButton',()=>{if(!window.goHome())App.exitApp()});
