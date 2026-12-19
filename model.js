import * as T from 'three'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'

const V=T.Vector3, pi=Math.PI
const material=(color,roughness=.56,metalness=0)=>new T.MeshStandardMaterial({color,roughness,metalness})
const pink=material(0xff658d),black=material(0x101024,.29),rim=material(0x323352,.34)
const gold=material(0xffcf18,.34),dark=material(0x07091a,.28)
const matte=color=>new T.MeshBasicMaterial({color})
function add(parent,obj,x=0,y=0,z=0){
  parent.add(obj)
  obj.position.set(x,y,z)
  return obj
}
function mesh(p,geo,m,...xyz){return add(p,new T.Mesh(geo,m),...xyz)}
const group=(p,...xyz)=>add(p,new T.Group(),...xyz)
const orb=new T.SphereGeometry(1,48,32)
function ball(p,m,x,y,z,a,b=a,c=a){
  const o=mesh(p,orb,m,x,y,z)
  o.scale.set(a,b,c)
  return o
}
function box(p,m,x,y,z,a,b,c,r){return mesh(p,new RoundedBoxGeometry(a,b,c,4,r),m,x,y,z)}
function path(p,m,pts,r){
  return mesh(p,new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(q=>new V(...q))),40,r,12),m)
}
// Sweep elliptical rings along a curved axis, with optional vertex tinting.
function form(p,mat,profile,shade){
  const curve=new T.CatmullRomCurve3(profile.map(([y,r,x=0])=>new V(x,y,r)))
  const pos=[],colors=[],idx=[],n=72
  for(let j=0;j<=80;j++){
    const {x,y,z:r}=curve.getPoint(j/80)
    for(let i=0;i<n;i++){
      const t=i*2*pi/n, a=x+r*Math.sin(t),b=r*Math.cos(t)
      pos.push(a,y,b)
      if(shade)colors.push(...shade(a,y,b).toArray())
      if(j){
        const h=j*n+i,k=j*n+(i+1)%n
        idx.push(h-n,k-n,h,k-n,k,h)
      }
    }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  if(shade)geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  geo.setIndex(idx)
  geo.computeVertexNormals()
  return mesh(p,geo,mat)
}
function glasses(p){
  const frame=group(p,0,.89,1.04)
  const reflection=matte(0x414865)
  for(const s of [-1,1]){
    const side=group(frame,s*.66,0,-.03)
    side.rotation.y=s*.32
    side.rotation.z=s*.065
    box(side,dark,0,0,0,1.29,.91,.24,.12)
    const lens=box(side,black,0,0,.071,1.12,.75,.16,.08)
    lens.scale.z=.99
    for(const [offset,w] of [[-.18,.14],[.00,.05]]){
      box(side,reflection,offset,.04,.154,w,.63,.006,.003).rotation.z=-.5
    }
    ball(side,material(0xbfcff7),s*.55,.32,.126,.04,.025,.015)
    path(frame,dark,[[s*1.17,.25,-.14],[s*1.24,.22,-.56],[s*1.21,.09,-1.1]],.08)
  }
  box(frame,dark,0,.17,.01,.46,.19,.22,.09)
}
function face(p){
  glasses(p)
  const smile=group(p,0,.195,1.136)
  smile.rotation.x=-.25
  const shape=new T.Shape()
  shape.moveTo(-.32,.08)
  shape.bezierCurveTo(-.28,-.24,.23,-.27,.32,.1)
  shape.quadraticCurveTo(0,.025,-.32,.08)
  mesh(smile,new T.ExtrudeGeometry(shape,{depth:.015,bevelThickness:.015,bevelSize:.02,bevelSegments:5}),matte(0x410e2d))
  ball(smile,matte(0xff5171),.005,-.102,.04,.145,.048,.01)
  for(const s of [-1,1]){
    const cheek=group(p,s*.68,.23,.923)
    cheek.rotation.y=s*.63
    ball(cheek,material(0xff416d),0,0,0,.21,.1,.026)
    for(const [x,y,r] of [[0,.055,.032],[.1,.008,.026],[-.07,-.018,.019]]){
      ball(cheek,material(0xc53060),x,y,.029,r,r,.012)
    }
  }
  // Over-ear studio headphones
  for(const s of [-1,1]){
    const ear=group(p,s*1.19,.79,0)
    ear.rotation.z=s*.18
    ear.rotation.y=-s*.23
    ball(ear,black,0,0,0,.31,.64,.58)
    ball(ear,rim,s*.18,0,0,.28,.564,.53)
    ball(ear,gold,s*.25,0,0,.24,.51,.476)
    ball(ear,black,s*.29,0,0,.238,.456,.427)
    ball(ear,rim,s*.37,0,0,.18,.37,.35)
    const mark=group(ear,s*.55,0,0)
    mark.rotation.y=s*pi/2
    for(let i=-2;i<=2;i++)box(mark,gold,i*.069,0,0,.042,[.12,.26,.38,.23,.12][i+2],.025,.012)
    path(p,black,[[s*1.32,1.09,0],[s*1.22,1.63,-.25],[s*.89,2,-.38],[s*.38,2.16,-.38],[0,2.17,-.38]],.112)
  }
}
function laptop(p){
  const l=group(p,0,-1.46,1.57)
  const silver=material(0x909fc7,.32,.12)
  box(l,silver,0,0,0,2.56,.105,1.48,.05)
  box(l,black,0,.053,-.1,2.32,.025,.96,.01)
  for(let i=0;i<12;i++)for(let j=0;j<4;j++)box(l,rim,(i-5.5)*.19,.073,j*.22-.44,.17,.025,.19,.01)
  const lid=group(l,0,0,.7)
  lid.rotation.x=.235
  const panel=box(lid,silver.clone(),0,.79,0,2.62,1.6,.103,.05)
  const verts=panel.geometry.getAttribute("position"),tint=[]
  for(let i=0;i<verts.count;i++){
    const v=.55+.33*verts.getY(i)-.09*verts.getX(i)
    tint.push(v,v+.04,v+.12)
  }
  panel.geometry.setAttribute("color",new T.Float32BufferAttribute(tint,3))
  panel.material.vertexColors=true
  box(lid,black,0,.79,-.046,2.55,1.54,.04,.02)
  const logo=group(lid,0,.82,.053)
  const white=matte(0xf7ffff)
  for(const s of [-1,1])for(const d of [-1,1]){
    box(logo,white,s*.276,d*.071,0,.22,.062,.028,.014).rotation.z=-s*d*.73
  }
  box(logo,white,0,0,0,.068,.49,.025,.012).rotation.z=-.335
}
function character(scene){
  const root=group(scene,0,.06,0),body=group(root)
  const skin=material(0xffffff,.6)
  skin.vertexColors=true
  const shell=form(body,skin,[[-1.92,0],[-1.83,.91],[-1.43,1.37],[-.91,1.5],[-.12,1.41],[.7,1.25],[1.32,1.05],[1.97,.78,.06],[2.52,.46,.23],[2.79,.212,.33],[2.84,0,.33]],(x,y,z)=>{
    const ao=Math.max(0,1-Math.abs(y-.66)*2)*Math.min(1,Math.max(0,z*2))
    return new T.Color(0xff7195).lerp(new T.Color(0xff427b),Math.min(1,ao+.28*Math.max(0,-y)))
  })
  shell.scale.z=.82
  face(body)
  const spots=material(0xf6457d)
  for(const [x,y,z,r] of [[.32,2.43,.405,.091],[.12,2.31,.453,.05],[.355,2.21,.51,.046],[-.46,1.69,.596,.044],[-.57,1.58,.539,.073]]){
    ball(body,spots,x,y,z,r,r,.034)
  }
  ball(root,material(0x0f83b6),0,-1.53,0,1.54,.758,1.19)
  const arms=[]
  for(const s of [-1,1]){
    const leg=group(root,s*1.11,-1.72,.55)
    leg.rotation.y=s*.43
    ball(leg,material(0x15c9ca),0,0,.05,.66,.632,.93)
    ball(leg,pink,0,-.047,.853,.539,.55,.804).rotation.x=-.3
    const joint=group(body,s*1.15,-.34,.21)
    const limb=form(joint,pink,[[-.43,0],[-.32,.35],[.08,.53],[.57,.485,s*.16],[1.21,.35,s*.137],[1.64,.23,0],[1.76,0,-s*.05]])
    arms.push({joint,limb,s})
  }
  laptop(root)
  return (t,wave,look)=>{
    root.rotation.y=-.46+look*.085
    body.position.y=Math.sin(2*t)*.024
    body.rotation.x=.036+Math.sin(t*4)*.012-wave*.086
    body.rotation.z=Math.sin(t*1.7)*.023+wave*.05
    for(const {joint,s} of arms){
      const w=s===1?wave:0
      const angle=2.16+Math.sin(t*14+s*1.5)*.112
      joint.quaternion.setFromEuler(new T.Euler(angle,-s*.19,0,'YXZ'))
      joint.quaternion.slerp(new T.Quaternion().setFromEuler(new T.Euler(.2,0,-.87+Math.sin(t*10)*.29)),w)
    }
  }
}
export function mount(canvas){
  const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,preserveDrawingBuffer:false})
  const size=Math.min(1050,Math.max(650,Math.round(canvas.clientWidth*devicePixelRatio*1.2)))
  renderer.setSize(size,size,false)
  const scene=new T.Scene()
  const camera=new T.OrthographicCamera(-3.35,3.35,3.35,-3.35,.1,40)
  camera.position.set(0,2.4,14)
  camera.lookAt(0,.15,0)
  scene.add(new T.HemisphereLight(0xfffaff,0xe28ada,1.16))
  for(const [x,y,z,color,intensity] of [[-4,7,4,0xffefd4,2.55],[2,4,-3,0xb4fcff,4.6],[4,1,2,0x9bbfff,1.05]]){
    const light=add(scene,new T.DirectionalLight(color,intensity),x,y,z)
    if(x<0){
      light.castShadow=true
      light.shadow.mapSize.set(1024,1024)
      light.shadow.normalBias=.025
      light.shadow.intensity=.56
      light.shadow.radius=4
    }
  }
  renderer.shadowMap.enabled=true
  const pose=character(scene)
  scene.traverse(o=>{if(o.isMesh)o.castShadow=o.receiveShadow=true})
  let waving=-10,next=6,look=0,target=0,last=-1
  let visible=false, enabled=false, frame=0
  const button=canvas.parentElement
  let manual=false
  function wave(){
    waving=performance.now()/1000
    next=waving+13
    manual=true
    sync()
  }
  function follow(e){target=e.clientX/innerWidth*2-1}
  function sync(){
    if(enabled&&visible)document.addEventListener('pointermove',follow)
    else document.removeEventListener('pointermove',follow)
    if((enabled||manual)&&visible){
      if(!frame)frame=requestAnimationFrame(render)
    }else{
      cancelAnimationFrame(frame)
      frame=0
    }
  }
  new IntersectionObserver(([e])=>{visible=e.isIntersecting;sync()}).observe(canvas)
  function render(time){
    frame=requestAnimationFrame(render)
    const t=time/1000
    if(t-last<.03)return
    last=t
    if(t>=next){waving=t;next=t+12+Math.random()*6}
    look+=(target-look)*.08
    const w=Math.max(0,Math.min(1,(t-waving)*3,(waving+2.15-t)*3))
    pose(enabled?t:Math.min(t-waving,2.15),w*w*(3-2*w),enabled?look:0)
    renderer.render(scene,camera)
    if(!button.classList.contains('ready')&&!renderer.getContext().isContextLost())button.classList.add('ready')
    if(manual&&t-waving>=2.15){manual=false;sync()}
  }
  return {wave,run(running){enabled=running;manual=false;sync()}}
}




