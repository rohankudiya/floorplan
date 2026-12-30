// The neighbourhood under the tower: a lit top-down map on the ground, with boxes, trees, palms and cars standing on it.
// Near things are 3D; with distance they fade into the drone panorama, which has its own far city, sea and sky.
export const MAP = {cx:13, cz:7, half:320}, POD = [-13, -11, 43, 30], PH = 20;
const FADE = `
precision highp float;
uniform sampler2D env,map;uniform float u0,dim;varying vec3 w;varying vec3 col;varying vec3 nn;varying vec3 st;varying vec3 bd;
const float PI=3.14159265;
vec2 ev(vec3 n,float o){return vec2(o-atan(-n.z,n.x)/(2.*PI),.5-asin(clamp(n.y,-1.,1.))/PI);}
vec2 mu(vec2 p){return (p-vec2(${MAP.cx.toFixed(1)},${MAP.cz.toFixed(1)}))/${(MAP.half * 2).toFixed(1)}+.5;}
float inMap(vec2 u){vec2 q=min(u,1.-u);return smoothstep(0.,.06,min(q.x,q.y));}
vec3 grade(vec3 c){float g=dot(c,vec3(.3,.6,.1));return mix(vec3(g),c,.80)*vec3(1.02,.93,.82);}
float coast(float x){float s=(-x-60.)/40.;return 78.+9.6*(s>20.?s:log(1.+exp(s)))-.0013*pow(max(0.,x-60.),2.);}
float hash(vec2 p){return fract(sin(dot(p,vec2(12.99,78.23)))*43758.55);}
vec3 done(vec3 c,float far0,float far1){vec3 v=w-cameraPosition,n=normalize(v);float L=length(v.xz);vec3 e=texture2D(env,ev(n,u0+1.)).rgb;
 c=mix(c,vec3(.80,.60,.42),.22*smoothstep(60.,far1,L));c=far0<0.?mix(c,mix(vec3(.45,.35,.26),texture2D(env,vec2(ev(n,u0+1.).x,.535)).rgb,.35),.62*smoothstep(120.,far1,L)):mix(c,e,smoothstep(far0,far1,L));
 float g=dot(c,vec3(.3,.6,.1));vec3 k=vec3(.125,.10,.088);return mix(c,mix(k*.62+c*.27,k+g*vec3(.10,.085,.075),clamp(dim-1.,0.,1.)),min(dim,1.));}   // dim 1: faint under the open home, 2: gone
`;
const GROUND = FADE + `void main(){vec2 u=mu(w.xz);float k=inMap(u),d=w.z-coast(w.x);vec3 c=mix(vec3(.30,.235,.165),grade(texture2D(map,u).rgb),k);
 if(d>-.3){vec3 n=normalize(w-cameraPosition);float a=fract(u0+1.-atan(-n.z,n.x)/(2.*PI));a=a>.7?.085:clamp(a,.085,.36);float L=length(w-cameraPosition),r=.0022*sin(w.x*.55+w.z*.9+2.*sin(w.x*.11+w.z*.07))*exp(-L/120.);
  vec3 s=texture2D(env,vec2(a,.512+.062-abs(mod(max(0.,-asin(n.y)/PI-.012),.124)-.062)+r)).rgb;float foam=smoothstep(5.5,.5,d+1.6*sin(w.x*.35)+sin(w.x*1.3));c=mix(s*.9,vec3(.78,.68,.56),foam*.5);}
 gl_FragColor=vec4(done(c,330.,820.),1.);}`;
