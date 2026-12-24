import {Strip} from './Ring'
import {categories} from './sample'
import {useMemo,useRef,useEffect} from 'react'
import {useFrame} from '@react-three/fiber'
import {DoubleSide,Group,InstancedMesh,Object3D} from 'three'
import {randomSequence,receipt} from './art'
import {beat,type Playhead} from './motion'

const heights=categories.map(c=>2.8*c.amount/categories[0].amount)
export default function Receipts({head}:{head:Playhead}){
  const swarm=useRef<InstancedMesh>(null!),chart=useRef<Group>(null!)
  const [slips,texture,temp]=useMemo(()=>{
    const random=randomSequence(72)
    return [Array.from({length:280},(_,i)=>({
      x:(random()-.5)*4.3,y:random()*3.15-1.26,z:(random()-.5)*2.3,
      a:random()*6,b:random()*5,lag:random()*.28,k:i%5
    })),receipt(),new Object3D()] as const
  },[])
  useEffect(()=>()=>texture.dispose(),[texture])
  useFrame(({clock})=>{
    const {p,low,small,still}=head
    const count=low?75:small?125:280
    const t=still?0:clock.elapsedTime
    swarm.current.visible=p>.18&&p<1.98
    chart.current.visible=p>1.5&&p<2.44
    if(swarm.current.visible){
      swarm.current.count=count
      for(let i=0;i<count;i++){
        const s=slips[i],rise=beat(p,.18+s.lag,.68+s.lag),sort=beat(p,1.03+s.lag,1.57+s.lag)
        const stack=(i/count)*heights[s.k],mix=rise*(1-sort)
        const bounce=Math.sin(sort*Math.PI)*.42
        temp.position.set((s.x+.1*Math.cos(s.a+t))*mix+(s.k-2)*.81*sort,
          -1+(s.y+1+.09*Math.sin(s.b+t))*mix+stack*sort+bounce,s.z*mix)
        temp.rotation.set((s.a+Math.sin(t*.3)*.25)*(1-sort)+sort*Math.PI/2,s.b*(1-sort),s.a*mix)
        const scale=rise*(1-beat(p,1.77,1.98))
        temp.scale.set(scale*(.24+.42*sort),scale*(.48+.39*sort),1)
        temp.updateMatrix();swarm.current.setMatrixAt(i,temp.matrix)
      }
      swarm.current.instanceMatrix.needsUpdate=true
    }
    const flat=beat(p,2.03,2.44)
    chart.current.rotation.set(.39*(1-flat),-.35*(1-flat),0)
    chart.current.children.forEach((bar,i)=>{
      const h=heights[i]*beat(p,1.53+i*.04,1.84+i*.04)
      bar.scale.set(.65,h+.001,.87*(1-flat)+.018)
      bar.position.set((i-2)*.81,h/2-1.25,0)
    })
  })
  return <>
    <instancedMesh args={[undefined,undefined,280]} ref={swarm} frustumCulled={false}>
      <planeGeometry/><meshStandardMaterial map={texture} side={DoubleSide}/>
    </instancedMesh>
    {categories.map((c,i)=><Strip key={c.label} head={head} index={i}/>)}
    <group ref={chart}>
      {categories.map(({color})=><mesh castShadow key={color}><boxGeometry/><meshStandardMaterial color={color} roughness={.9}/></mesh>)}
    </group>
  </>
}
