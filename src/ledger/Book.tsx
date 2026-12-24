import {useEffect,useMemo,useRef} from 'react'
import {useFrame} from '@react-three/fiber'
import {RoundedBox} from '@react-three/drei'
import {Color,DoubleSide,Group,Mesh,Raycaster,Vector2} from 'three'
import {linen,stamp,surface} from './art'
import {beat,type Playhead} from './motion'

export function Book({head}:{head:Playhead}){
  const model=useRef<Group>(null!),hinge=useRef<Group>(null!),pen=useRef<Group>(null!)
  const paper=useRef<Mesh>(null!)
  const color=['#32604e','#fff4d2','#c48842'][head.choice]
  const textures=useMemo(()=>{
    const cloth=linen(),foil=stamp(head.choice)
    const pages=surface(512,512,c=>{
      c.fillStyle='#fff5d9';c.fillRect(0,0,512,512)
      for(let i=0;i<512;i+=4){c.fillStyle=i%12?'#b69a6e77':'#785b3877';c.fillRect(0,i,512,1)}
    })
    const ink=surface(1024,1366,c=>{
      c.fillStyle='#fff9ea';c.fillRect(0,0,1024,1366)
      c.fillStyle='#76735c38'
      for(let y=164;y<1290;y+=58)c.fillRect(55,y,912,2)
      const g=c.createLinearGradient(0,0,100,0);g.addColorStop(0,'#48331466');g.addColorStop(1,'#fff9ea00')
      c.fillStyle=g;c.fillRect(0,0,102,1366)
    })
    return {cloth,foil,pages,ink}
  },[head])
  useEffect(()=>{
    const ray=new Raycaster(),pointer=new Vector2()
    const canvas=textures.ink.image as HTMLCanvasElement,c=canvas.getContext('2d')!
    let last:Vector2|undefined
    const move=(e:PointerEvent)=>{
      if(head.p<5.82||head.still||(e.target as HTMLElement).closest('a,button,input')){last=undefined;document.body.style.cursor='';return}
      pointer.set(e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2)
      ray.setFromCamera(pointer,camera.current)
      const uv=ray.intersectObject(paper.current)[0]?.uv
      document.body.style.cursor=uv?'url("data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' width=\'32\' height=\'32\'%3E%3Cpath d=\'M1 30L5 19L23 1L30 8L12 26Z\' fill=\'%23B8893B\' stroke=\'%231F3A2E\'/%3E%3C/svg%3E") 1 30,crosshair':''
      if(!uv){last=undefined;return}
      const pt=new Vector2(uv.x*1024,(1-uv.y)*1366)
      if(last&&last.distanceTo(pt)<220){
        c.strokeStyle='#b8893b';c.lineWidth=6;c.lineCap='round'
        c.beginPath();c.moveTo(last.x,last.y);c.lineTo(pt.x,pt.y);c.stroke();textures.ink.needsUpdate=true
      }
      last=pt
    }
    const reset=()=>{last=undefined;document.body.style.cursor=''}
    window.addEventListener('scroll',reset)
    window.addEventListener('pointerup',reset)
    window.addEventListener('pointermove',move)
    return ()=>{window.removeEventListener('scroll',reset);window.removeEventListener('pointerup',reset);window.removeEventListener('pointermove',move);document.body.style.cursor='';Object.values(textures).forEach(t=>t.dispose())}
  },[head,textures])
  const camera=useRef<import('three').Camera>(null!)
  useFrame(state=>{
    camera.current=state.camera
    const p=head.p,final=p>4,open=final?beat(p,5.24,5.8):beat(p,.06,.72)
    model.current.visible=p<1.55||p>5.16
    if(!model.current.visible)return
    const scale=final?beat(p,5.16,5.68):1-beat(p,1,1.55)
    model.current.scale.setScalar(Math.max(.001,scale*(1-.35*open)))
    model.current.position.set(open*.88,final?0:-.9*open,-open*.2)
    model.current.rotation.set(-.47+.02*head.choice+.25*open,-.37+.45*open,[-.34,.15,-.18][head.choice]*(1-open)-open*.06,'ZXY')
    hinge.current.rotation.y=-3.11*open
    pen.current.scale.setScalar(Math.max(.001,1-beat(open,0,.6)))
  })
  const cover=<meshStandardMaterial map={textures.cloth} color={new Color(color).multiplyScalar(1.35)} bumpMap={textures.cloth} bumpScale={.035} roughness={.88}/>
  const gold=<meshStandardMaterial color="#dca654" metalness={.67} roughness={.36}/>
  return <group ref={model}>
    <RoundedBox args={[2.76,3.68,.105]} radius={.045} position-z={-.21} castShadow>{cover}</RoundedBox>
    <RoundedBox args={[2.64,3.55,.32]} radius={.045} castShadow><meshStandardMaterial color="#f6e8c8"/></RoundedBox>
    <mesh position={[0,-1.778,0]} rotation-x={Math.PI/2}><planeGeometry args={[2.56,.29]}/><meshStandardMaterial map={textures.pages}/></mesh>
    {Array.from({length:30},(_,i)=><mesh key={i} position={[1.321,0,(i-15)*.009]}><boxGeometry args={[.002,3.45,.002]}/><meshStandardMaterial color="#bfa77f"/></mesh>)}
    <mesh ref={paper} position-z={.162}><planeGeometry args={[2.62,3.52]}/><meshStandardMaterial map={textures.ink}/></mesh>
    <RoundedBox args={[.17,3.66,.49]} position-x={-1.321} radius={.08}>{cover}</RoundedBox>
    <group ref={hinge} position={[-1.34,0,.21]}>
      <group position-x={1.34}>
        <RoundedBox args={[2.76,3.68,.105]} radius={.045} castShadow>{cover}</RoundedBox>
        <mesh position-z={.054}><planeGeometry args={[2.76,3.68]}/><meshStandardMaterial map={textures.foil} transparent metalness={.44} roughness={.38}/></mesh>
        <mesh position-z={-.055} rotation-y={Math.PI}><planeGeometry args={[2.61,3.5]}/><meshStandardMaterial color="#fff6db"/></mesh>
        <mesh position={[-1.224,0,.053]}><boxGeometry args={[.026,3.64,.006]}/><meshStandardMaterial color="#101c16" transparent opacity={.4}/></mesh>
        {[-1.46,-1.4,1.4,1.46].map(y=><mesh key={y} position={[-1.29,y,.054]}><boxGeometry args={[.12,.016,.005]}/>{gold}</mesh>)}
      </group>
    </group>
    <mesh position={[.65,-1.94,-.06]} rotation-z={.08} castShadow><planeGeometry args={[.175,.76]}/><meshStandardMaterial side={DoubleSide} color="#c28a30" roughness={.63}/></mesh>
    <group ref={pen} position={[1.79,-.09,.2]} rotation-z={-.12}>
      <mesh castShadow><cylinderGeometry args={[.067,.063,2.46,32]}/><meshStandardMaterial color="#22372b" roughness={.38}/></mesh>
      <mesh position-y={.91} castShadow><cylinderGeometry args={[.078,.078,.92,32]}/>{gold}</mesh>
      <mesh position-y={.92} position-z={.085}><boxGeometry args={[.034,.72,.03]}/>{gold}</mesh>
      {[-1.22,.36,.42,1.35].map(y=><mesh key={y} position-y={y}><cylinderGeometry args={[.075,.075,.038,32]}/>{gold}</mesh>)}
      <mesh position-y={-1.39} rotation-z={Math.PI}><coneGeometry args={[.064,.31,20]}/>{gold}</mesh>
    </group>
  </group>
}
