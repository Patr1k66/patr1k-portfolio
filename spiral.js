import { BufferGeometry, Float32BufferAttribute, InstancedBufferAttribute, InstancedMesh,
  Object3D, PerspectiveCamera, Scene, ShaderMaterial, WebGLRenderer } from 'three'
import { gsap } from 'gsap'

const count = 21

// Sweep a quarter-round bevel around each perimeter. Independent corner and
// edge radii keep the polished lip visible even on a very thin sheet.
function plate(steps) {
  const positions = [], normals = [], indices = []
  const stride = 4 * (steps + 1)
  for (const side of [-1, 1]) {
    for (let j = 0; j <= 3; j++) {
      const a = side * Math.PI / 2 * (side < 0 ? 1-j/3 : j/3)
      const radius = .115 + .018 * Math.cos(a)
      for (let k = 0; k < 4; k++) {
        for (let i = 0; i <= steps; i++) {
          const t = (k + i/steps) * Math.PI / 2
          const x = Math.cos(t), z = Math.sin(t)
          positions.push((k===0 || k===3 ? 1 : -1) * 1.37 + radius*x,
            side*.013 + .018*Math.sin(a), (k<2 ? 1 : -1)*.99 + radius*z)
          normals.push(x*Math.cos(a), Math.sin(a), z*Math.cos(a))
        }
      }
    }
  }
  const last = 7 * stride
  for (let i = 0; i < stride; i++) {
    const next = (i+1)%stride
    for (let row = 0; row < last; row += stride) {
      const p = row+i, q = row+next
      indices.push(p,p+stride,q, q,p+stride,q+stride)
    }
    if (i && next) indices.push(0,i,next, last,last+next,last+i)
  }
  const geo = new BufferGeometry()
  geo.setIndex(indices)
  geo.setAttribute('position', new Float32BufferAttribute(positions,3))
  geo.setAttribute('normal', new Float32BufferAttribute(normals,3))
  geo.setAttribute('layer', new InstancedBufferAttribute(Float32Array.from({length:count}, (_,i)=>i),1))
  return geo
}

// Analytic studio reflections in view space. The softbox widths include
// the spread of the satin finish, avoiding an HDR texture and a PMREM pass.
const material = new ShaderMaterial({
  vertexShader: `
    attribute float layer;
    varying vec3 vN, vEye, vLocal;
    varying float vLayer, vUp;
    void main(){
      vec4 p = modelViewMatrix * instanceMatrix * vec4(position,1.);
      vN = normalMatrix * mat3(instanceMatrix) * normal;
      vEye = -p.xyz;
      vLocal = position;
      vLayer = layer;
      vUp = normal.y;
      gl_Position = projectionMatrix * p;
    }`,
  fragmentShader: `
    varying vec3 vN, vEye, vLocal;
    varying float vLayer, vUp;
    float boxLight(float x, float w){
      return exp(-x*x/(w*w));
    }
    void main(){
      vec3 V = normalize(vEye);
      vec3 N = normalize(vN);
      vec3 R = reflect(-V,N);
      float f = pow(1.-clamp(dot(V,N),0.,1.),5.);
      float u = R.x + .32*R.y + .16*R.z;
      float key = boxLight(u+.33,.24);
      float strip = boxLight(u-.65,.078);
      float rim = boxLight(R.y+.48,.17);
      vec3 radiance = vec3(.045,.052,.068)
        + vec3(.84,.90,1.)*(key*1.6 + strip*1.9 + rim*.85)
        + vec3(.48,.52,.6)*boxLight(R.y-.53,.22)
        + vec3(.75)*boxLight(R.y+.12,.085);
      // A tilted overhead diffuser reflected across the broad upper face.
      float panel = R.x - .46*R.z - .335;
      radiance += vec3(.88,.93,1.) * smoothstep(.55,.84,R.y)
        * (1.25*boxLight(panel,.065) + .35*boxLight(panel,.18));
      // Occlusion grows towards the enclosed centre of each sheet.
      float edge = max(abs(vLocal.x)/1.5,abs(vLocal.z)/1.123);
      float enclosed = step(vLayer,19.5)*smoothstep(.15,1.,vUp);
      float visibility = mix(1.,.025+.38*pow(edge,14.),enclosed);
      bool blue = abs(vLayer-10.) < .5;
      vec3 F0 = blue ? vec3(.003,.078,1.) : vec3(.73,.76,.82);
      vec3 light = radiance * mix(F0,vec3(1.),f*.68) * visibility;
      if(blue) light += vec3(.0,.065,.9);
      if(abs(vLayer-10.) > .5 && abs(vLayer-10.) < 1.5)
        light += vec3(.0,.022,.17)*(1.-abs(vUp));
      gl_FragColor = vec4(light,1.);
      #include <colorspace_fragment>
    }`
})

