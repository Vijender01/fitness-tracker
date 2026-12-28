'use client';import {useEffect,useState} from 'react';
export default function ThemeToggle(){
 const[theme,setTheme]=useState(null);
 useEffect(()=>{setTheme(document.documentElement.dataset.theme||'light');},[]);
 function toggle(){const next=theme==='dark'?'light':'dark';document.documentElement.dataset.theme=next;try{localStorage.setItem('fittrack-theme',next);}catch{}setTheme(next);}
 return <button type="button" className="themebtn" onClick={toggle} aria-label="Toggle dark theme" title="Switch theme">{theme==='dark'?'☀️ Light':'🌙 Dark'}</button>;
}
