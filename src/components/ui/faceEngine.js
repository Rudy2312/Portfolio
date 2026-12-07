// FaceHero engine — procedural sculpted head, raymarched in a single fragment shader.
// Real eyeballs, almond-cut eyelids, brows and a mouth are all driven by uniforms, so the
// whole face is ~10 KB of code, needs no model/texture downloads and costs one draw call.

export const VERT = `
attribute vec2 aPos;
void main() { gl_Position = vec4(aPos, 0.0, 1.0); }
`;

export const FRAG = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif

uniform vec2  uRes;
uniform float uTime;
uniform vec3  uHead;   // yaw, pitch, roll (radians)
uniform vec2  uGaze;   // eye yaw, eye pitch (radians, head space)
uniform vec4  uFace;   // blink, brow raise, smile, squint
uniform vec2  uMisc;   // pupil size, breath

const vec3  PIVOT = vec3(0.0, -0.95, -0.12);
const float EYE_R = 0.118;

mat3 rotXYZ(vec3 a) {
  float cx = cos(a.y), sx = sin(a.y);
  float cy = cos(a.x), sy = sin(a.x);
  float cz = cos(a.z), sz = sin(a.z);
  mat3 rx = mat3(1.,0.,0., 0.,cx,sx, 0.,-sx,cx);
  mat3 ry = mat3(cy,0.,-sy, 0.,1.,0., sy,0.,cy);
  mat3 rz = mat3(cz,sz,0., -sz,cz,0., 0.,0.,1.);
  return ry * rx * rz;
}

float sdEll(vec3 p, vec3 r) {
  float k0 = length(p / r);
  float k1 = length(p / (r * r));
  return k0 * (k0 - 1.0) / max(k1, 1e-5);
}
float sdCap(vec3 p, vec3 a, vec3 b, float r) {
  vec3 pa = p - a, ba = b - a;
  float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0);
  return length(pa - ba * h) - r;
}
float smin(float a, float b, float k) {
  float h = max(k - abs(a - b), 0.0) / k;
  return min(a, b) - h * h * k * 0.25;
}
float smax(float a, float b, float k) { return -smin(-a, -b, k); }

float hash(vec3 p) {
  p = fract(p * 0.3183099 + 0.1);
  p *= 17.0;
  return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
}
float vnoise(vec3 x) {
  vec3 i = floor(x), f = fract(x);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x),
                 mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x),
                 mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z);
}

// Eye geometry shared by the map and the shading code.
vec3 eyeCenter() { return vec3(0.238, 0.062, 0.568); }

// 2D almond (two circular arcs) for the eyelid opening, in eye-local xy.
// tu / tl are how far the upper / lower lid margin sit above / below the corner line.
float lensSD(vec2 e, float a, float tu, float tl, float yc) {
  float RA = 0.5 * (tu + a * a / tu);
  float RB = 0.5 * (tl + a * a / tl);
  float dA = length(e - vec2(0.0, yc + tu - RA)) - RA;
  float dB = length(e - vec2(0.0, yc - tl + RB)) - RB;
  return max(dA, dB);
}

// Lid opening for the current blink / squint / brow state (e = position relative to the eye centre).
float eyeLens(vec3 e) {
  float blink = uFace.x;
  float squint = uFace.w;
  float tu = mix(0.041 + uFace.y * 0.010 - squint * 0.014, 0.0035, blink);
  float tl = mix(0.034 - squint * 0.012, 0.0035, blink);
  float yc = mix(0.004, -0.020, blink) + 0.012 * clamp(e.x / 0.12, -1.0, 1.0);   // outer corner sits a touch higher
  return lensSD(e.xy, 0.118, max(tu, 0.0035), max(tl, 0.0035), yc);
}

