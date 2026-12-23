// raster ortografik: raster <perintah> <keluaran>. Perintah: W H skala; kanan xyz; atas xyz; maju xyz; pusat xyz; n; lalu n baris: posfile idxfile t0 tn id r g b halus
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <math.h>
#include <stdint.h>
typedef struct { char pf[256]; float *p; size_t nv; } PF; typedef struct { char f[256]; uint32_t *i; size_t n; } IF;
static PF pfs[64]; static int npf; static IF ifs[1024]; static int nif;
static void *slurp(const char *f, size_t *n){ FILE *h=fopen(f,"rb"); if(!h){fprintf(stderr,"tidak ada %s\n",f);exit(1);} fseek(h,0,SEEK_END); *n=ftell(h); rewind(h); void *b=malloc(*n); if(fread(b,1,*n,h)!=*n)exit(2); fclose(h); return b; }
static PF *gp(const char *f){ for(int i=0;i<npf;i++) if(!strcmp(pfs[i].pf,f)) return &pfs[i]; size_t n; strcpy(pfs[npf].pf,f); pfs[npf].p=slurp(f,&n); pfs[npf].nv=n/12; return &pfs[npf++]; }
static IF *gi(const char *f){ for(int i=0;i<nif;i++) if(!strcmp(ifs[i].f,f)) return &ifs[i]; size_t n; strcpy(ifs[nif].f,f); ifs[nif].i=slurp(f,&n); ifs[nif].n=n/4; return &ifs[nif++]; }
#define HN (1<<23)
typedef struct { int64_t k; float n[3]; } HE; static HE *ht;
static int64_t key(const float *p,int g){ int64_t a=(int64_t)lrintf(p[0]*5000)+200000,b=(int64_t)lrintf(p[1]*5000)+200000,c=(int64_t)lrintf(p[2]*5000)+200000; return ((a<<40)|(b<<20)|c)*64+g+1; }
static HE *find(int64_t k){ uint64_t h=(uint64_t)k*0x9E3779B97F4A7C15ULL>>41; while(ht[h&(HN-1)].k && ht[h&(HN-1)].k!=k) h++; HE *e=&ht[h&(HN-1)]; e->k=k; return e; }
int main(int c,char **v){ FILE *f=fopen(v[1],"r"); int W,H,n; float S,R[3],U[3],F[3],C[3]; if(fscanf(f,"%d %d %f %f %f %f %f %f %f %f %f %f %f %f %f %d",&W,&H,&S,R,R+1,R+2,U,U+1,U+2,F,F+1,F+2,C,C+1,C+2,&n)!=16) return 3;
 float *Z=malloc(4L*W*H),*N=calloc(3L*W*H,4); int32_t *I=malloc(4L*W*H); uint8_t *K=calloc(3L*W*H,1); for(long i=0;i<(long)W*H;i++){Z[i]=1e9;I[i]=-1;} ht=calloc(HN,sizeof(HE));
 typedef struct{char a[256],b[256];long t0,tn;int id,r,g,b3,s;} M; M *m=malloc(n*sizeof(M)); for(int i=0;i<n;i++) if(fscanf(f,"%255s %255s %ld %ld %d %d %d %d %d",m[i].a,m[i].b,&m[i].t0,&m[i].tn,&m[i].id,&m[i].r,&m[i].g,&m[i].b3,&m[i].s)!=9) return 4;
 for(int pass=0;pass<2;pass++) for(int i=0;i<n;i++){ PF *P=gp(m[i].a); IF *X=gi(m[i].b); for(long t=m[i].t0;t<m[i].t0+m[i].tn;t++){ float *a=P->p+3L*X->i[t*3],*b=P->p+3L*X->i[t*3+1],*d=P->p+3L*X->i[t*3+2];
  float e1[3]={b[0]-a[0],b[1]-a[1],b[2]-a[2]},e2[3]={d[0]-a[0],d[1]-a[1],d[2]-a[2]}; float g[3]={e1[1]*e2[2]-e1[2]*e2[1],e1[2]*e2[0]-e1[0]*e2[2],e1[0]*e2[1]-e1[1]*e2[0]};
  if(!pass){ HE *q[3]={find(key(a,m[i].s)),find(key(b,m[i].s)),find(key(d,m[i].s))}; for(int k=0;k<3;k++) for(int j=0;j<3;j++) q[k]->n[j]+=g[j]; continue; }
  float *q[3]={a,b,d},x[3],y[3],z[3],nn[3][3]; for(int k=0;k<3;k++){ float r[3]={q[k][0]-C[0],q[k][1]-C[1],q[k][2]-C[2]}; x[k]=W*.5f+S*(r[0]*R[0]+r[1]*R[1]+r[2]*R[2]); y[k]=H*.5f-S*(r[0]*U[0]+r[1]*U[1]+r[2]*U[2]); z[k]=r[0]*F[0]+r[1]*F[1]+r[2]*F[2]; HE *e=find(key(q[k],m[i].s)); float l=sqrtf(e->n[0]*e->n[0]+e->n[1]*e->n[1]+e->n[2]*e->n[2])+1e-20f; for(int j=0;j<3;j++) nn[k][j]=e->n[j]/l; }
  float A=(x[1]-x[0])*(y[2]-y[0])-(x[2]-x[0])*(y[1]-y[0]); if(fabsf(A)<1e-9f) continue; int x0=fmaxf(0,floorf(fminf(x[0],fminf(x[1],x[2])))),x1=fminf(W-1,ceilf(fmaxf(x[0],fmaxf(x[1],x[2])))),y0=fmaxf(0,floorf(fminf(y[0],fminf(y[1],y[2])))),y1=fminf(H-1,ceilf(fmaxf(y[0],fmaxf(y[1],y[2]))));
  for(int yy=y0;yy<=y1;yy++) for(int xx=x0;xx<=x1;xx++){ float px=xx+.5f,py=yy+.5f,w1=((px-x[0])*(y[2]-y[0])-(x[2]-x[0])*(py-y[0]))/A,w2=((x[1]-x[0])*(py-y[0])-(px-x[0])*(y[1]-y[0]))/A,w0=1-w1-w2; if(w0<-1e-4f||w1<-1e-4f||w2<-1e-4f) continue; float zz=w0*z[0]+w1*z[1]+w2*z[2]; long o=(long)yy*W+xx; if(zz>=Z[o]) continue; Z[o]=zz; I[o]=m[i].id; for(int j=0;j<3;j++) N[o*3+j]=w0*nn[0][j]+w1*nn[1][j]+w2*nn[2][j]; K[o*3]=m[i].r;K[o*3+1]=m[i].g;K[o*3+2]=m[i].b3; } } }
 // normal ke ruang layar, dibalik bila membelakangi
 for(long o=0;o<(long)W*H;o++){ float *q=N+o*3,a=q[0]*R[0]+q[1]*R[1]+q[2]*R[2],b=q[0]*U[0]+q[1]*U[1]+q[2]*U[2],d=-(q[0]*F[0]+q[1]*F[1]+q[2]*F[2]); if(d<0){a=-a;b=-b;d=-d;} q[0]=a;q[1]=b;q[2]=d; }
 f=fopen(v[2],"wb"); fwrite(&W,4,1,f); fwrite(&H,4,1,f); fwrite(Z,4,(long)W*H,f); fwrite(N,12,(long)W*H,f); fwrite(I,4,(long)W*H,f); fwrite(K,3,(long)W*H,f); fclose(f); return 0; }
