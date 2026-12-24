constexpr int jade=0x198362,light=0x8cc9a6,apricot=0xfc9669,gold=0xf7b242,cream=0xffedcd,dark=0x105644;
void coin(V p,float r,float tilt,float angle){
 ring(p,r,0,.12,gold,0,2*pi,tilt);
 ring(p+V{0,.065,0}.rx(tilt),r*.86,r*.77,.029,0xffda73,0,2*pi,tilt);
 ring(p+V{0,.07,0}.rx(tilt),r*.32,0,.031,0xffda73,angle,2*pi,tilt);
}
void sprig(float x,float y,float z,float r){
 oval({x-.18f*r,y+.38f*r,z},{.18f*r,.46f*r,.13f*r},jade,.55);
 oval({x+.15f*r,y+.27f*r,z+.08f*r},{.16f*r,.37f*r,.13f*r},light,-.72f);
 oval({x,y+.23f*r,z+.15f*r},{.17f*r,.29f*r,.12f*r},0x69ac70,.14f);
}
void flow(float t){
 // A ceramic spending breakdown alongside the income and expense bars.
 float p=.5f-.5f*cosf(t);
 box({0,.15,0},{6,.3,4.15},.15,0x84bea9);
 box({0,.35,0},{5.95,.25,4.08},.12,0xfff9e9);
 for(int i=0;i<6;i++){
  float x=-2.12f+i*.84f;
  float wave=smooth((p-.065f*i)*1.65f);
  float h=1.53f+.22f*i+.16f*sinf(i*3.4f);
  h*=1-.69f*wave;
  float g=h*(.35f+.13f*cosf(i*3.f))+.16f;
  box({x,.47f+h*.5f,-1.12},{.61f,h,.62f},.105,i==5?dark:jade);
  box({x,.47f+g*.5f,-.37},{.61f,g,.56f},.105,i==5?0xed805b:0xffae80);
 }
 float theta=-1.8f+.55f*sinf(t);
 float amounts[]={1800,680,395,280,245};
 int colors[]={jade,light,0xffc063,0xef825d,0x78a1b8};
 for(int j=0;j<5;j++){
   float span=amounts[j]*2*pi/3400,mid=theta+span/2;
   float rise=smooth((p-.04f*j)*1.52f);
   float offset=.33f*rise;
   V pos={-.53f+offset*cosf(mid),.77f+rise*(.75f+.28f*cosf(t*2+j)),.95f+offset*sinf(mid)};
   ring(pos,1.22,.62,.52,colors[j],theta+.019f,span-.038f);
   theta+=span;
 }
 for(int i=0;i<7;i++){
   float f=smooth((p-.06f*i)*1.64f);
   coin({1.57f,.56f+i*.135f+f*i*.109f,1.12f},.46,0,0);
 }
 coin({1.47f+.25f*sinf(t),1.95f+.8f*p+.14f*cosf(2*t),1.12},.53f,1.12f+.4f*sinf(t),t);
 sprig(-2.22,.47,.7,.9);sprig(2.38,.47,.68,.69);
}
void tree(float x,float z,float s,float phase){
 float h=(1.05f+.15f*sinf(phase))*s;
 box({x,.42f+h*.38f,z},{.145f,h*.77f,.145f},.065f,0x97633f);
 oval({x,.46f+h,z},{s*.44f,h*.72f,s*.44f},0x499568,.035f*sinf(phase));
 oval({x+.15f*s,.47f+h*.79f,z+.14f*s},{s*.34f,h*.42f,s*.36f},0x79b779);
}
void home(float t){
 float p=smooth((.5f-.5f*cosf(t)-.1f)*1.38f);
 float loft=p*.83f;
 box({0,.14,0},{6.16,.26,4.58},.125,0xc79e65);
 box({0,.32,0},{6.22,.24,4.62},.119,0x94bf7e);
 for(int i=0;i<4;i++){
  box({0,.47f+.12f*sinf(t*2-i*.7f)*p,1.24f+i*.29f},{.86,.09,.24},.044,0xffebbf);
 }
 tree(-2.26,-.66,1.41,t);tree(2.14,-1.24,1.65,t+1);
 tree(-2.49,.39,.83,t+2);tree(2.48,.14,.82,t+1);
 box({0,.58,-.13},{3.49,.26,2.58},.12,0xe2ad7f);
 float b=.7f+p*.22f;
 box({0,b+.72f,-.14},{3.24,1.47,2.23},.09,cream);
 // Gable and ridge.
 float eave=b+1.42f+loft*.45f;
 for(float sign:{-1.f,1.f}){
   grid(1,1,cream,[=](float u,float v){
     return Vertex{{(u-.5f)*3.2f*(1-v),eave+v*1.27f,-.14f+sign*1.1f},{0,0,sign}};
   });
   grid(1,1,cream,[=](float u,float v){
     return Vertex{{sign*1.6f*(1-v),eave+v*1.27f,-1.24f+u*2.2f},V{sign*.794f,1,0}.unit()};
   });
 }
 for(float side:{-1.f,1.f}){
  float roof=eave+.65f+loft*.49f;
  float rx=side*(.92f+p*.25f);
  box({rx,roof,-.14},{2.6,.21,2.83},.099,0x347a61,-side*.66f);
  for(int j=0;j<12;j++)box({rx,roof+.098f,-1.39f+j*.224f},{2.56,.08,.086},.039,0x569c78,-side*.66f);
  float x=side*.99f;
  box({x,b+.8f,.99},{.734,.824,.13},.06,0xf5b271);
  box({x,b+.8f,1.064},{.58,.68,.062},.03,0x659ba3);
  box({x,b+.8f,1.1},{.055,.7,.035},.015,cream);
  box({x,b+.8f,1.11},{.6,.054,.035},.015,cream);
  box({x,b+.39f,1.065},{.88,.102,.26},.049,0xfff1d9);
  box({side*1.63f,b+.73f,-.1},{.06,.76,.89},.029,0x6ba2a5);
  box({side*1.67f,b+.73f,-.1},{.045,.075,.92},.021,cream);
  box({side*1.67f,b+.73f,-.1},{.045,.75,.07},.021,cream);
  sprig(side*1.08,.45,1.58,.7);
  for(int j=0;j<3;j++)oval({side*(1.6f+j*.32f),.65f,1.16f-j*.12f},{.35f,.4f-j*.04f,.41f},j%2?light:jade);
 }
 box({.94f+p*.26f,eave+1.06f+loft*.64f,-.78},{.42,1.05,.46},.065,0xe78b5d);
 box({.94f+p*.26f,eave+1.59f+loft*.64f,-.78},{.53,.16,.58},.065,0xffb375);
 ring({0,eave+.45f,1},.284,0,.085,dark,0,2*pi,pi/2);
 ring({0,eave+.45f,1.05},.3,.211,.09,0xffb350,0,2*pi,pi/2);
 box({0,b+.57f,1.017},{.74,1.22,.16},.078,jade);
 box({0,b+.63f,1.107},{.55,.9,.04},.019,0x176f54);
 oval({.24f,b+.55f,1.18},{.068,.068,.068},gold);
 for(int i=0;i<3;i++)coin({-2.21f,.53f+.129f*i+p*i*.14f,1.76f},.446,0,0);
 for(int i=0;i<5;i++)coin({2.19f,.53f+.129f*i+p*i*.14f,1.75f},.409,0,0);
}
