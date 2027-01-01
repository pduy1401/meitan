/* Làm nét ảnh: dựng lại chi tiết cho ảnh mềm, ảnh nhỏ, ngay trên máy (WebGL2), không tải gì thêm và không gửi ảnh đi đâu.
   Đo độ nhoè và độ hạt của chính bức ảnh, lọc hạt và ô nén, phóng lên nếu ảnh ít điểm, rồi giải nhoè lặp nhiều vòng (Richardson-Lucy) trên độ sáng.
   Chỉ gỡ phần nhoè đã đo được: màu và mảng lớn giữ nguyên, viền gần như không vượt quá vùng sáng tối quanh nó nên ít quầng (ảnh nén mạnh hay nhoè nặng vẫn còn vết nhẹ), không vẽ thêm nét nào.
   Làm từng ô chồng mép nên không lộ đường ghép và bộ nhớ có hạn. */
(function () {
'use strict';
const ITER = 26, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ease = (a, b, v) => { const t = clamp((v-a)/(b-a), 0, 1); return t*t*(3-2*t); };
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const ch = new MessageChannel(), wait = [], rest = () => new Promise(r => { wait.push(r); ch.port2.postMessage(0); }); ch.port1.onmessage = () => { const r = wait.shift(); at = now(); r && r(); };
/* việc nặng chia thành đoạn ngắn: làm quá 50 ms thì nhường cho màn hình vẽ một lượt rồi làm tiếp */
const now = () => performance.now(), due = () => now()-at > 50; let at = 0;

/* ---------- đo ảnh ----------
   blur: độ nhoè (sigma, điểm ảnh gốc) ở các viền rõ nhất; noise: độ hạt (0..1). Đọc các ô rải đều nên ảnh lớn cũng nhanh */
async function probe(cv, stop, tick) {
  const W = cv.width, H = cv.height, N = 192, nx = clamp(Math.floor(W/N), 1, 6), ny = clamp(Math.floor(H/N), 1, 6), g = cv.getContext('2d', { willReadFrequently:true }), S = [], V = [], U = [], Q = [0, 1].map(() => new Float64Array(16));
  for (let b = 0; b < ny; b++) for (let a = 0; a < nx; a++) {
    const w = Math.min(N, W), h = Math.min(N, H), x0 = Math.round((W-w)*(nx > 1 ? a/(nx-1) : .5)), y0 = Math.round((H-h)*(ny > 1 ? b/(ny-1) : .5)), d = g.getImageData(x0, y0, w, h).data, L = new Float32Array(w*h);
    for (let i = 0; i < w*h; i++) L[i] = (d[i*4]*.299+d[i*4+1]*.587+d[i*4+2]*.114)/255;
    // hạt: phần còn lại sau khi bỏ mặt nghiêng, lấy ở các ô nhỏ phẳng nhất
    const flat = (L, w, h, V) => { for (let y = 1; y+8 < h; y += 8) for (let x = 1; x+8 < w; x += 8) { let s = 0, m = 0; for (let v = 0; v < 7; v++) for (let u = 0; u < 7; u++) { const o = (y+v)*w+x+u, q = 4*L[o]-2*(L[o-1]+L[o+1]+L[o-w]+L[o+w])+L[o-w-1]+L[o-w+1]+L[o+w-1]+L[o+w+1]; s += q*q; m += L[o]; } m /= 49; if (m > .06 && m < .95) V.push(Math.sqrt(s/49)/6); } };
    // ảnh nén: hạt đã bị gộp thành cụm, phải đo thêm ở bản thu nửa
    const hw = w >> 1, hh = h >> 1, L2 = new Float32Array(hw*hh); for (let y = 0; y < hh; y++) for (let x = 0; x < hw; x++) { const q = y*2*w+x*2; L2[y*hw+x] = (L[q]+L[q+1]+L[q+w]+L[q+w+1])/4; } flat(L, w, h, V); flat(L2, hw, hh, U);
    // ô nén 8x8: bước nhảy đều đặn ở mép ô, cộng theo vị trí chia 8 (cả hai chiều)
    for (let y = 2; y < h-2; y++) for (let x = 2; x < w-2; x++) { const o = y*w+x; [1, w].forEach((s, i) => { const v = Math.abs(L[o]-L[o-s])-(Math.abs(L[o-s]-L[o-2*s])+Math.abs(L[o+s]-L[o]))/2, p = (i ? y0+y : x0+x) & 7; Q[i][p] += clamp(v, -.03, .03); Q[i][p+8]++; }); }
    // nhoè: làm mờ thêm một lượng đã biết rồi xem độ dốc của viền giảm bao nhiêu
    const soft = (A, r) => { const k = [], n = Math.ceil(r*3); let t = 0; for (let i = -n; i <= n; i++) { k.push(Math.exp(-i*i/(2*r*r))); t += k[k.length-1]; } const B = new Float32Array(w*h), C = new Float32Array(w*h);
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let s = 0; for (let i = -n; i <= n; i++) s += A[y*w+clamp(x+i, 0, w-1)]*k[i+n]; B[y*w+x] = s/t; }
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let s = 0; for (let i = -n; i <= n; i++) s += B[clamp(y+i, 0, h-1)*w+x]*k[i+n]; C[y*w+x] = s/t; } return C; };
    const A = soft(L, .7), B = soft(L, 1.6), G = (Q, o) => Math.hypot(Q[o+1]-Q[o-1], Q[o+w]-Q[o-w])/2;
    for (let y = 6; y < h-6; y++) for (let x = 6; x < w-6; x++) { const o = y*w+x, p = G(A, o); if (p < .035) continue; const ux = (A[o+1]-A[o-1])/2/p, uy = (A[o+w]-A[o-w])/2/p, s = Math.round(ux)+Math.round(uy)*w; if (G(A, o+s) > p || G(A, o-s) > p) continue; // đúng đỉnh dốc
      const r = (p/Math.max(1e-4, G(B, o)))**2; S.push([p, Math.sqrt(Math.max(0, (1.6*1.6-r*.7*.7)/Math.max(.02, r-1))), Math.round(Math.atan2(uy, ux)/Math.PI*4+8) & 3]); }
    if (tick) tick((b*nx+a+1)/(nx*ny)); if (due()) { await rest(); if (stop && stop()) return null; }
  }
  const low = V => V.length ? V.sort((a, b) => a-b)[V.length*.3|0] : 0; const noise = Math.max(low(V), 1.4*low(U)); await rest(); const E = S.filter(q => q[0] > noise*3).sort((a, b) => b[0]-a[0]), T = E.slice(0, Math.max(200, E.length*.5|0)), mid = L => L.map(q => q[1]).sort((a, b) => a-b)[L.length*.5|0]; await rest(); const all = mid(T), way = [0, 1, 2, 3].map(i => T.filter(q => q[2] === i)).filter(L => L.length > 60).map(mid); await rest(); if (stop && stop()) return null;
  const block = Math.min(...Q.map(q => { const v = [...q.slice(0, 8)].map((t, i) => t/Math.max(1, q[8+i])).sort((a, b) => a-b); return v[7]-v[4]; }));
  return { noise, sure:T.length > 40, blur:T.length > 40 ? clamp(all, .45, 3.5) : 1, block, smear:way.length > 2 && Math.max(...way) > .9 ? Math.max(...way)/Math.max(.45, Math.min(...way)) : 1 };
}

