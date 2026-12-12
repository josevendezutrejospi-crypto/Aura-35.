// Motor WebGL: un solo bucle de render. Mismos shaders y presets que el prototipo (sin cambios de look).
import * as perf from './perf.js';

// Si en pruebas la captura/Live sale en negro en algún dispositivo, dejar en true. Probar con false para ganar rendimiento.
const PRESERVE_BUFFER = true;
const PHOTO_MAX_SIDE = 3840;
const STATIC_INTERVAL = 1000 / 24; // grano a 24 fps sobre fotos subidas

const VS = `
  attribute vec2 a_position;
  attribute vec2 a_texCoord;
  varying vec2 v_texCoord;
  void main() {
    gl_Position = vec4(a_position, 0.0, 1.0);
    v_texCoord = a_texCoord;
  }
`;

const FS = `
  precision mediump float;
  uniform sampler2D u_image;
  uniform float u_time;
  uniform int u_preset;
  varying vec2 v_texCoord;

  float rand(vec2 co) {
    return fract(sin(dot(co.xy, vec2(12.9898, 78.233))) * 43758.5453);
  }

  void main() {
    vec4 color = texture2D(u_image, v_texCoord);
    vec3 rgb = color.rgb;

    float luma = dot(rgb, vec3(0.299, 0.587, 0.114));
    if (luma > 0.78) {
      rgb.r += (luma - 0.78) * 0.35;
    }

    if (u_preset == 0) {
      rgb = pow(rgb, vec3(0.95));
      rgb.r *= 1.06;
      rgb.g *= 1.02;
      rgb.b *= 0.94;
    } else if (u_preset == 1) {
      rgb.b += (1.0 - luma) * 0.08;
      rgb.r += luma * 0.07;
      rgb = (rgb - 0.5) * 1.12 + 0.5;
    } else if (u_preset == 2) {
      rgb.r *= 1.10;
      rgb.g *= 1.03;
      rgb.b *= 0.85;
      rgb = (rgb - 0.5) * 1.18 + 0.5;
    } else if (u_preset == 3) {
      float gray = dot(rgb, vec3(0.299, 0.587, 0.114));
      gray = (gray - 0.5) * 1.35 + 0.5;
      rgb = vec3(gray);
    }

    float grain = (rand(v_texCoord + fract(u_time)) - 0.5) * 0.065;
    rgb += grain;

    vec2 dist = v_texCoord - 0.5;
    float vignette = 1.0 - dot(dist, dist) * 0.45;
    rgb *= vignette;

    gl_FragColor = vec4(clamp(rgb, 0.0, 1.0), 1.0);
  }
`;

