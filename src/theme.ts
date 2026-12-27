import {create} from 'zustand'
type Theme='light'|'dark'
const key='multizip.theme'
export function initial():Theme{
 try{
  const value=localStorage.getItem(key)
  if(value==='dark'||value==='light') return value
 }catch{}
 return window.matchMedia?.('(prefers-color-scheme: dark)').matches?'dark':'light'
}
export const useTheme=create<{theme:Theme;warning:boolean;choose:(theme:Theme)=>void}>(set=>({
 theme:initial(),warning:false,
 choose(theme){
  try{localStorage.setItem(key,theme);set({theme,warning:false})}
  catch{set({theme,warning:true})}
 }
}))
