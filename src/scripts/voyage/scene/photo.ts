// La photo que l'on lance : un tirage de quatre-vingts blocs. Au repos, ils ne
// font qu'un ; en route, ils se séparent et ne montrent que leur dos chiffré.
// Tout le vol d'un bloc (de la pose A à la pose B) est calculé dans le shader.
import { BoxGeometry, CanvasTexture, InstancedBufferAttribute, InstancedMesh, LinearFilter, Matrix4, ShaderMaterial, Vector3, type Texture } from 'three';

export const NX = 8, NY = 10, RAPPORT = 0.8;
const alea = (() => { let g = 11; return () => { g = (Math.imul(g, 1103515245) + 12345) >>> 0; return (g >>> 8) / 16777216; }; })();

let dos: CanvasTexture | null = null;
/** Le dos : ce que verrait quelqu'un qui écoute le réseau. Des signes, tirés au hasard. */
export function dosChiffre() {
  if (dos) return dos;
  const c = document.createElement('canvas'); c.width = 768; c.height = 960; const x = c.getContext('2d')!;
  x.fillStyle = '#15110e'; x.fillRect(0, 0, 768, 960); x.font = '700 38px "JetBrains Mono", monospace'; x.textBaseline = 'middle'; x.textAlign = 'center';
  const abc = '0123456789ABCDEF';
  for (let j = 0; j < 20; j++) for (let i = 0; i < 16; i++) { const r = alea(); x.fillStyle = r > 0.86 ? '#4d8dff' : r > 0.4 ? '#f3eee6' : '#8d847a'; x.fillText(abc[Math.floor(alea() * 16)] + abc[Math.floor(alea() * 16)], 24 + i * 48, 24 + j * 48); }
  dos = new CanvasTexture(c); dos.minFilter = LinearFilter; dos.generateMipmaps = false; dos.anisotropy = 4; return dos;
}

