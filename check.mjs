import {chromium} from 'playwright'
import sharp from 'sharp'
import {mkdir} from 'node:fs/promises'
await mkdir('.taste-skill',{recursive:true})
const browser=await chromium.launch({channel:'chrome'})
const p=await browser.newPage({bypassCSP:true,reducedMotion:'reduce'})
p.on('pageerror',console.error)
await p.goto('http://localhost:5182/patr1k-portfolio/')
await p.evaluate(()=>document.fonts.ready)
for(const width of [1440,390,320,768,891,2560,1200]){
 await p.setViewportSize({width,height:width===1200?630:900})
 if(width===1200)await p.addStyleTag({content:'header{height:74px}.hero{padding:42px 0}.object{width:52%;right:-2%}h1{margin:16px 0}.actions{margin-top:24px}#projects{visibility:hidden}'})
 const png=await p.screenshot()
 await sharp(png).resize(Math.min(width,870)).toFile('.taste-skill/'+width+'.png')
 if(width===1200)await sharp(await p.screenshot({clip:{x:0,y:0,width:1200,height:630}})).jpeg({quality:90}).toFile('public/cover.jpg')
}
await p.evaluate(()=>document.querySelectorAll('img[src]').forEach(i=>i.loading='eager'))
await p.waitForTimeout(300)
await sharp(await p.screenshot({fullPage:true})).resize(380).toFile('.taste-skill/full.png')
await browser.close()
