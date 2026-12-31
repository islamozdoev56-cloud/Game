import React, { useEffect, useRef } from "react";

type SceneEffectsProps = {
  mood: "home" | "school" | "night" | "hospital";
  paused?: boolean;
  density?: "cinematic" | "room";
};

const sceneColors = {
  home: [1, 0.79, 0.48],
  school: [0.83, 0.88, 0.67],
  night: [0.54, 0.72, 0.94],
  hospital: [0.72, 0.89, 0.83],
} as const;

const vertexSource = `
attribute vec2 aPosition;
attribute float aPhase;
attribute float aSize;
attribute float aSpeed;
uniform float uTime;
varying float vAlpha;
void main() {
  float phase = aPhase + uTime * aSpeed;
  float x = fract(aPosition.x + sin(phase * 0.73) * 0.035);
  float y = fract(aPosition.y + uTime * aSpeed * 0.14);
  vec2 clip = vec2(x * 2.0 - 1.0, 1.0 - y * 2.0);
  gl_Position = vec4(clip, 0.0, 1.0);
  gl_PointSize = aSize * (0.72 + 0.28 * sin(phase));
  vAlpha = 0.11 + 0.18 * (0.5 + 0.5 * sin(phase * 1.31));
}
`;

const fragmentSource = `
precision mediump float;
uniform vec3 uColor;
varying float vAlpha;
void main() {
  vec2 p = abs(gl_PointCoord - 0.5);
  float squareCore = step(max(p.x, p.y), 0.22);
  float softEdge = 1.0 - smoothstep(0.20, 0.50, length(p));
  float alpha = max(squareCore * 0.55, softEdge * 0.42) * vAlpha;
  if (alpha < 0.012) discard;
  gl_FragColor = vec4(uColor, alpha);
}
`;

function compileShader(gl: WebGLRenderingContext, type: number, source: string) {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

export default function SceneEffects({ mood, paused = false, density = "cinematic" }: SceneEffectsProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || paused || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const gl = canvas.getContext("webgl", {
      alpha: true,
      antialias: false,
      depth: false,
      stencil: false,
      premultipliedAlpha: true,
      powerPreference: "low-power",
    });
    if (!gl) return;

    const vertex = compileShader(gl, gl.VERTEX_SHADER, vertexSource);
    const fragment = compileShader(gl, gl.FRAGMENT_SHADER, fragmentSource);
    if (!vertex || !fragment) {
      if (vertex) gl.deleteShader(vertex);
      if (fragment) gl.deleteShader(fragment);
      return;
    }

    const program = gl.createProgram();
    if (!program) {
      gl.deleteShader(vertex);
      gl.deleteShader(fragment);
      return;
    }
    gl.attachShader(program, vertex);
    gl.attachShader(program, fragment);
    gl.linkProgram(program);
    gl.deleteShader(vertex);
    gl.deleteShader(fragment);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      gl.deleteProgram(program);
      return;
    }

    const count = density === "room" ? 44 : 72;
    const attributes = new Float32Array(count * 5);
    for (let i = 0; i < count; i++) {
      const offset = i * 5;
      const seed = (i * 0.61803398875) % 1;
      attributes[offset] = (i * 0.754877666) % 1;
      attributes[offset + 1] = seed;
      attributes[offset + 2] = (i * 2.39996323) % (Math.PI * 2);
      attributes[offset + 3] = density === "room" ? 2.2 + (i % 3) * 1.1 : 2.5 + (i % 4) * 1.25;
      attributes[offset + 4] = 0.35 + (i % 5) * 0.09;
    }

    const buffer = gl.createBuffer();
    if (!buffer) {
      gl.deleteProgram(program);
      return;
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, attributes, gl.STATIC_DRAW);
    gl.useProgram(program);

    const position = gl.getAttribLocation(program, "aPosition");
    const phase = gl.getAttribLocation(program, "aPhase");
    const size = gl.getAttribLocation(program, "aSize");
    const speed = gl.getAttribLocation(program, "aSpeed");
    const timeUniform = gl.getUniformLocation(program, "uTime");
    const colorUniform = gl.getUniformLocation(program, "uColor");
    const stride = 5 * Float32Array.BYTES_PER_ELEMENT;
    gl.enableVertexAttribArray(position);
    gl.vertexAttribPointer(position, 2, gl.FLOAT, false, stride, 0);
    gl.enableVertexAttribArray(phase);
    gl.vertexAttribPointer(phase, 1, gl.FLOAT, false, stride, 2 * Float32Array.BYTES_PER_ELEMENT);
    gl.enableVertexAttribArray(size);
    gl.vertexAttribPointer(size, 1, gl.FLOAT, false, stride, 3 * Float32Array.BYTES_PER_ELEMENT);
    gl.enableVertexAttribArray(speed);
    gl.vertexAttribPointer(speed, 1, gl.FLOAT, false, stride, 4 * Float32Array.BYTES_PER_ELEMENT);
    const [red, green, blue] = sceneColors[mood];
    gl.uniform3f(colorUniform, red, green, blue);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE);

    let frame = 0;
    let startTime = 0;
    const resize = () => {
      const bounds = canvas.getBoundingClientRect();
      const pixelRatio = Math.min(window.devicePixelRatio || 1, 1.25);
      const width = Math.max(1, Math.round(bounds.width * pixelRatio));
      const height = Math.max(1, Math.round(bounds.height * pixelRatio));
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
        gl.viewport(0, 0, width, height);
      }
    };
    const draw = (now: number) => {
      if (!startTime) startTime = now;
      resize();
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform1f(timeUniform, (now - startTime) / 1000);
      gl.drawArrays(gl.POINTS, 0, count);
      frame = window.requestAnimationFrame(draw);
    };

    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(canvas);
    resize();
    frame = window.requestAnimationFrame(draw);
    return () => {
      window.cancelAnimationFrame(frame);
      resizeObserver.disconnect();
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
    };
  }, [density, mood, paused]);

  return <canvas className="pol-gpu-particles" aria-hidden="true" data-testid="gpu-atmosphere" />;
}