// st.x: 0 plain, 1 flats, 2 podium. bd: metres along the wall, height, storey seed
const BOX = FADE + `void main(){vec3 c;vec2 u=mu(w.xz);
 if(nn.y>.5){float k=inMap(u);c=st.x>1.5||st.x<.5&&st.y>.5?grade(texture2D(map,u).rgb):mix(col*.80,grade(texture2D(map,u).rgb),k);if(st.x<.5&&st.y<.5)c=col*.86;}
 else{float l=nn.x>.5?1.08:nn.z>.5?.98:nn.z<-.5?.52:.56;if(nn.y<-.5)l=.4;c=col*l*(l>.9?vec3(1.10,.95,.76):vec3(.96,.95,1.));float y=bd.y;
  if(st.x>.5&&st.x<1.5){float fl=y/3.15,b=bd.x/3.4;vec2 id=floor(vec2(b,fl)),f=fract(vec2(b,fl));vec2 aw=fwidth(vec2(b,fl))+1e-4;float v=1.-smoothstep(.25,.8,max(aw.x,aw.y));
   float kind=step(.5,hash(vec2(st.z,3.)));vec4 W=mix(vec4(.24,.76,.34,.78),vec4(.08,.92,.30,.80),kind);
   float win=smoothstep(W.x-aw.x,W.x+aw.x,f.x)*(1.-smoothstep(W.y-aw.x,W.y+aw.x,f.x))*smoothstep(W.z-aw.y,W.z+aw.y,f.y)*(1.-smoothstep(W.w-aw.y,W.w+aw.y,f.y));
   float top=step(y,st.y-1.);float lit=step(.90,hash(id+st.z));vec3 g=mix(vec3(.17,.15,.14),vec3(.42,.31,.21),l>.9?hash(id*1.7+st.z)*.7:.15);g=mix(g,vec3(1.,.74,.40),lit*.85);
   float band=smoothstep(.90,.93,f.y)*(1.-smoothstep(.97,1.,f.y))*v;c=mix(c,c*.72,band);c=mix(c,g,win*top*mix(.0,1.,v));c=mix(c,c*.80,(1.-v)*.6);
   c*=.93+.10*hash(vec2(floor(y/3.15),st.z));}
  if(st.x>1.5){float b=bd.x/4.2,f=fract(b);if(y<5.4){float mul=smoothstep(.0,.03,f)*(1.-smoothstep(.97,1.,f));float r=smoothstep(5.3,4.9,y)*smoothstep(.1,.5,y);vec3 g=mix(vec3(1.,.72,.40),vec3(.55,.36,.21),y/5.4)*(.72+.28*hash(vec2(floor(b),2.)));c=mix(vec3(.16,.13,.11),g,mul*r);}
   else if(y<18.6){float s=fract((y-5.4)/.62);float aw=fwidth(y/.62);float sl=mix(smoothstep(.45,.55,s),.5,clamp(aw*1.4,0.,1.));float pier=step(f,.09);vec3 dk=vec3(.21,.16,.125)+vec3(.30,.18,.08)*exp(-pow(fract((y-5.4)/3.3)*2.2,2.))*.8;c=mix(dk,col*vec3(.86,.70,.56)*l,sl);c=mix(c,col*l*1.05,pier);}}
  c*=mix(.62,1.,smoothstep(0.,11.,y));}
 gl_FragColor=vec4(done(c,-1.,800.),1.);}`;
const LEAF = FADE + `void main(){float l=.50+.42*max(0.,dot(normalize(nn),normalize(vec3(.72,.42,.56))))+.16*nn.y;vec3 c=col*l*(.80+.40*hash(floor(w.xz*2.2)+floor(w.y*2.2)));gl_FragColor=vec4(done(c,-1.,800.),1.);}`;

