import './globals.css';
import InstallPrompt from '../components/InstallPrompt';
import ThemeToggle from '../components/ThemeToggle';
import AuthButton from '../components/AuthButton';
import {TopNav,BottomNav} from '../components/Nav';
export const metadata={title:'FitTrack',description:'Personalised workout, food and water tracker',manifest:'/manifest.webmanifest',themeColor:'#7c4dff',appleWebApp:{capable:true,title:'FitTrack',statusBarStyle:'default'},icons:{icon:[{url:'/api/icon?size=192',sizes:'192x192',type:'image/png'},{url:'/api/icon?size=512',sizes:'512x512',type:'image/png'}],apple:[{url:'/api/icon?size=180',sizes:'180x180',type:'image/png'}]}};
export default function Layout({children}){return(<html lang="en"><body>
<header className="top"><a href="/dashboard" className="logo">💪 FitTrack</a>
<div className="topright"><TopNav /><ThemeToggle /><AuthButton /></div></header>
<main>{children}<InstallPrompt /></main><BottomNav /></body></html>);}
