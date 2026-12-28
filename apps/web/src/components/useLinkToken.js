import {useEffect,useState} from 'react';
// Reads the token from the link's #fragment and removes it from the address bar and
// history. null while loading, '' if missing.
export default function useLinkToken(){
  const[token,setToken]=useState(null);
  useEffect(()=>{
    const t=location.hash.slice(1);
    setToken(prev=>t||prev||'');
    if(t)history.replaceState(null,'',location.pathname);
  },[]);
  return token;
}