// Returns vec2(distance, material id): 0 skin, 1 eyeball, 2 hair
vec2 map(vec3 p) {
  float breath = uMisc.y;
  vec3 q = vec3(abs(p.x), p.y, p.z);

  // --- cranium + jaw: one egg-shaped mass that tapers toward the chin -----------
  float tj = clamp(-p.y / 0.98, 0.0, 1.0);
  float taper = 1.0 - 0.27 * tj * tj * (3.0 - 2.0 * tj);
  vec3 pw = vec3(p.x / taper, p.y, p.z);
  float d = sdEll(pw - vec3(0.0, 0.07, -0.05), vec3(0.72, 0.95, 0.83)) * 0.88;
  float chin = sdEll(p - vec3(0.0, -0.775, 0.40), vec3(0.235, 0.115, 0.16));
  d = smin(d, chin, 0.22);
  float cheek = sdEll(q - vec3(0.38, -0.07, 0.40), vec3(0.15, 0.11, 0.15));
  d = smin(d, cheek, 0.20);
  d = smin(d, sdEll(q - vec3(0.70, -0.04, -0.02), vec3(0.075, 0.18, 0.10)), 0.06); // ears

  // --- forehead + brow ridge ---------------------------------------------
  float browLift = uFace.y * 0.030 - uFace.w * 0.010;
  float brow = sdEll(q - vec3(0.20, 0.200 + browLift, 0.62), vec3(0.20, 0.052, 0.12));
  d = smin(d, brow, 0.12);
  d = smin(d, sdEll(p - vec3(0.0, 0.14, 0.66), vec3(0.12, 0.11, 0.09)), 0.10);

  // --- nose -------------------------------------------------------------
  float bridge = sdCap(p, vec3(0.0, 0.10, 0.66), vec3(0.0, -0.15, 0.80), 0.056);
  d = smin(d, bridge, 0.13);
  float tip = length(p - vec3(0.0, -0.185, 0.845)) - 0.090;
  d = smin(d, tip, 0.10);
  float wing = sdEll(q - vec3(0.100, -0.200, 0.765), vec3(0.068, 0.056, 0.070));
  d = smin(d, wing, 0.08);
  float nostril = sdEll(q - vec3(0.050, -0.250, 0.815), vec3(0.028, 0.018, 0.045));
  d = smax(d, -nostril, 0.025);

  // --- mouth --------------------------------------------------------------
  float smile = uFace.z;
  float upperLip = sdEll(p - vec3(0.0, -0.424, 0.722), vec3(0.205, 0.043, 0.082));
  float lowerLip = sdEll(p - vec3(0.0, -0.494, 0.714), vec3(0.178, 0.054, 0.082));
  d = smin(d, upperLip, 0.085);
  d = smin(d, lowerLip, 0.085);
  d = smax(d, -sdEll(p - vec3(0.0, -0.370, 0.78), vec3(0.030, 0.050, 0.05)), 0.03);    // philtrum
  d = smax(d, -sdEll(p - vec3(0.0, -0.595, 0.725), vec3(0.100, 0.034, 0.05)), 0.05);   // chin crease
  float curve = q.x * q.x * (1.0 + smile * 2.6);
  float groove = sdEll(vec3(p.x, p.y + 0.4590 - curve * 0.55 - smile * 0.010, p.z - 0.79), vec3(0.195, 0.0070, 0.11));
  d = smax(d, -groove, 0.012);

  // --- neck + shoulders -----------------------------------------------------
  float neck = sdCap(p, vec3(0.0, -0.80, -0.22), vec3(0.0, -1.7, -0.18), 0.31);
  d = smin(d, neck, 0.10);
  float shoulders = sdEll(p - vec3(0.0, -2.00 - breath * 0.02, -0.10), vec3(1.30, 0.58, 0.66));
  d = smin(d, shoulders, 0.55);

  // --- eyes: socket recess, eyeball, almond lid opening -------------------------
  vec3 e = q - eyeCenter();
  float eye = length(e) - 0.105;

  float lens = eyeLens(e);
  float hole = max(lens, -(e.z + 0.02));
  d = smax(d, -hole, 0.014);

  // --- hair: short cap with a soft hairline -----------------------------------
  float hair = sdEll(p - vec3(0.0, 0.20, -0.07), vec3(0.742, 0.905, 0.862));
  float hairline = p.y - (0.04 + 0.80 * p.z + 0.10 * max(0.5 - abs(p.x), 0.0));
  hair = smax(hair, -hairline * 0.55, 0.06);
  hair += (vnoise(p * 18.0) - 0.5) * 0.012 + (vnoise(p * 80.0) - 0.5) * 0.004;

  vec2 res = vec2(d, 0.0);
  if (eye < res.x) res = vec2(eye, 1.0);
  if (hair < res.x) res = vec2(hair, 2.0);
  return res;
}