/* nhoè nhiều thì ở cỡ đầy đủ đo hụt: đo lại ở bản thu nửa, thu tư. jpeg: 0..1, ảnh bị nén mạnh tới đâu */
const half = c => { const o = canvas(Math.max(1, Math.round(c.width/2)), Math.max(1, Math.round(c.height/2))), x = o.getContext('2d', { willReadFrequently:true }); x.imageSmoothingQuality = 'high'; x.drawImage(c, 0, 0, o.width, o.height); return o; };
/* thu ảnh lớn là một lệnh không chia nhỏ được: đứng riêng một lượt, trước và sau đều đợi màn hình vẽ xong */
const frame = async () => { await new Promise(r => { requestAnimationFrame(r); setTimeout(r, 40); }); await rest(); };
async function shrink(c, stop) { await frame(); if (stop && stop()) return null; const o = half(c); o.getContext('2d').getImageData(0, 0, 1, 1); await frame(); return o; }
async function measure(cv, stop, tick) {
  const M = await probe(cv, stop, v => tick && tick(v*.2)); let c = cv, N = M; if (!M) return null;
  for (let f = 2; f < 5 && (N.blur > 1.9 || !N.sure) && Math.min(c.width, c.height) > 300; f *= 2) { const o = await shrink(c, stop); if (c !== cv) c.width = 0; if (!o) return null; c = o; N = await probe(c, stop, v => tick && tick(.15+f*.025+v*.05)); if (!N) { c.width = 0; return null; } if (f === 2) M.half = N.noise; // bản thu nửa đo rồi, run khỏi đo lại
    if (N.sure && N.blur > 1.7) M.blur = Math.max(M.blur, N.blur*f); } if (c !== cv) c.width = 0;
  M.jpeg = ease(.0007, .002, M.block)*ease(1.8, 2.8, M.block/Math.max(M.noise, 1e-4))*(1-.5*ease(.8, 1.5, M.blur)); return M; // ảnh mềm: ô nén ít lộ, lọc nhẹ thôi kẻo mất da
}

