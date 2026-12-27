import { chromium } from 'playwright-core'
import { preview } from 'vite'
import { makeZip } from '../src/zip.mjs'
import { mkdir } from 'node:fs/promises'
const server = await preview({ preview: {host:'127.0.0.1',port:4188,strictPort:true} })
const browser = await chromium.launch({ channel:'chrome', headless:true })
try {
 const page = await browser.newPage({ viewport:{width:1000,height:502},deviceScaleFactor:1.5,colorScheme:'light' })
 await page.goto('http://127.0.0.1:4188')
 const samples = [
  ['Artwork/cover.svg','<svg></svg>'],['Audio/notes.txt','Tracks for the listening room'],
  ['Photos/locations.csv','location,day'],['Posters/print.txt','A2 matte'],
  ['Credits.txt','Photography and sound by the Lakeside Studio team.'],
  ['Exhibition guide.md','# After the rain\\nAn exhibition about the lakes of Udaipur.'],
  ['Inventory.csv','work,room,edition'],['Opening hours.txt','10 am to 6 pm'],
  ['Schedule.csv','date,event,venue'],['Studio notes.md','## Lighting and setup'],
  ['Venue.json','{"gallery":"East wing"}']
 ]
 const files=samples.map(([name,line],i)=>new File([Array.from({length:10+i*3},(_,j)=>line+' '+(j+1)).join('\n')], name, {lastModified:Date.UTC(2026,9,8+i,10,i*4)}))
 const zip=await makeZip(files,true)
 await page.getByLabel('Open ZIP file').setInputFiles({name:'Lakeside Exhibition.zip',mimeType:'application/zip',buffer:Buffer.from(await zip.arrayBuffer())})
 await page.getByText('Exhibition guide.md',{exact:true}).click()
 await page.getByText(/1 selected/).waitFor()
 await mkdir('docs/images',{recursive:true})
 for(const mode of ['light','dark']){
   if(mode==='dark') await page.getByLabel('Switch theme').click()
   await page.locator('main[data-theme='+mode+']').waitFor()
   await page.mouse.move(984,472)
   await page.screenshot({path:'docs/images/multizip-'+mode+'.png'})
 }
 await page.getByText('Artwork',{exact:true}).dblclick()
 await page.getByText('cover.svg',{exact:true}).waitFor()
} finally {
 await browser.close()
 server.httpServer.close()
}
