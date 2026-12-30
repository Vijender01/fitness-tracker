import './globals.css';
import InstallPrompt from '../components/InstallPrompt';
export const metadata={title:'FitTrack',description:'Personalised workout, food and water tracker',manifest:'/manifest.webmanifest',themeColor:'#7c4dff',appleWebApp:{capable:true,title:'FitTrack',statusBarStyle:'default'},icons:{icon:[{url:'/api/icon?size=192',sizes:'192x192',type:'image/png'},{url:'/api/icon?size=512',sizes:'512x512',type:'image/png'}],apple:[{url:'/api/icon?size=180',sizes:'180x180',type:'image/png'}]}};
export default function Layout({children}){return(<html lang="en"><body>
<header className="top"><a href="/dashboard" className="logo">💪 FitTrack</a>
<nav><a href="/dashboard">Dashboard</a><a href="/workout">Workout</a><a href="/food">Food</a><a href="/onboarding">Plan</a><a href="/sources">Sources</a></nav></header>
<main>{children}<InstallPrompt /></main></body></html>);}
