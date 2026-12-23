// voksel <perintah> <keluaran>: nx ny nz  x0 y0 z0  d  n; baris: posfile idxfile t0 tn label mode(0=isi,1=permukaan)
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <math.h>
#include <stdint.h>
typedef struct { char f[256]; void *p; } B; static B bs[64]; static int nb;
static void *slurp(const char *f){ for(int i=0;i<nb;i++) if(!strcmp(bs[i].f,f)) return bs[i].p; FILE *h=fopen(f,"rb"); if(!h){fprintf(stderr,"tidak ada %s\n",f);exit(1);} fseek(h,0,SEEK_END); long n=ftell(h); rewind(h); void *b=malloc(n); if(fread(b,1,n,h)!=(size_t)n) exit(2); fclose(h); strcpy(bs[nb].f,f); return bs[nb++].p=b; }
static int cmp(const void*a,const void*b){ float x=*(float*)a,y=*(float*)b; return x<y?-1:x>y; }
int main(int c,char **v){ FILE *f=fopen(v[1],"r"); int N[3],n; float O[3],d; if(fscanf(f,"%d %d %d %f %f %f %f %d",N,N+1,N+2,O,O+1,O+2,&d,&n)!=8) return 3; long T=(long)N[0]*N[1]*N[2]; uint8_t *V=calloc(T,1); uint8_t *S=calloc(T,1);
 for(int q=0;q<n;q++){ char a[256],b[256]; long t0,tn; int lab,mode; if(fscanf(f,"%255s %255s %ld %ld %d %d",a,b,&t0,&tn,&lab,&mode)!=6) return 4; float *P=slurp(a); uint32_t *I=(uint32_t*)slurp(b)+3*t0; float lo[3]={1e9,1e9,1e9},hi[3]={-1e9,-1e9,-1e9}; for(long k=0;k<3*tn;k++) for(int j=0;j<3;j++){ float x=(P[3L*I[k]+j]-O[j])/d; if(x<lo[j])lo[j]=x; if(x>hi[j])hi[j]=x; }
  int A[3],Z[3],bad=0; for(int j=0;j<3;j++){ A[j]=floorf(lo[j])-1; Z[j]=ceilf(hi[j])+1; if(A[j]<0)A[j]=0; if(Z[j]>N[j])Z[j]=N[j]; if(Z[j]<=A[j])bad=1; } if(bad) continue;
  if(mode==1){ for(long k=0;k<tn;k++){ float *p[3]; for(int j=0;j<3;j++)p[j]=P+3L*I[3*k+j]; float m=0; for(int e=0;e<3;e++){ float *u=p[e],*w=p[(e+1)%3]; float l=sqrtf((u[0]-w[0])*(u[0]-w[0])+(u[1]-w[1])*(u[1]-w[1])+(u[2]-w[2])*(u[2]-w[2])); if(l>m)m=l; } int s=ceilf(m/d*2)+1; for(int x=0;x<=s;x++) for(int y=0;y<=s-x;y++){ float r=(float)x/s,t=(float)y/s; int g[3],ok=1; for(int j=0;j<3;j++){ g[j]=floorf((p[0][j]+(p[1][j]-p[0][j])*r+(p[2][j]-p[0][j])*t-O[j])/d); if(g[j]<0||g[j]>=N[j])ok=0; } if(ok) V[g[0]+(long)N[0]*(g[1]+(long)N[1]*g[2])]=lab; } } continue; }
  for(int j=0;j<3;j++){} long bx=Z[0]-A[0],by=Z[1]-A[1],bz=Z[2]-A[2]; memset(S,0,T<bx*by*bz?T:bx*by*bz);
  for(int ax=0;ax<3;ax++){ int u=(ax+1)%3,w=(ax+2)%3; long nu=Z[u]-A[u],nw=Z[w]-A[w]; int *cnt=calloc(nu*nw+1,4); float *L=NULL; for(int pass=0;pass<2;pass++){ if(pass){ long s=0; for(long i=0;i<=nu*nw;i++){ int x=cnt[i]; cnt[i]=s; s+=x; } L=malloc(4*(s+1)); }
    for(long k=0;k<tn;k++){ float x[3],y[3],z[3]; for(int j=0;j<3;j++){ float *p=P+3L*I[3*k+j]; x[j]=(p[u]-O[u])/d-A[u]; y[j]=(p[w]-O[w])/d-A[w]; z[j]=(p[ax]-O[ax])/d; } float D=(x[1]-x[0])*(y[2]-y[0])-(x[2]-x[0])*(y[1]-y[0]); if(fabsf(D)<1e-9f) continue; int x0=fmaxf(0,floorf(fminf(x[0],fminf(x[1],x[2]))-1)),x1=fminf(nu-1,ceilf(fmaxf(x[0],fmaxf(x[1],x[2])))),y0=fmaxf(0,floorf(fminf(y[0],fminf(y[1],y[2]))-1)),y1=fminf(nw-1,ceilf(fmaxf(y[0],fmaxf(y[1],y[2]))));
      for(int yy=y0;yy<=y1;yy++) for(int xx=x0;xx<=x1;xx++){ float px=xx+.50137f,py=yy+.49873f,w1=((px-x[0])*(y[2]-y[0])-(x[2]-x[0])*(py-y[0]))/D,w2=((x[1]-x[0])*(py-y[0])-(px-x[0])*(y[1]-y[0]))/D; if(w1<0||w2<0||w1+w2>=1) continue; long o=yy*nu+xx; if(!pass) cnt[o]++; else L[cnt[o]++]=z[0]+w1*(z[1]-z[0])+w2*(z[2]-z[0]); } } }
    long s=0; for(long o=0;o<nu*nw;o++){ long e=cnt[o],m=e-s; if(m>1){ qsort(L+s,m,4,cmp); for(long k=0;k+1<m;k+=2){ int a0=ceilf(L[s+k]-.5f),b0=floorf(L[s+k+1]-.5f); if(a0<A[ax])a0=A[ax]; if(b0>=Z[ax])b0=Z[ax]-1; for(int t=a0;t<=b0;t++){ int g[3]; g[ax]=t-A[ax]; g[u]=o%nu; g[w]=o/nu; S[g[0]+bx*(g[1]+by*g[2])]++; } } } s=e; } free(cnt); free(L); }
  long isi=0; for(long z=0;z<bz;z++) for(long y=0;y<by;y++) for(long x=0;x<bx;x++) if(S[x+bx*(y+by*z)]>=2){ V[x+A[0]+(long)N[0]*(y+A[1]+(long)N[1]*(z+A[2]))]=lab; isi++; } printf("%d %ld\n",lab,isi); }
 f=fopen(v[2],"wb"); fwrite(V,1,T,f); fclose(f); return 0; }
