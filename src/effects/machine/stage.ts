// The graphics card's side: it holds the still sheets, the paint and the shapes that move, and
// looks at them through as many cameras as are asked for.
import type { Shapes } from './crew';
import { stride } from './geometry';
import { span, type Plate } from './plate';
import type { Area } from './still';

const sheetVertex = `#version 300 es
in vec2 aAt;
uniform vec4 uArea;
uniform vec3 uCamera;
uniform vec2 uView;
uniform vec2 uWorld;
out vec2 vUv;
out vec2 vWorld;
void main() {
  vec2 p = uArea.xy + aAt * uArea.zw;
  vUv = aAt;
  vWorld = p / uWorld;
  vec2 s = (p * uCamera.z + uCamera.xy) / uView * 2.0 - 1.0;
  gl_Position = vec4(s.x, -s.y, 0.0, 1.0);
}`;
/** Ink with the paint it has been given: thin paint only takes light away, as on real paper. */
const sheetFragment = `#version 300 es
precision highp float;
in vec2 vUv;
in vec2 vWorld;
uniform sampler2D uInk;
uniform sampler2D uPaint;
uniform sampler2D uMask;
uniform float uAlpha;
uniform vec3 uWet;
uniform vec3 uRound;
out vec4 colour;
void main() {
  if (uRound.z > 0.0 && distance(gl_FragCoord.xy, uRound.xy) > uRound.z) discard;
  vec4 ink = texture(uInk, vUv);
  vec4 paint = texture(uPaint, vWorld);
  float wet = max(uWet.y, uWet.x + (1.0 - uWet.x) * texture(uMask, vWorld).a) * uWet.z;
  colour = vec4(ink.rgb * (1.0 - wet * (paint.a - paint.rgb)), ink.a) * uAlpha;
}`;
const lifeVertex = `#version 300 es
in vec2 aAt;
in vec2 aUv;
in vec4 aColour;
in vec2 aEdge;
uniform vec3 uCamera;
uniform vec2 uView;
out vec2 vUv;
out vec4 vColour;
out vec2 vEdge;
void main() {
  vUv = aUv;
  vColour = aColour;
  vEdge = aEdge;
  vec2 s = (aAt * uCamera.z + uCamera.xy) / uView * 2.0 - 1.0;
  gl_Position = vec4(s.x, -s.y, 0.0, 1.0);
}`;
const lifeFragment = `#version 300 es
precision highp float;
in vec2 vUv;
in vec4 vColour;
in vec2 vEdge;
uniform sampler2D uImage;
uniform float uAlpha;
uniform vec3 uRound;
out vec4 colour;
void main() {
  if (uRound.z > 0.0 && distance(gl_FragCoord.xy, uRound.xy) > uRound.z) discard;
  float soft = max(fwidth(vEdge.x), 1e-4);
  if (vEdge.y < 0.0) {
    colour = texture(uImage, vUv) * vColour.a * uAlpha;
    return;
  }
  float cover = vEdge.y > 0.0 ? clamp((vEdge.y - abs(vEdge.x)) / soft + 0.5, 0.0, 1.0) : 1.0;
  float a = vColour.a * cover * uAlpha;
  colour = vec4(vColour.rgb * a, a);
}`;

