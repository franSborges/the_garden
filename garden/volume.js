'use strict';
// Rounded triangular torus: actual 3D surface, depth buffer and smooth lighting.
// Software rasterizer keeps the lens functional even without GPU/WebGL.
const jadeFrames=new Map();
function jadeMesh(){const n=96,m=32,verts=[],faces=[];const outline=[[-.49,-.86],[-.68,-.96,-.87,-.69,-.83,-.44],[-.76,.12,-.93,.76,-.64,.87],[-.35,.99,.55,.44,.87,.15],[1.12,-.08,.78,-.31,.51,-.47],[.21,-.65,-.30,-.76,-.49,-.86]];
 function contour(t){let q=t*5,i=Math.min(4,Math.floor(q)),u=q-i,v=1-u,a=i?outline[i].slice(4):outline[0],b=outline[i+1];return [v*v*v*a[0]+3*v*v*u*b[0]+3*v*u*u*b[2]+u*u*u*b[4],v*v*v*a[1]+3*v*v*u*b[1]+3*v*u*u*b[3]+u*u*u*b[5]];}
 function pos(i,j){let [x,y]=contour(((i+n)%n)/n),v=j/m*Math.PI*2,k=.745+.255*Math.cos(v),z=.205*Math.sin(v)*(1+.10*Math.sin(i/n*6.283*3));return [x*k,y*k,z];}
 for(let i=0;i<n;i++)for(let j=0;j<m;j++){let p=pos(i,j),a=pos(i+1,j),b=pos(i,j+1),a0=pos(i-1,j),b0=pos(i,j-1),u=a.map((v,k)=>v-a0[k]),v=b.map((v,k)=>v-b0[k]),normal=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],len=Math.hypot(...normal)||1;verts.push([...p,...normal.map(x=>-x/len)]);let A=i*m+j,B=((i+1)%n)*m+j,C=((i+1)%n)*m+(j+1)%m,E=i*m+(j+1)%m;faces.push([A,B,C],[A,C,E]);}return {verts,faces};}
const jade=jadeMesh();
function renderJade(ax,ay){const key=ax+','+ay;if(jadeFrames.has(key))return jadeFrames.get(key);const N=384,sc=N/2.48,c=document.createElement('canvas');c.width=c.height=N;let g=c.getContext('2d'),im=g.createImageData(N,N),pix=im.data,depth=new Float32Array(N*N);depth.fill(-Infinity);
 const ca=Math.cos(ax),sa=Math.sin(ax),cb=Math.cos(ay),sb=Math.sin(ay);function rot(x,y,z){let q=ca*y-sa*z,r=sa*y+ca*z;return [cb*x+sb*r,q,-sb*x+cb*r];}
 const V=jade.verts.map(v=>{let p=rot(...v.slice(0,3)),n=rot(...v.slice(3)),k=4.8/(4.8-p[2]);return [N/2+p[0]*sc*k,N/2+p[1]*sc*k,p[2],...n];});
 for(const f of jade.faces){let a=V[f[0]],b=V[f[1]],d=V[f[2]],den=(b[1]-d[1])*(a[0]-d[0])+(d[0]-b[0])*(a[1]-d[1]);if(Math.abs(den)<.00001)continue;let x0=Math.max(0,Math.floor(Math.min(a[0],b[0],d[0]))),x1=Math.min(N-1,Math.ceil(Math.max(a[0],b[0],d[0]))),y0=Math.max(0,Math.floor(Math.min(a[1],b[1],d[1]))),y1=Math.min(N-1,Math.ceil(Math.max(a[1],b[1],d[1])));
 for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){let u=((b[1]-d[1])*(x+.5-d[0])+(d[0]-b[0])*(y+.5-d[1]))/den,v=((d[1]-a[1])*(x+.5-d[0])+(a[0]-d[0])*(y+.5-d[1]))/den,w=1-u-v;if(u<-.0001||v<-.0001||w<-.0001)continue;let z=u*a[2]+v*b[2]+w*d[2],idx=y*N+x;if(z<=depth[idx])continue;depth[idx]=z;let nx=u*a[3]+v*b[3]+w*d[3],ny=u*a[4]+v*b[4]+w*d[4],nz=u*a[5]+v*b[5]+w*d[5],l=Math.hypot(nx,ny,nz)||1;nx/=l;ny/=l;nz/=l;
 // Surface lighting: emerald diffuse, broad glossy reflection, cool rim and warm bounce.
 let diffuse=Math.max(0,-.46*nx-.57*ny+.68*nz),spec=Math.pow(Math.max(0,-.25*nx-.31*ny+.917*nz),27),soft=Math.pow(Math.max(0,-.40*nx-.47*ny+.787*nz),6),rim=Math.pow(1-Math.abs(nz),3)*Math.max(0,-ny*.65-nx*.4+.3),bounce=Math.max(0,.6*nx+.5*ny+.3*nz),vein=.5+.5*Math.sin(x*.047+y*.025+1.4*Math.sin(y*.028));let k=idx*4;
 pix[k]=Math.min(255,2+diffuse*13+soft*13+spec*155+rim*39+bounce*7+vein*2);pix[k+1]=Math.min(255,30+diffuse*104+soft*38+spec*109+rim*73+bounce*20+vein*7);pix[k+2]=Math.min(255,26+diffuse*66+soft*33+spec*110+rim*63+bounce*10+vein*5);pix[k+3]=255;
 }}g.putImageData(im,0,0);
 // Flood-fill external transparent pixels; remaining transparent component is the real aperture.
 const seen=new Uint8Array(N*N),q=new Int32Array(N*N);let head=0,tail=0;function add(i){if(!seen[i]&&pix[i*4+3]===0){seen[i]=1;q[tail++]=i;}}for(let i=0;i<N;i++){add(i);add((N-1)*N+i);add(i*N);add(i*N+N-1);}while(head<tail){let i=q[head++];if(i%N)add(i-1);if(i%N<N-1)add(i+1);if(i>=N)add(i-N);if(i<N*(N-1))add(i+N);}
 let mask=document.createElement('canvas');mask.width=mask.height=N;let mg=mask.getContext('2d'),mi=mg.createImageData(N,N);for(let i=0;i<N*N;i++)if(!seen[i]&&!pix[i*4+3])mi.data[i*4+3]=255;mg.putImageData(mi,0,0);const out={stone:c,mask};if(jadeFrames.size>=40)jadeFrames.delete(jadeFrames.keys().next().value);jadeFrames.set(key,out);return out;}
// A sampled 3D density volume with front-to-back transmittance and directional light.
// Clouds are ray-integrated once per layer, then drift at different depths.
