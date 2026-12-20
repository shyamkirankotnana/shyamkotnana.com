(self.webpackChunk_N_E=self.webpackChunk_N_E||[]).push([[974],{1495:()=>{},2586:(e,t,r)=>{"use strict";r.d(t,{default:()=>l});var a=r(5155),o=r(8500),n=r.n(o),s=r(2115),i=r(9375);function l({items:e}){let t=(0,s.useRef)(null);return(0,i.L)(()=>{i.os.matchMedia().add("(min-width: 1001px) and (min-height: 620px) and (prefers-reduced-motion: no-preference)",()=>{let e=i.os.utils.toArray(".case",t.current),r=e[e.length-1],a=()=>Math.max(96,(window.innerHeight-r.offsetHeight)/2);e.forEach((t,o)=>{t!==r&&(i.uY.create({trigger:t,start:()=>`top ${a()}`,endTrigger:r,end:()=>`top ${a()}`,pin:!0,pinSpacing:!1,invalidateOnRefresh:!0}),i.os.to(t,{scale:.86,rotation:o%2?2.5:-2.5,"--dim":.6,ease:"none",scrollTrigger:{trigger:e[o+1],start:"top bottom",end:()=>`top ${a()}`,scrub:!0,invalidateOnRefresh:!0}}))})})},{scope:t}),(0,a.jsx)("div",{className:"stack",ref:t,children:e.map((t,r)=>{let o=(0,a.jsxs)(a.Fragment,{children:[(0,a.jsx)("div",{className:"ph",children:(0,a.jsx)("img",{src:t.img,alt:`${t.name} case study cover`,width:"1024",height:"576",loading:"lazy"})}),(0,a.jsxs)("div",{className:"bd",children:[(0,a.jsxs)("span",{className:"idx",children:[String(r+1).padStart(2,"0")," / ",String(e.length).padStart(2,"0")]}),(0,a.jsx)("span",{className:"tag",children:t.tag}),(0,a.jsx)("h3",{children:t.name}),(0,a.jsx)("p",{children:t.text}),t.href?(0,a.jsx)("span",{className:"more",children:"Read the case study →"}):(0,a.jsx)("span",{className:"soon",children:"Case study page comes with the full build"})]})]});return t.href?(0,a.jsx)(n(),{className:"case",href:t.href,children:o},t.name):(0,a.jsx)("article",{className:"case",children:o},t.name)})})}},2838:(e,t,r)=>{"use strict";r.d(t,{default:()=>y});var a=r(5155),o=r(8500),n=r.n(o),s=r(2115),i=r(9375),l=r(4311);r(1495);let c="https://images.unsplash.com/photo-1693250707557-a846a014b321?q=80&w=1400&auto=format&fit=crop",u=`#version 300 es
in vec2 aPosition;
void main() {
  gl_Position = vec4(aPosition, 0.0, 1.0);
}`,d=`#version 300 es
precision highp float;
uniform sampler2D uPrevious;
uniform vec2 uTexture;
uniform vec2 uView;
uniform vec2 uFrom;
uniform vec2 uTo;
uniform float uRadius;
uniform float uSoftness;
uniform float uStrength;
uniform float uFade;
out vec4 outColor;

float segment(vec2 p, vec2 a, vec2 b) {
  vec2 ab = b - a;
  float h = clamp(dot(p - a, ab) / max(dot(ab, ab), 0.0001), 0.0, 1.0);
  return length(p - a - ab * h);
}

void main() {
  vec2 uv = gl_FragCoord.xy / uTexture;
  vec2 p = vec2(uv.x, 1.0 - uv.y) * uView;
  float trail = max(texture(uPrevious, uv).r - uFade, 0.0);
  float band = max(uRadius * uSoftness, 1.0);
  float brush = clamp((uRadius - segment(p, uFrom, uTo)) / band, 0.0, 1.0);
  brush = brush * brush * (3.0 - 2.0 * brush);
  outColor = vec4(max(trail, brush * uStrength), 0.0, 0.0, 1.0);
}`,f=`#version 300 es
precision highp float;
uniform sampler2D uImage;
uniform sampler2D uMask;
uniform vec2 uResolution;
uniform vec2 uView;
uniform float uDpr;
uniform vec4 uFrame;
uniform float uTexels;
uniform float uMode;
uniform float uShape;
uniform float uCell;
uniform float uAngle;
uniform float uScale;
uniform vec3 uInk;
uniform vec3 uAccent;
uniform vec3 uPaper;
uniform float uContrast;
uniform float uBrightness;
uniform float uInvert;
uniform float uRough;
uniform float uShift;
uniform vec3 uMatte;
uniform float uKey;
uniform float uReverse;
uniform float uIntro;
uniform vec4 uBursts[4];
uniform float uBurstWidth;
out vec4 outColor;

const vec3 LUMA = vec3(0.2126, 0.7152, 0.0722);
const vec3 CYAN = vec3(0.0, 0.64, 0.93);
const vec3 MAGENTA = vec3(0.92, 0.07, 0.56);
const vec3 YELLOW = vec3(1.0, 0.91, 0.0);
const vec3 KEY = vec3(0.11, 0.1, 0.12);
const vec3 RED = vec3(1.0, 0.16, 0.12);
const vec3 GREEN = vec3(0.12, 1.0, 0.3);
const vec3 BLUE = vec3(0.16, 0.32, 1.0);

mat2 rotate(float a) {
  float c = cos(a);
  float s = sin(a);
  return mat2(c, -s, s, c);
}

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  float a = hash(i);
  float b = hash(i + vec2(1.0, 0.0));
  float c = hash(i + vec2(0.0, 1.0));
  float d = hash(i + vec2(1.0, 1.0));
  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
}

vec4 photo(vec2 p, float lod, float margin) {
  vec2 uv = (p - uFrame.xy) / uFrame.zw;
  vec4 c = textureLod(uImage, clamp(uv, 0.0, 1.0), lod);
  vec2 slack = margin * uCell / uFrame.zw;
  vec2 inside = step(-slack, uv) * step(uv, 1.0 + slack);
  float keep = inside.x * inside.y * c.a;
  keep *= mix(1.0, smoothstep(0.05, 0.2, distance(c.rgb, uMatte)), uKey);
  return vec4(c.rgb, keep);
}

float grade(float v) {
  v = clamp((v - 0.5) * uContrast + 0.5 + uBrightness, 0.0, 1.0);
  return mix(v, 1.0 - v, uInvert);
}

vec3 gradeColor(vec3 c) {
  return vec3(grade(c.r), grade(c.g), grade(c.b));
}

vec3 tone(vec3 c) {
  return pow(max(c, 0.0), vec3(1.5));
}

float press(float t, float alpha) {
  return (0.05 + clamp(t, 0.0, 1.0) * 0.89) * alpha;
}

float plate(float t, float alpha) {
  return (0.02 + clamp(t, 0.0, 1.0) * 0.92) * alpha;
}

vec3 decode(vec3 c) {
  return pow(max(c, 0.0), vec3(2.2));
}

vec4 separate(vec3 color) {
  vec3 target = clamp(tone(gradeColor(color)) / max(tone(uPaper), vec3(0.02)), 0.0, 1.0);
  vec3 absorbC = 1.0 - decode(CYAN);
  vec3 absorbM = 1.0 - decode(MAGENTA);
  vec3 absorbY = 1.0 - decode(YELLOW);
  float bright = pow(max(max(target.r, target.g), target.b), 0.4545);
  float key = pow(clamp(1.0 - bright / 0.62, 0.0, 1.0), 1.4) * 0.95;
  vec3 rest = clamp(target / max(1.0 - key * (1.0 - decode(KEY)), vec3(0.03)), 0.0, 1.0);
  vec3 a = 1.0 - rest;
  for (int i = 0; i < 3; i++) {
    vec3 tc = 1.0 - a.x * absorbC;
    vec3 tm = 1.0 - a.y * absorbM;
    vec3 ty = 1.0 - a.z * absorbY;
    mat3 slope = mat3(-absorbC * tm * ty, -absorbM * tc * ty, -absorbY * tc * tm);
    if (abs(determinant(slope)) < 1e-6) break;
    a = clamp(a - inverse(slope) * (tc * tm * ty - rest), 0.0, 1.0);
  }
  return vec4(a, key);
}

vec3 emit(vec3 color) {
  vec3 target = max(tone(gradeColor(color)) - tone(uPaper), 0.0);
  mat3 lights = mat3(decode(RED), decode(GREEN), decode(BLUE));
  return clamp(inverse(lights) * target, 0.0, 1.0);
}

float metric(vec2 f) {
  if (uShape < 0.5) return length(f);
  if (uShape < 1.5) return length(f * vec2(0.8, 1.15));
  if (uShape < 2.5) return max(abs(f.x), abs(f.y));
  if (uShape < 3.5) return abs(f.x) + abs(f.y);
  if (uShape < 4.5) return abs(f.y);
  return min(abs(f.x), abs(f.y));
}

float reach(float t) {
  t = clamp(t, 0.0, 1.0);
  if (uShape < 0.5) return t < 0.785 ? sqrt(t / 3.14159) : mix(0.5, 0.72, (t - 0.785) / 0.215);
  if (uShape < 1.5) return t < 0.7 ? sqrt(t * 0.92 / 3.14159) : mix(0.4497, 0.72, (t - 0.7) / 0.3);
  if (uShape < 2.5) return 0.5 * sqrt(t) + 0.02 * t;
  if (uShape < 3.5) return t < 0.5 ? sqrt(t * 0.5) : 1.0 - sqrt((1.0 - t) * 0.5);
  if (uShape < 4.5) return 0.52 * t;
  return (1.0 - sqrt(1.0 - t)) * 0.5 + 0.02 * t;
}

vec2 center(vec2 p, float angle) {
  vec2 q = rotate(angle) * p / uCell;
  vec2 c = floor(q) + 0.5;
  if (uShape > 3.5 && uShape < 4.5) c.x = q.x;
  return rotate(-angle) * c * uCell;
}

float dots(vec2 p, float angle, float t, float seed, float grow) {
  vec2 q = rotate(angle) * p / uCell;
  float d = metric(fract(q) - 0.5);
  d += (noise(p * 0.42 + seed * 17.0) - 0.5) * uRough * 0.18;
  float r = reach(t) * uScale * grow;
  float w = max(fwidth(d), 0.0001) * 0.75;
  return smoothstep(r + w, r - w, d) * clamp(r / (w * 2.0), 0.0, 1.0);
}

float coverage(vec4 image) {
  float shade = dot(tone(gradeColor(image.rgb)), LUMA);
  float paper = dot(tone(uPaper), LUMA);
  float span = dot(tone(uInk), LUMA) - paper;
  float t = abs(span) < 0.02 ? 1.0 - shade : (shade - paper) / span;
  return press(t, image.a);
}

float burst(vec2 p) {
  float value = 0.0;
  for (int i = 0; i < 4; i++) {
    vec4 b = uBursts[i];
    if (b.w <= 0.0) continue;
    float offset = distance(p, b.xy) - b.z;
    float edge = offset > 0.0 ? offset / (uBurstWidth * 0.35) : -offset / uBurstWidth;
    value = max(value, clamp(1.0 - edge, 0.0, 1.0) * b.w);
  }
  return value;
}

void main() {
  vec2 p = vec2(gl_FragCoord.x, uResolution.y - gl_FragCoord.y) / uDpr;
  float lod = log2(max(uCell * uTexels, 1.0));
  float base = uAngle;
  vec2 drift = vec2(uShift, uShift * -0.6);

  vec2 field = p / max(uView.x, uView.y) - uView / max(uView.x, uView.y) * 0.5;
  float delay = length(field) * 1.15 + hash(floor(p / uCell)) * 0.06;
  float grow = smoothstep(0.0, 1.0, clamp((uIntro * 1.7 - delay) / 0.45, 0.0, 1.0));

  vec3 print = uPaper;
  if (uMode < 0.5) {
    float k = dots(p, base, coverage(photo(center(p, base), lod, 0.5)), 0.0, grow);
    print = mix(uPaper, uInk, k);
  } else if (uMode < 1.5) {
    float second = base + 0.5236;
    float tA = coverage(photo(center(p, base), lod, 0.5));
    float tB = coverage(photo(center(p + drift, second) - drift, lod, 0.5));
    float kA = dots(p, base, pow(tA, 1.9), 0.0, grow);
    float kB = dots(p + drift, second, clamp(tB * 1.3, 0.0, 1.0) * 0.8, 1.0, grow);
    if (dot(uPaper, LUMA) > 0.5) {
      print = uPaper * mix(vec3(1.0), uAccent, kB) * mix(vec3(1.0), uInk, kA);
    } else {
      print = min(uPaper + uAccent * kB + uInk * kA, vec3(1.0));
    }
  } else if (dot(uPaper, LUMA) > 0.5) {
    float ac = base - 0.5236;
    float am = base + 0.5236;
    float ay = base - 0.7854;
    vec4 sc = photo(center(p + drift, ac) - drift, lod, 0.5);
    vec4 sm = photo(center(p - drift, am) + drift, lod, 0.5);
    vec4 sy = photo(center(p + drift.yx, ay) - drift.yx, lod, 0.5);
    vec4 sk = photo(center(p, base), lod, 0.5);
    float kc = sc.a > 0.0 ? dots(p + drift, ac, plate(separate(sc.rgb).x, sc.a), 1.0, grow) : 0.0;
    float km = sm.a > 0.0 ? dots(p - drift, am, plate(separate(sm.rgb).y, sm.a), 2.0, grow) : 0.0;
    float ky = sy.a > 0.0 ? dots(p + drift.yx, ay, plate(separate(sy.rgb).z, sy.a), 3.0, grow) : 0.0;
    float kk = sk.a > 0.0 ? dots(p, base, plate(separate(sk.rgb).w, sk.a), 4.0, grow) : 0.0;
    print = uPaper;
    print *= mix(vec3(1.0), CYAN, kc);
    print *= mix(vec3(1.0), MAGENTA, km);
    print *= mix(vec3(1.0), YELLOW, ky);
    print *= mix(vec3(1.0), KEY, kk);
  } else {
    float ar = base - 0.5236;
    float ag = base + 0.5236;
    vec4 sr = photo(center(p + drift, ar) - drift, lod, 0.5);
    vec4 sg = photo(center(p - drift, ag) + drift, lod, 0.5);
    vec4 sb = photo(center(p, base), lod, 0.5);
    float kr = dots(p + drift, ar, plate(emit(sr.rgb).x, sr.a), 1.0, grow);
    float kg = dots(p - drift, ag, plate(emit(sg.rgb).y, sg.a), 2.0, grow);
    float kb = dots(p, base, plate(emit(sb.rgb).z, sb.a), 3.0, grow);
    print = min(uPaper + RED * kr + GREEN * kg + BLUE * kb, vec3(1.0));
  }

  vec2 maskUv = vec2(p.x / uView.x, 1.0 - p.y / uView.y);
  float shown = max(texture(uMask, maskUv).r, burst(p));
  shown = mix(shown, 1.0 - shown, uReverse);
  shown = shown * shown * (3.0 - 2.0 * shown);
  vec2 q = rotate(base) * p / uCell;
  float d = metric(fract(q) - 0.5);
  float r = reach(1.0) * 1.08 * shown;
  float w = max(fwidth(d), 0.0001) * 0.75;
  float k = smoothstep(r + w, r - w, d) * clamp(r / (w * 2.0), 0.0, 1.0);
  vec4 sharp = photo(p, 0.0, 0.0);
  vec3 real = mix(uPaper, sharp.rgb, sharp.a);
  outColor = vec4(mix(print, real, k), 1.0);
}`,m={mono:0,duotone:1,color:2},h={dot:0,ellipse:1,square:2,diamond:3,line:4,cross:5},p=(e,t,r)=>Math.min(r,Math.max(t,e)),v=(e,t,r)=>{let a=e.createShader(t);return a?(e.shaderSource(a,r),e.compileShader(a),e.getShaderParameter(a,e.COMPILE_STATUS))?a:(e.deleteShader(a),null):null},g=(e,t)=>{let r=v(e,e.VERTEX_SHADER,u),a=v(e,e.FRAGMENT_SHADER,t),o=e.createProgram();return r&&a&&o?(e.attachShader(o,r),e.attachShader(o,a),e.bindAttribLocation(o,0,"aPosition"),e.linkProgram(o),e.deleteShader(r),e.deleteShader(a),e.getProgramParameter(o,e.LINK_STATUS))?o:(e.deleteProgram(o),null):null},x=(e,t,r)=>{let a={};for(let o of r)a[o]=e.getUniformLocation(t,o);return a},E=({src:e=c,fit:t="cover",mode:r="mono",shape:o="dot",cellSize:n=6,angle:i=45,dotScale:l=1,inkColor:u="#120f17",accentColor:v="#ff4f2a",paperColor:E="#ffffff",contrast:b=1.1,brightness:w=0,invert:y=!1,roughness:R=0,misregistration:T=0,revealRadius:A=160,softness:M=.6,linger:S=1.2,reverse:P=!1,wander:N=!1,clickBurst:L=!0,intro:k=!0,className:_="",style:F})=>{let C=(0,s.useRef)(null),U=(0,s.useRef)(null),I=(0,s.useRef)(null),j={fit:t,mode:m[r]??0,shape:h[o]??0,cellSize:p(n,2,80),angle:i,dotScale:p(l,.2,2),inkColor:String(u),accentColor:String(v),paperColor:String(E),contrast:b,brightness:w,invert:y,roughness:p(R,0,1),misregistration:p(T,0,1),revealRadius:Math.max(0,A),softness:p(M,0,1),linger:Math.max(0,S),reverse:P,wander:N,clickBurst:L,intro:k},B=(0,s.useRef)(j);return B.current=j,(0,s.useEffect)(()=>{let t=C.current,r=U.current,a=r?.getContext("webgl2",{alpha:!1,antialias:!1,depth:!1,stencil:!1,preserveDrawingBuffer:!1});if(!t||!r||!a)return;let o=g(a,d),n=g(a,f);if(!o||!n)return;let s=x(a,o,["uPrevious","uTexture","uView","uFrom","uTo","uRadius","uSoftness","uStrength","uFade"]),i=x(a,n,["uImage","uMask","uResolution","uView","uDpr","uFrame","uTexels","uMode","uShape","uCell","uAngle","uScale","uInk","uAccent","uPaper","uContrast","uBrightness","uInvert","uRough","uShift","uMatte","uKey","uReverse","uIntro","uBursts","uBurstWidth"]),l=a.createVertexArray(),c=a.createBuffer();a.bindVertexArray(l),a.bindBuffer(a.ARRAY_BUFFER,c),a.bufferData(a.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),a.STATIC_DRAW),a.enableVertexAttribArray(0),a.vertexAttribPointer(0,2,a.FLOAT,!1,0,0),a.bindVertexArray(null);let u=!!a.getExtension("EXT_color_buffer_float"),m=a.createTexture();a.bindTexture(a.TEXTURE_2D,m),a.texImage2D(a.TEXTURE_2D,0,a.RGBA,1,1,0,a.RGBA,a.UNSIGNED_BYTE,new Uint8Array(4)),a.texParameteri(a.TEXTURE_2D,a.TEXTURE_WRAP_S,a.CLAMP_TO_EDGE),a.texParameteri(a.TEXTURE_2D,a.TEXTURE_WRAP_T,a.CLAMP_TO_EDGE),a.texParameteri(a.TEXTURE_2D,a.TEXTURE_MIN_FILTER,a.LINEAR),a.texParameteri(a.TEXTURE_2D,a.TEXTURE_MAG_FILTER,a.LINEAR);let h=(e,t)=>{let r=a.createTexture();a.bindTexture(a.TEXTURE_2D,r),u?a.texImage2D(a.TEXTURE_2D,0,a.RGBA16F,e,t,0,a.RGBA,a.HALF_FLOAT,null):a.texImage2D(a.TEXTURE_2D,0,a.RGBA,e,t,0,a.RGBA,a.UNSIGNED_BYTE,null),a.texParameteri(a.TEXTURE_2D,a.TEXTURE_MIN_FILTER,a.LINEAR),a.texParameteri(a.TEXTURE_2D,a.TEXTURE_MAG_FILTER,a.LINEAR),a.texParameteri(a.TEXTURE_2D,a.TEXTURE_WRAP_S,a.CLAMP_TO_EDGE),a.texParameteri(a.TEXTURE_2D,a.TEXTURE_WRAP_T,a.CLAMP_TO_EDGE);let o=a.createFramebuffer();return a.bindFramebuffer(a.FRAMEBUFFER,o),a.framebufferTexture2D(a.FRAMEBUFFER,a.COLOR_ATTACHMENT0,a.TEXTURE_2D,r,0),a.clearColor(0,0,0,1),a.clear(a.COLOR_BUFFER_BIT),a.bindFramebuffer(a.FRAMEBUFFER,null),{texture:r,framebuffer:o,width:e,height:t}},p=e=>{a.deleteFramebuffer(e.framebuffer),a.deleteTexture(e.texture)},v=[h(2,2),h(2,2)],E=document.createElement("canvas").getContext("2d",{willReadFrequently:!0}),b=window.matchMedia?.("(prefers-reduced-motion: reduce)").matches??!1,w=new Map,y=[],R=new Float32Array(16),T={x:0,y:0,inside:!1,fresh:!0,placed:!1},A={x:0,y:0,px:0,py:0},M={width:1,height:1,dpr:1,image:null,matte:[0,0,0],key:0,introStart:0,presence:0,drift:0,trailUntil:0},S=0,P=0,N=!0,L=!0,k=e=>{if(w.has(e))return w.get(e);let t=[0,0,0];if(E&&e){E.clearRect(0,0,1,1),E.fillStyle="#000000",E.fillStyle=/^[0-9a-f]{3,8}$/i.test(e)?`#${e}`:e,E.fillRect(0,0,1,1);let[r,a,o]=E.getImageData(0,0,1,1).data;t=[r/255,a/255,o/255]}return w.set(e,t),t},_=!1,F=()=>{_=!0,X()},j=(e,t)=>{let[o,s,c,u]=(e=>{let{image:t,width:r,height:a}=M;if(!t)return[0,0,r,a];let o=("cover"===e.fit?Math.max:Math.min)(r/t.naturalWidth,a/t.naturalHeight),n=t.naturalWidth*o,s=t.naturalHeight*o;return[(r-n)/2,(a-s)/2,n,s]})(e),d=M.image,f=d?!e.intro||b?1:Math.min(1,(t-M.introStart)/1e3/1.4):0;return a.viewport(0,0,r.width,r.height),a.useProgram(n),a.activeTexture(a.TEXTURE0),a.bindTexture(a.TEXTURE_2D,m),a.uniform1i(i.uImage,0),a.activeTexture(a.TEXTURE1),a.bindTexture(a.TEXTURE_2D,v[0].texture),a.uniform1i(i.uMask,1),a.uniform2f(i.uResolution,r.width,r.height),a.uniform2f(i.uView,M.width,M.height),a.uniform1f(i.uDpr,r.width/M.width),a.uniform4f(i.uFrame,o,s,c,u),a.uniform1f(i.uTexels,d?d.naturalWidth/c:1),a.uniform1f(i.uMode,e.mode),a.uniform1f(i.uShape,e.shape),a.uniform1f(i.uCell,e.cellSize),a.uniform1f(i.uAngle,e.angle*Math.PI/180),a.uniform1f(i.uScale,e.dotScale),a.uniform3fv(i.uInk,k(e.inkColor)),a.uniform3fv(i.uAccent,k(e.accentColor)),a.uniform3fv(i.uPaper,k(e.paperColor)),a.uniform1f(i.uContrast,e.contrast),a.uniform1f(i.uBrightness,e.brightness),a.uniform1f(i.uInvert,+!!e.invert),a.uniform1f(i.uRough,e.roughness),a.uniform1f(i.uShift,e.misregistration*e.cellSize*.35),a.uniform3fv(i.uMatte,M.matte),a.uniform1f(i.uKey,M.key),a.uniform1f(i.uReverse,+!!e.reverse),a.uniform1f(i.uIntro,1-(1-f)*(1-f)),a.uniform4fv(i.uBursts,R),a.uniform1f(i.uBurstWidth,Math.max(60,.9*e.revealRadius)),a.bindVertexArray(l),a.drawArrays(a.TRIANGLES,0,3),a.bindVertexArray(null),f},D=e=>{if(S=0,_&&(_=!1,(()=>{let e=Math.max(1,t.clientWidth),o=Math.max(1,t.clientHeight),n=Math.min(window.devicePixelRatio||1,2);M.width=e,M.height=o,M.dpr=n,r.width=Math.max(1,Math.round(e*n)),r.height=Math.max(1,Math.round(o*n));let s=Math.max(2,Math.round(.5*e)),i=Math.max(2,Math.round(.5*o));if(s!==v[0].width||i!==v[0].height){let e=v;v=[h(s,i),h(s,i)],a.bindFramebuffer(a.READ_FRAMEBUFFER,e[0].framebuffer),a.bindFramebuffer(a.DRAW_FRAMEBUFFER,v[0].framebuffer),a.blitFramebuffer(0,0,e[0].width,e[0].height,0,0,s,i,a.COLOR_BUFFER_BIT,a.NEAREST),a.bindFramebuffer(a.FRAMEBUFFER,null),e.forEach(p)}T.placed||(T.x=e/2,T.y=o/2)})()),!L||!N||document.hidden)return;let n=B.current,i=P?Math.min(.05,Math.max(0,(e-P)/1e3)):1/60;P=e;let c=n.wander&&!b,d=T.x,f=T.y;if(!T.inside&&c){let t;M.drift=Math.min(1,M.drift+i/1.2);let[r,a]=(t=e/1e3,[M.width*(.5+.32*Math.sin(.53*t)+.08*Math.sin(1.31*t+.6)),M.height*(.5+.27*Math.sin(.71*t+1.1)+.07*Math.cos(1.57*t))]),o=M.drift*M.drift*(3-2*M.drift);d+=(r-d)*o,f+=(a-f)*o}else M.drift=0;let m=T.inside||c;if(M.presence+=(!!m-M.presence)*(1-Math.exp(-i/.16)),T.fresh)A.x=A.px=d,A.y=A.py=f,T.fresh=!1;else{let e=1-Math.exp(-i/.035);A.x+=(d-A.x)*e,A.y+=(f-A.y)*e}R.fill(0);for(let t=y.length-1;t>=0;t--)(e-y[t].start)/1e3>=1.3&&y.splice(t,1);y.forEach((t,r)=>{let a=Math.max(0,(e-t.start)/1e3/1.3),o=Math.hypot(Math.max(t.x,M.width-t.x),Math.max(t.y,M.height-t.y))+80;R[4*r]=t.x,R[4*r+1]=t.y,R[4*r+2]=o*Math.sin(a*Math.PI/2),R[4*r+3]=1-a*a*a}),M.presence>.002&&(M.trailUntil=e+1e3*n.linger+200),a.bindFramebuffer(a.FRAMEBUFFER,v[1].framebuffer),a.viewport(0,0,v[1].width,v[1].height),a.useProgram(o),a.activeTexture(a.TEXTURE0),a.bindTexture(a.TEXTURE_2D,v[0].texture),a.uniform1i(s.uPrevious,0),a.uniform2f(s.uTexture,v[1].width,v[1].height),a.uniform2f(s.uView,M.width,M.height),a.uniform2f(s.uFrom,A.px,A.py),a.uniform2f(s.uTo,A.x,A.y),a.uniform1f(s.uRadius,n.revealRadius*(.45+.55*M.presence)),a.uniform1f(s.uSoftness,n.softness),a.uniform1f(s.uStrength,M.presence),a.uniform1f(s.uFade,Math.max(n.linger>0?i/n.linger:1,u?0:1.5/255)),a.bindVertexArray(l),a.drawArrays(a.TRIANGLES,0,3),a.bindFramebuffer(a.FRAMEBUFFER,null),v.reverse(),A.px=A.x,A.py=A.y;let g=j(n,e);m||M.presence>.002||y.length>0||e<M.trailUntil||M.image&&g<1?S=requestAnimationFrame(D):P=0},X=()=>{!S&&L&&N&&!document.hidden&&(S=requestAnimationFrame(D))},q=new Image;q.crossOrigin="anonymous",q.decoding="async",q.onload=()=>{if(!L)return;a.bindTexture(a.TEXTURE_2D,m),a.pixelStorei(a.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!1),a.texImage2D(a.TEXTURE_2D,0,a.RGBA,a.RGBA,a.UNSIGNED_BYTE,q),a.generateMipmap(a.TEXTURE_2D),a.texParameteri(a.TEXTURE_2D,a.TEXTURE_MIN_FILTER,a.LINEAR_MIPMAP_LINEAR);let e=document.createElement("canvas").getContext("2d",{willReadFrequently:!0});if(e)try{let t=((e,t)=>{e.canvas.width=32,e.canvas.height=32,e.clearRect(0,0,32,32),e.drawImage(t,0,0,32,32);let r=e.getImageData(0,0,32,32).data,a=[0,0,0],o=[0,0,0],n=0,s=0;for(let e=0;e<32;e++)for(let t=0;t<32;t++){if(t>0&&e>0&&t<31&&e<31)continue;let i=(32*e+t)*4;r[i+3]<250&&s++;for(let e=0;e<3;e++){let t=r[i+e]/255;a[e]+=t,o[e]+=t*t}n++}let i=[a[0]/n,a[1]/n,a[2]/n],l=i.reduce((e,t,r)=>e+Math.sqrt(Math.max(0,o[r]/n-t*t)),0)/3;return{matte:i,plain:s<.5*n&&l<.06}})(e,q);M.matte=t.matte,M.key=+!!t.plain}catch{M.key=0}M.image=q,M.introStart=performance.now(),X()},q.src=e;let O=e=>{let r;r=t.getBoundingClientRect(),T.x=e.clientX-r.left,T.y=e.clientY-r.top,T.placed=!0,T.inside||(T.inside=!0,T.fresh=!0),X()},V=()=>{T.inside=!1,X()},G=e=>{O(e),B.current.clickBurst&&("mouse"!==e.pointerType||0===e.button)&&(y.push({x:T.x,y:T.y,start:performance.now()}),y.length>4&&y.shift())},W=()=>{P=0,X()};t.addEventListener("pointermove",O,{passive:!0}),t.addEventListener("pointerenter",O,{passive:!0}),t.addEventListener("pointerdown",G,{passive:!0}),t.addEventListener("pointerleave",V,{passive:!0}),t.addEventListener("pointercancel",V,{passive:!0}),document.addEventListener("visibilitychange",W);let Y=new ResizeObserver(F);Y.observe(t);let z=new IntersectionObserver(e=>{(N=e.some(e=>e.isIntersecting))&&(P=0,X())});return z.observe(t),F(),I.current=()=>{!S&&L&&N&&(j(B.current,performance.now()),X())},()=>{L=!1,cancelAnimationFrame(S),I.current=null,q.onload=null,Y.disconnect(),z.disconnect(),t.removeEventListener("pointermove",O),t.removeEventListener("pointerenter",O),t.removeEventListener("pointerdown",G),t.removeEventListener("pointerleave",V),t.removeEventListener("pointercancel",V),document.removeEventListener("visibilitychange",W),v.forEach(p),a.deleteTexture(m),a.deleteBuffer(c),a.deleteVertexArray(l),a.deleteProgram(o),a.deleteProgram(n)}},[e]),(0,s.useEffect)(()=>{I.current?.()}),(0,a.jsx)("div",{ref:C,className:`halftone-reveal${_?` ${_}`:""}`,style:F,children:(0,a.jsx)("canvas",{ref:U,className:"halftone-reveal-canvas","aria-hidden":"true"})})},b="/madchatter.in/v2/media/madchatter-team.jpg";function w({alt:e}){let[t,r]=(0,s.useState)(!1),[o,n]=(0,s.useState)(!1);return(0,s.useEffect)(()=>{if(n(window.matchMedia("(hover: none), (pointer: coarse)").matches),!document.createElement("canvas").getContext("webgl2"))return;let e=new Image;return e.crossOrigin="anonymous",e.onload=()=>r(!0),e.src=b,()=>e.onload=null},[]),(0,a.jsxs)(a.Fragment,{children:[(0,a.jsx)("img",{className:"hero-fallback",src:b,alt:e,width:"1600",height:"900",fetchPriority:"high",style:{opacity:+!t}}),t&&(0,a.jsx)(E,{src:b,mode:"mono",shape:"dot",cellSize:6,angle:45,inkColor:"#f4f1ea",paperColor:"#0b0b0c",revealRadius:160,wander:o,className:"hero-halftone-canvas"})]})}function y(){let e=(0,s.useRef)(null);return(0,i.L)(()=>{let t=i.os.utils.selector(e);(0,i.VN)()?i.os.set(t("[data-hero]"),{opacity:1}):i.os.timeline({defaults:{ease:"power3.out"}}).fromTo(t("[data-hero=fade]"),{opacity:0,y:24},{opacity:1,y:0,duration:.9,stagger:.1},.9).fromTo(t("[data-hero=photo]"),{opacity:1,clipPath:"inset(22% 9% 0% 9% round 22px 22px 0px 0px)"},{clipPath:"inset(0% 0% 0% 0% round 22px 22px 0px 0px)",duration:1.5,ease:"power4.inOut"},1).fromTo(t("[data-hero=photo] .hero-fallback"),{scale:1.3},{scale:1,duration:1.8,ease:"power4.out"},1)},{scope:e}),(0,a.jsxs)("section",{className:"hero",ref:e,children:[(0,a.jsx)("div",{className:"glow"}),(0,a.jsx)("div",{className:"glow b"}),(0,a.jsxs)("div",{className:"wrap",children:[(0,a.jsx)("p",{className:"eyebrow","data-hero":"fade",children:"Madchatter Brand Solutions \xb7 Mumbai"}),(0,a.jsx)(l.default,{onLoad:!0,delay:.35,children:(0,a.jsxs)("h1",{children:["India’s PR agency for ",(0,a.jsx)("span",{className:"grad",children:"fintech, B2B and deep-tech"})," brands"]})}),(0,a.jsx)("p",{className:"lead",children:"PR strategies that make an impact. No buzzwords, no clutter. Just success."}),(0,a.jsxs)("div",{className:"hero-cta","data-hero":"fade",children:[(0,a.jsxs)(n(),{className:"btn btn-grad",href:"/contact/",children:["Let’s talk ",(0,a.jsx)("span",{className:"arr",children:"→"})]}),(0,a.jsx)(n(),{className:"btn btn-line",href:"/work/rang-de/",children:"See our work"})]}),(0,a.jsxs)("p",{className:"cue","data-hero":"fade",children:[(0,a.jsx)("i",{}),"Scroll to explore"]}),(0,a.jsx)("div",{className:"hero-photo hero-halftone","data-hero":"photo",children:(0,a.jsx)(w,{alt:"The Madchatter team"})})]})]})}},3265:(e,t,r)=>{"use strict";r.d(t,{default:()=>l});var a=r(5155),o=r(8500),n=r.n(o),s=r(2115),i=r(9375);function l({items:e}){let t=(0,s.useRef)(null),r=(0,s.useRef)(null);return(0,i.L)(()=>{i.os.matchMedia().add("(hover: hover) and (pointer: fine) and (min-width: 1001px) and (prefers-reduced-motion: no-preference)",()=>{let a=t.current,o=r.current,n=i.os.utils.toArray(".svc-row",a),s=i.os.quickTo(o,"x",{duration:.7,ease:"power3"}),l=i.os.quickTo(o,"y",{duration:.7,ease:"power3"}),c=-1,u=!1,d=null,f=!1,m=(e,t)=>{let r=a.getBoundingClientRect(),n=Math.min(e.clientX-r.left+32,r.width-o.offsetWidth),c=e.clientY-r.top-o.offsetHeight/2;t&&i.os.set(o,{x:n,y:c}),s(n),l(c)},h=()=>{c=-1,u=!1,d=i.os.to(o,{autoAlpha:0,scale:.9,duration:.35,ease:"power2.out",onComplete:()=>{u||o.replaceChildren()}})},p=n.map((t,r)=>{let a=t=>((t,r)=>{if(t===c)return;c=t,d?.kill(),u||(u=!0,m(r,!0),i.os.fromTo(o,{autoAlpha:1,scale:.85},{scale:1,duration:.6,ease:"power3.out"}));let a=document.createElement("div");a.className="pv";let n=document.createElement("img");n.src=e[t].img,n.alt="",a.appendChild(n),o.appendChild(a),i.os.fromTo(a,{clipPath:"polygon(0% 100%, 100% 100%, 100% 100%, 0% 100%)"},{clipPath:"polygon(0% 0%, 100% 0%, 100% 100%, 0% 100%)",duration:.9,ease:"hop"}),i.os.fromTo(n,{scale:1.25},{scale:1,duration:1.2,ease:"hop"});let s=o.querySelectorAll(".pv");s.length>3&&s[0].remove()})(r,t);return t.addEventListener("mouseenter",a),a}),v=e=>u&&m(e,!1),g=()=>{f||(f=!0,e.forEach(e=>new Image().src=e.img))};return a.addEventListener("mousemove",v),a.addEventListener("mouseenter",g),a.addEventListener("mouseleave",h),()=>{n.forEach((e,t)=>e.removeEventListener("mouseenter",p[t])),a.removeEventListener("mousemove",v),a.removeEventListener("mouseenter",g),a.removeEventListener("mouseleave",h),o.replaceChildren()}})},{scope:t}),(0,a.jsxs)("div",{className:"svc",ref:t,children:[e.map(e=>{let t=(0,a.jsxs)(a.Fragment,{children:[(0,a.jsx)("span",{className:"n",children:e.n}),(0,a.jsx)("h3",{children:e.title}),(0,a.jsx)("p",{children:e.text}),(0,a.jsx)("span",{className:"go","aria-hidden":"true",children:"→"})]});return e.href?(0,a.jsx)(n(),{className:"svc-row",href:e.href,"data-fade":!0,children:t},e.n):(0,a.jsx)("div",{className:"svc-row","data-fade":!0,children:t},e.n)}),(0,a.jsx)("div",{className:"svc-preview",ref:r,"aria-hidden":"true"})]})}},3415:(e,t,r)=>{"use strict";r.d(t,{default:()=>i});var a=r(5155),o=r(2115),n=r(7243),s=r(9375);function i({label:e,items:t}){let r=(0,o.useRef)(null),l=(0,o.useRef)(null),c=(0,o.useRef)(0);(0,n.xP)(({velocity:e})=>{c.current=e}),(0,s.L)(()=>{if((0,s.VN)())return void r.current.classList.add("is-static");let e=l.current,t=s.os.quickSetter(e,"x","px"),a=e.firstElementChild.offsetWidth,o=0,n=0,i=!0,u=()=>a=e.firstElementChild.offsetWidth;window.addEventListener("resize",u),document.fonts?.ready&&document.fonts.ready.then(u),i=s.uY.create({trigger:r.current,start:"top bottom",end:"bottom top",onToggle:e=>i=e.isActive}).isActive;let d=(e,r)=>{n+=(Math.min(Math.abs(c.current),80)-n)*.08,i&&(o-=r/16.67*(.55+.22*n),a&&o<=-a&&(o+=a),t(o))};return s.os.ticker.add(d),()=>{s.os.ticker.remove(d),window.removeEventListener("resize",u)}},{scope:r});let u=e=>(0,a.jsx)("div",{className:"marq-set","aria-hidden":e||void 0,children:t.map(e=>(0,a.jsx)("span",{children:e},e))});return(0,a.jsxs)("div",{className:"marq",ref:r,role:"region","aria-label":e,children:[(0,a.jsx)("p",{className:"marq-label",children:e}),(0,a.jsxs)("div",{className:"marq-track",ref:l,children:[u(!1),u(!0)]})]})}},4311:(e,t,r)=>{"use strict";r.r(t),r.d(t,{default:()=>n});var a=r(2115),o=r(9375);function n({children:e,onLoad:t=!1,delay:r=0,stagger:s=.12,duration:i=.7}){let l=(0,a.useRef)(null);return(0,o.L)(()=>{let e=l.current;!e||(e.classList.add("rl-on"),(0,o.VN)()||o.At.create(e,{type:"lines",linesClass:"rl-line",autoSplit:!0,onSplit(a){let n=a.lines.map(e=>{let t=document.createElement("span");t.className="rl-wrap",e.parentNode.insertBefore(t,e),t.appendChild(e);let r=document.createElement("span");return r.className="rl-block",r.setAttribute("aria-hidden","true"),t.appendChild(r),r}),l=o.os.timeline({delay:r,paused:!1,scrollTrigger:t?void 0:{trigger:e,start:"top 88%",toggleActions:"play none none none"}});return l.set(a.lines,{opacity:0},0),a.lines.forEach((e,t)=>{let r=n[t],a=t*s;l.fromTo(r,{scaleX:0,transformOrigin:"left center"},{scaleX:1,duration:i,ease:"power4.inOut"},a).set(e,{opacity:1},a+i).set(r,{transformOrigin:"right center"},a+i).to(r,{scaleX:0,duration:i,ease:"power4.inOut"},a+i)}),l}}))},{scope:l,dependencies:[t,r,s,i]}),(0,a.cloneElement)(e,{ref:l,"data-rl":t?"load":"scroll"})}},6972:(e,t,r)=>{"use strict";r.d(t,{default:()=>s});var a=r(5155),o=r(2115),n=r(9375);function s({value:e,prefix:t="",suffix:r="",decimals:i=0}){let l=(0,o.useRef)(null),c=e=>`${t}${e.toFixed(i)}${r}`;return(0,n.L)(()=>{if((0,n.VN)())return;let t=l.current,r={v:0};t.textContent=c(0),n.os.to(r,{v:e,duration:2,ease:"power3.out",scrollTrigger:{trigger:t,start:"top 90%",once:!0},onUpdate:()=>t.textContent=c(r.v)})},{scope:l}),(0,a.jsx)("b",{ref:l,children:c(e)})}},7789:(e,t,r)=>{Promise.resolve().then(r.t.bind(r,8500,23)),Promise.resolve().then(r.bind(r,2586)),Promise.resolve().then(r.bind(r,6972)),Promise.resolve().then(r.bind(r,2838)),Promise.resolve().then(r.bind(r,3415)),Promise.resolve().then(r.bind(r,4311)),Promise.resolve().then(r.bind(r,3265)),Promise.resolve().then(r.bind(r,8443))},8443:(e,t,r)=>{"use strict";r.d(t,{default:()=>i});var a=r(5155),o=r(2115),n=r(9375);let s=e=>(0,a.jsx)("span",{className:"tn-in",children:[...e].map((e,t)=>(0,a.jsx)("span",{className:"ch",children:" "===e?"\xa0":e},t))});function i({people:e}){let t=(0,o.useRef)(null),r=(0,o.useRef)({show:()=>{},reset:()=>{}}),[l,c]=(0,o.useState)("25 people across PR, content, social and design");return(0,n.L)(()=>{let a=n.os.utils.toArray(".team-name",t.current),o=n.os.utils.toArray(".face",t.current),s=(0,n.VN)(),i=0,l=t.current.querySelector(".team-stage"),u=()=>{let e=l.clientWidth;if(!e)return;l.style.setProperty("--tn","100px");let t=Math.max(24,Math.min(150,100*e*.94/Math.max(...a.map(e=>e.querySelector(".tn-in").offsetWidth))));l.style.setProperty("--tn",`${t.toFixed(2)}px`);let r=a[0].querySelector(".tn-in"),o=r.offsetWidth;a[0].querySelectorAll(".ch").forEach(e=>{e.style.backgroundSize=`${o}px 100%`,e.style.backgroundPosition=`${-(e.offsetLeft-r.offsetLeft)}px 0`})};u();let d=new ResizeObserver(u);d.observe(l),document.fonts?.ready&&document.fonts.ready.then(u),a.forEach((e,t)=>n.os.set(e.querySelectorAll(".ch"),{yPercent:120*(0!==t)})),n.os.set(a,{autoAlpha:1});let f=e=>{if(e===i)return;let t=a[i].querySelectorAll(".ch"),r=a[e].querySelectorAll(".ch"),o={each:.018,from:"center"};n.os.killTweensOf([t,r]),s?(n.os.set(t,{yPercent:120}),n.os.set(r,{yPercent:0})):(n.os.to(t,{yPercent:-120,duration:.5,ease:"power4.out",stagger:o,overwrite:!0,onComplete:()=>n.os.set(t,{yPercent:120})}),n.os.fromTo(r,{yPercent:120},{yPercent:0,duration:.7,ease:"power4.out",stagger:o,overwrite:!0})),i=e};return r.current.show=t=>{f(t+1),c(e[t].role),o.forEach((e,r)=>{e.classList.toggle("on",r===t),!s&&window.matchMedia("(hover: hover)").matches&&n.os.to(e,{scale:r===t?1.45:1,zIndex:2*(r===t),duration:.45,ease:"power3.out"})})},r.current.reset=()=>{f(0),c("25 people across PR, content, social and design"),o.forEach(e=>{e.classList.remove("on"),s||n.os.to(e,{scale:1,zIndex:0,duration:.45,ease:"power3.out"})})},()=>d.disconnect()},{scope:t}),(0,a.jsxs)("div",{className:"team",ref:t,children:[(0,a.jsxs)("div",{className:"team-stage","aria-hidden":"true",children:[(0,a.jsx)("p",{className:"team-name is-default",children:s("The Madchatters")}),e.map(e=>(0,a.jsx)("p",{className:"team-name",style:{visibility:"hidden"},children:s(e.name)},e.name))]}),(0,a.jsx)("p",{className:"team-role","aria-live":"polite",children:l}),(0,a.jsx)("div",{className:"team-faces",onPointerLeave:e=>"mouse"===e.pointerType&&r.current.reset(),children:e.map((e,t)=>(0,a.jsx)("button",{type:"button",className:"face","aria-label":`${e.name}, ${e.role}`,onPointerEnter:e=>"mouse"===e.pointerType&&r.current.show(t),onFocus:()=>r.current.show(t),onClick:()=>r.current.show(t),onBlur:e=>{e.currentTarget.parentElement.contains(e.relatedTarget)||r.current.reset()},children:(0,a.jsx)("img",{src:e.img,alt:"",width:"240",height:"300",loading:"lazy"})},e.name))})]})}},9375:(e,t,r)=>{"use strict";r.d(t,{At:()=>n.A,L:()=>i.L,VN:()=>l,os:()=>a.Ay,uY:()=>o.u});var a=r(5911),o=r(3018),n=r(8014),s=r(4451),i=r(8638);a.Ay.registerPlugin(o.u,n.A,s.M,i.L),s.M.create("hop","M0,0 C0.071,0.505 0.192,0.726 0.318,0.852 0.45,0.984 0.504,1 1,1"),o.u.config({ignoreMobileResize:!0});let l=()=>window.matchMedia("(prefers-reduced-motion: reduce)").matches}},e=>{e.O(0,[518,592,500,270,243,441,794,358],()=>e(e.s=7789)),_N_E=e.O()}]);