/* ---------- vẽ bằng card đồ hoạ ---------- */
const nap = ms => new Promise(r => setTimeout(r, ms));
const VS = `#version 300 es
in vec2 p; void main(){ gl_Position=vec4(p,0.,1.); }`, HEAD = `#version 300 es
precision highp float; uniform sampler2D A,B,C; uniform vec2 px,off; uniform float n,sg,z,skin; out vec4 o; const vec3 K=vec3(.299,.587,.114);
`;
/* lọc hạt: trung bình các điểm có vùng quanh giống nhau, viền giữ nguyên */
const NLM = HEAD+`vec3 t(ivec2 q){ return texelFetch(A,clamp(q,ivec2(0),textureSize(A,0)-1),0).rgb; }
void main(){ ivec2 q=ivec2(gl_FragCoord.xy); vec3 c=t(q); if(n<.0015){ o=vec4(c,1.); return; }
  float P[9]; for(int i=0;i<9;i++) P[i]=dot(t(q+ivec2(i%3-1,i/3-1)),K); vec3 a=vec3(0); float w=0., h=n*n*1.5;
  for(int y=-4;y<=4;y++) for(int x=-4;x<=4;x++){ ivec2 r=q+ivec2(x,y); float d=0.; for(int i=0;i<9;i++){ float e=dot(t(r+ivec2(i%3-1,i/3-1)),K)-P[i]; d+=e*e; } d=max(0.,d/9.-2.*n*n*.8); vec3 v=t(r); float k=exp(-d/h-float(x*x+y*y)*.03); a+=v*k; w+=k; }
  o=vec4(a/w,1.); }`;
/* phóng bằng Catmull-Rom; a: độ sáng */
const UP = HEAD+`vec4 W(float f){ float g=f*f,h=g*f; return vec4(-.5*f+g-.5*h,1.-2.5*g+1.5*h,.5*f+2.*g-1.5*h,-.5*g+.5*h); }
vec3 cr(sampler2D S,vec2 p){ vec2 q=p-.5,i=floor(q),f=q-i; vec4 X=W(f.x),Y=W(f.y); vec3 s=vec3(0); ivec2 m=textureSize(S,0)-1; for(int y=0;y<4;y++) for(int x=0;x<4;x++) s+=texelFetch(S,clamp(ivec2(i)+ivec2(x-1,y-1),ivec2(0),m),0).rgb*X[x]*Y[y]; return s; }
void main(){ vec3 c=clamp(cr(A,off+gl_FragCoord.xy/z),0.,1.); o=vec4(c,dot(c,K)); }`;
/* phóng lớn hay lộ bậc thang ở nét chéo: vuốt nhẹ dọc theo hướng của nét, nơi hướng rõ ràng */
const DIR = HEAD+`void main(){ vec2 q=gl_FragCoord.xy,S=vec2(textureSize(A,0)); float s=max(1.,sg*.55),a=0.,b=0.,c=0.;
  for(int y=-2;y<=2;y++) for(int x=-2;x<=2;x++){ vec2 v=q+vec2(x,y)*s; float gx=texture(A,(v+vec2(s,0))/S).a-texture(A,(v-vec2(s,0))/S).a,gy=texture(A,(v+vec2(0,s))/S).a-texture(A,(v-vec2(0,s))/S).a,w=exp(-float(x*x+y*y)*.25); a+=gx*gx*w; b+=gy*gy*w; c+=gx*gy*w; }
  float d=sqrt((a-b)*(a-b)+4.*c*c),k=d/(a+b+1e-5); k=smoothstep(.55,.95,k)*smoothstep(n*n*8.,n*n*40.+.002,a+b); vec4 e=texelFetch(A,ivec2(q),0); if(k<.01){ o=e; return; }
  float t=.5*atan(2.*c,a-b)+1.5707963; vec2 v=vec2(cos(t),sin(t))*z*.55; vec4 m=e; float w=1.; for(int i=1;i<=4;i++){ float g=exp(-float(i*i)*.16); m+=(texture(A,(q+v*float(i))/S)+texture(A,(q-v*float(i))/S))*g; w+=2.*g; } o=mix(e,m/w,k); }`;
