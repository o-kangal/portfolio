// Draws the compile effect on a canvas with WebGL. It owns no DOM besides its canvas: the page
// tells it the target progress, the pointer and whether to run (src/effects/compile/index.ts).
import { approach, cellSize, defaultTuned, Quality, rgb, Ripples, type Tuned } from './progress';
import { fragmentShader, vertexShader } from './shader';

export interface Palette {
  paper: string;
  ink: string;
  accent: string;
  /** The code → pixels → vivid ramp, six colours. */
  ramp: string[];
}

const uniforms = [
  'uRes',
  'uPointer',
  'uTime',
  'uProgress',
  'uLens',
  'uScale',
  'uScroll',
  'uCodeHeight',
  'uCell',
  'uWaves',
  'uRipple',
  'uPaper',
  'uRamp',
  'uCode',
] as const;

export class CompileEngine {
  /** Where the effect is heading, and the page's way to recompute it every frame. */
  target = 0;
  aim: (() => number) | undefined;
  /** What the visitor changed in the code block on the page. */
  tuned: Tuned = defaultTuned();
  private progress = 0;
  private pointer = { x: -1e4, y: -1e4, lens: 0, lensTarget: 0 };
  private time = 0;
  private readonly ripples = new Ripples();
  private last = 0;
  private frameId = 0;
  private codeHeight = 1;
  private readonly quality: Quality;
  private readonly gl: WebGLRenderingContext;
  private readonly program: WebGLProgram;
  private readonly at = {} as Record<(typeof uniforms)[number], WebGLUniformLocation | null>;
  private readonly texture: WebGLTexture;
  private readonly codeCanvas = document.createElement('canvas');

  constructor(
    private readonly canvas: HTMLCanvasElement,
    gl: WebGLRenderingContext,
    private readonly palette: Palette,
    private readonly source: string[],
  ) {
    this.gl = gl;
    this.quality = new Quality(Math.min(window.devicePixelRatio || 1, 1.25));
    this.program = this.link();
    for (const name of uniforms) this.at[name] = gl.getUniformLocation(this.program, name);
    this.texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, this.texture);
    for (const [key, value] of [
      [gl.TEXTURE_MIN_FILTER, gl.LINEAR],
      [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
      [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
      [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
    ] as const) {
      gl.texParameteri(gl.TEXTURE_2D, key, value);
    }
    gl.uniform1i(this.at.uCode, 0);
    gl.uniform3fv(this.at.uPaper, rgb(palette.paper));
    gl.uniform3fv(this.at.uRamp, palette.ramp.flatMap(rgb));
    this.resize();
  }

  /** Compiles the shaders and binds the full-screen triangle. */
  private link(): WebGLProgram {
    const gl = this.gl;
    const compile = (type: number, text: string): WebGLShader => {
      const shader = gl.createShader(type);
      if (!shader) throw new Error('no WebGL shader');
      gl.shaderSource(shader, text);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
        throw new Error(gl.getShaderInfoLog(shader) ?? 'shader did not compile');
      }
      return shader;
    };
    const program = gl.createProgram();
    gl.attachShader(program, compile(gl.VERTEX_SHADER, vertexShader));
    gl.attachShader(program, compile(gl.FRAGMENT_SHADER, fragmentShader));
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      throw new Error(gl.getProgramInfoLog(program) ?? 'program did not link');
    }
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const position = gl.getAttribLocation(program, 'a');
    gl.enableVertexAttribArray(position);
    gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
    return program;
  }

  /** Sizes the canvas to the window at the current quality and redraws the source texture. */
  resize(): void {
    const scale = this.quality.scale;
    this.canvas.width = Math.max(1, Math.floor(window.innerWidth * scale));
    this.canvas.height = Math.max(1, Math.floor(window.innerHeight * scale));
    this.gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    this.drawSource();
  }

