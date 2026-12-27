import {Compressor} from './Compressor'
import {Explorer} from './Explorer'
import {useEffect,useState} from 'react'
import {invoke,isTauri} from '@tauri-apps/api/core'
import {motion,useReducedMotion} from 'motion/react'
import {Archive,PanelsTopLeft,FolderOpen,FolderOutput,PackagePlus,ListChecks,Wrench,ShieldPlus,Sparkles,Cloud,Settings,Sun,Moon,Monitor,History} from 'lucide-react'
import {Button} from './components/ui/button'
import {useTheme} from './theme'
const pages=[
 ['Dashboard',PanelsTopLeft,'Overview'],
 ['Explorer',FolderOpen,'Browse archive entries and inspect file metadata.'],
 ['Extractor',FolderOutput,'Extract files with destination and integrity checks.'],
 ['Compressor',PackagePlus,'Create archives using supported formats.'],
 ['Queue Manager',ListChecks,'Track multiple jobs and review their results.'],
 ['Smart Tools',Wrench,'Compare archives, verify checksums and find duplicates.'],
 ['Repair Center',ShieldPlus,'Check eligible formats for recovery options.'],
 ['AI Assistant',Sparkles,'Optional assistance will require consent. No AI service is connected.'],
 ['Cloud Manager',Cloud,'No cloud accounts are connected.'],
 ['Settings',Settings,'Appearance']
] as const
export default function App(){
 const [page,go]=useState(0)
 const [name,Icon,description]=pages[page]
 const {theme,choose,warning}=useTheme()
 const reduce=useReducedMotion()
 const [history,update]=useState('Reading local history…')
 useEffect(()=>{
  if(!isTauri()){update('History requires the desktop app.');return}
  invoke<number>('history_count').then(n=>update(n===0?'No operations recorded.':String(n)+' recorded operations.')).catch(()=>update('Could not read local history.'))
 },[])
 return <div className="shell" data-theme={theme}>
 <aside>
  <div className="flex gap-3 items-center px-3 mb-7 text-xl font-semibold"><span className="brand"><Archive size={21}/></span>MultiZIP</div>
  <nav aria-label="Main">{pages.map(([label,Glyph],i)=>
   <div key={label}>
    {i===1||i===5||i===7?<p className="groupTitle">{i===1?'Archives':i===5?'Utilities':'Connections'}</p>:null}
    <Button className="w-full mb-0.5" aria-current={page===i?'page':undefined} onClick={()=>go(i)}><Glyph size={17}/>{label}</Button>
   </div>)}</nav>
 </aside>
 <main>
 <header className="flex items-center justify-between"><span className="flex items-center gap-2"><Monitor size={16}/>Local workspace</span>
 <Button aria-label={'Switch to '+(theme==='dark'?'light':'dark')+' theme'} onClick={()=>choose(theme==='dark'?'light':'dark')}>{theme==='dark'?<Sun size={18}/>:<Moon size={18}/>}</Button></header>
 {warning&&<p role="alert">Theme changed for this session only. Storage is unavailable.</p>}
 <motion.section key={name} initial={reduce?false:{opacity:0,y:4}} animate={{opacity:1,y:0}} transition={{duration:.15}}>
 <h1 aria-live="polite">{name}</h1>
 {page===0?<><article className="hero"><Archive size={38}/><h2>Extract. Organize. Optimize.</h2>
 <p>MultiZIP is in early development. Browse ZIP directory metadata locally in Explorer. Use Compressor to create a ZIP. Bulk extraction is unavailable.</p>
 <Button className="mt-6 mr-3 border" onClick={()=>go(1)}><FolderOpen size={16}/>Browse ZIP</Button><Button className="mt-6 border" onClick={()=>go(9)}><Settings size={16}/>Appearance settings</Button></article>
 <article><h3><History size={18}/>Operation history</h3><p role="status">{history}</p></article></>:
 name==='Compressor'?<Compressor/>:name==='Explorer'?<Explorer/>:name==='Settings'?<article><h3>Appearance</h3><p>Choose a theme for this device.</p>
 <div className="flex gap-2 mt-5">{(['light','dark'] as const).map(t=><Button key={t} aria-pressed={theme===t} className="border capitalize" onClick={()=>choose(t)}>{t==='dark'?<Moon size={18}/>:<Sun size={18}/>}{t}</Button>)}</div></article>:
 <article><h3><Icon size={20}/>Planned feature</h3><p>{description}</p><p>This module is unavailable in this build.</p></article>}
 </motion.section></main></div>
}