const EST = HEAD+`void main(){ float y=texelFetch(A,ivec2(gl_FragCoord.xy),0).a; o=vec4(y+.04); }`;
/* làm mờ theo một chiều; b=1 lấy tỉ số ảnh thật chia cho ảnh ước lượng */
const BLUR = HEAD+`uniform float div; void main(){ ivec2 q=ivec2(gl_FragCoord.xy),d=ivec2(px),m=textureSize(A,0)-1; int R=int(ceil(sg*2.6)); float s=0.,w=0.; for(int i=-R;i<=R;i++){ float k=exp(-float(i*i)/(2.*sg*sg)); s+=texelFetch(A,clamp(q+d*i,ivec2(0),m),0).r*k; w+=k; } s/=w; o=vec4(div>0. ? (texelFetch(B,q,0).a+.04)/max(s,.01) : s); }`;
const MUL = HEAD+`void main(){ ivec2 q=ivec2(gl_FragCoord.xy); o=vec4(clamp(texelFetch(A,q,0).r*clamp(texelFetch(B,q,0).r,.5,2.),.0,1.1)); }`;
/* ghép: A độ sáng đã gỡ nhoè, B bản đã lọc hạt, C ảnh đang có (để trả lại một ít hạt thật), D vùng da */
const END = HEAD+`uniform sampler2D D; uniform float amt,grain,thin,steep; uniform vec2 full;
float Y(ivec2 q){ return texelFetch(B,clamp(q,ivec2(0),textureSize(B,0)-1),0).a; }
void main(){ ivec2 q=ivec2(gl_FragCoord.xy); vec4 b=texelFetch(B,q,0); float y=b.a,e=texelFetch(A,q,0).r-.04,mn=y,mx=y,hi=0.,lo=0.;
  for(int i=0;i<8;i++){ float t=float(i)*.3927; vec2 v=vec2(cos(t),sin(t)); float a=Y(q+ivec2(round(v*sg*1.5))),c=Y(q-ivec2(round(v*sg*1.5))),f=Y(q+ivec2(round(v*sg*.8))),g=Y(q-ivec2(round(v*sg*.8)));
    mn=min(mn,min(min(a,c),min(f,g))); mx=max(mx,max(max(a,c),max(f,g))); hi=max(hi,y-max(a,c)); lo=max(lo,min(a,c)-y); }
  // sợi mảnh (tóc, mi, chữ) bị nhoè thì nhạt đi: cho đậm lại; cạnh của mảng lớn thì không được vượt quá hai bên
  float r=mx-mn; hi*=smoothstep(.15,.45,hi/(r+.001)); lo*=smoothstep(.15,.45,lo/(r+.001)); // gợn nhỏ cạnh viền mạnh là vết nén, không phải sợi
  float s=texture(D,(off+gl_FragCoord.xy)/full).r*skin; e=clamp(e,mn-.02*steep-.004-lo*thin,mx+.02*steep+.004+hi*thin);
  // dốc của viền dựng đứng thêm, vẫn nằm giữa hai bên
  float u=clamp((e-mn)/max(r,.001),0.,1.); e=mix(e,mn+r*u*u*(3.-2.*u),step(mn,e)*step(e,mx)*steep*smoothstep(.06,.2,r));
  float k=smoothstep(n*1.2+.006,n*4.+.05,r)*(1.-s*(1.-smoothstep(.1,.3,r))*.6);
  vec3 c=b.rgb+(e-y)*k*amt, g=(texelFetch(C,q,0).rgb-b.rgb)*grain; o=vec4(clamp(c+g,0.,1.),1.); }`;