const plateVertex = `#version 300 es
in vec2 aAt;
in vec2 aWay;
in float aHalf;
in vec2 aSide;
in vec4 aColour;
uniform vec3 uCamera;
uniform vec2 uView;
uniform vec2 uWorld;
uniform vec3 uPen;
out vec2 vWorld;
out vec4 vColour;
out vec2 vEdge;
void main() {
  // Half the line, in the pixels of the screen; what is thinner than one gets paler instead.
  float px = uCamera.z * uPen.y;
  // Small things have a moment of their own, and grow into it from the breadth of a hair.
  float when = (aSide.y - 1.0) / 126.0 * 0.62;
  float here = aSide.y < 0.5 ? 1.0 : smoothstep(0.0, 1.0, (uPen.z - when) / 0.38);
  float half_ = aHalf * uPen.x * px * mix(0.35, 1.0, here);
  float drawn = max(half_, 0.5);
  float reach = aHalf > 0.0 ? drawn + 0.75 : 0.0;
  vec2 p = aAt + aWay * reach / px;
  vWorld = p / uWorld;
  vColour = aColour;
  vColour.a *= here * (aHalf > 0.0 ? half_ / drawn : 1.0);
  vEdge = aHalf > 0.0 ? vec2(aSide.x * reach, drawn) : vec2(0.0, 9.0);
  vec2 s = (p * uCamera.z + uCamera.xy) / uView * 2.0 - 1.0;
  gl_Position = vec4(s.x, -s.y, 0.0, 1.0);
  // What can't be seen isn't worth a pixel.
  if (vColour.a < 0.004) gl_Position = vec4(2.0, 2.0, 0.0, 1.0);
}`;
const plateFragment = `#version 300 es
precision highp float;
in vec2 vWorld;
in vec4 vColour;
in vec2 vEdge;
uniform float uClose;
uniform sampler2D uPaint;
uniform sampler2D uMask;
uniform vec3 uWet;
uniform vec3 uRound;
out vec4 colour;
// Between its points paint runs smoothly, not in steps (a cubic, from four looks at it).
vec4 softly(vec2 uv) {
  vec2 size = vec2(textureSize(uPaint, 0));
  vec2 p = uv * size - 0.5;
  vec2 f = fract(p);
  p -= f;
  vec2 g = 1.0 - f;
  vec2 w0 = g * g * g / 6.0;
  vec2 w1 = 2.0 / 3.0 - 0.5 * f * f * (2.0 - f);
  vec2 w2 = 2.0 / 3.0 - 0.5 * g * g * (2.0 - g);
  vec2 w3 = f * f * f / 6.0;
  vec2 a = w0 + w1;
  vec2 b = w2 + w3;
  vec2 u = (p - 0.5 + w1 / a) / size;
  vec2 v = (p + 1.5 + w3 / b) / size;
  return (texture(uPaint, u) * a.x + texture(uPaint, vec2(v.x, u.y)) * b.x) * a.y +
    (texture(uPaint, vec2(u.x, v.y)) * a.x + texture(uPaint, v) * b.x) * b.y;
}
void main() {
  if (uRound.z > 0.0 && distance(gl_FragCoord.xy, uRound.xy) > uRound.z) discard;
  float a = vColour.a * clamp(vEdge.y - abs(vEdge.x) + 0.5, 0.0, 1.0);
  vec4 paint = uClose > 0.5 ? softly(vWorld) : texture(uPaint, vWorld);
  float wet = max(uWet.y, uWet.x + (1.0 - uWet.x) * texture(uMask, vWorld).a) * uWet.z;
  colour = vec4(vColour.rgb * (1.0 - wet * (paint.a - paint.rgb)) * a, a);
}`;

/** Where a camera stands, in the pixels of the page. */
export interface Camera {
  x: number;
  y: number;
  k: number;
}
export interface Sheet {
  texture: WebGLTexture;
  area: Area;
}
export interface Engraved {
  array: WebGLVertexArrayObject;
  chunks: Plate['chunks'];
}
export interface Look {
  camera: Camera;
  /** Only inside this circle, in the pixels of the page. */
  round?: { x: number; y: number; r: number };
  /** How wet everything is at least, and how much of all paint there is yet. */
  wettest?: number;
  painted?: number;
  /** Paint without steps, for whoever stays close to it; it costs a little more. */
  soft?: boolean;
}

export interface Stage {
  resize: (w: number, h: number, ratio: number) => void;
  /** Takes a finished sheet over to the card. */
  sheet: (picture: HTMLCanvasElement, area: Area) => Sheet;
  /** Takes the lines of the still drawing over to the card. */
  plate: (plate: Plate) => Engraved;
  /** `nib` is how thick the pen is, `fine` how much of the smallest marks shows. */
  drawPlate: (plate: Engraved, look: Look, nib: number, fine: number) => void;
  /** What a camera sees of the lines, without paint, kept for as long as nobody moves. */
  keepView: (plate: Engraved, camera: Camera, nib: number, fine: number) => Sheet;
  /** Keeps a small picture that the moving shapes show. */
  keep: (id: number, picture: ImageBitmap | HTMLCanvasElement) => void;
  drop: (sheet: Sheet | undefined) => void;
  setPaint: (picture: ImageBitmap) => void;
  setMask: (picture: HTMLCanvasElement) => void;
  clear: () => void;
  drawSheet: (sheet: Sheet, alpha: number, look: Look) => void;
  drawLife: (shapes: Shapes, look: Look, alpha?: number) => void;
}

