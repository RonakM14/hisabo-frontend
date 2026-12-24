import {useMemo,useEffect} from 'react'
import {useFrame} from '@react-three/fiber'
import {FullScreenQuad} from 'three/examples/jsm/postprocessing/Pass.js'
import {DepthTexture,HalfFloatType,ShaderMaterial,Vector2,WebGLRenderTarget} from 'three'
import type {Playhead} from './motion'

// A small, depth-dependent circle of confusion. Keep the type and dashboard
// outside the pass and skip the extra framebuffer on constrained devices.
export function Focus({head}:{head:Playhead}){
  const pass=useMemo(()=>{
    const target=new WebGLRenderTarget(1,1,{type:HalfFloatType,samples:2,depthTexture:new DepthTexture(1,1)})
    const size=new Vector2()
    const material=new ShaderMaterial({
      uniforms:{picture:{value:target.texture},depthMap:{value:target.depthTexture},resolution:{value:size},focus:{value:10}},
      vertexShader:'varying vec2 vUv; void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader:`
      varying vec2 vUv;
      uniform sampler2D picture, depthMap;
      uniform vec2 resolution;
      uniform float focus;
      void main(){
        float z=texture2D(depthMap,vUv).r;
        float d=100./(1000.-z*999.9);
        float r=z>=1.?0.:clamp((abs(d-focus)-.55)*1.5,0.,2.5);
        vec4 color=texture2D(picture,vUv);
        if(r>.12){
          for(int i=0;i<8;i++){
            float a=float(i)*.785398;
            color+=texture2D(picture,vUv+vec2(cos(a),sin(a))*r/resolution);
          }
          color/=9.;
        }
        if(color.a>.001)color.rgb/=color.a;
        gl_FragColor=color;
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        gl_FragColor.rgb*=gl_FragColor.a;
      }`,
      depthTest:false,depthWrite:false
    })
    return {target,size,material,quad:new FullScreenQuad(material)}
  },[])
  useEffect(()=>()=>{pass.target.dispose();pass.material.dispose();pass.quad.dispose()},[pass])
  useFrame(({gl,scene,camera})=>{
    gl.getDrawingBufferSize(pass.size)
    if(head.small||head.low||head.still||pass.size.x*pass.size.y>5000000||!gl.extensions.has('EXT_color_buffer_float')){
      if(pass.target.width>1)pass.target.setSize(1,1)
      gl.render(scene,camera);return
    }
    pass.target.setSize(pass.size.x,pass.size.y)
    pass.material.uniforms.focus.value=camera.position.z-.2
    gl.setRenderTarget(pass.target)
    gl.render(scene,camera)
    gl.setRenderTarget(null)
    pass.quad.render(gl)
  },1)
  return null
}
