import { useReducedMotion } from 'motion/react';
import { useEffect, useRef } from 'react';

const VERTEX = `attribute vec2 p; void main() { gl_Position = vec4(p, 0.0, 1.0); }`;

// The colour ramp is the reference's own lilac-to-peach gradient. Two layers of
// drifting noise bend it, so it flows like liquid without leaving the palette.
const FRAGMENT = `
precision highp float;
uniform vec2 size;
uniform float time;
uniform float surge;

float hash(vec2 v) { return fract(sin(dot(v, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 v) {
  vec2 i = floor(v), f = fract(v);
  f = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x),
             mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
float fbm(vec2 v) { return noise(v) * 0.75 + noise(v * 1.9 + 7.1) * 0.25; }

vec3 ramp(float y) {
  vec3 c = mix(vec3(0.757, 0.647, 0.863), vec3(0.808, 0.698, 0.835), smoothstep(0.0, 0.13, y));
  c = mix(c, vec3(0.875, 0.765, 0.824), smoothstep(0.11, 0.25, y));
  c = mix(c, vec3(0.945, 0.835, 0.816), smoothstep(0.22, 0.36, y));
  c = mix(c, vec3(0.976, 0.863, 0.796), smoothstep(0.33, 0.47, y));
  return mix(c, vec3(0.969, 0.875, 0.847), smoothstep(0.5, 1.0, y));
}

void main() {
  vec2 uv = gl_FragCoord.xy / size;
  uv.y = 1.0 - uv.y;
  vec2 q = vec2(uv.x * 0.75, uv.y * 1.7);
  float a = fbm(q * 1.2 + vec2(time * 0.10, -time * 0.075));
  float b = fbm(q * 1.3 + a * 1.3 + vec2(-time * 0.085, time * 0.06));
  float bend = (b - 0.5) * (0.17 + 0.36 * surge) + (uv.x - 0.5) * 0.03 * sin(time * 0.3);
  vec3 c = ramp(clamp(uv.y + bend, 0.0, 1.0));
  c += smoothstep(0.55, 0.95, a) * vec3(0.05, 0.035, 0.05) * (1.0 + surge);
  c += (hash(gl_FragCoord.xy + time) - 0.5) / 160.0;
  gl_FragColor = vec4(c, 1.0);
}`;

function createProgram(gl: WebGLRenderingContext) {
  const program = gl.createProgram();
  for (const [type, source] of [
    [gl.VERTEX_SHADER, VERTEX],
    [gl.FRAGMENT_SHADER, FRAGMENT],
  ] as const) {
    const shader = gl.createShader(type);
    if (!shader) return null;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  return gl.getProgramParameter(program, gl.LINK_STATUS) ? program : null;
}

/**
 * The flowing hero background. `surgeKey` sends a stronger wave through it each
 * time it changes. Without WebGL the CSS gradient underneath shows instead.
 */
export function HeroGradient({ surgeKey }: { surgeKey: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const surge = useRef(0);
  const reduced = useReducedMotion();

  useEffect(() => {
    surge.current = 1;
  }, [surgeKey]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const gl = canvas?.getContext('webgl', { antialias: false, alpha: true });
    const program = gl && createProgram(gl);
    if (!canvas || !gl || !program) return;

    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const position = gl.getAttribLocation(program, 'p');
    gl.enableVertexAttribArray(position);
    gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform2f(gl.getUniformLocation(program, 'size'), canvas.width, canvas.height);
    const timeAt = gl.getUniformLocation(program, 'time');
    const surgeAt = gl.getUniformLocation(program, 'surge');

    let flow = 4;
    let last = 0;
    let frame = 0;
    const draw = (now: number) => {
      const dt = last ? Math.min(0.1, (now - last) / 1000) : 0;
      last = now;
      surge.current *= Math.exp(-dt * 1.6);
      flow += dt * (1 + surge.current * 5);
      gl.uniform1f(timeAt, flow);
      gl.uniform1f(surgeAt, reduced ? 0 : surge.current);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      if (!reduced) frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, [reduced]);

  return (
    <div className="hero-gradient" aria-hidden>
      <canvas ref={canvasRef} width={196} height={426} />
    </div>
  );
}
