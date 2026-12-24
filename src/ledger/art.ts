import {CanvasTexture, SRGBColorSpace, RepeatWrapping} from 'three'

export function randomSequence(seed:number){
  return ()=>{seed=Math.imul(1664525,seed)+1013904223|0;return (seed>>>0)/4294967296}
}
export function surface(w:number,h:number,paint:(c:CanvasRenderingContext2D)=>void){
  const canvas=document.createElement('canvas')
  canvas.width=w;canvas.height=h
  paint(canvas.getContext('2d')!)
  const texture=new CanvasTexture(canvas)
  texture.colorSpace=SRGBColorSpace
  texture.anisotropy=4
  return texture
}
export function linen(){
  const random=randomSequence(37)
  const cloth=surface(512,512,c=>{
    c.fillStyle='#bcbcbc';c.fillRect(0,0,512,512)
    for(let i=0;i<512;i+=3){
      c.fillStyle='rgba(30,22,10,'+(.1+random()*.26)+')'
      c.fillRect(i,0,1,512);c.fillRect(0,i,512,1)
      for(let j=0;j<512;j+=3){
        c.fillStyle='rgba(255,255,255,'+random()*.65+')'
        c.fillRect(i+1,j+1,2,2)
      }
    }
    for(let i=0;i<3800;i++){
      c.fillStyle=random()>.55?'#fffff931':'#08090027'
      c.fillRect(random()*512,random()*512,i%2?1:random()*26,i%2?random()*25:1)
    }
  })
  cloth.wrapS=cloth.wrapT=RepeatWrapping;cloth.repeat.set(3,4)
  return cloth
}
// A foil stamp drawn as a transparent material. The winding lines follow the
// contour of the hills, so the print stays sharp even on a large display.
export function stamp(edition:number){
  return surface(2048,2732,c=>{
    c.scale(2,2);c.strokeStyle=c.fillStyle=edition===1?'#775022':'#ffdb86'
    c.lineWidth=2
    const line=(...points:number[])=>{c.beginPath();for(let j=0;j<points.length;j+=2)c.lineTo(points[j],points[j+1]);c.stroke()}
    const ring=(x:number,y:number,r:number,fill=false)=>{c.beginPath();c.arc(x,y,r,0,Math.PI*2);fill?c.fill():c.stroke()}
    const tree=(x:number,y:number,s:number)=>{
      line(x,y,x,y-s)
      for(let j=1;j<14;j++){
        const w=s*(.012+j*.013),top=y-s+j*s*.06
        line(x-w,top+w*.65,x,top,x+w,top+w*.65)
      }
    }
    c.strokeRect(97,52,877,1262);c.lineWidth=1
    c.strokeRect(105,60,861,1246)
    for(const x of [105,966])for(const y of [60,1306]){
      c.save();c.translate(x,y);c.scale(x===105?1:-1,y===60?1:-1)
      c.beginPath();c.arc(0,0,43,0,Math.PI/2);c.stroke();ring(16,16,4,true);c.restore()
    }
    c.translate(536,657)
    c.lineWidth=2.6
    if(edition===2){
      for(let i=0;i<12;i++){const r=245-i*13;line(-r,r,-r,-r*.4,0,-r,r,-r*.4,r,r,-r,r)}
      ring(0,0,65);return
    }
    ring(0,0,286);c.save();c.beginPath();c.arc(0,0,276,0,Math.PI*2);c.clip()
    ring(32,-101,51,true)
    for(let i=0;i<76;i++){
      const a=i*Math.PI/38,r=i%2?186:215
      line(32+Math.cos(a)*65,-101+Math.sin(a)*65,32+Math.cos(a)*r,Math.min(-65,-101+Math.sin(a)*r))
    }
    c.clearRect(-285,-65,570,370)
    const ridge=[-282,10,-175,-87,-142,-60,-95,-112,12,-14,64,-48,105,-20,204,-90,288,-20]
    c.beginPath();for(let j=0;j<ridge.length;j+=2)c.lineTo(ridge[j],ridge[j+1])
    c.lineTo(290,280);c.lineTo(-290,280);c.closePath();c.save();c.clip();c.clearRect(-290,-120,580,410);c.restore()
    line(...ridge)
    for(let i=0;i<13;i++)line(-95+i*4,-110+i*4,-146+i*4,-30+i*3)
    c.lineWidth=3
    line(-48,42,-48,-16,0,-51,48,-16,48,42,-48,42)
    line(-60,-13,0,-60,62,-13);c.strokeRect(-9,9,18,33)
    for(const x of [-35,21])c.strokeRect(x,1,14,16)
    for(const [x,h] of [[-206,127],[-155,109],[-112,76],[92,62],[147,136],[196,107],[233,65]])tree(x,54,h)
    for(let i=0;i<25;i++){
      c.lineWidth=i%4===0?3:1.65
      c.beginPath();c.moveTo(-292,35+i*10);c.bezierCurveTo(-95,80+i*3,165,0+i*15,298,76+i*9);c.stroke()
    }
    c.restore()
    for(const y of [-368,368]){line(-67,y,-18,y);line(18,y,67,y);line(-10,y,0,y-14,10,y,0,y+14,-10,y)}
  })
}
export function receipt(){
  return surface(256,512,c=>{
    c.fillStyle='#fffae9';c.fillRect(0,0,256,512)
    c.fillStyle='#385445';c.fillRect(60,47,136,20)
    const rand=randomSequence(19)
    for(let i=0;i<12;i++){c.fillRect(22,106+22*i,45+rand()*85,5);c.fillRect(185,106+22*i,45,5)}
    for(let i=24;i<232;i+=5)c.fillRect(i,412,1+rand()*3,55)
  })
}