export function makeCity(T, d, uni) {
  const G = new T.Group(), mat = (vs, fs, o = {}) => new T.ShaderMaterial({uniforms:uni, vertexShader:'varying vec3 w,col,nn,st,bd;' + vs, fragmentShader:fs, ...o});
  const add = m => { m.frustumCulled = false; G.add(m); return m; };
  const ground = new T.PlaneGeometry(2600, 2600); ground.rotateX(-Math.PI / 2);
  add(new T.Mesh(ground, mat('void main(){w=position;col=nn=st=bd=vec3(0.);gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}', GROUND)));
  // boxes: [x, z, width, depth, height, r, g, b, kind, y0]
  const B = d.b.map(b => [...b.slice(0, 8), b[8] ? 0 : 1, 0, b[8] ? 1 : 0]), [a, b, c, e] = POD, cx = (a + c) / 2, cz = (b + e) / 2, W = c - a, D = e - b, S = [.86, .77, .66];
  B.push([cx, cz, W, D, PH, ...S, 2, 0, 0]);
  for (const y of [5.4, 8.7, 12, 15.3, 18.6]) B.push([cx, cz, W + 1.5, D + 1.5, .34, ...S, 0, y, 0]);          // slab edges round the podium
  for (const [x, z, w, q] of [[cx, b + .15, W, .3], [cx, e - .15, W, .3], [a + .15, cz, .3, D], [c - .15, cz, .3, D]]) B.push([x, z, w, q, 1.1, ...S, 0, PH, 0]);
  B.push([15, e + 5, 22, 11, .55, .93, .84, .72, 0, 6.1, 0]); for (const x of [5.5, 24.5]) B.push([x, e + 9.4, .7, .7, 6.1, .55, .36, .20, 0, 0, 0]);  // entrance canopy
  const box = new T.BoxGeometry(1, 1, 1); box.translate(0, .5, 0); const bi = new T.InstancedBufferGeometry(); bi.index = box.index; bi.attributes.position = box.attributes.position; bi.attributes.normal = box.attributes.normal;
  const at = (n, k, f) => bi.setAttribute(n, new T.InstancedBufferAttribute(new Float32Array(B.flatMap(f)), k)); at('p', 3, q => [q[0], q[9], q[1]]); at('s', 3, q => [q[2], q[4], q[3]]); at('c', 3, q => q.slice(5, 8)); at('k', 3, q => [q[8], q[8] === 1 ? q[4] : q[10], (q[0] * 7.3 + q[1] * 3.1) % 97]); bi.instanceCount = B.length;
  add(new T.Mesh(bi, mat('attribute vec3 p,s,c,k;void main(){vec2 q=p.xz-cameraPosition.xz;w=position*s;w.y*=1.-smoothstep(520.,820.,length(q));w+=p;nn=normal;col=c*(k.x==1.?.84:1.);st=k;bd=vec3(abs(normal.x)>.5?(position.z+.5)*s.z:(position.x+.5)*s.x,position.y*s.y,0.);gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}', BOX)));
  // instanced plants and cars share one small shader: position, size, turn, colour
  const inst = (geo, list, fs, o) => { const g = new T.InstancedBufferGeometry(); g.index = geo.index; for (const k of ['position', 'normal']) g.attributes[k] = geo.attributes[k]; g.attributes.tone = geo.attributes.tone; const A = (n, k, f) => g.setAttribute(n, new T.InstancedBufferAttribute(new Float32Array(list.flatMap(f)), k)); A('p', 4, q => q.slice(0, 4)); A('c', 4, q => q.slice(4, 8)); g.instanceCount = list.length;
    add(new T.Mesh(g, mat('attribute vec4 p,c;attribute vec3 tone;void main(){float a=c.w,x=cos(a),y=sin(a);mat3 r=mat3(x,0.,-y,0.,1.,0.,y,0.,x);w=r*position*p.w*(1.-smoothstep(480.,700.,length(p.xz-cameraPosition.xz)))+p.xyz;nn=r*normal;col=tone.x<0.?-tone:c.rgb*tone;st=bd=vec3(0.);gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}', fs, o))); };
  const merge = L => { const P = [], N = [], C = []; for (const [g0, t] of L) { const g = g0.index ? g0.toNonIndexed() : g0; P.push(...g.attributes.position.array); N.push(...g.attributes.normal.array); for (let i = 0; i < g.attributes.position.count; i++) C.push(...t); } const g = new T.BufferGeometry(); [['position', P], ['normal', N], ['tone', C]].forEach(([k, v]) => g.setAttribute(k, new T.BufferAttribute(new Float32Array(v), 3))); return g; };
  const blob = (r, x, y, z, k, n) => { const g = new T.IcosahedronGeometry(r, n), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const q = 1 + .16 * Math.sin(p.getX(i) * 5.1 + k) * Math.cos(p.getZ(i) * 4.3 + p.getY(i) * 3 + k); p.setXYZ(i, p.getX(i) * q + x, p.getY(i) * q * .86 + y, p.getZ(i) * q + z); } g.computeVertexNormals(); return g; };
  const trunk = (r, h) => { const g = new T.CylinderGeometry(r * .7, r, h, 5, 1, true); g.translate(0, h / 2, 0); return g; }, TR = [-.30, -.21, -.14];
  const tree = n => merge([[blob(2.1, .2, 4.7, 0, 1, n), [1, 1, 1]], [blob(1.6, -1.3, 4.0, .8, 2, n), [.86, .9, .8]], [blob(1.5, 1.1, 3.9, -1.0, 3, n), [.92, .92, .9]], [trunk(.25, 3.4), TR]]);
  const G0 = [[.34, .35, .13], [.28, .32, .12], [.40, .36, .14], [.25, .29, .13]];
  const trees = [...d.t.map(t => [t[0], 0, t[1], t[2]]), ...d.d.map(t => [t[0], t[3], t[1], t[2]])].map((q, i) => [...q, ...G0[i % 4], i * 1.7]), near = q => Math.hypot(q[0] - cx, q[2] - cz) < 130;
  inst(tree(1), trees.filter(near), LEAF); inst(tree(0), trees.filter(q => !near(q)), LEAF);   // fewer triangles far away, for phones
  const fr = []; for (let k = 0; k < 11; k++) { const a = k * .571, q = [[0, 7.6, .1], [1.3, 8.2 + .3 * (k % 2), .34], [2.6, 7.7, .28], [3.5, 6.5, .03]].map(([r, y, w]) => [-1, 1].map(s => [r * Math.cos(a) - s * w * Math.sin(a), y, r * Math.sin(a) + s * w * Math.cos(a)])), v = []; for (let i = 0; i < 3; i++) v.push(...q[i][0], ...q[i][1], ...q[i + 1][1], ...q[i][0], ...q[i + 1][1], ...q[i + 1][0]); const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(v), 3)); g.setAttribute('normal', new T.BufferAttribute(new Float32Array(v.map((_, i) => i % 3 === 1 ? .8 : i % 3 ? Math.sin(a) * .5 : Math.cos(a) * .5)), 3)); fr.push([g, [1, 1, 1]]); }
  inst(merge([...fr, [trunk(.2, 7.8), TR]]), d.p.map((q, i) => [q[0], 0, q[1], q[2], .46, .45, .17, i * .9]), LEAF, {side:T.DoubleSide});
  const bxg = (x, y, z, h) => { const g = new T.BoxGeometry(x, y, z); g.translate(0, h, 0); return g; };
  inst(merge([[bxg(4.3, .75, 1.8, .72), [1, 1, 1]], [bxg(2.3, .6, 1.6, 1.35), [-.16, -.15, -.15]]]), d.k.map(q => [q[0], 0, q[1], 1, q[3], q[4], q[5], q[2]]), LEAF);
  return G;
}
