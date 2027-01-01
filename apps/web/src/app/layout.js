import './globals.css';
import InstallPrompt from '../components/InstallPrompt';
import ThemeToggle from '../components/ThemeToggle';
import AuthButton from '../components/AuthButton';
import {TopNav,BottomNav} from '../components/Nav';
export const metadata={title:'FitTrack',description:'Personalised workout, food and water tracker',manifest:'/manifest.webmanifest',themeColor:'#f3efe7',appleWebApp:{capable:true,title:'FitTrack',statusBarStyle:'default'},icons:{icon:[{url:'/api/icon?size=192',sizes:'192x192',type:'image/png'},{url:'/api/icon?size=512',sizes:'512x512',type:'image/png'}],apple:[{url:'/api/icon?size=180',sizes:'180x180',type:'image/png'}]}};
// Runs before hydration, even if a JS chunk fails to load: restore theme,
// unregister any service worker and clear caches. Previously this cleanup
// lived in a React component, so a chunk crash meant it never ran and the
// stale shell kept crashing on every navigation.
const BOOT=`(function(){try{var t=localStorage.getItem('fittrack-theme');if(t)document.documentElement.dataset.theme=t;}catch(e){}try{if('serviceWorker' in navigator){navigator.serviceWorker.getRegistrations().then(function(rs){rs.forEach(function(r){r.unregister();});}).catch(function(){});}if(window.caches){caches.keys().then(function(ks){ks.forEach(function(k){caches.delete(k);});}).catch(function(){});}}catch(e){}})();`;
export default function Layout({children}){return(<html lang="en"><head><script dangerouslySetInnerHTML={{__html:BOOT}}/></head><body>
<header className="top"><a href="/dashboard" className="logo">Fit<span>Track</span></a>
<div className="topright"><TopNav /><ThemeToggle /><AuthButton /></div></header>
<main>{children}<InstallPrompt /></main><BottomNav /></body></html>);}