export class Photo {
  m: InstancedMesh; u: ShaderMaterial['uniforms'];
  constructor(img: Texture) {
    const g = new BoxGeometry(RAPPORT / NX, 1 / NY, 0.012), n = NX * NY, a = new Float32Array(n * 4);
    for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) a.set([((i + 0.5) / NX - 0.5) * RAPPORT, (j + 0.5) / NY - 0.5, alea(), alea()], (j * NX + i) * 4);
    g.setAttribute('aBloc', new InstancedBufferAttribute(a, 4));
    this.u = { uA: { value: new Matrix4() }, uB: { value: new Matrix4() }, uP: { value: 0 }, uEtal: { value: 0 }, uArc: { value: new Vector3() }, uDisp: { value: 0 }, uChif: { value: 0 }, uT: { value: 0 }, uGel: { value: 0 }, uVoile: { value: 0 }, uSens: { value: 1 }, uAlpha: { value: 1 }, uImg: { value: img }, uDos: { value: dosChiffre() } };
    const mat = new ShaderMaterial({ transparent: true, uniforms: this.u,
      vertexShader: `attribute vec4 aBloc;uniform mat4 uA,uB;uniform float uP,uEtal,uDisp,uChif,uT,uGel,uSens;uniform vec3 uArc;varying vec2 vC;varying vec3 vN,vV;varying float vF,vG;
      float dx(float x){x=clamp(x,0.,1.);return x*x*x*(x*(x*6.-15.)+10.);}
      void main(){
        float o=mix(.5-uSens*aBloc.x/${RAPPORT.toFixed(1)},aBloc.z,.45);
        float q=clamp(uP*(1.+uEtal)-o*uEtal,0.,1.),e=dx(q),s=sin(3.14159*e);
        vec3 r=vec3(aBloc.z-.5,aBloc.w-.5,fract(aBloc.z*7.3+aBloc.w*3.1)-.5);
        // En vol, le bloc se retourne : on ne voit que son dos.
        float tour=3.14159*(smoothstep(.02,.26,e)+smoothstep(.74,.98,e));float pen=s*(r.x*.9+sin(uT*1.1+aBloc.w*30.)*.12);
        // La vague : posés, les blocs se retournent les uns après les autres, et reviennent.
        float ph=aBloc.x*1.15-aBloc.y*.35+aBloc.z*.10,w=uChif*smoothstep(-.42,-.22,ph+.16*sin(uT*.55)+(uChif-1.)*1.4)*(1.-smoothstep(.30,.48,ph+.16*sin(uT*.55)));tour+=3.14159*smoothstep(.0,1.,w);
        vec3 c0=vec3(aBloc.xy,0.);float bat=sin(3.14159*clamp(w,0.,1.));
        c0.z+=bat*.10+w*(.02+.05*aBloc.w+.012*sin(uT*1.3+aBloc.z*40.));c0.xy*=1.+w*.05;
        vec3 l=position;float cy=cos(tour),sy=sin(tour);l=vec3(cy*l.x+sy*l.z,l.y,-sy*l.x+cy*l.z);vec3 n=vec3(cy*normal.x+sy*normal.z,normal.y,-sy*normal.x+cy*normal.z);
        float cp=cos(pen),sp=sin(pen);l.yz=mat2(cp,sp,-sp,cp)*l.yz;n.yz=mat2(cp,sp,-sp,cp)*n.yz;l*=1.-.18*s;
        vec3 a=(uA*vec4(c0,1.)).xyz,b=(uB*vec4(c0,1.)).xyz;
        vec3 p=mix(a,b,e)+uArc*s+r*uDisp*s*vec3(.55,1.,1.1);p.y+=s*uDisp*.05*sin(uT*1.4+aBloc.z*50.)*(1.-uGel);
        p+=mix(mat3(uA)*l,mat3(uB)*l,e);
        vN=normalize(mix(mat3(uA)*n,mat3(uB)*n,e));vF=normal.z;vC=aBloc.xy+position.xy;vG=s;
        vec4 m=viewMatrix*vec4(p,1.);vV=cameraPosition-p;gl_Position=projectionMatrix*m;}`,
      fragmentShader: `uniform sampler2D uImg,uDos;uniform float uGel,uVoile,uAlpha;varying vec2 vC;varying vec3 vN,vV;varying float vF,vG;
      void main(){
        // Le tirage : coins arrondis, marge blanche.
        vec2 t=vec2(${(RAPPORT / 2).toFixed(2)},.5);vec2 k=abs(vC)-t+.045;float d=length(max(k,0.))+min(max(k.x,k.y),0.)-.045;float aa=fwidth(d);float al=1.-smoothstep(-aa,aa*.2,d);if(al<.02)discard;
        vec3 c;
        if(vF>.5){vec2 m=t-.030;vec2 k2=abs(vC)-m+.026;float d2=length(max(k2,0.))+min(max(k2.x,k2.y),0.)-.026;vec3 ph=texture2D(uImg,(vC/m)*.5+.5).rgb;
          ph*=mix(vec3(1.),vec3(1.02,.88,.92),uVoile);ph*=1.-uVoile*(.30+.55*smoothstep(.25,-.45,vC.y));c=mix(ph,vec3(.985,.975,.955),smoothstep(-aa,aa*.3,d2));}
        else if(vF<-.5)c=texture2D(uDos,vec2(.5-vC.x/(2.*t.x),vC.y+.5)).rgb;
        else c=vec3(.80,.77,.73);
        vec3 n=normalize(vN),v=normalize(vV);if(dot(n,v)<0.)n=-n;vec3 r=reflect(-v,n);
        // Un papier brillant : la fenêtre du studio y passe quand il tourne.
        float f=smoothstep(.10,.0,abs(r.x*.8+r.y*.6-.62))*.5+smoothstep(.03,.0,abs(r.x*.8+r.y*.6-.82))*.3;c+=vec3(1.,.97,.92)*f*.42*(1.-uVoile);
        c*=.80+.20*clamp(dot(n,normalize(vec3(-.35,.75,.9)))*1.25,0.,1.);
        c=mix(c,vec3(dot(c,vec3(.3,.5,.2)))*vec3(1.,.93,.86)*.72,uGel*vG*.7);
        gl_FragColor=vec4(c,al*uAlpha);}` });
    this.m = new InstancedMesh(g, mat, n); this.m.frustumCulled = false; this.m.renderOrder = 4; this.m.visible = false;
    const id = new Matrix4(); for (let i = 0; i < n; i++) this.m.setMatrixAt(i, id);
  }
  /** Entière, à une place. */
  poser(a: Matrix4) { this.u.uA.value.copy(a); this.u.uB.value.copy(a); this.u.uP.value = 0; this.u.uDisp.value = 0; this.m.visible = true; }
  /** En blocs, entre deux places. */
  verser(a: Matrix4, b: Matrix4, p: number, etal: number, disp: number, arc: [number, number, number]) { const u = this.u; u.uA.value.copy(a); u.uB.value.copy(b); u.uP.value = p; u.uEtal.value = etal; u.uDisp.value = disp; u.uArc.value.set(...arc); this.m.visible = true; }
}