/* mỗi lượt một bộ riêng: lượt cũ dừng muộn cũng không đụng tới lượt mới */
async function gpu(stop) {
  const c = canvas(16, 16), gl = c.getContext('webgl2', { alpha:false, antialias:false, depth:false, preserveDrawingBuffer:true }); if (!gl || !(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'))) throw new Error('hd-gl'); const par = gl.getExtension('KHR_parallel_shader_compile');
  const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); return o; }, vs = sh(gl.VERTEX_SHADER, VS);
  const prog = f => { const p = gl.createProgram(); gl.attachShader(p, vs); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, f)); gl.bindAttribLocation(p, 0, 'p'); gl.linkProgram(p); const u = {}; return { p, u:k => k in u ? u[k] : u[k] = gl.getUniformLocation(p, k) }; };
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const P = {}; for (const [k, f] of Object.entries({ NLM, UP, DIR, EST, BLUR, MUL, END })) P[k] = prog(f); const T = {};
  // máy dịch các bước vẽ ở luồng khác: hỏi xong chưa chứ không đứng chờ
  for (const k in P) { for (let t = now(); par && !document.hidden && now()-t < 8000 && !gl.isContextLost() && !(stop && stop()) && !gl.getProgramParameter(P[k].p, par.COMPLETION_STATUS_KHR);) await nap(8); if (stop && stop()) { free({ c, gl }); return null; } if (due()) await rest(); if (!gl.getProgramParameter(P[k].p, gl.LINK_STATUS)) { const e = new Error('hd-gl '+gl.getProgramInfoLog(P[k].p)); free({ c, gl }); throw e; } }
  /* đợi card vẽ xong mà không giữ màn hình; quá lâu hay trang đang ẩn thì thôi, bước đọc ảnh sau đó tự chờ. ms: lần trước đợi bao lâu, ngủ sẵn quá nửa chừng đó rồi mới hỏi; -1 là máy không báo được, thôi khỏi đợi */
  let ms = 0; const idle = async () => { const s = ms >= 0 && !document.hidden && gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); if (!s) return rest(); gl.flush(); const t = now(); await (ms > 8 ? nap(ms*.6) : rest()); while (!document.hidden && now()-t < 4000 && !gl.isContextLost() && gl.getSyncParameter(s, gl.SYNC_STATUS) !== gl.SIGNALED) await rest(); gl.deleteSync(s); ms = now()-t; if (ms > 3999) ms = -1; else ms = Math.min(300, ms); };
  const tex = (k, w, h, one) => { let t = T[k]; if (t && t.w === w && t.h === h) return t; if (t) { gl.deleteTexture(t.t); gl.deleteFramebuffer(t.f); } t = T[k] = { w, h, t:gl.createTexture(), f:gl.createFramebuffer() }; gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t.t); gl.texStorage2D(gl.TEXTURE_2D, 1, one ? gl.R16F : gl.RGBA16F, w, h);
    for (const q of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, q, gl.LINEAR); for (const q of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, q, gl.CLAMP_TO_EDGE); gl.bindFramebuffer(gl.FRAMEBUFFER, t.f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t.t, 0); if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) throw new Error('hd-gl'); return t; };
  const load = (k, cv, lin) => { let t = T[k]; if (!t) t = T[k] = { t:gl.createTexture() }; t.w = cv.width; t.h = cv.height; gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t.t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, cv); for (const q of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, q, lin ? gl.LINEAR : gl.NEAREST); for (const q of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, q, gl.CLAMP_TO_EDGE); return t; };
  const pass = (name, to, S, U) => { const p = P[name]; gl.useProgram(p.p); gl.bindFramebuffer(gl.FRAMEBUFFER, to ? to.f : null); gl.viewport(0, 0, to ? to.w : c.width, to ? to.h : c.height); Object.keys(S).forEach((k, i) => { gl.activeTexture(gl.TEXTURE0+i); gl.bindTexture(gl.TEXTURE_2D, S[k].t); gl.uniform1i(p.u(k), i); }); for (const k in U) Array.isArray(U[k]) ? gl.uniform2f(p.u(k), ...U[k]) : gl.uniform1f(p.u(k), U[k]); gl.drawArrays(gl.TRIANGLES, 0, 3); };
  return { c, gl, tex, load, pass, idle };
}
/* trả bộ nhớ đồ hoạ ngay khi xong */
function free({ c, gl }) { const x = gl.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); c.width = c.height = 1; }