  /** The page's own source, a few columns wide, in faint ink: the "source" stage. */
  private drawSource(): void {
    const gl = this.gl;
    const scale = this.quality.scale;
    const lineHeight = Math.round(19 * scale);
    const fontSize = 13 * scale;
    const maxHeight = Math.min(gl.getParameter(gl.MAX_TEXTURE_SIZE) as number, 4096);
    const rows = Math.max(10, Math.floor(maxHeight / lineHeight));
    const width = this.canvas.width;
    this.codeCanvas.width = width;
    this.codeCanvas.height = rows * lineHeight;
    this.codeHeight = rows * lineHeight;
    const ctx = this.codeCanvas.getContext('2d');
    if (!ctx) return;
    ctx.fillStyle = this.palette.paper;
    ctx.fillRect(0, 0, width, this.codeHeight);
    ctx.font = `400 ${String(fontSize)}px "JetBrains Mono Variable", ui-monospace, monospace`;
    const charWidth = ctx.measureText('M').width;
    const columnChars = 96;
    const columnWidth = columnChars * charWidth + 40 * scale;
    const columns = Math.max(1, Math.ceil(width / columnWidth));
    for (let c = 0; c < columns; c++) {
      for (let r = 0; r < rows; r++) {
        const line = this.source[(c * rows + r) % this.source.length] ?? '';
        // Tags in the accent, the rest in ink, both faint so the stage reads as texture.
        ctx.fillStyle = /^\s*<\/?[a-z]/i.test(line) ? this.palette.accent : this.palette.ink;
        ctx.globalAlpha = 0.28;
        ctx.fillText(
          line.slice(0, columnChars),
          24 * scale + c * columnWidth,
          r * lineHeight + lineHeight * 0.72,
        );
      }
    }
    ctx.globalAlpha = 1;
    gl.bindTexture(gl.TEXTURE_2D, this.texture);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, this.codeCanvas);
  }

  /** Follows a fine pointer with a lens that runs a little ahead of the scroll, and a faint trail. */
  pointAt(x: number, y: number, active: boolean): void {
    this.pointer.x = x;
    this.pointer.y = y;
    this.pointer.lensTarget = active ? 1 : 0;
    if (active && this.running) this.ripples.trail(x, y, this.time);
  }

  /** Sends a ring out from a click or tap at (x, y), in CSS pixels. */
  rippleAt(x: number, y: number): void {
    this.ripples.add(x, y, this.time);
  }

  /** Draws one frame without advancing time: for a paused effect. */
  drawStill(): void {
    if (this.aim) this.target = this.aim();
    this.progress = this.target;
    this.render();
  }

  start(): void {
    if (this.frameId) return;
    this.last = performance.now();
    const frame = (now: number): void => {
      const dt = Math.min(0.05, Math.max(0.001, (now - this.last) / 1000));
      this.last = now;
      this.time += dt * this.tuned.speed;
      if (this.aim) this.target = this.aim();
      this.progress = approach(this.progress, this.target, dt);
      this.pointer.lens = approach(this.pointer.lens, this.pointer.lensTarget, dt, 4);
      if (this.quality.frame(dt)) this.resize();
      this.render();
      this.frameId = requestAnimationFrame(frame);
    };
    this.frameId = requestAnimationFrame(frame);
  }

  stop(): void {
    cancelAnimationFrame(this.frameId);
    this.frameId = 0;
  }

  get running(): boolean {
    return this.frameId !== 0;
  }

  private render(): void {
    const gl = this.gl;
    const scale = this.quality.scale;
    const cell = cellSize(this.progress, this.tuned.pixelSize);
    gl.uniform2f(this.at.uRes, this.canvas.width, this.canvas.height);
    gl.uniform2f(this.at.uPointer, this.pointer.x * scale, this.pointer.y * scale);
    gl.uniform1f(this.at.uTime, this.time);
    gl.uniform1f(this.at.uProgress, this.progress);
    gl.uniform1f(this.at.uLens, this.pointer.lens);
    gl.uniform1f(this.at.uScale, scale);
    gl.uniform1f(this.at.uScroll, (this.time * 14 + window.scrollY * 0.35) * scale);
    gl.uniform1f(this.at.uCodeHeight, this.codeHeight);
    gl.uniform1f(this.at.uCell, cell * scale);
    gl.uniform1f(this.at.uWaves, this.tuned.waves);
    gl.uniform4fv(this.at.uRipple, this.ripples.slots(this.time, scale));
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
}
