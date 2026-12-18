const $=selector=>document.querySelector(selector)
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
const mascot=$('.mascot')
const canvas=$('canvas')
let loaded=false
async function start(){
  if(loaded)return
  loaded=true
  try{
    const {mount}=await import('./model.js')
    mount(canvas,reduced)
    mascot.classList.add('ready')
  }catch{
    mascot.disabled=true
    mascot.removeAttribute('title')
  }
}
if(!reduced.matches)start()
else {
  mascot.addEventListener('click',async()=>{
    if(!loaded){await start();if(!mascot.disabled)mascot.click()}
  })
  reduced.addEventListener('change',start,{once:true})
}
canvas.addEventListener('webglcontextlost',()=>mascot.classList.remove('ready'))
canvas.addEventListener('webglcontextrestored',()=>mascot.classList.add('ready'))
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

// Add the public URLs here when the sites go live.
const projects=[
  {title:'KROM Detailing',type:'Лендинг детейлинг-центра',image:'krom',url:''},
  {title:'German ART',type:'Сайт студии аэрографии',image:'art',url:''},
  {title:'APEX Detailing',type:'Сайт автомобильной студии',image:'apex',url:''}
]
const monitor=$('.monitor'), dialog=$('dialog')
let current=0
const choices=projects.map(({title,type,url},i)=>{
  const button=document.createElement('button')
  const label=document.createElement('b')
  label.textContent=title
  button.append(label,type)
  button.onclick=()=>select(i)
  $('.selection').append(button)
  if(url){
    const link=document.createElement('a')
    link.href=url
    link.target='_blank'
    link.rel='noopener'
    link.className='visit'
    link.textContent='Открыть сайт '+title+' ↗'
    $('.selection').append(link)
  }
  return button
})
function select(i){
  current=(i+projects.length)%projects.length
  const item=projects[current]
  choices.forEach((b,j)=>b.setAttribute('aria-pressed',String(current===j)))
  for(const img of document.querySelectorAll('.monitor img,dialog img')){
    img.src=import.meta.env.BASE_URL+item.image+'.webp'
    img.alt='Первый экран '+item.title
  }
  monitor.setAttribute('aria-label','Увеличить превью '+item.title)
  if(!reduced.matches)monitor.animate([{transform:'scale(.98)'},{transform:'scale(1)'}],{duration:300})
}
select(0)
$('.controls button').onclick=()=>select(current-1)
$('.controls button:last-child').onclick=()=>select(current+1)
monitor.onclick=()=>dialog.showModal()
dialog.onclick=e=>{if(e.target.tagName!=='IMG')dialog.close()}
$('#projects').onkeydown=e=>{
  if(e.key==='ArrowLeft')select(current-1)
  if(e.key==='ArrowRight')select(current+1)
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
const form=$('form'),status=$('[role=status]'),send=$('form button')
form.onsubmit=async e=>{
  e.preventDefault()
  if(send.disabled)return
  const fields=Object.fromEntries(new FormData(form))
  if(!fields['Проект'].trim()){
    status.textContent='Расскажите немного о проекте.'
    $('textarea').focus()
    return
  }
  send.disabled=true
  status.textContent='Отправляю…'
  try{
    const response=await fetch(form.action,{
      method:'POST',headers:{'Content-Type':'application/json',Accept:'application/json'},
      body:JSON.stringify(fields),signal:AbortSignal.timeout(15000)
    })
    const result=await response.json()
    if(!response.ok||String(result.success)!=='true'||/activat|confirm/i.test(result.message||''))throw Error()
    status.textContent='Заявка отправлена. Спасибо! Отвечу по указанному контакту.'
    form.reset()
  }catch{
    status.textContent='Не удалось подтвердить отправку. Попробуйте ещё раз или '
    const link=document.createElement('a')
    link.href='mailto:tim254202@gmail.com?subject='+encodeURIComponent(fields._subject)+'&body='+encodeURIComponent([fields['Имя'],fields['Контакт'],fields['Проект']].join('\n'))
    link.textContent='отправьте заявку через почтовое приложение.'
    link.style.textDecoration='underline'
    status.append(link)
  }finally{send.disabled=false}
}

