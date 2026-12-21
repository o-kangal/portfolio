// The compile effect's shaders: the page's own source (a texture) turns into dithered pixels and
// then into flowing paint as uProgress goes from 0 to 1. Colours come in as uniforms from the
// design tokens, so the palette has one source (src/styles/tokens.css).

export const vertexShader = `
attribute vec2 a;
void main() { gl_Position = vec4(a, 0.0, 1.0); }
`;

export const fragmentShader = `
precision highp float;
uniform vec2 uRes;
uniform vec2 uPointer;
uniform float uTime, uProgress, uLens, uScale, uScroll, uCodeHeight, uCell;
uniform vec3 uPaper;
uniform vec3 uRamp[6];
uniform sampler2D uCode;

float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p); vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
}
float fbm(vec2 p) {
  float v = 0.0, a = 0.5; mat2 m = mat2(1.6, 1.2, -1.2, 1.6);
  for (int i = 0; i < 4; i++) { v += a * noise(p); p = m * p; a *= 0.5; }
  return v;
}
vec3 ramp(float t) {
  t = clamp(t, 0.0, 1.0) * 5.0;
  vec3 c = mix(uRamp[0], uRamp[1], clamp(t, 0.0, 1.0));
  c = mix(c, uRamp[2], clamp(t - 1.0, 0.0, 1.0));
  c = mix(c, uRamp[3], clamp(t - 2.0, 0.0, 1.0));
  c = mix(c, uRamp[4], clamp(t - 3.0, 0.0, 1.0));
  return mix(c, uRamp[5], clamp(t - 4.0, 0.0, 1.0));
}
float bayer2(vec2 a) { a = floor(a); return fract(dot(a, vec2(0.5, a.y * 0.75))); }
float bayer4(vec2 a) { return bayer2(0.5 * a) * 0.25 + bayer2(a); }

// Progress here: the scroll position, lifted a little near the pointer (a small, soft lens).
float localProgress(vec2 p) {
  vec2 d = (p - uPointer) / uRes.y;
  return clamp(uProgress + exp(-dot(d, d) * 110.0) * uLens * 0.18, 0.0, 1.0);
}
// x: position on the ramp, y: paper highlight, z: brightness.
vec3 paintField(vec2 p) {
  vec2 uv = (p - 0.5 * uRes) / uRes.y * 1.55 + vec2(0.0, uProgress * 0.8);
  float t = uTime * 0.055;
  vec2 q = vec2(fbm(uv + vec2(0.0, t)), fbm(uv + vec2(5.2, 1.3) - t));
  float f = fbm(uv + 2.7 * q + vec2(1.7 - t * 1.3, 9.2 + t));
  return vec3(smoothstep(0.24, 0.76, f + 0.3 * (q.x - 0.5)), smoothstep(0.66, 0.92, q.y) * 0.5, smoothstep(0.2, 0.8, f));
}
// Painted colours are softened: a fifth less saturated, then 40% toward the paper, so the pixel
// and paint stages stay vivid without glaring beside a calm page.
vec3 soften(vec3 c) {
  vec3 grey = vec3(dot(c, vec3(0.299, 0.587, 0.114)));
  return mix(mix(grey, c, 0.8), uPaper, 0.4);
}
vec3 shade(vec3 v) { return soften(mix(ramp(v.x), uPaper, v.y) * (0.95 + 0.1 * v.z)); }

void main() {
  vec2 p = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y);
  float local = localProgress(p);

  // 1. Source: the page's own code, scrolling slowly.
  float row = mod(p.y + uScroll, uCodeHeight);
  vec3 code = texture2D(uCode, vec2(p.x / uRes.x, row / uCodeHeight)).rgb;
  float ink = clamp(length(code - uPaper) * 2.4, 0.0, 1.0);
  vec3 colour = code;

  // 2. Pixels: cells switch on as progress passes their threshold, dithered to few colours.
  vec2 cell = floor(p / uCell);
  vec2 centre = (cell + 0.5) * uCell;
  float cellProgress = localProgress(centre);
  float threshold = 0.2 + 0.15 * hash(cell) + 0.05 * (centre.y / uRes.y);
  float fluid = smoothstep(0.8, 0.95, local);
  if (cellProgress < threshold) {
    float tint = smoothstep(0.05, 0.24, local);
    if (tint > 0.0) colour = mix(colour, mix(uPaper, shade(paintField(p)), ink), tint);
  } else if (fluid < 1.0) {
    vec3 v = paintField(centre);
    float levels = floor(mix(3.0, 26.0, smoothstep(0.26, 0.8, cellProgress)));
    float d = bayer4(cell);
    v.x = floor(v.x * (levels - 1.0) + d) / (levels - 1.0);
    v.y = floor(v.y * 2.0 + d) / 2.0;
    v.z = floor(v.z * levels * 0.5 + d) / (levels * 0.5);
    vec3 q = shade(v);
    vec2 f = p - cell * uCell;
    float gap = uCell > 6.0 * uScale ? max(step(uCell - uScale, f.x), step(uCell - uScale, f.y)) : 0.0;
    q = mix(q, uPaper, gap * 0.6 * (1.0 - smoothstep(0.45, 0.72, cellProgress)));
    q = mix(q, uPaper, (1.0 - smoothstep(0.0, 0.02, cellProgress - threshold)) * 0.7);
    colour = q;
  }
  // 3. Paint: the full-resolution field takes over.
  if (fluid > 0.0) colour = mix(colour, shade(paintField(p)), fluid);

  colour += (hash(p + fract(uTime * 7.0) * 91.0) - 0.5) * 0.03;
  gl_FragColor = vec4(colour, 1.0);
}
`;
