constexpr float pi=3.14159265f;
float sat(float x){return clamp(x,0.f,1.f);}
float smooth(float x){x=sat(x);return x*x*(3-2*x);}
struct V{
 float x=0,y=0,z=0;
 V operator+(V b)const{return {x+b.x,y+b.y,z+b.z};}
 V operator-(V b)const{return {x-b.x,y-b.y,z-b.z};}
 V operator*(float b)const{return {x*b,y*b,z*b};}
 float dot(V b)const{return x*b.x+y*b.y+z*b.z;}
 V cross(V b)const{return {y*b.z-z*b.y,z*b.x-x*b.z,x*b.y-y*b.x};}
 V unit()const{return *this*(1/sqrtf(max(.00000001f,dot(*this))));}
 V rx(float a)const{return{x,y*cosf(a)-z*sinf(a),z*cosf(a)+y*sinf(a)};}
 V ry(float a)const{return{x*cosf(a)+z*sinf(a),y,z*cosf(a)-x*sinf(a)};}
 V rz(float a)const{return{x*cosf(a)-y*sinf(a),y*cosf(a)+x*sinf(a),z};}
};
V rgb(int c){return {float(c>>16),float(c>>8&255),float(c&255)};}
struct Vertex{V pos,norm;};
struct Tri{Vertex a,b,c;int col;};
vector<Tri> tris;
template<class F>void grid(int n,int m,int c,F f){
 vector<Vertex> row(n+1);
 for(int j=0;j<=m;j++){
  Vertex prev;
  for(int i=0;i<=n;i++){
   Vertex v=f(float(i)/n,float(j)/m);
   if(i&&j){tris.push_back({prev,row[i],v,c});tris.push_back({prev,v,row[i-1],c});}
   prev=row[i];row[i]=v;
  }
 }
}
void oval(V center,V size,int color,float lean=0){
 grid(32,20,color,[=](float u,float v){
  float a=u*2*pi,b=(v-.5f)*pi;
  V d{cosf(a)*cosf(b),sinf(b),sinf(a)*cosf(b)};
  V pos{d.x*size.x,d.y*size.y,d.z*size.z};
  return Vertex{center+pos.rz(lean),V{d.x/size.x,d.y/size.y,d.z/size.z}.unit().rz(lean)};
 });
}
void box(V center,V size,float r,int color,float angle=0,float yaw=0){
 r=min(r,min({size.x,size.y,size.z})*.49f);
 for(int k=0;k<3;k++)for(float sign:{-1.f,1.f}){
  grid(9,9,color,[=](float u,float v){
   float a[3]={size.x*.5f,size.y*.5f,size.z*.5f},p[3]={},q[3]={};
   auto axis=[&](float t,int i){return t<.5?-a[i]+r*t*2.25f:a[i]-r*(1-t)*2.25f;};
   p[k]=a[k]*sign;p[(k+1)%3]=axis(u,(k+1)%3);p[(k+2)%3]=axis(v,(k+2)%3);
   for(int i=0;i<3;i++)q[i]=clamp(p[i],-a[i]+r,a[i]-r);
   V base{q[0],q[1],q[2]},normal=(V{p[0],p[1],p[2]}-base).unit();
   return Vertex{center+(base+normal*r).rz(angle).ry(yaw),normal.rz(angle).ry(yaw)};
  });
 }
}
void ring(V center,float radius,float inner,float height,int color,float start=0,float len=2*pi,float tilt=0){
 float bevel=min(height*.3f,.055f);
 auto point=[&](float a,float radius,float y,float nr,float ny){
  return Vertex{center+V{radius*cosf(a),y,radius*sinf(a)}.rx(tilt),V{nr*cosf(a),ny,nr*sinf(a)}.rx(tilt)};
 };
 grid(max(12,int(len*28)),16,color,[&](float u,float v){
  int j=lroundf(v*16);float a=start+len*u;
  if(j==0)return point(a,radius-bevel,-height/2,0,-1);
  if(j==1)return point(a,radius,-height/2+bevel,1,0);
  if(j<=7){float b=(j-2)*pi/10;return point(a,radius-bevel+bevel*cosf(b),height/2-bevel+bevel*sinf(b),cosf(b),sinf(b));}
  if(j<=13){float b=(j-8)*pi/10;return point(a,inner+bevel-bevel*sinf(b),height/2-bevel+bevel*cosf(b),-sinf(b),cosf(b));}
  if(j==14)return point(a,inner,-height/2,-1,0);
  return point(a,j==15?inner:radius-bevel,-height/2,0,-1);
 });
 if(len<6.28)for(float a:{start,start+len}){
  V n=V{-sinf(a),0,cosf(a)}.rx(tilt)*(a==start?-1:1);
  grid(1,1,color,[&](float u,float v){Vertex pt=point(a,inner+(radius-inner)*u,(v-.5f)*height,0,1);pt.norm=n;return pt;});
 }
}
struct Cam{
 V x,y,z;float scale;int width,height;
 V project(V p) const{return {width*.5f+p.dot(x)*scale,height*.5f-p.dot(y)*scale,p.dot(z)};}
};
Cam camera(V z,float s,int w,int h){
 z=z.unit();V x=V{0,1,0}.cross(z).unit();return{x,z.cross(x),z,s,w,h};
}
vector<float> depth,shadow;
vector<V> pixels;
constexpr int S=960;
void raster(Cam cam,bool light,Cam sun,V focus){
 auto buf=light?shadow.data():depth.data();
 auto lambert=[&](V n,V col){
  float nl=n.dot(sun.z),nv=fabs(n.dot(cam.z));
  float spec=powf(max(0.f,n.dot((sun.z+cam.z).unit())),20);
  float edge=powf(sat(1-nv),3);
  float lum=.775f+.25f*max(nl,0.f)+.13f*n.y+.09f*n.x;
  return col*lum+V{24,23,18}*spec+V{36,43,45}*edge+V{6,9,15}*(1-sat(nl));
 };
 for(auto &tri:tris){
  V a=cam.project(tri.a.pos-focus),b=cam.project(tri.b.pos-focus),c=cam.project(tri.c.pos-focus);
  float det=(b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x);
  if(fabs(det)<.00001)continue;
  int minX=max(0,int(ceilf(min({a.x,b.x,c.x})))),maxX=min(cam.width-1,int(max({a.x,b.x,c.x})));
  int minY=max(0,int(ceilf(min({a.y,b.y,c.y})))),maxY=min(cam.height-1,int(max({a.y,b.y,c.y})));
  V ca{},cb{},cc{};
  if(!light){V col=rgb(tri.col);ca=lambert(tri.a.norm,col);cb=lambert(tri.b.norm,col);cc=lambert(tri.c.norm,col);}
  float ux=(c.y-a.y)/det,uy=(a.x-c.x)/det,vx=(a.y-b.y)/det,vy=(b.x-a.x)/det;
  for(int y=minY;y<=maxY;y++)for(int x=minX;x<=maxX;x++){
   float u=(x-a.x)*ux+(y-a.y)*uy,v=(x-a.x)*vx+(y-a.y)*vy;
   if(u<-.00001f||v<-.00001f||u+v>1.00001f)continue;
   int i=y*cam.width+x;float z=a.z+(b.z-a.z)*u+(c.z-a.z)*v;
   if(z<=buf[i])continue;
   buf[i]=z;
   if(!light)pixels[i]=ca+(cb-ca)*u+(cc-ca)*v;
  }
 }
}
#include "scenes.h"
void paint(int scene,double phase){
 tris.clear();
 float t=phase*2*pi;
 if(scene)home(t);else flow(t);
 V focus{0,scene?1.63f:1.04f,0};
 float angle=(scene?.48f:.43f)+.32f*sinf(t),el=(scene?.42f:.62f)+.17f*cosf(t);
 Cam cam=camera({sinf(angle)*cosf(el),sinf(el),cosf(angle)*cosf(el)},H/(scene?7.85f:7.25f)*(1+.043f*sinf(t)),W,H);
 Cam sun=camera({-4,7,3},S/12.f,S,S);
 depth.assign(W*H,-100);shadow.assign(S*S,-100);pixels.resize(W*H);
 raster(sun,true,sun,focus);raster(cam,false,sun,focus);
 V bg=rgb(scene?0xfff4de:0xe3f6ee);
 dispatch_apply(H,dispatch_get_global_queue(QOS_CLASS_USER_INITIATED,0),^(size_t row){
  int y=row;
  for(int x=0;x<W;x++){
    int i=y*W+x;
    float dx=(x-W*.5f)/cam.scale,dy=(H*.5f-y)/cam.scale;
    bool ground=depth[i]<-90;
    V p=cam.x*dx+cam.y*dy;
    p=p+cam.z*(ground?(-focus.y-p.y)/cam.z.y:depth[i]);
    V col=ground?bg:pixels[i];
    if(fabs(dx)<5.6f){
      V q=sun.project(p);int sx=int(q.x),sy=int(q.y);
      float shade=0;
      if(sx>=32&&sy>=32&&sx<S-32&&sy<S-32){
        float delta=shadow[sy*S+sx]-q.z;
        int radius=ground?15:4;
        float total=0;
        for(int a=-2;a<=2;a++)for(int b=-2;b<=2;b++){
          float d=shadow[(sy+b*radius/2)*S+sx+a*radius/2]-q.z;
          total+=smooth((d-.025f)*12);
        }
        shade=total/25;
        if(!ground)shade=shade*.68f+.32f*smooth((delta-.018f)*12);
      }
      if(ground){
        float d=p.x*p.x*.105f+p.z*p.z*.14f;
        float ambient=.18f*expf(-d*d)+.12f*expf(-d);
        col=col*(1-ambient-.115f*shade);
      }else{
        float occ=0;
        int r=max(2,H/100);
        for(int j:{-r,r,-r*3,r*3}){
          int k=i+j,m=i+j*W;
          if(k<0||m<0||k>=W*H||m>=W*H)continue;
          for(int id:{k,m}){
            float d=depth[id]-depth[i];
            occ+=sat((d-.042f)*4)*sat(1-d*.64f);
          }
        }
        col=col*(1-.17f*shade-.033f*occ-.09f*sat(1-(p.y+focus.y)*4));
      }
    }
    auto byte=[](float x){return (unsigned)clamp(x+.5f,0.f,255.f);};
    frame[i]=0xff000000|(byte(col.x)<<16)|(byte(col.y)<<8)|byte(col.z);
  }
 });
}