vec3 calcNormal(vec3 p) {
  const vec2 k = vec2(1.0, -1.0);
  const float h = 0.0016;
  return normalize(k.xyy * map(p + k.xyy * h).x + k.yyx * map(p + k.yyx * h).x +
                   k.yxy * map(p + k.yxy * h).x + k.xxx * map(p + k.xxx * h).x);
}

float calcAO(vec3 p, vec3 n) {
  float occ = 0.0, sca = 1.0;
  for (int i = 0; i < 4; i++) {
    float h = 0.015 + 0.075 * float(i);
    float dd = map(p + n * h).x;
    occ += (h - dd) * sca;
    sca *= 0.8;
  }
  return clamp(1.0 - 2.0 * occ, 0.2, 1.0);
}

float softShadow(vec3 ro, vec3 rd) {
  float res = 1.0, t = 0.03;
  for (int i = 0; i < 14; i++) {
    float h = map(ro + rd * t).x;
    res = min(res, 9.0 * h / t);
    t += clamp(h, 0.02, 0.2);
    if (res < 0.01 || t > 1.6) break;
  }
  res = clamp(res, 0.0, 1.0);
  return res * res * (3.0 - 2.0 * res);
}

void main() {
  vec2 uv = (2.0 * gl_FragCoord.xy - uRes) / uRes.y;

  mat3 M = rotXYZ(uHead);
  vec3 camPos = vec3(0.0, -0.02, 4.7);
  vec3 ww = normalize(vec3(0.0, -0.08, 0.0) - camPos);
  vec3 uu = normalize(cross(ww, vec3(0.0, 1.0, 0.0)));
  vec3 vv = cross(uu, ww);
  vec3 rdW = normalize(uv.x * uu + uv.y * vv + 3.4 * ww);

  // Move the ray into head space so the head can rotate about the neck.
  vec3 ro = (camPos - PIVOT) * M + PIVOT;
  vec3 rd = rdW * M;

  // Bounding sphere
  vec3 bc = vec3(0.0, -0.7, 0.0);
  vec3 oc = ro - bc;
  float bb = dot(oc, rd);
  float cc = dot(oc, oc) - 4.6;
  float hh = bb * bb - cc;
  vec4 col = vec4(0.0);

  // soft lime halo behind the head (kept in world space, premultiplied)
  float halo = exp(-dot(uv - vec2(0.18, 0.1), uv - vec2(0.18, 0.1)) * 1.7);
  halo *= smoothstep(uRes.x / uRes.y, uRes.x / uRes.y - 0.6, abs(uv.x)) * smoothstep(1.0, 0.45, abs(uv.y));
  col = vec4(vec3(0.72, 0.98, 0.40) * halo * 0.055, halo * 0.055);

  if (hh > 0.0) {
    float t = max(-bb - sqrt(hh), 0.0);
    float tmax = -bb + sqrt(hh);
    vec2 h = vec2(1.0, -1.0);
    bool hit = false;
    for (int i = 0; i < 88; i++) {
      vec3 pos = ro + rd * t;
      h = map(pos);
      if (h.x < 0.0007 * (1.0 + t * 0.3)) { hit = true; break; }
      t += h.x * 0.9;
      if (t > tmax) break;
    }
    // rays that graze a silhouette can run out of steps: accept a near miss instead of punching a hole
    if (!hit && t <= tmax && h.x < 0.02) hit = true;
    if (hit) {
      vec3 pos = ro + rd * t;
      vec3 n = calcNormal(pos);
      float id = h.y;
      vec3 v = -rd;

      // Lights live in world space; bring them into head space.
      vec3 keyL  = normalize(vec3(-0.75, 0.50, 0.55)) * M;
      vec3 fillL = normalize(vec3(0.75, 0.05, 0.55)) * M;
      vec3 rimL  = normalize(vec3(0.70, 0.35, -0.80)) * M;

      float ao = calcAO(pos, n);
      float sh = softShadow(pos + n * 0.01, keyL);

      vec3 albedo;
      float spec = 0.0, specPow = 24.0, sss = 0.0;
      vec3 skin = vec3(0.84, 0.63, 0.51);

      if (id < 0.5) {
        // fine skin detail
        float nz = vnoise(pos * 55.0) * 0.6 + vnoise(pos * 120.0) * 0.4;
        vec3 bump = vec3(vnoise(pos * 55.0 + 3.1), vnoise(pos * 55.0 + 7.7), vnoise(pos * 55.0 + 11.3)) - 0.5;
        n = normalize(n + bump * 0.05);
        albedo = skin * (0.93 + 0.07 * nz);
        // flush on cheeks, lips and nose tip
        vec3 q = vec3(abs(pos.x), pos.y, pos.z);
        float lipMask = smoothstep(0.205, 0.07, length(vec2(pos.x * 0.78, (pos.y + 0.46) * 1.15))) * smoothstep(0.60, 0.68, pos.z);
        albedo = mix(albedo, vec3(0.74, 0.40, 0.38), lipMask * 0.85);
        albedo = mix(albedo, vec3(0.90, 0.58, 0.52), smoothstep(0.17, 0.0, length(q - vec3(0.42, -0.14, 0.42))) * 0.22);
        albedo = mix(albedo, vec3(0.88, 0.60, 0.54), smoothstep(0.09, 0.0, length(pos - vec3(0.0, -0.22, 0.89))) * 0.25);
        // eyebrows: hair arch that lifts with the brow uniform
        float bt = (q.x - 0.08) / 0.34;
        float byc = 0.246 + uFace.y * 0.030 - uFace.w * 0.010 + 0.040 * sin(clamp(bt, 0.0, 1.0) * 2.5 + 0.25) - 0.030 * bt * bt;
        float bth = 0.024 * (1.0 - 0.60 * clamp(bt, 0.0, 1.0)) + 0.004;
        float browMask = smoothstep(bth, bth * 0.30, abs(pos.y - byc)) * smoothstep(0.0, 0.14, bt) * smoothstep(1.05, 0.78, bt) * smoothstep(0.50, 0.62, pos.z);
        browMask *= 0.70 + 0.55 * vnoise(pos * vec3(110.0, 360.0, 110.0));
        albedo = mix(albedo, vec3(0.16, 0.115, 0.09), clamp(browMask, 0.0, 1.0) * 0.85);
        albedo *= mix(0.80, 1.0, smoothstep(0.075, 0.17, length(q - eyeCenter())));
        // lash line + soft lid shadow right at the eye opening
        float lensD = eyeLens(q - eyeCenter());
        float upperSide = smoothstep(-0.004, 0.012, (q.y - eyeCenter().y) + 0.004);
        albedo = mix(albedo, vec3(0.07, 0.045, 0.04), smoothstep(0.011, 0.0015, lensD) * mix(0.55, 0.95, upperSide));
        albedo *= mix(0.80, 1.0, smoothstep(0.0, 0.05, lensD));
        sss = 0.55;
        spec = 0.22; specPow = 20.0;
      } else if (id < 1.5) {
        // eyeball: oriented sphere with iris, pupil, limbus ring, wet highlight
        vec3 sgn = vec3(sign(pos.x) == 0.0 ? 1.0 : sign(pos.x), 1.0, 1.0);
        vec3 ec = eyeCenter() * sgn;
        vec3 dirn = normalize(pos - ec);
        vec3 look = normalize(vec3(sin(uGaze.x) * cos(uGaze.y), sin(uGaze.y), cos(uGaze.x) * cos(uGaze.y)));
        float ang = acos(clamp(dot(dirn, look), -1.0, 1.0));
        float irisR = 0.56, pupilR = uMisc.x * 0.25;
        vec3 sclera = vec3(0.90, 0.88, 0.85);
        sclera = mix(sclera, vec3(0.80, 0.50, 0.48), 0.12 * smoothstep(0.5, 1.4, ang));
        vec3 irisCol = vec3(0.22, 0.30, 0.22);
        // radial fibres
        vec3 la = normalize(cross(look, vec3(0.0, 1.0, 0.001)));
        vec3 lb = cross(look, la);
        float az = atan(dot(dirn, lb), dot(dirn, la));
        float fib = vnoise(vec3(az * 6.0, ang * 22.0, 2.0)) * 0.6 + vnoise(vec3(az * 14.0, ang * 40.0, 7.0)) * 0.4;
        irisCol = mix(vec3(0.36, 0.26, 0.14), vec3(0.17, 0.30, 0.22), smoothstep(0.1, 0.5, ang) );
        irisCol *= 0.65 + 0.7 * fib;
        irisCol = mix(irisCol, irisCol * 0.35, smoothstep(irisR - 0.10, irisR, ang));   // limbal ring
        float irisMask = smoothstep(irisR, irisR - 0.035, ang);
        float pupil = smoothstep(pupilR + 0.025, pupilR - 0.01, ang);
        albedo = mix(sclera, irisCol, irisMask);
        albedo = mix(albedo, vec3(0.01), pupil);
        // shade the eyeball where lids/socket overlap it
        albedo *= mix(0.45, 1.0, smoothstep(-0.02, 0.07, abs(pos.y - ec.y)) * 0.5 + 0.5 * smoothstep(0.0, 0.30, dot(dirn, vec3(0,0,1))) );
        spec = 1.0; specPow = 160.0;
        ao *= mix(0.55, 1.0, smoothstep(-0.05, 0.10, dot(dirn, look) - 0.35));
      } else {
        // hair
        float strands = vnoise(pos * vec3(60.0, 90.0, 60.0)) * 0.5 + vnoise(pos * 22.0) * 0.5;
        albedo = mix(vec3(0.045, 0.035, 0.03), vec3(0.16, 0.12, 0.10), strands);
        spec = 0.35; specPow = 14.0;
        n = normalize(n + (vec3(vnoise(pos * 90.0), vnoise(pos * 90.0 + 5.0), vnoise(pos * 90.0 + 9.0)) - 0.5) * 0.18);
      }

      float ndlK = dot(n, keyL);
      float wrap = clamp((ndlK + 0.25 * sss) / (1.0 + 0.25 * sss), 0.0, 1.0);
      vec3 sssTint = mix(vec3(1.0), vec3(1.0, 0.55, 0.42), sss * (1.0 - clamp(ndlK, 0.0, 1.0)) * 0.8);
      vec3 keyCol = vec3(1.0, 0.90, 0.78) * 1.55;
      vec3 lin = keyCol * wrap * mix(0.18, 1.0, sh) * sssTint;
      lin += vec3(0.55, 0.68, 1.0) * 0.20 * clamp(dot(n, fillL) * 0.5 + 0.5, 0.0, 1.0);
      lin += vec3(0.52, 1.0, 0.22) * 1.9 * pow(clamp(dot(n, rimL), 0.0, 1.0), 1.6) * (0.35 + 0.65 * ao);
      lin += vec3(0.16, 0.17, 0.22) * (0.25 + 0.75 * clamp(n.y * 0.5 + 0.5, 0.0, 1.0)) * ao;
      lin *= mix(0.55, 1.0, ao);

      vec3 hv = normalize(keyL + v);
      float sp = pow(clamp(dot(n, hv), 0.0, 1.0), specPow) * spec * mix(0.3, 1.0, sh);
      float fres = pow(1.0 - clamp(dot(n, v), 0.0, 1.0), 4.0);
      vec3 c = albedo * lin + vec3(1.0, 0.96, 0.9) * sp * 0.9 + vec3(0.45, 0.62, 0.40) * fres * 0.18 * ao;

      if (id > 0.5 && id < 1.5) {
        // second, softer catch-light from the fill side
        vec3 hv2 = normalize(fillL + v);
        c += vec3(0.8, 0.9, 1.0) * pow(clamp(dot(n, hv2), 0.0, 1.0), 120.0) * 0.45;
      }

      // tone map + gamma
      c = c / (1.0 + c * 0.22);
      c = pow(c, vec3(0.4545));

      // fade the bust out toward the bottom edge
      float aspect = uRes.x / uRes.y;
      float fade = smoothstep(-0.97, -0.38, uv.y) * smoothstep(aspect, aspect - 0.22, abs(uv.x));
      col = vec4(c * fade, fade);
    }
  }

  gl_FragColor = col;
}
`;

// ---------------------------------------------------------------------------------------------
// Controller: pointer / touch tracking, blinking, micro-expressions, click reaction, perf governor
// ---------------------------------------------------------------------------------------------

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const rand = (lo, hi) => lo + Math.random() * (hi - lo);
const damp = (cur, target, rate, dt) => cur + (target - cur) * (1 - Math.exp(-rate * dt));
const bump = (t, a, b, c) => (t <= a || t >= c ? 0 : t < b ? (t - a) / (b - a) : 1 - (t - b) / (c - b)); // 0→1→0 envelope
const ease = (x) => x * x * (3 - 2 * x);

const EXPRESSIONS = [
  { smile: 0.75, brow: 0.0, squint: 0.15, roll: 0.02 },   // warm smile
  { smile: 0.25, brow: 0.9, squint: 0.0, roll: -0.035 },  // curious brow-raise
  { smile: 0.55, brow: 0.2, squint: 0.55, roll: 0.03 },   // knowing smirk
  { smile: 0.0, brow: 0.55, squint: 0.0, roll: 0.0 },     // attentive
];

export function createFace(canvas, { onFirstFrame, onLost } = {}) {
  const gl = canvas.getContext('webgl', {
    alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false,
    powerPreference: 'high-performance', preserveDrawingBuffer: false,
  });
  if (!gl) return null;

  const compile = (type, src) => {
    const sh = gl.createShader(type);
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    return gl.getShaderParameter(sh, gl.COMPILE_STATUS) ? sh : null;
  };
  const vs = compile(gl.VERTEX_SHADER, VERT);
  const fs = compile(gl.FRAGMENT_SHADER, FRAG);
  if (!vs || !fs) return null;
  const prog = gl.createProgram();
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
  gl.useProgram(prog);

  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const aPos = gl.getAttribLocation(prog, 'aPos');
  gl.enableVertexAttribArray(aPos);
  gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);
  gl.clearColor(0, 0, 0, 0);

  const U = {};
  ['uRes', 'uTime', 'uHead', 'uGaze', 'uFace', 'uMisc'].forEach((n) => { U[n] = gl.getUniformLocation(prog, n); });

  const coarse = window.matchMedia('(pointer: coarse)').matches;
  const maxPixels = coarse ? 340000 : 760000;   // budget for the internal render size
  let quality = 1;                               // governor lowers this if frames run long
  let w = 1, h = 1;

  const resize = () => {
    const r = canvas.getBoundingClientRect();
    if (!r.width || !r.height) return;
    // render at least 1.5x on normal-density desktop screens: the browser's downscale smooths the silhouette for free
    const dpr = Math.max(Math.min(window.devicePixelRatio || 1, 2), coarse ? 1 : 1.5) * quality;
    let sc = dpr;
    if (r.width * r.height * sc * sc > maxPixels) sc = Math.sqrt(maxPixels / (r.width * r.height));
    w = Math.max(2, Math.round(r.width * sc));
    h = Math.max(2, Math.round(r.height * sc));
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    gl.viewport(0, 0, w, h);
  };
  const ro = new ResizeObserver(resize);
  ro.observe(canvas);
  resize();

  // ---- animation state ------------------------------------------------------------------
  const S = {
    px: 0, py: 0,            // smoothed pointer target, -1..1 (y up)
    tx: 0, ty: 0,            // raw pointer target
    yaw: 0, pitch: 0, roll: 0,
    gx: 0, gy: 0,            // eye angles (head space)
    blink: 1, brow: 0, smile: 0, squint: 0, pupil: 1,
    lastInput: -99, nextBlink: 1.2, blinkT: -1, blinkDouble: false,
    nextExpr: 4, expr: null, exprT: -99, exprDur: 3,
    nextGlance: 0, glX: 0, glY: 0,
    clickT: -99,
    wake: 0,
  };

  const rect = { cx: 0, cy: 0 };
  const readRect = () => {
    const r = canvas.getBoundingClientRect();
    rect.cx = r.left + r.width * 0.5;
    rect.cy = r.top + r.height * 0.42;   // eye line sits a little above the box centre
  };

  const setTarget = (x, y, now) => {
    S.tx = clamp((x - rect.cx) / (window.innerWidth * 0.5), -1, 1);
    S.ty = clamp(-(y - rect.cy) / (window.innerHeight * 0.5), -1, 1);
    S.lastInput = now;
  };
  let clock = 0;
  const onMove = (e) => { if (!running) return; readRect(); setTarget(e.clientX, e.clientY, clock); };
  const onDown = (e) => { readRect(); setTarget(e.clientX, e.clientY, clock); };
  const onClick = () => { S.clickT = clock; };
  window.addEventListener('pointermove', onMove, { passive: true });
  window.addEventListener('pointerdown', onDown, { passive: true });
  canvas.addEventListener('pointerdown', onClick, { passive: true });

  const onContextLost = (e) => { e.preventDefault(); stop(); onLost && onLost(); };
  canvas.addEventListener('webglcontextlost', onContextLost);

  // ---- main loop ------------------------------------------------------------------------
  let raf = 0, running = false, last = 0, firstFrame = true, frame = 0, slow = 0, skip = false;

  const tick = (ms) => {
    raf = requestAnimationFrame(tick);
    const t = ms * 0.001;
    let dt = Math.min(t - last, 0.05);
    if (dt <= 0) return;

    // Touch devices: drop to 30fps while nobody is interacting.
    if (coarse && t - S.lastInput > 4) { skip = !skip; if (skip) return; }

    last = t; clock = t; frame++;
    if (frame % 3 === 0) readRect();

    // governor: if frames run long, shrink the internal resolution (never grow, to avoid flicker)
    if (frame > 20) {
      slow = dt > 0.024 ? slow + 1 : Math.max(0, slow - 1);
      if (slow > 25 && quality > 0.45) { quality *= 0.8; slow = 0; resize(); }
    }

    // --- gaze target: pointer when active, otherwise lazy wandering glances -----------
    const idle = t - S.lastInput > 3.2;
    if (idle && t > S.nextGlance) {
      S.nextGlance = t + rand(1.4, 3.6);
      const away = Math.random() < 0.55;
      S.glX = away ? rand(-0.55, 0.55) : 0;
      S.glY = away ? rand(-0.25, 0.3) : 0;
    }
    const tx = idle ? S.glX : S.tx;
    const ty = idle ? S.glY : S.ty;
    S.px = damp(S.px, tx, 9, dt);
    S.py = damp(S.py, ty, 9, dt);

    // --- expressions --------------------------------------------------------------------
    if (t > S.nextExpr && t - S.clickT > 2) {
      S.expr = EXPRESSIONS[(Math.random() * EXPRESSIONS.length) | 0];
      S.exprT = t; S.exprDur = rand(2.6, 4.2);
      S.nextExpr = t + S.exprDur + rand(4, 8);
    }
    const ex = S.expr ? bump(t - S.exprT, 0, 0.7, S.exprDur) : 0;
    const exE = ease(ex);

    // --- click / tap reaction: surprise → delighted smile --------------------------------
    const ct = t - S.clickT;
    const surprise = ease(bump(ct, 0, 0.1, 0.9));
    const delight = ease(bump(ct, 0.25, 0.7, 2.4));

    // --- blinking ------------------------------------------------------------------------
    if (S.blinkT < 0 && (t > S.nextBlink || (ct > 0.45 && ct < 0.5 && S.blinkT < -0.5))) {
      S.blinkT = t; S.blinkDouble = Math.random() < 0.18;
    }
    let blinkV = 0;
    if (S.blinkT >= 0) {
      const bt = t - S.blinkT;
      const one = (x) => (x < 0.07 ? ease(x / 0.07) : x < 0.2 ? 1 - ease((x - 0.07) / 0.13) : 0);
      blinkV = one(bt);
      if (S.blinkDouble && bt > 0.26) blinkV = Math.max(blinkV, one(bt - 0.26));
      if (bt > (S.blinkDouble ? 0.52 : 0.26)) { S.blinkT = -1; S.nextBlink = t + rand(2.4, 5.8); }
    }
    // wake-up: eyelids lift on first appearance
    S.wake = Math.min(1, S.wake + dt / 0.9);
    const wakeLid = 1 - ease(S.wake);
    // looking down lowers the lids a touch, like a real eye
    const lidDrop = clamp(-S.gy * 0.35, 0, 0.12);
    const blink = clamp(Math.max(blinkV, wakeLid) + lidDrop, 0, 1);

    // --- head ----------------------------------------------------------------------------
    const headYaw = S.px * 0.30 + (S.expr ? S.expr.roll * exE * 1.5 : 0) + Math.sin(t * 0.43) * 0.018;
    const headPitch = -S.py * 0.17 - surprise * 0.07 + Math.sin(t * 0.61 + 1.3) * 0.012;
    const headRoll = Math.sin(t * 0.37) * 0.014 + (S.expr ? S.expr.roll * exE : 0) - S.px * 0.03;
    S.yaw = damp(S.yaw, headYaw, 4.2, dt);
    S.pitch = damp(S.pitch, headPitch, 4.2, dt);
    S.roll = damp(S.roll, headRoll, 3, dt);

    // --- eyes lead the head: look at the cursor, minus whatever the head already turned ----
    const wantYaw = S.px * 0.62, wantPitch = S.py * 0.36;
    S.gx = damp(S.gx, clamp(wantYaw - S.yaw, -0.5, 0.5), 16, dt);
    S.gy = damp(S.gy, clamp(wantPitch + S.pitch, -0.34, 0.34), 16, dt);

    // --- face channels -------------------------------------------------------------------
    const e = S.expr || { smile: 0, brow: 0, squint: 0 };
    const smileT = 0.10 + e.smile * exE + delight * 0.85;
    const browT = e.brow * exE + surprise * 1.0 + delight * 0.2;
    const squintT = e.squint * exE * (1 - surprise);
    S.smile = damp(S.smile, smileT, 7, dt);
    S.brow = damp(S.brow, browT, 9, dt);
    S.squint = damp(S.squint, squintT, 7, dt);
    S.pupil = damp(S.pupil, 1 + surprise * 0.25 + Math.sin(t * 0.8) * 0.03, 10, dt);

    // --- draw ----------------------------------------------------------------------------
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform2f(U.uRes, w, h);
    gl.uniform1f(U.uTime, t);
    gl.uniform3f(U.uHead, S.yaw, S.pitch, S.roll);
    gl.uniform2f(U.uGaze, S.gx, S.gy);
    gl.uniform4f(U.uFace, blink, S.brow, S.smile, S.squint);
    gl.uniform2f(U.uMisc, S.pupil, 0.5 + 0.5 * Math.sin(t * 1.25));
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    if (firstFrame) { firstFrame = false; onFirstFrame && onFirstFrame(); }
  };

  function start() {
    if (running) return;
    running = true;
    last = performance.now() * 0.001;
    readRect();
    raf = requestAnimationFrame(tick);
  }
  function stop() {
    running = false;
    cancelAnimationFrame(raf);
  }
  function destroy() {
    stop();
    ro.disconnect();
    window.removeEventListener('pointermove', onMove);
    window.removeEventListener('pointerdown', onDown);
    canvas.removeEventListener('pointerdown', onClick);
    canvas.removeEventListener('webglcontextlost', onContextLost);
    gl.deleteProgram(prog);
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    gl.deleteBuffer(buf);
    const lose = gl.getExtension('WEBGL_lose_context');
    if (lose) lose.loseContext();
  }

  return { start, stop, destroy };
}