export function mount(canvas, motion) {
  const small = matchMedia('(max-width: 730px), (pointer: coarse)').matches
  const low = navigator.hardwareConcurrency <= 4 || navigator.deviceMemory <= 4
  const renderer = new WebGLRenderer({ canvas, alpha:true, antialias:!low, powerPreference:'low-power' })
  const scene = new Scene()
  const camera = new PerspectiveCamera(26,1,.1,30)
  camera.position.z = 11.6
  const stack = new InstancedMesh(plate(low ? 4 : 9), material, count)
  stack.frustumCulled = false
  scene.add(stack)
  const part = new Object3D()
  let enabled = motion.matches
  const toggle = document.createElement('button')
  toggle.type = 'button'
  toggle.className = 'motion-toggle'
  canvas.after(toggle)
  const layers = Array.from({length:count},()=>({ready:0}))
  const intro = gsap.to(layers,{ready:1, duration:1.25, stagger:.041, ease:'power3.out',paused:true})
  const pose = {x:0,y:0,fan:0}
  const hero = canvas.closest('.hero')
  let visible = false, running = false, time = 0, elapsed = 0
  let fps = low ? 24 : small ? 30 : 60
  let slow = 0, sinceDraw = 0

  function draw() {
    stack.rotation.set(.48 + pose.y*.14 + .035*Math.sin(time*.43),
      pose.x*.21, -.13 + .045*Math.sin(time*.55) - pose.fan*.21, "ZXY")
    stack.position.y = .065*Math.sin(time*.92)
    stack.scale.setScalar(1 - pose.fan*.16)
    layers.forEach(({ready},i)=>{
      const n = (i-10)/10
      const wave = Math.sin(time*1.05-i*.235)
      const open = pose.fan
      part.position.set(.64*open*(n*n-.35), n*(1.39+.17*open) + .024*wave + (1-ready)*.85,0)
      part.rotation.set(0, .32 + time*.125 + n*(1.12-.94*open) + .115*wave - (1-ready)*1.3,
        -.49*open*n, 'ZXY')
      part.scale.setScalar(Math.max(.0001,ready))
      part.updateMatrix()
      stack.setMatrixAt(i,part.matrix)
    })
    stack.instanceMatrix.needsUpdate = true
    renderer.render(scene,camera)
  }

  function resize() {
    const size = Math.min(fps === 24 ? 480 : small ? 760 : 1152,
      Math.round(canvas.clientWidth*Math.max(1.5,Math.min(devicePixelRatio,2))))
    renderer.setSize(size,size,false)
    draw()
  }
  function tick(_,dt) {
    elapsed += dt
    sinceDraw += dt
    if (elapsed < 1000/fps - 1) return
    time += Math.min(sinceDraw,65)/1000
    sinceDraw = 0
    elapsed = Math.min(elapsed - 1000/fps, 1000/fps - 1)
    slow = dt > 40 ? slow+1 : Math.max(0,slow-.25)
    if (slow >= 15 && fps > 24) {
      fps = 24
      resize()
      return
    }
    draw()
  }
  function scroll() {
    if (!running) return
    const rect = canvas.getBoundingClientRect()
    const start = Math.max(0,Math.min((innerHeight-rect.height)/2,rect.top+scrollY))
    const fan = gsap.utils.clamp(0,1,(start-rect.top)/(start+rect.height*.12))
    gsap.to(pose,{fan,duration:.48,ease:'power2.out',overwrite:'auto'})
  }
  function tilt(x,y) {
    if (running) gsap.to(pose,{x,y,duration:.85,ease:'power3.out',overwrite:'auto'})
  }
  hero.addEventListener('pointermove',e=>{
    if (e.pointerType !== 'mouse' || !running) return
    const rect = hero.getBoundingClientRect()
    tilt(2*(e.clientX-rect.left)/rect.width-1,2*(e.clientY-rect.top)/rect.height-1)
  })
  hero.addEventListener('pointerleave',()=>tilt(0,0))
  window.addEventListener('scroll',scroll,{passive:true})
  function sync() {
    toggle.textContent = enabled ? 'Ⅱ' : '▷ Включить анимацию'
    toggle.setAttribute('aria-label', enabled ? 'Приостановить анимацию' : 'Включить анимацию')
    running = visible && !document.hidden && enabled
    if (running) {
      if (intro.progress() < 1) intro.play()
      scroll()
      gsap.ticker.add(tick)
    } else {
      gsap.ticker.remove(tick)
      intro.pause()
      gsap.killTweensOf(pose)
      if (!enabled && !motion.matches && !started) {
        intro.progress(1)
        pose.x = pose.y = pose.fan = time = 0
        draw()
      }
    }
  }
  document.addEventListener('visibilitychange',sync)
  let started = false
  toggle.onclick = () => {
    enabled = !enabled
    if (enabled && !started && !motion.matches) intro.pause(0)
    started = true
    sync()
  }
  motion.addEventListener('change',()=>{
    enabled = motion.matches
    started = false
    sync()
  })
  sync()
  new IntersectionObserver(([entry])=>{
    visible = entry.isIntersecting
    sync()
  }).observe(canvas)
  new ResizeObserver(resize).observe(canvas)
  resize()
}
