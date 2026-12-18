import {chromium} from 'playwright'
import sharp from 'sharp'
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
const page=await browser.newPage({viewport:{width:1440,height:900}})
page.on('pageerror',console.error)
page.on('console',m=>console.log(m.text().slice(0,150)))
await page.goto('http://localhost:5182/')
await page.waitForSelector('.ready',{timeout:15000})
await page.waitForTimeout(600)
const url=await page.locator('canvas').evaluate(c=>new Promise(resolve=>{function capture(){const url=c.toDataURL();if(url.length>90000)resolve(url);else requestAnimationFrame(capture)}capture()}))
await sharp(Buffer.from(url.split(',')[1],'base64')).webp({quality:95}).toFile('public/mascot.webp')
await page.emulateMedia({reducedMotion:'reduce'})
await page.reload()
await page.waitForTimeout(600)
for(const [width,height] of [[1440,900],[390,844],[1280,720],[768,1024],[320,640]]){
 await page.setViewportSize({width,height})
 await page.waitForTimeout(200)
 console.log(width,await page.evaluate(()=>[document.body.scrollWidth,document.querySelector('.hero').offsetHeight]))
 await sharp(await page.screenshot()).resize(Math.min(width,1100)).png().toFile('.taste-skill/'+width+'.png')
}
await browser.close()

