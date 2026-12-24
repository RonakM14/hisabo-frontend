import {Focus} from './Focus'
import {lazy,Suspense,useMemo,useRef,useState,useEffect} from 'react'
import {createRoot} from 'react-dom/client'
import {Canvas,useFrame} from '@react-three/fiber'
import {Environment,Lightformer} from '@react-three/drei'
import {ACESFilmicToneMapping,Group,MathUtils,DirectionalLight} from 'three'
import {Book} from './Book'
import {beat,type Playhead} from './motion'
import {surface} from './art'

const expo=(x:number)=>x===0||x===1?x:x<.5?2**(20*x-10)/2:1-2**(10-20*x)/2
const Receipts=lazy(()=>import('./Receipts'))
const Home=lazy(()=>import('./Home'))
function Set({head}:{head:Playhead}){
  const rig=useRef<Group>(null!),shadow=useRef<Group>(null!),light=useRef<DirectionalLight>(null!)
  const [seen,setSeen]=useState(0)
  const frames=useRef({slow:0,count:0})
  const shade=useMemo(()=>surface(256,256,c=>{
    const g=c.createRadialGradient(128,128,0,128,128,128)
    g.addColorStop(0,'#24180bcc');g.addColorStop(.48,'#251a0d70');g.addColorStop(1,'#251a0d00')
    c.fillStyle=g;c.fillRect(0,0,256,256)
  }),[])
  useEffect(()=>()=>shade.dispose(),[shade])
  useFrame(({clock,viewport,camera,gl},dt)=>{
    const {p,choice,small,still}=head
    if(p>2.12&&seen===0)setSeen(1)
    const f=frames.current
    if(!head.low&&dt<.25){
      f.count++;if(dt>.021)f.slow++
      if(f.count>45){
        if(f.slow>12){
          head.low=true;light.current.shadow.mapSize.set(512,512)
          light.current.shadow.map?.dispose();light.current.shadow.map=null
          gl.setPixelRatio(Math.min(1.25,devicePixelRatio))
        }
        f.count=f.slow=0
      }
    }
    const t=still?0:clock.elapsedTime
    const top=expo(beat(p,2,2.58))*(1-expo(beat(p,3.15,3.75)))
    const drift=still?0:Math.sin(t*.47)*.045
    camera.position.set(drift,drift*.48,10+drift-.33*top)
    camera.lookAt(0,0,0)
    const w=viewport.width,h=viewport.height
    const side=choice===2?-1:1
    const book=1-beat(p,.22,1)+beat(p,5.15,5.82)
    const size=small?Math.min(w/5.2,h*.344/4.6):Math.min(h*.74/4.65,w*.46/4.6,205*w/innerWidth)
    const cx=small?0:side*Math.min(.23*w,440*w/innerWidth)
    const cy=small?-.207*h:0
    const cursor=still?0:book
    rig.current.position.set(cx,cy+drift*size,0)
    rig.current.scale.setScalar(size)
    rig.current.rotation.y=MathUtils.damp(rig.current.rotation.y,(head.x*.115*cursor+drift)*(1-top),still?10000:6,dt)
    rig.current.rotation.x=MathUtils.damp(rig.current.rotation.x,-head.y*.1*cursor,still?10000:6,dt)
    shadow.current.position.set(cx+size*.13,cy-size*(1.48+.61*book),-.55)
    shadow.current.scale.set(size*5.1,size*(1.02+.2*Math.cos(t)),1)
    shadow.current.visible=p<2.61||p>3.36
  })
  return <>
    <hemisphereLight intensity={1.32} color="#fffcf3" groundColor="#bba884"/>
    <directionalLight ref={light} position={[-4,6,7]} intensity={2.12} castShadow shadow-mapSize={[1024,1024]} shadow-bias={-.0004} shadow-radius={5}/>
    <Environment resolution={128} frames={1} environmentIntensity={.46}>
      <Lightformer intensity={4} position={[-3,4,4]} scale={[4,6,1]} target={[0,0,0]}/>
      <Lightformer intensity={2} position={[4,1,2]} scale={[1,5,1]} target={[0,0,0]}/>
      <Lightformer intensity={2} position={[-1,2,-4]} scale={[6,2,1]} target={[0,0,0]}/>
    </Environment>
    <group ref={shadow}><mesh><planeGeometry/><meshBasicMaterial transparent opacity={.45} map={shade} depthWrite={false}/></mesh></group>
    <group ref={rig}>
      <Book head={head}/>
      <Suspense fallback={null}><Receipts head={head}/></Suspense>
      {seen>0&&<Suspense fallback={null}><Home head={head}/></Suspense>}
    </group>
  </>
}
export function mount(host:HTMLElement,head:Playhead){
  const root=createRoot(host)
  root.render(<Canvas dpr={[1,2]} shadows="percentage" camera={{fov:30,position:[0,0,10]}}
    gl={{alpha:true,antialias:true,toneMapping:ACESFilmicToneMapping,toneMappingExposure:1}}>
    <Set head={head}/><Focus head={head}/>
  </Canvas>)
  return ()=>root.unmount()
}
