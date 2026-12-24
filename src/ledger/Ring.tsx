import {useMemo,useRef} from 'react'
import {useFrame} from '@react-three/fiber'
import {DoubleSide,Mesh,MeshBasicMaterial,PlaneGeometry} from 'three'
import {beat,type Playhead} from './motion'
import {categories,totalSpent} from './sample'

// Bend a subdivided strip from a flat bar into its share of the dashboard ring.
export function Strip({index,head}:{index:number,head:Playhead}){
  const ref=useRef<Mesh<PlaneGeometry,MeshBasicMaterial>>(null!)
  const start=categories.slice(0,index).reduce((n,item)=>n+item.amount,0)/totalSpent
  const fraction=categories[index].amount/totalSpent
  const strip=useMemo(()=>new PlaneGeometry(1,1,1,60),[])
  useFrame(()=>{
    const p=head.p
    const mesh=ref.current
    mesh.visible=p>=2.44&&p<2.79
    if(!mesh.visible)return
    const attr=strip.attributes.position
    const bend=beat(p,2.45,2.63),zoom=beat(p,2.58,2.78)
    mesh.material.opacity=1-beat(p,2.62,2.78)
    for(let j=0;j<attr.count;j++){
      const u=j%2,v=Math.floor(j/2)/60
      const a=(start+v*fraction)*Math.PI*2
      const r=(1.4+u*.48)*(1-.83*zoom)
      const x=(index-2)*.81+(u-.5)*.65
      const y=(1-v)*2.8*categories[index].amount/categories[0].amount-1.25
      attr.setXYZ(j,x*(1-bend)+Math.sin(a)*r*bend+zoom*1.04,
        y*(1-bend)+Math.cos(a)*r*bend-zoom*.7,.02)
    }
    attr.needsUpdate=true
  })
  return <mesh ref={ref} geometry={strip} frustumCulled={false}>
    <meshBasicMaterial side={DoubleSide} transparent color={categories[index].color} depthWrite={false}/>
  </mesh>
}
