import {setupMotion} from './motion.js'

const $=selector=>document.querySelector(selector)
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
const mascot=$('.mascot')
const canvas=$('canvas')
let model, automatic=false, greetingTimer
function loadMascot(){
  return model ??= import('./model.js').then(({mount})=>mount(canvas)).catch(()=>null)
}
async function updateMascot(enabled){
  automatic=enabled
  if(enabled||model)(await loadMascot())?.run(automatic)
}
mascot.addEventListener('click',async()=>{
  const character=await loadMascot()
  if(character&&!canvas.getContext('webgl2')?.isContextLost())return character.wave()
  mascot.classList.add('greeting')
  clearTimeout(greetingTimer)
  greetingTimer=setTimeout(()=>mascot.classList.remove('greeting'),2000)
})
canvas.addEventListener('webglcontextlost',()=>mascot.classList.remove('ready'))
for(const [x,y,d] of [[4,27,16],[2,67,32],[9,79,10],[42,19,24],[46,24,11],[52,42,37],[49,73,17],[56,68,8],[58,25,12],[83,17,17],[91,32,46],[94,26,15],[88,39,10],[92,68,24],[96,65,11],[53,87,24],[30,84,7],[13,18,9]]){
  const b=document.createElement('i')
  b.style.cssText='left:'+x+'%;top:'+y+'%;width:'+d+'px;animation-delay:-'+x%15+'s'
  $('.water').append(b)
}
const menu=$('.menu')
function toggle(open){
  $('#nav').classList.toggle('open',open)
  menu.setAttribute('aria-expanded',String(open))
}
document.addEventListener('click',e=>toggle(menu.contains(e.target)&&menu.getAttribute('aria-expanded')!=='true'))
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&$('#nav').classList.contains('open')){toggle(false);menu.focus()}
})

const dialog=$('dialog')
for(const button of document.querySelectorAll('.monitor')){
  button.onclick=()=>{
    const source=button.querySelector('img')
    const image=dialog.querySelector('img')
    image.alt=source.alt
    image.src=source.src
    dialog.showModal()
  }
}
dialog.onclick=e=>{if(e.target.tagName!=='IMG')dialog.close()}

setupMotion(reduced,updateMascot)
let timer
$('#copy').onclick=async()=>{
  const toast=$('#toast')
  clearTimeout(timer)
  try{
    await navigator.clipboard.writeText($('.handle a').textContent.trim())
    toast.textContent='Скопировано'
  }catch{
    const range=document.createRange()
    range.selectNodeContents($('.handle a'))
    const selection=getSelection()
    selection.removeAllRanges()
    selection.addRange(range)
    toast.textContent='Ник выделен. Скопируйте его вручную.'
  }
  timer=setTimeout(()=>toast.textContent='',2600)
}
const kind=$('#kind'),format=kind.querySelector('input')
for(const link of document.querySelectorAll('a[href="#brief"]')){
  link.onclick=()=>{
    const service=link.closest('article')
    kind.hidden=format.disabled=!service
    format.value=service?.querySelector('h3').textContent||''
  }
}

// Low-pass filtered surf with occasional bubbles. Audio starts only on request.
let ctx
const sound=$('#sound')
sound.onclick=async()=>{
  if(!ctx){
    ctx=new AudioContext()
    const buffer=ctx.createBuffer(1,ctx.sampleRate*6,ctx.sampleRate)
    const data=buffer.getChannelData(0)
    for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1
    const noise=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),gain=ctx.createGain()
    noise.buffer=buffer
    noise.loop=true
    filter.frequency.value=420
    gain.gain.value=.21
    noise.connect(filter).connect(gain).connect(ctx.destination)
    noise.start()
    setInterval(()=>{
      if(ctx.state!=='running'||Math.random()<.62)return
      const osc=ctx.createOscillator(),env=ctx.createGain(),t=ctx.currentTime
      osc.frequency.value=320+Math.random()*350
      osc.frequency.exponentialRampToValueAtTime(osc.frequency.value*1.55,t+.1)
      env.gain.setValueAtTime(0,t)
      env.gain.linearRampToValueAtTime(.019,t+.01)
      env.gain.exponentialRampToValueAtTime(.0001,t+.13)
      osc.connect(env).connect(ctx.destination)
      osc.start();osc.stop(t+.15)
    },580)
  }
  const on=sound.getAttribute('aria-pressed')==='false'
  if(on)await ctx.resume()
  else await ctx.suspend()
  sound.setAttribute('aria-pressed',String(on))
  sound.lastChild.textContent=on?'Звук вкл.':'Звук выкл.'
}
const form=$('form'),status=$('#result'),send=$('form button')
const cooldownKey='patr1k:lastSubmission'
let lastSent=0
try{lastSent=Number(localStorage.getItem(cooldownKey))||0}catch{}
form.onsubmit=async e=>{
  e.preventDefault()
  if(send.disabled)return
  const fields=Object.fromEntries(new FormData(form))
  if(fields._honey)return
  const remaining=Math.ceil((lastSent+30000-Date.now())/1000)
  if(remaining>0){
    status.className='failure'
    status.textContent='Заявка уже отправлена. Повторить можно через '+remaining+' с.'
    return
  }
  const content=[fields['Имя'],fields['Контакт'],fields['Проект']].join(' ').toLowerCase()
  if(fields._blacklist.split(',').some(term=>content.includes(term.trim()))){
    status.className='failure'
    status.textContent='Сообщение похоже на рекламу. Переформулируйте описание проекта.'
    return
  }
  if(!fields['Проект'].trim()){
    status.textContent='Расскажите немного о проекте.'
    $('textarea').focus()
    return
  }
  send.disabled=true
  status.className='pending'
  status.textContent='Отправляю…'
  try{
    const response=await fetch(form.action,{
      method:'POST',headers:{'Content-Type':'application/json',Accept:'application/json'},
      body:JSON.stringify(fields),signal:AbortSignal.timeout(15000)
    })
    const result=await response.json()
    if(!response.ok||String(result.success)!=='true'||/activat|confirm/i.test(result.message||''))throw Error()
    status.textContent='Заявка отправлена. Спасибо! Отвечу по указанному контакту.'
    status.className='success'
    lastSent=Date.now()
    try{localStorage.setItem(cooldownKey,String(lastSent))}catch{}
    form.reset()
    kind.hidden=format.disabled=true
  }catch{
    status.className='failure'
    status.textContent='Не удалось подтвердить отправку. Попробуйте ещё раз или '
    const link=document.createElement('a')
    link.href='mailto:tim254202@gmail.com?subject='+encodeURIComponent(fields._subject)+'&body='+encodeURIComponent([fields['Имя'],fields['Контакт'],fields['Проект']].join('\n'))
    link.textContent='отправьте заявку через почтовое приложение.'
    link.style.textDecoration='underline'
    status.append(link)
  }finally{send.disabled=false}
}

