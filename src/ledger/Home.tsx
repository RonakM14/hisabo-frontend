import {useMemo,useRef} from 'react'
import {useFrame} from '@react-three/fiber'
import {CatmullRomCurve3,Group,Mesh,MeshPhysicalMaterial,Shape,Vector3,MathUtils} from 'three'
import {beat,type Playhead} from './motion'

function Cottage(){
  const wall=useMemo(()=>{const s=new Shape();s.moveTo(-.66,0);s.lineTo(.66,0);s.lineTo(.66,1.1);s.lineTo(0,1.75);s.lineTo(-.66,1.1);s.closePath();return s},[])
  return <group rotation-y={-.48}>
    <mesh position-z={-.65} castShadow receiveShadow><extrudeGeometry args={[wall,{depth:1.3,bevelThickness:.014,bevelSize:.012,bevelSegments:1}]}/><meshStandardMaterial color="#fff5d9"/></mesh>
    {[-1,1].map(sign=><group key={sign}>
      <mesh position={[sign*.39,1.41,0]} rotation-z={-sign*Math.PI/4} castShadow><boxGeometry args={[1.18,.075,1.62]}/><meshStandardMaterial color="#31513a"/></mesh>
      <mesh position={[sign*.414,.6,.67]}><boxGeometry args={[.24,.31,.04]}/><meshStandardMaterial color="#be8c3f"/></mesh>
      <mesh position={[.68,.6,sign*.32]}><boxGeometry args={[.04,.35,.29]}/><meshStandardMaterial color="#ac8645"/></mesh>
    </group>)}
    <mesh position={[0,.34,.68]}><boxGeometry args={[.32,.68,.06]}/><meshStandardMaterial color="#2e4537"/></mesh>
    <mesh position={[0,1.19,.68]}><circleGeometry args={[.116,32]}/><meshStandardMaterial color="#b8893b"/></mesh>
    <mesh position={[.48,1.42,-.31]} castShadow><boxGeometry args={[.22,.75,.25]}/><meshStandardMaterial color="#fff0cc"/></mesh>
  </group>
}
export default function Home({head}:{head:Playhead}){
  const set=useRef<Group>(null!),house=useRef<Group>(null!),coins=useRef<Group>(null!),glass=useRef<Mesh>(null!),desk=useRef<Mesh>(null!)
  const path=useMemo(()=>new CatmullRomCurve3([new Vector3(-2,-.86,1),new Vector3(-1.2,-.86,.18),new Vector3(-.14,-.86,.53),new Vector3(.71,-.86,.2),new Vector3(1.6,-.86,-.7)]),[])
  const saved=useRef(head.saving)
  useFrame((state,dt)=>{
    const {p,still,small}=head
    if(p<3||p>5.9){set.current.visible=false;return}
    set.current.visible=true
    const privacy=beat(p,4.04,4.77),enter=beat(p,3.06,3.72),leave=beat(p,5.06,5.81)
    const track=still?.5:head.travel
    saved.current=still?head.saving:MathUtils.damp(saved.current,head.saving,16,dt)
    const target=.99-.44*(saved.current-250)/3000
    const stop=target+(.88-target)*privacy
    const size=(.76+.24*enter-.25*privacy)*(1-leave)
    set.current.scale.setScalar(Math.max(.001,size))
    set.current.rotation.x=.33-.17*privacy
    set.current.position.set(small?0:(.5-track)*.85*(1-privacy),small?(track-.5)*.45:0,0)
    house.current.position.copy(path.getPoint(stop));house.current.position.y=-1.13
    house.current.scale.setScalar(enter*.84+.001)
    coins.current.children.forEach((coin,i)=>{
      const movement=enter*(.82+.18*track)
      const progress=(i+1)/12*stop*(movement+(1-movement)*privacy)
      coin.position.copy(path.getPoint(progress))
      coin.rotation.set(Math.PI/2, -.53+Math.sin(progress*6)*.3, -progress*17-(still?0:Math.sin(state.clock.elapsedTime)*.04),'YZX')
      coin.scale.setScalar((.001+beat(p,3.08+i*.028,3.38+i*.028))*(.25+.48*stop))
    })
    glass.current.visible=privacy>.005
    glass.current.scale.setScalar(.02+privacy*.98)
    const material=glass.current.material as MeshPhysicalMaterial
    material.thickness=.18+.8*Math.sin(privacy*Math.PI)
    desk.current.scale.setScalar(.001+privacy)
  })
  return <group ref={set}>
    <group ref={house}><Cottage/></group>
    <group ref={coins}>{Array.from({length:9},(_,i)=><group key={i}>
      <mesh castShadow><cylinderGeometry args={[.255,.255,.084,40]}/><meshStandardMaterial color={i%3===0?'#bb8839':'#eee0ba'} roughness={.68}/></mesh>
      <mesh position-y={.044} rotation-x={-Math.PI/2}><torusGeometry args={[.202,.012,6,40]}/><meshStandardMaterial color="#bf914e" metalness={.28}/></mesh>
      <mesh position-y={.048} rotation={[0,Math.PI/4,0]}><boxGeometry args={[.112,.016,.112]}/><meshStandardMaterial color="#c69a54" roughness={.43}/></mesh>
    </group>)}</group>
    <mesh position-y={-1.18} ref={desk} receiveShadow><cylinderGeometry args={[2.71,2.8,.15,80]}/><meshStandardMaterial color="#b98c4a" roughness={.54}/></mesh>
    <mesh position-y={-1.11} ref={glass}><sphereGeometry args={[2.69,64,36,0,Math.PI*2,0,Math.PI/2]}/>
      <meshPhysicalMaterial transmission={1} roughness={.085} ior={1.38} thickness={.2} clearcoat={.65} transparent/>
    </mesh>
  </group>
}
