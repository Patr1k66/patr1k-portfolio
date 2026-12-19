const clamp = value => Math.max(0, Math.min(1, value))

function revealCards(enabled) {
  if (!('IntersectionObserver' in window)) return
  const observer = new IntersectionObserver(entries => {
    // Stagger cards entering together. A single card on mobile starts immediately.
    const delays = new Map()
    for (const {target, isIntersecting} of entries) {
      if (!isIntersecting) continue
      observer.unobserve(target)
      if (!enabled() || target.matches(':focus-within')) continue
      const group = target.parentElement
      const delay = delays.get(group) || 0
      delays.set(group, delay + 100)
      target.style.setProperty('--delay', delay + 'ms')
      target.classList.add('reveal')
      const clean = event => {
        if (event.target !== target || event.animationName !== 'rise') return
        target.classList.remove('reveal')
        target.style.removeProperty('--delay')
        target.removeEventListener('animationend', clean)
        target.removeEventListener('animationcancel', clean)
      }
      target.addEventListener('animationend', clean)
      target.addEventListener('animationcancel', clean)
    }
  })
  document.querySelectorAll('.case, #services article, .process li').forEach(card => observer.observe(card))
}

function setupProgress(enabled) {
  const bar = document.querySelector('.reading-progress')
  const steps = document.querySelector('.process ol')
  let frame = 0, length = 0, start = 0, total = 0
  function paint() {
    frame = 0
    const progress = clamp((scrollY + innerHeight * .62 - start) / Math.max(length, 1))
    steps.style.setProperty('--progress', enabled() ? progress : 1)
    bar.style.transform = 'scaleX(' + (total > 0 ? clamp(scrollY / total) : 0) + ')'
  }
  function schedule() {
    if (!frame) frame = requestAnimationFrame(paint)
  }
  function measure() {
    length = steps.lastElementChild.offsetTop
    const radius = parseFloat(getComputedStyle(steps).getPropertyValue('--node')) / 2
    start = steps.getBoundingClientRect().top + scrollY + radius
    total = document.documentElement.scrollHeight - innerHeight
    steps.style.setProperty('--track', length + 'px')
    schedule()
  }
  window.addEventListener('scroll', schedule, {passive:true})
  window.addEventListener('resize', measure)
  const resize = new ResizeObserver(measure)
  resize.observe(document.body)
  resize.observe(steps)
  return measure
}

function setupTilt(enabled) {
  const mouse = matchMedia('(hover: hover) and (pointer: fine)')
  let frame = 0, active
  function reset() {
    cancelAnimationFrame(frame)
    if (!active) return
    active.classList.remove('tracking')
    active.style.removeProperty('transform')
    active = null
  }
  for (const card of document.querySelectorAll('.case')) {
    card.addEventListener('pointermove', event => {
      if (!enabled() || !mouse.matches || event.pointerType === 'touch') return
      if (active !== card) reset()
      active = card
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => {
        const rect = card.getBoundingClientRect()
        const x = clamp((event.clientX - rect.left) / rect.width)
        const y = clamp((event.clientY - rect.top) / rect.height)
        card.style.transform = `perspective(1100px) rotateX(${(0.5-y)*6}deg) rotateY(${(x-0.5)*7}deg)`
        card.style.setProperty('--light-x', x * 100 + '%')
        card.style.setProperty('--light-y', y * 100 + '%')
        card.classList.add('tracking')
      })
    })
    card.addEventListener('pointerleave', reset)
    card.addEventListener('pointercancel', reset)
  }
  mouse.addEventListener('change', reset)
  window.addEventListener('blur', reset)
  return reset
}

function setupFAQ(enabled) {
  const running = new Set()
  for (const details of document.querySelectorAll('.faq details')) {
    const answer = details.querySelector('p')
    let animation
    details.querySelector('summary').addEventListener('click', event => {
      if (!enabled() || !answer.animate) return
      event.preventDefault()
      if (animation) {
        animation.reverse()
        details.classList.toggle('closing')
        return
      }
      const closing = details.open
      details.open = true
      details.classList.toggle('closing', closing)
      const expanded = {height:answer.scrollHeight + 'px', marginTop:getComputedStyle(answer).marginTop, opacity:1}
      const collapsed = {height:'0px', marginTop:'0px', opacity:0}
      animation = answer.animate(closing ? [expanded, collapsed] : [collapsed, expanded], {
        duration:360, easing:'cubic-bezier(.22, 1, .36, 1)'
      })
      running.add(animation)
      animation.onfinish = () => {
        details.open = !details.classList.contains('closing')
        details.classList.remove('closing')
        running.delete(animation)
        animation = null
      }
    })
  }
  return () => running.forEach(animation => animation.finish())
}

export function setupMotion(reduced, updateMascot) {
  const button = document.querySelector('#motion')
  const enabled = () => !reduced.matches && !document.body.classList.contains('paused')
  revealCards(enabled)
  const updateProgress = setupProgress(enabled)
  const resetTilt = setupTilt(enabled)
  const finishFAQ = setupFAQ(enabled)
  function sync() {
    button.hidden = reduced.matches
    if (!enabled()) document.querySelector('.copy').classList.add('entered')
    updateMascot(enabled())
    resetTilt()
    finishFAQ()
    updateProgress()
  }
  button.onclick = () => {
    const paused = document.body.classList.toggle('paused')
    button.textContent = paused ? 'Продолжить' : 'Пауза'
    button.setAttribute('aria-pressed', String(paused))
    sync()
  }
  reduced.addEventListener('change', sync)
  sync()
}
