import './globals.css';import AuthButton from '@/components/AuthButton';
export const metadata={title:'FitTrack',description:'Personalised workout, food and water tracker'};
export default function Layout({children}){return(<html lang="en"><body>
<header className="top"><a href="/dashboard" className="logo">💪 FitTrack</a>
<nav><a href="/dashboard">Dashboard</a><a href="/workout">Workout</a><a href="/food">Food</a><a href="/onboarding">Plan</a><a href="/settings">Settings</a><AuthButton/></nav></header>
<main>{children}</main></body></html>);}