/** How much of the paint shows where nobody looks. */
const pale = 0.3;
const paper = [246 / 255, 241 / 255, 230 / 255] as const;

export function openStage(
  canvas: HTMLCanvasElement,
  world: { width: number; height: number },
): Stage | undefined {
  const gl = canvas.getContext('webgl2', {
    alpha: false,
    antialias: true,
    depth: false,
    powerPreference: 'high-performance',
  });
  if (!gl) return undefined;

  const program = (vertex: string, fragment: string): WebGLProgram => {
    const made = gl.createProgram();
    for (const [type, text] of [
      [gl.VERTEX_SHADER, vertex],
      [gl.FRAGMENT_SHADER, fragment],
    ] as const) {
      const shader = gl.createShader(type);
      if (!shader) throw new Error('no shader');
      gl.shaderSource(shader, text);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS))
        throw new Error(gl.getShaderInfoLog(shader) ?? 'shader');
      gl.attachShader(made, shader);
    }
    gl.linkProgram(made);
    if (!gl.getProgramParameter(made, gl.LINK_STATUS))
      throw new Error(gl.getProgramInfoLog(made) ?? 'program');
    return made;
  };
  const sheets = program(sheetVertex, sheetFragment);
  const life = program(lifeVertex, lifeFragment);
  const plates = program(plateVertex, plateFragment);
  const place = (of: WebGLProgram, name: string): WebGLUniformLocation | null =>
    gl.getUniformLocation(of, name);
  const s = {
    area: place(sheets, 'uArea'),
    camera: place(sheets, 'uCamera'),
    view: place(sheets, 'uView'),
    world: place(sheets, 'uWorld'),
    alpha: place(sheets, 'uAlpha'),
    wet: place(sheets, 'uWet'),
    round: place(sheets, 'uRound'),
  };
  const l = {
    camera: place(life, 'uCamera'),
    view: place(life, 'uView'),
    alpha: place(life, 'uAlpha'),
    round: place(life, 'uRound'),
  };
  const e = {
    camera: place(plates, 'uCamera'),
    view: place(plates, 'uView'),
    world: place(plates, 'uWorld'),
    pen: place(plates, 'uPen'),
    close: place(plates, 'uClose'),
    wet: place(plates, 'uWet'),
    round: place(plates, 'uRound'),
  };
  gl.useProgram(plates);
  gl.uniform1i(place(plates, 'uPaint'), 1);
  gl.uniform1i(place(plates, 'uMask'), 2);
  gl.uniform2f(e.world, world.width, world.height);
  gl.useProgram(sheets);
  for (const [i, name] of ['uInk', 'uPaint', 'uMask'].entries())
    gl.uniform1i(place(sheets, name), i);
  gl.uniform2f(s.world, world.width, world.height);
  gl.useProgram(life);
  gl.uniform1i(place(life, 'uImage'), 0);

  const square = gl.createVertexArray();
  gl.bindVertexArray(square);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
  const at = gl.getAttribLocation(sheets, 'aAt');
  gl.enableVertexAttribArray(at);
  gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);

  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);

  const texture = (picture: TexImageSource, small = true): WebGLTexture => {
    const made = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, made);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, picture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    if (small) gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(
      gl.TEXTURE_2D,
      gl.TEXTURE_MIN_FILTER,
      small ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR,
    );
    return made;
  };
  let paint = texture(document.createElement('canvas'), false);
  const mask = texture(document.createElement('canvas'), false);
  const pictures = new Map<number, WebGLTexture>();

  /** The card keeps what it was given until something new comes in its place. */
  const known = new WeakMap<Shapes, WebGLVertexArrayObject>();
  const free: { array: WebGLVertexArrayObject; buffer: WebGLBuffer; size: number }[] = [];
  const places = 12;
  let turn = 0;
  const take = (shapes: Shapes): WebGLVertexArrayObject => {
    const there = known.get(shapes);
    if (there) return there;
    // Buffers go round, so that none is written while the card still reads it.
    const spot = turn++ % places;
    let held = free[spot];
    if (!held) {
      const [array, buffer] = [gl.createVertexArray(), gl.createBuffer()];
      gl.bindVertexArray(array);
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      let from = 0;
      for (const [name, n] of [
        ['aAt', 2],
        ['aUv', 2],
        ['aColour', 4],
        ['aEdge', 2],
      ] as const) {
        const where = gl.getAttribLocation(life, name);
        gl.enableVertexAttribArray(where);
        gl.vertexAttribPointer(where, n, gl.FLOAT, false, stride * 4, from * 4);
        from += n;
      }
      held = { array, buffer, size: 0 };
      free[spot] = held;
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, held.buffer);
    const { data } = shapes;
    if (data.length > held.size) {
      held.size = Math.ceil(data.length * 1.3);
      gl.bufferData(gl.ARRAY_BUFFER, held.size * 4, gl.DYNAMIC_DRAW);
    }
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, data);
    known.set(shapes, held.array);
    return held.array;
  };

  const view = { w: 1, h: 1, ratio: 1 };
  const aim = (of: typeof l | typeof s | typeof e, look: Look): void => {
    const { camera, round } = look;
    gl.uniform3f(of.camera, camera.x, camera.y, camera.k);
    gl.uniform2f(of.view, view.w, view.h);
    // Under the lens nothing outside of it is even looked at.
    if (round) {
      gl.enable(gl.SCISSOR_TEST);
      const [x, y, r] = [round.x, view.h - round.y, round.r].map((v) => v * view.ratio);
      gl.scissor(
        Math.floor((x ?? 0) - (r ?? 0)),
        Math.floor((y ?? 0) - (r ?? 0)),
        Math.ceil((r ?? 0) * 2) + 1,
        Math.ceil((r ?? 0) * 2) + 1,
      );
    } else gl.disable(gl.SCISSOR_TEST);
    if (round)
      gl.uniform3f(
        of.round,
        round.x * view.ratio,
        (view.h - round.y) * view.ratio,
        round.r * view.ratio,
      );
    else gl.uniform3f(of.round, 0, 0, 0);
  };

  return {
    resize(w, h, ratio) {
      Object.assign(view, { w, h, ratio });
      canvas.width = Math.round(w * ratio);
      canvas.height = Math.round(h * ratio);
      gl.viewport(0, 0, canvas.width, canvas.height);
    },
    sheet(picture, area) {
      return { texture: texture(picture), area };
    },
    plate({ corners, order, chunks }) {
      const array = gl.createVertexArray();
      gl.bindVertexArray(array);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, corners, gl.STATIC_DRAW);
      for (const [name, n, type, whole, from] of [
        ['aAt', 2, gl.FLOAT, false, 0],
        ['aWay', 2, gl.FLOAT, false, 8],
        ['aHalf', 1, gl.FLOAT, false, 16],
        ['aSide', 2, gl.BYTE, false, 20],
        ['aColour', 4, gl.UNSIGNED_BYTE, true, 24],
      ] as const) {
        const where = gl.getAttribLocation(plates, name);
        gl.enableVertexAttribArray(where);
        gl.vertexAttribPointer(where, n, type, whole, span, from);
      }
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, order, gl.STATIC_DRAW);
      gl.bindVertexArray(null);
      return { array, chunks };
    },
    keepView(plate, camera, nib, fine) {
      const [w, h] = [canvas.width, canvas.height];
      const made = gl.createTexture();
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, made);
      gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, w, h);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      const [soft, flat, store] = [
        gl.createFramebuffer(),
        gl.createFramebuffer(),
        gl.createRenderbuffer(),
      ];
      gl.bindRenderbuffer(gl.RENDERBUFFER, store);
      const samples = Math.min(4, Number(gl.getParameter(gl.MAX_SAMPLES)));
      gl.renderbufferStorageMultisample(gl.RENDERBUFFER, samples, gl.RGBA8, w, h);
      gl.bindFramebuffer(gl.FRAMEBUFFER, soft);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, store);
      gl.disable(gl.SCISSOR_TEST);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      this.drawPlate(plate, { camera, painted: 0 }, nib, fine);
      gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, flat);
      gl.framebufferTexture2D(gl.DRAW_FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, made, 0);
      gl.blitFramebuffer(0, 0, w, h, 0, 0, w, h, gl.COLOR_BUFFER_BIT, gl.NEAREST);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.deleteFramebuffer(soft);
      gl.deleteFramebuffer(flat);
      gl.deleteRenderbuffer(store);
      // The card counts its rows from below.
      const [x, y] = [-camera.x / camera.k, (view.h - camera.y) / camera.k];
      return { texture: made, area: { x, y, w: view.w / camera.k, h: -view.h / camera.k } };
    },
    drawPlate({ array, chunks }, look, nib, fine) {
      gl.useProgram(plates);
      gl.bindVertexArray(array);
      aim(e, look);
      gl.uniform3f(e.pen, nib, view.ratio, fine);
      gl.uniform1f(e.close, look.soft ? 1 : 0);
      gl.uniform3f(e.wet, pale, look.wettest ?? 0, look.painted ?? 1);
      for (const [i, held] of [paint, mask].entries()) {
        gl.activeTexture(gl.TEXTURE1 + i);
        gl.bindTexture(gl.TEXTURE_2D, held);
      }
      // Neighbours that are in the picture go together.
      const { camera, round } = look;
      const [cx, cy, w, h] = round
        ? [round.x - round.r, round.y - round.r, round.r * 2, round.r * 2]
        : [0, 0, view.w, view.h];
      const [x1, y1] = [(cx - camera.x) / camera.k - 9, (cy - camera.y) / camera.k - 9];
      const [x2, y2] = [x1 + w / camera.k + 18, y1 + h / camera.k + 18];
      let [start, length] = [0, 0];
      const draw = (): void => {
        if (length > 0) gl.drawElements(gl.TRIANGLES, length, gl.UNSIGNED_INT, start * 4);
        length = 0;
      };
      for (const { from, count, box } of chunks) {
        if (box[0] > x2 || box[2] < x1 || box[1] > y2 || box[3] < y1) {
          draw();
          continue;
        }
        if (length === 0) start = from;
        length += count;
      }
      draw();
    },
    keep(id, picture) {
      pictures.set(id, texture(picture));
      if ('close' in picture) picture.close();
    },
    drop(sheet) {
      if (sheet) gl.deleteTexture(sheet.texture);
    },
    setPaint(picture) {
      gl.deleteTexture(paint);
      paint = texture(picture);
    },
    setMask(picture) {
      gl.activeTexture(gl.TEXTURE2);
      gl.bindTexture(gl.TEXTURE_2D, mask);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, picture);
    },
    clear() {
      gl.disable(gl.SCISSOR_TEST);
      gl.clearColor(...paper, 1);
      gl.clear(gl.COLOR_BUFFER_BIT);
    },
    drawSheet({ texture: ink, area }, alpha, look) {
      if (alpha <= 0.003) return;
      gl.useProgram(sheets);
      gl.bindVertexArray(square);
      aim(s, look);
      gl.uniform4f(s.area, area.x, area.y, area.w, area.h);
      gl.uniform1f(s.alpha, alpha);
      gl.uniform3f(s.wet, pale, look.wettest ?? 0, look.painted ?? 1);
      for (const [i, held] of [ink, paint, mask].entries()) {
        gl.activeTexture(gl.TEXTURE0 + i);
        gl.bindTexture(gl.TEXTURE_2D, held);
      }
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    },
    drawLife(shapes, look, alpha = 1) {
      if (shapes.count === 0) return;
      const array = take(shapes);
      gl.useProgram(life);
      gl.bindVertexArray(array);
      aim(l, look);
      gl.uniform1f(l.alpha, alpha);
      gl.activeTexture(gl.TEXTURE0);
      for (const { image, from, count } of shapes.batches) {
        if (image !== undefined) {
          const held = pictures.get(image) ?? null;
          gl.bindTexture(gl.TEXTURE_2D, held);
        }
        gl.drawArrays(gl.TRIANGLES, from, count);
      }
    },
  };
}
