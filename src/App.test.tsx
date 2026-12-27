// @vitest-environment jsdom
import {test,expect,vi,afterEach} from 'vitest'
import {render,screen,fireEvent,cleanup} from '@testing-library/react'
import App from './App'
import {initial} from './theme'
afterEach(()=>{vi.unstubAllGlobals();vi.restoreAllMocks();cleanup();localStorage.clear()})
test('archive toolbar, menu and theme',()=>{
 render(<App/>)
 const button=(name:string)=>screen.getByRole('button',{name}) as HTMLButtonElement
 expect(button('Extract To').disabled).toBe(true)
 expect(button('Open').disabled).toBe(false)
 fireEvent.click(button('File'))
 expect(button('Close archive').disabled).toBe(true)
 fireEvent.click(button('Switch theme'))
 expect(initial()).toBe('dark')
 fireEvent.click(button('Switch theme'))
 expect(initial()).toBe('light')
})
test('theme changes without storage',()=>{
 vi.spyOn(Storage.prototype,'setItem').mockImplementation(()=>{throw Error('blocked')})
 render(<App/>)
 fireEvent.click(screen.getByRole('button',{name:'Switch theme'}))
 expect(screen.getByRole('status').textContent).toContain('could not be saved')
})
test('browse folders and select, search, return to root',async()=>{
 const {makeZip}=await import('./zip.mjs')
 class TestBlob {
  data:Uint8Array
  size:number
  constructor(parts:Uint8Array[]){this.data=Uint8Array.from(parts.flatMap(b=>[...b]));this.size=this.data.length}
  slice(a:number,b?:number){return {arrayBuffer:async()=>this.data.slice(a,b).buffer}}
 }
 vi.stubGlobal('Blob',TestBlob)
 const zip=await makeZip([{name:'folder/a.txt',size:2,arrayBuffer:async()=>new Uint8Array([1,2]).buffer}])
 render(<App/>)
 fireEvent.change(screen.getByLabelText('Open ZIP file'),{target:{files:[Object.assign(zip,{name:'a.zip'})]}})
 fireEvent.doubleClick(await screen.findByText('folder'))
 fireEvent.click(await screen.findByText('a.txt'))
 expect(screen.getByText(/1 selected/)).toBeTruthy()
 fireEvent.click(screen.getByLabelText('Up one level'))
 fireEvent.change(screen.getByLabelText('Search archive'),{target:{value:'A.TXT'}})
 expect(screen.getByText('folder/a.txt')).toBeTruthy()
})