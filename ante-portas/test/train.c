// train MLP with Adam. args: out.json in.bin...   NIN fixed; augment by left-right mirror and side swap
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <math.h>
#define F 5
#define PF 25
#define NIN (F*PF+14)
#define N1 48
#define N2 24
#define BS 256
typedef struct{float w1[NIN][N1],b1[N1],w2[N2][N1],b2[N2],w3[N2],b3[1];}Net;
static Net n,g,m,v;static float *D;static long R;
static unsigned long long rs=88172645463325252ULL;static unsigned rnd(){rs^=rs<<13;rs^=rs>>7;rs^=rs<<17;return rs>>20;}
static float rf(){return (rnd()%100000)/100000.0f*2-1;}
static void mirror(const float*a,float*o){memcpy(o,a,NIN*4);for(int f=0;f<F;f++){memcpy(o+f*PF,a+(F-1-f)*PF,PF*4);float t=o[f*PF+1];o[f*PF+1]=o[f*PF+2];o[f*PF+2]=t;}}
static void swp(const float*a,float*o){memcpy(o,a,NIN*4);for(int f=0;f<F;f++){float*q=o+f*PF;const float*p=a+f*PF;for(int i=0;i<4;i++)q[i]=-p[i];memcpy(q+5,p+14,36);memcpy(q+14,p+5,36);q[23]=-p[23];q[24]=-p[24];}int k=F*PF;memcpy(o+k,a+k+6,24);memcpy(o+k+6,a+k,24);o[k+13]=-a[k+13];}
static float fwd(Net*n,const float*x,float*h1,float*h2){memcpy(h1,n->b1,sizeof n->b1);for(int i=0;i<NIN;i++){float q=x[i];if(q!=0)for(int j=0;j<N1;j++)h1[j]+=q*n->w1[i][j];}for(int j=0;j<N1;j++)if(h1[j]<0)h1[j]=0;float o=n->b3[0];for(int k=0;k<N2;k++){float t=n->b2[k];for(int j=0;j<N1;j++)t+=h1[j]*n->w2[k][j];h2[k]=t>0?t:0;o+=h2[k]*n->w3[k];}return tanhf(o);}
int main(int c,char**a){long cap=0;for(int i=3;i<c;i++){FILE*f=fopen(a[i],"rb");fseek(f,0,2);long s=ftell(f);rewind(f);D=realloc(D,cap+s);fread((char*)D+cap,1,s,f);cap+=s;fclose(f);}
 int W=NIN+1;R=cap/4/W;int ep=atoi(a[2]);float*pn=(float*)&n,*pg=(float*)&g,*pm=(float*)&m,*pv=(float*)&v;int P=sizeof(Net)/4;
 for(int i=0;i<NIN;i++)for(int j=0;j<N1;j++)n.w1[i][j]=rf()*.12f;for(int k=0;k<N2;k++){for(int j=0;j<N1;j++)n.w2[k][j]=rf()*.2f;n.w3[k]=rf()*.2f;}
 long tr=R*95/100;long steps=ep*tr/BS;double L=0;long T=0;
 for(long s=1;s<=steps;s++){memset(&g,0,sizeof g);for(int z=0;z<BS;z++){float*r=D+(rnd()%tr)*W;float x[NIN],y[NIN],h1[N1],h2[N2];memcpy(x,r,NIN*4);float t=r[NIN];if(rnd()&1){mirror(x,y);memcpy(x,y,sizeof x);}if(rnd()&1){swp(x,y);memcpy(x,y,sizeof x);t=-t;}
   float o=fwd(&n,x,h1,h2),e=o-t;L+=e*e;T++;float d=2*e*(1-o*o)/BS;g.b3[0]+=d;float dh[N1]={0};for(int k=0;k<N2;k++){if(h2[k]<=0)continue;g.w3[k]+=d*h2[k];float dk=d*n.w3[k];g.b2[k]+=dk;for(int j=0;j<N1;j++){g.w2[k][j]+=dk*h1[j];dh[j]+=dk*n.w2[k][j];}}for(int j=0;j<N1;j++){if(h1[j]<=0)dh[j]=0;g.b1[j]+=dh[j];}for(int i=0;i<NIN;i++)if(x[i]!=0)for(int j=0;j<N1;j++)g.w1[i][j]+=x[i]*dh[j];}
  float lr=0.0025f*0.5f*(1+cosf(3.14159f*s/steps))+1e-5f,c1=1-powf(.9f,s),c2=1-powf(.999f,s);for(int i=0;i<P;i++){pm[i]=.9f*pm[i]+.1f*pg[i];pv[i]=.999f*pv[i]+.001f*pg[i]*pg[i];pn[i]-=lr*(pm[i]/c1/(sqrtf(pv[i]/c2)+1e-8f)+1e-4f*pn[i]);}
  if(s%(steps/4)==0){double vl=0,v0=0;long q=0;for(long i=tr;i<R;i++){float h1[N1],h2[N2];float*r=D+i*W;float o=fwd(&n,r,h1,h2)-r[NIN];vl+=o*o;v0+=r[NIN]*r[NIN];q++;}printf("step %ld train %.4f val %.4f (base %.4f)\n",s,L/T,vl/q,v0/q);L=0;T=0;}}
 FILE*o=fopen(a[1],"w");fprintf(o,"{\"n1\":%d,\"n2\":%d",N1,N2);
#define PR(nm,p,c) {fprintf(o,",\"" nm "\":[");for(int i=0;i<(c);i++)fprintf(o,i?",%.4g":"%.4g",((float*)(p))[i]);fprintf(o,"]");}
 PR("w1",n.w1,NIN*N1)PR("b1",n.b1,N1)PR("w2",n.w2,N2*N1)PR("b2",n.b2,N2)PR("w3",n.w3,N2)PR("b3",n.b3,1)fprintf(o,"}");fclose(o);printf("rows %ld\n",R);}