/* phóng bao nhiêu lần: ảnh ít điểm thì gấp 2, rất nhỏ thì gấp 3, không vượt quá max điểm ảnh */
function growOf(w, h, max, side) { const k = Math.min(w*h < 5e5 ? 3 : 2, Math.sqrt(max/(w*h)), side/Math.max(w, h)); return k < 1.12 ? 1 : k; }

/* cv: canvas ảnh; o: { max, side, skin: canvas trắng ở vùng da, step(tỉ lệ), stop() }. again: ảnh đã làm nét một lần nên chỉ thêm rất ít. Trả { c, k, blur, noise, jpeg, smear, amt, best: mức hợp với ảnh này } hoặc null nếu bị dừng */
async function run(cv, o = {}) {
  at = now(); const M = o.M || await measure(cv, o.stop, v => o.step && o.step(v)); // đo ảnh tính là 30% đầu của tiến độ
  if (!M) return null;
  if (M.blur > 3 && cv.width*cv.height > 5e5) { // nhoè nhiều: chi tiết nhỏ không còn, làm ở bản thu nửa nhanh và sạch hơn rồi phóng về cỡ cũ
    const a = await shrink(cv, o.stop); if (!a) return null; try { const q = M.half != null ? { noise:M.half } : await probe(a, o.stop), r = q && await run(a, { ...o, max:0, M:{ ...M, blur:M.blur/2, noise:q.noise } }); if (!r) return null; const c = canvas(cv.width, cv.height), x = c.getContext('2d', { willReadFrequently:true }); x.imageSmoothingQuality = 'high'; x.drawImage(r.c, 0, 0, c.width, c.height); r.c.width = 0; return { ...r, c, blur:M.blur, best:M.smear > 2.5 ? .45 : 1 }; } finally { a.width = 0; }
  }
  const CORE = o.core || 640, W = cv.width, H = cv.height, k0 = growOf(W, H, o.max ?? 12e6, o.side || 8192), w = Math.round(W*k0), h = Math.round(H*k0), k = w/W, kh = h/H; await rest();
  // ảnh nhỏ toàn nét mảnh nên độ nhoè đo được hay thấp hơn thật Ảnh rất nhỏ (tiny) thì lọc kỹ và ghì viền hơn, kẻo hiện đốm và vệt sáng quanh mặt
  const small = 1-ease(.6e6, 1.6e6, W*H), tiny = 1-ease(1e5, 4e5, W*H), n = clamp(Math.max(M.noise*(1+.6*tiny), .016*M.jpeg), 0, .06), blur = Math.max(M.blur, .45+.3*small), soft = ease(.45, .85, blur)*(o.again ? .6 : 1), sg = Math.max(.5, blur*k*(1+.12*soft)), amt = k > 1 ? .5+.5*soft : soft, pad = Math.ceil(sg*7)+8, out = canvas(w, h), ox = out.getContext('2d', { willReadFrequently:true });
  let skin = o.skin, own = null; if (!skin) { skin = own = canvas(2, 2); own.getContext('2d').fillRect(0, 0, 2, 2); }
  const nx = Math.ceil(w/CORE), ny = Math.ceil(h/CORE), tile = canvas(1, 1), info = { k, blur:M.blur, noise:M.noise, jpeg:M.jpeg, smear:M.smear, amt, best:M.smear > 2.5 ? .45 : W*H > 1e6 && M.jpeg < .3 ? 1 : .75 }; let done = 0, ok = false, G = null, took = 1e3; // took: ô trước mất bao lâu
  try {
    G = await gpu(o.stop); if (!G) return null; const { c, gl, tex, load, pass, idle } = G; gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      if (o.stop && o.stop()) return null; const t0 = now();
      // mọi ô cùng cỡ để khỏi cấp lại bộ nhớ; ô đo theo ảnh đích, sx sy là góc phần ảnh nguồn cần đọc
      const tw = Math.min(w, CORE+2*pad), th = Math.min(h, CORE+2*pad), x0 = clamp(i*CORE-pad, 0, w-tw), y0 = clamp(j*CORE-pad, 0, h-th), sw = Math.min(W, Math.ceil(tw/k)+18), sh = Math.min(H, Math.ceil(th/kh)+18), sx = clamp(Math.floor(x0/k)-8, 0, W-sw), sy = clamp(Math.floor(y0/kh)-8, 0, H-sh);
      if (tile.width !== sw || tile.height !== sh) { tile.width = sw; tile.height = sh; } const tx = tile.getContext('2d', { willReadFrequently:true }); tx.drawImage(cv, -sx, -sy);
      if (c.width !== tw || c.height !== th) { c.width = tw; c.height = th; }
      const src = load('src', tile), sk = load('skin', skin, true), dn = tex('dn', sw, sh), raw = tex('raw', tw, th), up = tex('up', tw, th), was = tex('was', tw, th), a = tex('a', tw, th, 1), b = tex('b', tw, th, 1), d = tex('d', tw, th, 1), e = tex('e', tw, th, 1), off = [x0/k-sx, y0/kh-sy];
      pass('NLM', dn, { A:src }, { n }); pass('UP', raw, { A:dn }, { off, z:k }); pass('DIR', up, { A:raw }, { n, sg, z:k }); pass('UP', was, { A:src }, { off, z:k }); pass('EST', a, { A:up }, {}); let est = a, alt = e;
      for (let q = 0; q < ITER; q++) { pass('BLUR', b, { A:est }, { px:[1, 0], sg, div:0 }); pass('BLUR', d, { A:b, B:up }, { px:[0, 1], sg, div:1 }); pass('BLUR', b, { A:d }, { px:[1, 0], sg, div:0 }); pass('BLUR', d, { A:b }, { px:[0, 1], sg, div:0 }); pass('MUL', alt, { A:est, B:d }, {}); [est, alt] = [alt, est]; if (q % 5 === 4) gl.flush(); }
      pass('END', null, { A:est, B:up, C:was, D:sk }, { n, sg, skin:1, amt, thin:(.6+soft)*(1-.6*M.jpeg)*(1-.8*tiny), steep:.85*soft*(1-.6*M.jpeg)*(1-.6*tiny), grain:(.4-.15*ease(.006, .015, M.noise))*(1-M.jpeg), off:[x0, y0], full:[w, h] }); if (took > 60) { await idle(); if (o.stop && o.stop()) return null; } // card nhanh thì đọc luôn, đỡ mất công hỏi
      if (gl.isContextLost() || gl.getError()) throw new Error('hd-gl');
      const X = i*CORE, Y = j*CORE, cw = Math.min(CORE, w-X), hh = Math.min(CORE, h-Y); // khung vẽ của WebGL lộn ngược
      ox.save(); ox.beginPath(); ox.rect(X, Y, cw, hh); ox.clip(); ox.setTransform(1, 0, 0, -1, x0, y0+th); ox.drawImage(c, 0, 0); ox.restore(); took = now()-t0;
      if (o.step) o.step(.3+.7*++done/(nx*ny)); await rest(); }
    ok = true; return { c:out, ...info };
  } finally { tile.width = 0; if (own) own.width = 0; if (!ok) out.width = 0; if (G) free(G); }
}
window.HD = { run, measure, growOf };
})();