export function createEngine({ canvas, video, notify }) {
  const gl = canvas.getContext('webgl', { preserveDrawingBuffer: PRESERVE_BUFFER, antialias: false, alpha: false });
  if (!gl) return null;

  let program, timeLoc, presetLoc;
  let ready = false, lost = false, paused = false, sizeLocked = false;
  let preset = 0, staticSource = null, uploaded = null;
  let texW = 0, texH = 0, lastStaticDraw = 0, pendingPhoto = null;
  let rvfc = 'requestVideoFrameCallback' in video;
  let videoFrame = false, lastRvfcAt = 0, lastVideoTime = -1;
  const photoMax = Math.min(gl.getParameter(gl.MAX_TEXTURE_SIZE) || 2048, PHOTO_MAX_SIDE);

  function compile(type, src) {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { console.error(gl.getShaderInfoLog(s)); return null; }
    return s;
  }

  function setup() {
    const vs = compile(gl.VERTEX_SHADER, VS);
    const fs = compile(gl.FRAGMENT_SHADER, FS);
    program = gl.createProgram();
    if (vs && fs) { gl.attachShader(program, vs); gl.attachShader(program, fs); gl.linkProgram(program); }
    if (!vs || !fs || !gl.getProgramParameter(program, gl.LINK_STATUS)) {
      console.error(gl.getProgramInfoLog(program));
      notify('No se pudo iniciar el motor de imagen en este dispositivo.');
      return false;
    }
    gl.useProgram(program);

    // Un solo buffer intercalado: x, y, u, v
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([
      -1,-1, 0,1,   1,-1, 1,1,   -1,1, 0,0,
      -1, 1, 0,0,   1,-1, 1,1,    1,1, 1,0
    ]), gl.STATIC_DRAW);
    const posLoc = gl.getAttribLocation(program, 'a_position');
    const texLoc = gl.getAttribLocation(program, 'a_texCoord');
    gl.enableVertexAttribArray(posLoc);
    gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 16, 0);
    gl.enableVertexAttribArray(texLoc);
    gl.vertexAttribPointer(texLoc, 2, gl.FLOAT, false, 16, 8);

    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);

    timeLoc = gl.getUniformLocation(program, 'u_time');
    presetLoc = gl.getUniformLocation(program, 'u_preset');
    texW = texH = 0; uploaded = null;
    return true;
  }

  function newVideoFrame() {
    if (rvfc) {
      if (performance.now() - lastRvfcAt > 1500 && video.readyState >= 2) rvfc = false; // el navegador no emite callbacks: usar respaldo
      else { const f = videoFrame; videoFrame = false; return f; }
    }
    const t = video.currentTime;
    if (t !== lastVideoTime) { lastVideoTime = t; return true; }
    return false;
  }
  if (rvfc) {
    lastRvfcAt = performance.now();
    const cb = () => { videoFrame = true; lastRvfcAt = performance.now(); video.requestVideoFrameCallback(cb); };
    video.requestVideoFrameCallback(cb);
  }

  function resize(sw, sh, forPhoto) {
    if (sizeLocked && canvas.width) return;
    const max = forPhoto ? photoMax : perf.profile().maxSide;
    const k = Math.min(1, max / Math.max(sw, sh));
    const w = Math.max(1, Math.round(sw * k)), h = Math.max(1, Math.round(sh * k));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w; canvas.height = h;
      gl.viewport(0, 0, w, h);
    }
  }

  function draw(src, sw, sh, isVideo, now) {
    if (isVideo || uploaded !== src) {
      if (sw !== texW || sh !== texH) {
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
        texW = sw; texH = sh;
      } else {
        gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, src);
      }
      uploaded = isVideo ? null : src;
    }
    gl.uniform1f(timeLoc, now * 0.001);
    gl.uniform1i(presetLoc, preset);
    gl.drawArrays(gl.TRIANGLES, 0, 6);
  }

  function frame(now) {
    requestAnimationFrame(frame);
    perf.tick(now);
    if (!ready || lost || paused) return;

    const st = staticSource;
    const src = st ? st.source : (video.readyState >= 2 ? video : null);
    if (!src) return;
    const sw = st ? st.width : video.videoWidth;
    const sh = st ? st.height : video.videoHeight;
    if (!sw || !sh) return;

    const due = st ? (now - lastStaticDraw >= STATIC_INTERVAL) : newVideoFrame();
    if (!due && !pendingPhoto) return;
    if (st) lastStaticDraw = now;

    const forPhoto = !!pendingPhoto;
    resize(sw, sh, forPhoto);
    draw(src, sw, sh, !st, now);

    if (forPhoto) {
      // toBlob copia el contenido en el mismo frame del dibujado, antes de que el navegador lo presente
      const p = pendingPhoto; pendingPhoto = null; clearTimeout(p.timer);
      canvas.toBlob(b => b ? p.resolve(b) : p.reject(new Error('toBlob vacío')), 'image/jpeg', 0.95);
    }
  }

  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); lost = true; });
  canvas.addEventListener('webglcontextrestored', () => { ready = setup(); lost = false; });

  return {
    start() { ready = setup(); requestAnimationFrame(frame); },
    setPreset(n) { preset = n; },
    setStatic(s) { staticSource = s; uploaded = null; },
    hasStatic: () => !!staticSource,
    setPaused(v) { paused = v; if (!v) perf.resetMonitor(); },
    lockSize(v) { sizeLocked = !!v; },
    photoMaxSide: () => photoMax,
    info: () => `${canvas.width}x${canvas.height}${rvfc ? ' rvfc' : ''}`,
    capturePhoto() {
      return new Promise((resolve, reject) => {
        if (pendingPhoto) return reject(new Error('ocupado'));
        const timer = setTimeout(() => {
          if (pendingPhoto) { pendingPhoto = null; reject(new Error('sin imagen disponible')); }
        }, 2500);
        pendingPhoto = { resolve, reject, timer };
      });
    }
  };
}
