import './globals.css';import AuthButton from '@/components/AuthButton';import ThemeToggle from '@/components/ThemeToggle';
export const metadata={title:'FitTrack',description:'Personalised workout, food and water tracker'};
const themeScript=`(function(){try{var t=localStorage.getItem('fittrack-theme');if(t!=='dark'&&t!=='light'){t=window.matchMedia&&window.matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';}document.documentElement.dataset.theme=t;}catch(e){document.documentElement.dataset.theme='light';}})();`;
export default function Layout({children}){return(<html lang="en" suppressHydrationWarning><head><script dangerouslySetInnerHTML={{__html:themeScript}}/></head><body>
<header className="top"><a href="/dashboard" className="logo">💪 Fit<span>Track</span></a>
<nav><a href="/dashboard">Dashboard</a><a href="/workout">Workout</a><a href="/food">Food</a><a href="/onboarding">Plan</a><a href="/settings">Settings</a><ThemeToggle/><AuthButton/></nav></header>
<main>{children}</main>
<nav className="bottomnav"><a href="/dashboard"><b>🏠</b>Home</a><a href="/workout"><b>🏋️</b>Workout</a><a href="/food"><b>🍽️</b>Food</a><a href="/onboarding"><b>📋</b>Plan</a><a href="/settings"><b>⚙️</b>Settings</a></nav>
</body></html>);}
