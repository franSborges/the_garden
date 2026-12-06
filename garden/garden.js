'use strict';
const canvas = document.querySelector('#scene'), ctx = canvas.getContext('2d', { alpha: false }), make = () => document.createElement('canvas');
const background = make(), bg = background.getContext('2d'), world = make(), wc = world.getContext('2d'), muted = make(), mc = muted.getContext('2d'), plantLayer = make();
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
let W = 390, H = 844, D = 1, S = 1, time = 0, paused = reduce.matches, revealed = false, dirty = true, pointer = { x: 0, y: 0 }, stone = { x: 0, y: 0 }, revealAmount = 0, last = 0, flora = [], stars = [], motes = [], treeMotes = [], eggs = {}, initialized = false, started = false, drag = null;
const lensLayer = make(); let tiltX = 0, tiltY = 0;
const rand = () => rnd(), R = (a, b) => a + (b - a) * rand(), pick = a => a[Math.floor(rand() * a.length)];
const RGB = (r, g, b, a = 1) => `rgba(${r | 0},${g | 0},${b | 0},${a})`;
function path(c, fn, fill, stroke, width = 1) { c.beginPath(); fn(c); if (fill) { c.fillStyle = fill; c.fill(); } if (stroke) { c.strokeStyle = stroke; c.lineWidth = width; c.stroke(); } }
function ellipse(c, x, y, rx, ry, fill) { path(c, p => p.ellipse(x, y, rx, ry, 0, 0, TAU), fill); }
function glow(c, x, y, r, color, alpha = .5) { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${color},${alpha})`); g.addColorStop(.35, `rgba(${color},${alpha * .3})`); g.addColorStop(1, `rgba(${color},0)`); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); }
function pixel(c, x, y, s, col) { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), Math.max(1, s), Math.max(1, s)); }
function texture(c, bounds, n, colors, size = 1.3) { for (let i = 0; i < n; i++)pixel(c, R(bounds[0], bounds[2]), R(bounds[1], bounds[3]), R(.6, size), pick(colors)); }
function line(c, x, y, x2, y2, col, width = 1) { path(c, p => { p.moveTo(x, y); p.lineTo(x2, y2) }, null, col, width); }
function curves(c, points, fill, stroke, width) { path(c, p => { p.moveTo(...points[0]); for (let i = 1; i < points.length; i++)p.bezierCurveTo(...points[i]); if (fill) p.closePath() }, fill, stroke, width); }
// Separate cached layers keep the moving sky and tree independent of the garden.
const forest = make(), fc = forest.getContext('2d'), tree = make(), tc = tree.getContext('2d'), moonSprite = make();
let moon = { x: 0, y: 0, r: 0, dx: 0, dy: 0 }, petals = [], starEnergy = [];
function paintBackground() {
    seed = 4173; const c = bg; for (const layer of [forest, tree]) { layer.width = background.width; layer.height = background.height; } for (const p of [bg, fc, tc]) p.setTransform(D, 0, 0, D, 0, 0);
    const sky = c.createLinearGradient(0, 0, 0, H * .58); sky.addColorStop(0, '#031319'); sky.addColorStop(.49, '#04262e'); sky.addColorStop(1, '#16404a'); c.fillStyle = sky; c.fillRect(0, 0, W, H);
    glow(c, W * .73, H * .23, Math.min(W, H) * .64, '38,90,101', .16);
    stars = Array.from({ length: Math.min(240, Math.round(155 + W * .13)) }, () => ({ x: R(0, W), y: R(H * .035, H * .43), r: R(.7, 1.65), p: R(0, TAU) })); starEnergy = stars.map(() => 0);
    moon = { x: W * .79, y: H * .155, r: Math.min(H * .044, W * .093), dx: 0, dy: 0 };
    moonSprite.width = moonSprite.height = 192; let m = moonSprite.getContext('2d'), r = 88; m.translate(96, 96); m.beginPath(); m.arc(0, 0, r, 0, TAU); m.clip(); let mg = m.createLinearGradient(-r, -r, r, r); mg.addColorStop(0, '#fff0cd'); mg.addColorStop(.4, '#d4d1bf'); mg.addColorStop(1, '#71888c'); m.fillStyle = mg; m.fillRect(-r, -r, r * 2, r * 2); for (let i = 0; i < 36; i++)ellipse(m, R(-r, r), R(-r, r), R(4, 24), R(3, 17), '#3a526638'); texture(m, [-r, -r, r, r], 3100, ['#e7e6c84b', '#6e86964f', '#f6edc653'], 1.8);
    // Only conifers on the skyline. Vary branch lengths to avoid a row of identical triangles.
    for (let layer = 0; layer < 2; layer++) { let base = H * (.46 + layer * .042); let col = layer ? '#050001' : '#0b1a20'; fc.fillStyle = col; fc.fillRect(0, base, W, H - base); for (let x = -22 * S; x < W + 40 * S; x += R(17, 35) * S) { let ht = R(64, 155) * S * (layer ? 1 : .8), y = base + R(-8, 10) * S, half = ht * R(.18, .25); path(fc, p => { p.moveTo(x, y - ht); for (let j = 1; j <= 9; j++) { let f = j / 9, yy = y - ht + ht * f, ww = half * f * R(.83, 1.13); p.lineTo(x - ww, yy); p.lineTo(x - ww * .53, yy - ht * .048); } p.lineTo(x - half * .6, y); p.lineTo(x + half * .65, y); for (let j = 9; j >= 1; j--) { let f = j / 9, yy = y - ht + ht * f, ww = half * f * R(.83, 1.13); p.lineTo(x + ww * .53, yy - ht * .048); p.lineTo(x + ww, yy); } p.closePath() }, col); } }
    const cy = H * .665, rx = W * .31, ry = H * .155;
    const soil = fc.createLinearGradient(0, H * .46, 0, H); soil.addColorStop(0, '#182721'); soil.addColorStop(.55, '#172b20'); soil.addColorStop(1, '#07120f'); fc.fillStyle = soil; fc.fillRect(0, H * .49, W, H * .51);
    const lawn = fc.createRadialGradient(W * .5, cy - ry * .23, 0, W * .5, cy, rx * 1.1); lawn.addColorStop(0, '#59783a'); lawn.addColorStop(.6, '#3b663b'); lawn.addColorStop(1, '#1c3723'); ellipse(fc, W * .5, cy, rx, ry, lawn);
    // Ground texture and a soft irregular ring of moss and small ground cover.
    for (let i = 0; i < Math.min(24000, W * H * .045); i++) { let x = R(0, W), y = R(H * .49, H), q = Math.hypot((x - W * .5) / rx, (y - cy) / ry), inside = q < 1, edge = Math.abs(q - 1) < .11; let pal = inside ? ['#63874a88', '#8da25560', '#304e2c99', '#a6aa5255', '#193c2880'] : ['#31533380', '#3b663b90', '#152e2280', '#747a374c', '#7448314c']; let size = R(.6, 1.6) * S * (.5 + y / H * .65); pixel(fc, x, y, size, pick(pal)); if (edge && i % 4 === 0) pixel(fc, x, y, 1.5 * S, pick(['#bd7c3788', '#d91a245e', '#f28ab266', '#82934b88'])); if (i % 7 === 0 && inside) line(fc, x, y, x + R(-1.2, 1.2) * S, y - R(1, 3) * S, '#a3b65b55', .65 * S); }
    // Low ground-cover clusters along the rim; leave the central clearing open.
    for (let i = 0; i < Math.min(560, Math.round(W * .95)); i++) { let a = R(0, TAU), k = R(1.07, 1.58), x = W * .5 + Math.cos(a) * rx * k, y = cy + Math.sin(a) * ry * k; if (x < 0 || x > W || y < H * .48 || y > H) continue; let sz = R(2, 7) * S; for (let j = 0; j < 12; j++) { let b = R(0, TAU), rr = Math.sqrt(rand()) * sz; pixel(fc, x + Math.cos(b) * rr, y + Math.sin(b) * rr * .6, R(.7, 1.6) * S, pick(['#3b663b', '#6e8c44', '#bd7c37', '#823c44', '#7b2cbf88'])); } }
    buildTree();
    flora = []; const add = (type, x, y, sz, rot) => flora.push({ type, x, y, sz: sz * S, rot, phase: R(0, TAU) });
    // Two curved, overlapping flowerbeds; larger plants in the foreground, tiny ones at the back.
    const kinds = ['lily', 'lantern', 'coral', 'coral', 'gold', 'violet'];
    const density = clamp(W / (390 * S), 1, 2.5);
    for (let ring = 0; ring < 3; ring++) { let count = Math.round([35, 34, 32][ring] * density); for (let i = 0; i < count; i++) { let a = (i + .35 * ring) * TAU / count + R(-.035, .035), k = 1.08 + ring * .22, x = W * .5 + Math.cos(a) * rx * k, y = cy + Math.sin(a) * ry * k; if (x < -18 * S || x > W + 18 * S || y > H * .99 || y < H * .46) continue; let z = clamp((y / H - .47) / .42, 0, 1); add(kinds[(i + ring * 2) % kinds.length], x, y, R(43, 72) + z * R(30, 66), R(-1, 1)); } }
    for (let i = 0; i < Math.min(70, Math.ceil(W / 9)); i++) { let x = R(0, W), y = R(H * .52, H * .98), q = Math.hypot((x - W * .5) / rx, (y - cy) / ry); if (q < 1.23) continue; add(pick(kinds), x, y, R(40, 95) * (y / H + .3), R(-1, 1)); }
    [[.045, .94, 175, 'lily'], [.19, .98, 128, 'coral'], [.94, .97, 178, 'lantern'], [.80, .96, 145, 'lily'], [.04, .73, 102, 'lantern'], [.97, .75, 105, 'lily'], [.58, .89, 92, 'violet']].forEach(([x, y, sz, type]) => add(type, x * W, y * H, sz, R(-.6, .6)));
    // A separate green understory fills gaps without obstructing the cat or lawn.
    for (let i = 0; i < Math.round(72 * density); i++) { let a = i * 2.39996, k = R(1.05, 1.68), x = W * .5 + Math.cos(a) * rx * k, y = cy + Math.sin(a) * ry * k; if (x < 0 || x > W || y < H * .48 || y > H * .99) continue; add('fern', x, y, R(62, 136) * (.75 + y / H * .45), R(-1, 1)); }
    for (let i = 0; i < Math.round(25 * density); i++) { let x = R(0, W), y = R(H * .55, H * .99); if (Math.hypot((x - W * .5) / rx, (y - cy) / ry) > 1.15) add('fern', x, y, R(55, 115), R(-1, 1)); }
    flora.sort((a, b) => a.y - b.y); motes = Array.from({ length: Math.round(clamp(165 + W * .17, 220, 390)) }, () => ({ x: R(0, W), y: R(H * .30, H * .94), r: R(.55, 1.75) * S, p: R(0, TAU), v: R(.18, .62), z: R(0, 1), h: R(0, 1) }));
    eggs = { cat: { x: W * .50, y: cy + ry * .13 }, mice: [{ x: W * .86, y: H * .85, s: 1, p: 0 }, { x: W * .18, y: H * .76, s: .79, p: 1.9 }, { x: W * .69, y: H * .52, s: .72, p: 3.5 }, { x: W * .36, y: H * .86, s: .83, p: 5.2 }], dragon: { x: W * .60, y: H * .42 } };
}
function buildTree() {
    seed = 9474; const c = tc, tx = W * .22, ty = H * .54, sz = Math.min(H * .31, W * .55), trunk = 12 * S; treeMotes = []; petals = [];
    function twig(a, b, k, th) { let cx = mix(a[0], b[0], .48) + k, cy = mix(a[1], b[1], .53); path(c, p => { p.moveTo(...a); p.quadraticCurveTo(cx, cy, ...b) }, null, '#321e1c', th + 2 * S); path(c, p => { p.moveTo(...a); p.quadraticCurveTo(cx, cy, ...b) }, null, '#70402b', th); for (let i = 0; i < Math.hypot(b[0] - a[0], b[1] - a[1]) * 4; i++) { let t = rand(), u = 1 - t; pixel(c, u * u * a[0] + 2 * u * t * cx + t * t * b[0] + R(-th * .37, th * .37), u * u * a[1] + 2 * u * t * cy + t * t * b[1] + R(-th * .37, th * .37), R(.6, 1.65) * S, pick(['#a96a3d', '#bd7c37', '#593322', '#e28a4b90'])); } }
    const joints = [[tx, ty], [tx - sz * .17, ty - sz * .35], [tx + sz * .05, ty - sz * .66], [tx - sz * .05, ty - sz * .93]];
    for (let i = 0; i < 3; i++)twig(joints[i], joints[i + 1], (i % 2 ? -.15 : .12) * sz, trunk * (1 - i * .23));
    let ends = [[-.35, -1.00], [-.24, -1.27], [.02, -1.37], [.29, -1.23], [.50, -.99], [.72, -.82], [-.38, -.76], [.26, -.95], [.05, -1.13], [.48, -1.12]];
    for (let i = 0; i < ends.length; i++) { let [dx, dy] = ends[i], end = [tx + dx * sz, ty + dy * sz], j = joints[i % 3 === 0 ? 1 : 2], mid = [mix(j[0], end[0], .64), mix(j[1], end[1], .65)]; twig(j, mid, (i % 2 ? -.06 : .07) * sz, 5.1 * S); twig(mid, end, .035 * sz, 2.7 * S); for (let l = 0; l < 3; l++) { let xx = end[0] + R(-.13, .13) * sz, yy = end[1] + R(-.09, .09) * sz, r = R(.12, .19) * sz; twig(mid, [xx, yy], -.04 * sz, 1.5 * S); treeMotes.push({ x: xx, y: yy, r, p: R(0, TAU) }); glow(c, xx, yy, r * 1.65, '217,26,36', .32); for (let k = 0; k < r * r * 1.45; k++) { let a = R(0, TAU), rr = Math.sqrt(rand()) * r * (.85 + .15 * Math.sin(a * 5 + i)), v = rand() + .22 * (1 - rr / r); let px = xx + Math.cos(a) * rr, py = yy + Math.sin(a) * rr * .77; let color = v > 1 ? '#ffc474' : v > .87 ? '#ff7868' : v > .6 ? '#d91a24' : v > .32 ? '#c91e21' : '#711526'; pixel(c, px, py, R(.65, 2.05) * S, color); if (k % 43 === 0) { line(c, px - 1, py, px + 2, py, color, .7); line(c, px, py - 1, px, py + 2, color, .7); } } } }
    petals = Array.from({ length: 20 }, () => ({ x: R(tx - sz * .4, tx + sz * .5), y: R(ty - sz * 1.3, ty - sz * .8), p: R(0, TAU), v: R(.55, 1.3) }));
}
function proximity(x, y, r) { if (revealed) return 0; return clamp(1 - Math.hypot(x - stone.x, y - stone.y) / r, 0, 1); }
function drawSky(c, t) {
    c.drawImage(background, 0, 0, W, H); for (let i = 0; i < stars.length; i++) { let s = stars[i], hit = proximity(s.x, s.y, stoneRadius() * .72); if (!paused) starEnergy[i] = mix(starEnergy[i], hit, .16); let e = paused ? hit : starEnergy[i], a = .27 + .45 * Math.pow(.5 + .5 * Math.sin(t * .8 + s.p), 3) + e * .7; pixel(c, s.x, s.y, s.r * (1 + e), `rgba(240,231,203,${Math.min(1, a)})`); if (e > .07) { glow(c, s.x, s.y, 10 * S * (.5 + e), '249,199,79', e * .65); let len = (2 + 5 * e) * S; line(c, s.x - len, s.y, s.x + len, s.y, `rgba(255,238,181,${e})`, .8); line(c, s.x, s.y - len, s.x, s.y + len, `rgba(255,238,181,${e})`, .8); } }
    let hit = proximity(moon.x, moon.y, stoneRadius() + moon.r), dx = clamp((stone.x - moon.x) * .12, -8 * S, 8 * S) * hit, dy = clamp((stone.y - moon.y) * .12, -6 * S, 6 * S) * hit; if (!paused) { moon.dx = mix(moon.dx, dx, .10); moon.dy = mix(moon.dy, dy - 3 * S * hit, .10); } let x = moon.x + (paused ? dx : moon.dx), y = moon.y + (paused ? dy : moon.dy); glow(c, x, y, moon.r * 2.9, '210,225,203', .15 + hit * .19); c.drawImage(asciiMoon, x - moon.r, y - moon.r, moon.r * 2, moon.r * 2);
    c.drawImage(forest, 0, 0, W, H);
}
function drawTree(c, t) { let step = Math.max(2, Math.round(4 * D)), base = H * .54; c.save(); c.imageSmoothingEnabled = false; for (let row = 0; row < Math.min(tree.height, Math.ceil((base + 4) * D)); row += step) { let y = row / D, sh = Math.max(0, 1 - y / base), dx = Math.sin(t * 1.15 + sh * 2.1) * sh * sh * 11 * S + Math.sin(t * .52 + sh * 5) * sh * 4 * S; let h = Math.min(step, tree.height - row); c.drawImage(tree, 0, row, tree.width, h, Math.round(dx * D) / D, y, tree.width / D, h / D); } c.restore(); for (let p of petals) { let age = (t * p.v + p.p) % 8, x = p.x + age * 9 * S + Math.sin(age * 2 + p.p) * 6 * S, y = p.y + age * 9 * S; let a = Math.sin(age / 8 * Math.PI) * .8; if (a > 0) { c.save(); c.translate(x, y); c.rotate(age + p.p); c.fillStyle = `rgba(217,26,36,${a})`; c.fillRect(-1.5 * S, -.7 * S, 3 * S, 1.4 * S); c.restore(); } } }
// The exact parametric flower geometry from the approved lab is used in both renderers.
const models = Object.fromEntries(['lily', 'lantern', 'coral', 'gold', 'violet', 'fern'].map(t => [t, botanicalModel(t)]));
function projected(a, i, yaw, pitch) { let x = a[i], y = a[i + 1] + 1.22, z = a[i + 2], ca = Math.cos(yaw), sa = Math.sin(yaw), cb = Math.cos(pitch), sb = Math.sin(pitch); let X = ca * x + sa * z, Z = -sa * x + ca * z, Y = cb * y - sb * Z; Z = sb * y + cb * Z; let k = 5.5 / (6.2 - Z); return [X * k, Y * k, Z]; }
const sprites = {}; function getSprite(type, rot) { let variant = Math.round(rot * 2), key = type + variant; if (sprites[key]) return sprites[key]; let c = make(); c.width = 280; c.height = 320; let p = c.getContext('2d'), m = models[type], yaw = variant / 2, pitch = .36; let scale = 100; function project(a, i) { let q = projected(a, i, yaw, pitch); return [140 + q[0] * scale, 304 - q[1] * scale, q[2]]; } function col(a, i, alpha) { return RGB(a[i + 3] * 255, a[i + 4] * 255, a[i + 5] * 255, alpha); } p.lineWidth = .65; for (let i = 0; i < m.lines.length; i += 16) { let a = project(m.lines, i), b = project(m.lines, i + 8); line(p, a[0], a[1], b[0], b[1], col(m.lines, i, .22), .6); } let order = []; for (let i = 0; i < m.points.length; i += 8) { let q = project(m.points, i); order.push([i, q]); } order.sort((a, b) => a[1][2] - b[1][2]); for (let [i, q] of order) { let d = m.points[i + 6] * .68; pixel(p, q[0], q[1], d, col(m.points, i, .82)); if (i % 48 === 0 && d > 1.6) { p.fillStyle = col(m.points, i, .27); p.fillRect(q[0] - 1, q[1], 4, 1); p.fillRect(q[0], q[1] - 1, 1, 4); } } sprites[key] = c; return c; }
let gl = null, gpu = null;
function initGL() {
    try {
        gl = plantLayer.getContext('webgl', { alpha: true, premultipliedAlpha: false, antialias: false, preserveDrawingBuffer: true }); if (!gl) return; const vs = `attribute vec3 aPosition;attribute vec3 aColor;attribute float aSize,aBend;uniform vec2 uOrigin,uViewport;uniform float uScale,uYaw,uTime,uPhase,uDpr,uLean;varying vec3 vColor;void main(){vec3 p=aPosition; p.x+=sin(uTime*1.1+p.y*1.5+p.z*1.7+uPhase)*aBend*.55;p.z+=cos(uTime*.83+p.y*1.4+uPhase)*aBend*.3;p.y+=1.22;p.x+=uLean*p.y*p.y*.12;float ca=cos(uYaw),sa=sin(uYaw);p=vec3(ca*p.x+sa*p.z,p.y,-sa*p.x+ca*p.z);float cb=cos(.36),sb=sin(.36);p=vec3(p.x,cb*p.y-sb*p.z,sb*p.y+cb*p.z);float k=5.5/(6.2-p.z);vec2 xy=uOrigin+vec2(p.x,-p.y)*uScale*k;gl_Position=vec4(xy/uViewport*vec2(2.,-2.)+vec2(-1.,1.),0.,1.);gl_PointSize=clamp(aSize*uDpr*uScale/90.,1.,5.);vColor=aColor;}`;
        const fs = `precision mediump float;varying vec3 vColor;uniform float uLines;void main(){float a=.23; if(uLines<.5){vec2 p=gl_PointCoord-.5;float d=max(abs(p.x),abs(p.y));a=1.-smoothstep(.30,.5,d);a*=.83;}gl_FragColor=vec4(vColor,a);}`;
        function sh(t, s) { let o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(o)); return o; } let pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(pr)); gl.useProgram(pr); let attrs = {}, unis = {}; for (let k of ['aPosition', 'aColor', 'aSize', 'aBend']) attrs[k] = gl.getAttribLocation(pr, k); for (let k of ['uOrigin', 'uViewport', 'uScale', 'uYaw', 'uTime', 'uPhase', 'uDpr', 'uLines', 'uLean']) unis[k] = gl.getUniformLocation(pr, k); let buffers = {}; for (let [type, m] of Object.entries(models)) { buffers[type] = {}; for (let key of ['points', 'lines']) { let b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, m[key], gl.STATIC_DRAW); buffers[type][key] = b; if (key === 'points') { let lod = []; for (let i = 0; i < m[key].length; i += 24)for (let j = 0; j < 8; j++)lod.push(m[key][i + j]); let q = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, q); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(lod), gl.STATIC_DRAW); buffers[type].lod = q; buffers[type].lodCount = lod.length / 8; } } } gpu = { attrs, unis, buffers }; gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA); canvas.dataset.renderer = 'webgl';
    } catch (e) { console.warn('WebGL fallback', e); gl = null; gpu = null; }
}
initGL(); if (!gpu) canvas.dataset.renderer = 'canvas2d'; plantLayer.addEventListener('webglcontextlost', e => { e.preventDefault(); gpu = null; gl = null; canvas.dataset.renderer = 'canvas2d'; dirty = true; });
function lean(f) { return proximity(f.x, f.y - f.sz * .65, stoneRadius() * 1.5) * clamp((stone.x - f.x) / (90 * S), -1, 1); }
function drawPlants(c, t) { if (gpu) { gl.viewport(0, 0, plantLayer.width, plantLayer.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); let { attrs: a, unis: u, buffers: b } = gpu; gl.uniform2f(u.uViewport, W, H); gl.uniform1f(u.uDpr, D); gl.uniform1f(u.uTime, t); for (const f of flora) { gl.uniform2f(u.uOrigin, f.x, f.y); gl.uniform1f(u.uScale, f.sz / 2.8); gl.uniform1f(u.uYaw, f.rot); gl.uniform1f(u.uPhase, f.phase); gl.uniform1f(u.uLean, lean(f)); let low = f.sz < 85 * S; for (let key of (low ? ['points'] : ['lines', 'points'])) { gl.bindBuffer(gl.ARRAY_BUFFER, low && key === 'points' ? b[f.type].lod : b[f.type][key]); for (const [k, n, off] of [['aPosition', 3, 0], ['aColor', 3, 12], ['aSize', 1, 24], ['aBend', 1, 28]]) { gl.enableVertexAttribArray(a[k]); gl.vertexAttribPointer(a[k], n, gl.FLOAT, false, 32, off); } gl.uniform1f(u.uLines, key === 'lines' ? 1 : 0); gl.drawArrays(key === 'lines' ? gl.LINES : gl.POINTS, 0, low && key === 'points' ? b[f.type].lodCount : models[f.type][key].length / 8); } } c.drawImage(plantLayer, 0, 0, W, H); } else { for (const f of flora) { const spr = getSprite(f.type, f.rot), scale = f.sz / 280; c.save(); c.translate(f.x, f.y); c.rotate(Math.sin(t * 1.15 + f.phase) * .042 + lean(f) * .09); c.drawImage(spr, -140 * scale, -304 * scale, 280 * scale, 320 * scale); c.restore(); } } }
// Selective colored ASCII post-process. The scene stays at its original resolution.
// Original implementation inspired by the rendering principle described by ASCII Lilies.
const botanicalInk = make(), ink = botanicalInk.getContext('2d');
const asciiSample = make(), sampleCtx = asciiSample.getContext('2d', { willReadFrequently: true });
const glyphRamp = '.:;-=+*ox#%&@';
let asciiCols = 0, asciiRows = 0, asciiFont = 5, asciiCellW = 3, asciiCellH = 5;
const asciiColors = new Map();
function resizeAscii() {
    botanicalInk.width = world.width; botanicalInk.height = world.height;
    ink.setTransform(D, 0, 0, D, 0, 0);
    asciiFont = W < 700 ? 5 : 6; wc.font = `bold ${asciiFont}px monospace`;
    asciiCellW = wc.measureText('M').width; asciiCellH = asciiFont;
    asciiCols = Math.ceil(W / asciiCellW); asciiRows = Math.ceil(H / asciiCellH);
    asciiSample.width = asciiCols; asciiSample.height = asciiRows;
    buildAsciiMoon();
}
function drawAsciiBotany(c, t) {
    ink.clearRect(0, 0, W, H); drawTree(ink, t); drawPlants(ink, t);
    sampleCtx.clearRect(0, 0, asciiCols, asciiRows);
    sampleCtx.imageSmoothingEnabled = true; sampleCtx.imageSmoothingQuality = 'high';
    sampleCtx.drawImage(botanicalInk, 0, 0, asciiCols, asciiRows);
    const data = sampleCtx.getImageData(0, 0, asciiCols, asciiRows).data;
    c.save(); c.globalAlpha = .40; c.filter = `blur(${Math.max(1, asciiFont * .36) * D}px)`;
    c.drawImage(botanicalInk, 0, 0, W, H); c.restore();
    c.save(); c.font = `bold ${asciiFont}px monospace`; c.textBaseline = 'top'; c.textAlign = 'left';
    for (let y = 0; y < asciiRows; y++)for (let x = 0; x < asciiCols; x++) {
        const i = 4 * (y * asciiCols + x), coverage = data[i + 3] / 255;
        if (coverage < .075) continue;
        const r = data[i], g = data[i + 1], b = data[i + 2], peak = Math.max(r, g, b) / 255;
        const level = peak * Math.pow(coverage, .52); if (level < .065) continue;
        const index = Math.min(glyphRamp.length - 1, Math.floor(Math.pow(level, .68) * (glyphRamp.length - 1)));
        const gain = .62 + .48 * Math.sqrt(coverage);
        const rr = Math.min(255, Math.round(r * gain / 8) * 8), gg = Math.min(255, Math.round(g * gain / 8) * 8), bb = Math.min(255, Math.round(b * gain / 8) * 8);
        const key = (rr << 16) | (gg << 8) | bb;
        let color = asciiColors.get(key); if (!color) { color = `rgb(${rr},${gg},${bb})`; asciiColors.set(key, color); }
        c.fillStyle = color; c.fillText(glyphRamp[index], x * asciiCellW, y * asciiCellH);
    }
    c.restore();
}

// Local ASCII layers retain the original scene resolution and keep the glyphs
// finer than the vegetation, so small silhouettes and craters remain readable.
const asciiMoon = make(), detailSample = make(), detailCtx = detailSample.getContext('2d', { willReadFrequently: true });
const detailRamp = '.:;=+*ox#%@';
function detailAscii(c, source, x, y, w, h, font, kind) {
    c.save(); c.font = `bold ${font}px monospace`; c.textBaseline = 'middle'; c.textAlign = 'center';
    const cw = c.measureText('M').width, ch = font * .94, cols = Math.max(1, Math.round(w / cw)), rows = Math.max(1, Math.round(h / ch));
    if (detailSample.width !== cols || detailSample.height !== rows) { detailSample.width = cols; detailSample.height = rows; }
    detailCtx.clearRect(0, 0, cols, rows); detailCtx.imageSmoothingEnabled = true; detailCtx.imageSmoothingQuality = 'high'; detailCtx.drawImage(source, 0, 0, cols, rows);
    const data = detailCtx.getImageData(0, 0, cols, rows).data, dx = w / cols, dy = h / rows;
    // A faint underlying silhouette preserves the eyes and the black coat.
    c.globalAlpha = kind === 'cat' ? .46 : .20; c.drawImage(source, x, y, w, h); c.globalAlpha = 1;
    for (let j = 0; j < rows; j++)for (let i = 0; i < cols; i++) {
        const k = (j * cols + i) * 4, a = data[k + 3] / 255; if (a < .13) continue;
        let r = data[k], g = data[k + 1], b = data[k + 2], peak = Math.max(r, g, b) / 255;
        if (kind === 'cat' && peak < .29) { r = r * .95 + 39; g = g * 1.05 + 43; b = b * 1.18 + 50; }
        const level = clamp(Math.pow(peak, .64) * Math.sqrt(a), 0, 1);
        const n = kind === 'cat' ? Math.max(3, Math.floor(level * (detailRamp.length - 1))) : Math.floor(level * (detailRamp.length - 1));
        c.fillStyle = `rgba(${Math.min(255, r | 0)},${Math.min(255, g | 0)},${Math.min(255, b | 0)},${Math.min(1, a * 1.2)})`;
        c.fillText(detailRamp[n], x + (i + .5) * dx, y + (j + .5) * dy);
    }
    c.restore();
}
function buildAsciiMoon() {
    const size = moon.r * 2, scale = Math.max(2, D); asciiMoon.width = asciiMoon.height = Math.ceil(size * scale);
    const c = asciiMoon.getContext('2d'); c.setTransform(asciiMoon.width / size, 0, 0, asciiMoon.height / size, 0, 0);
    detailAscii(c, moonSprite, 0, 0, size, size, Math.max(2.8, 3.4 * S), 'moon');
}
function cat(c, x, y, t) {
    c.save(); c.translate(x, y); c.scale(S, S); c.scale(1.06, 1.12); ellipse(c, 0, 4, 34, 5, '#07161075'); let tail = Math.sin(t * .9) * 5; curves(c, [[18, -19], [42, -23, 26, -55, 42 + tail, -60], [49 + tail, -64, 51 + tail, -54, 48 + tail, -49]], null, '#080b0e', 4.5); curves(c, [[18, -19], [42, -23, 26, -55, 42 + tail, -60], [49 + tail, -64, 51 + tail, -54, 48 + tail, -49]], null, '#485a4b', .8);
    for (let [lx, ly, foot] of [[-15, -22, -14], [-9, -18, -8], [16, -18, 22], [24, -19, 26]]) { curves(c, [[lx, ly], [lx + 2, ly + 8, foot - 2, -6, foot, 0]], null, '#101619', 4.7); ellipse(c, foot - 1, 0, 4, 2.3, '#0b1113'); }
    let body = c.createLinearGradient(0, -31, 0, -8); body.addColorStop(0, '#39433c'); body.addColorStop(.42, '#151b1d'); body.addColorStop(1, '#080c11'); path(c, p => { p.moveTo(-23, -29); p.bezierCurveTo(-14, -37, -9, -24, 6, -25); p.bezierCurveTo(27, -39, 35, -25, 27, -15); p.bezierCurveTo(9, -9, -6, -13, -15, -13); p.bezierCurveTo(-24, -15, -26, -22, -23, -29); p.closePath() }, body, '#1b2a27', .75);
    path(c, p => { p.moveTo(-25, -39); p.quadraticCurveTo(-18, -30, -15, -20); p.lineTo(-24, -19); p.quadraticCurveTo(-34, -29, -30, -42); p.closePath() }, '#11191b');
    c.save(); c.translate(-20, -23); path(c, p => { p.moveTo(-16, -14); p.lineTo(-20, -34); p.quadraticCurveTo(-12, -33, -7, -25); p.quadraticCurveTo(0, -28, 7, -25); p.lineTo(15, -35); p.lineTo(16, -14); p.quadraticCurveTo(15, -4, 1, 0); p.quadraticCurveTo(-12, -2, -16, -14); p.closePath() }, '#0d1418', '#3c4c46', .7); path(c, p => { p.moveTo(-15, -28); p.lineTo(-12, -20); p.lineTo(-8, -24); p.closePath() }, '#625050'); path(c, p => { p.moveTo(13, -28); p.lineTo(10, -21); p.lineTo(6, -24); p.closePath() }, '#625050'); let blink = Math.pow(Math.max(0, Math.sin(t * .55 + 1)), 65); for (let xx of [-9, 8]) { let hh = Math.max(.35, 3.2 * (1 - blink)); ellipse(c, xx, -15, 5.3, hh, '#8bcde2'); ellipse(c, xx + clamp((stone.x - x) / (110 * S), -1.5, 1.5), -15, 1.2, hh, '#0a161d'); if (hh > 1) pixel(c, xx - 2, -16, 1, '#d4f5ff'); } path(c, p => { p.moveTo(-3, -9); p.lineTo(3, -9); p.lineTo(0, -6); p.closePath() }, '#b28a83'); for (let i = 0; i < 3; i++) { line(c, -7, -8 + i, -22, -11 + i * 4, '#a5aaa36b', .55); line(c, 7, -8 + i, 22, -11 + i * 4, '#a5aaa36b', .55); } c.restore(); for (let i = 0; i < 55; i++) { let px = -13 + (Math.sin(i * 91.1) * .5 + .5) * 36, py = -28 + (Math.cos(i * 73.1) * .5 + .5) * 12; line(c, px, py, px + 1.7, py + .5, '#65706355', .65); } c.restore();
}
function mouse(c, x, y, t) { c.save(); c.translate(x, y); c.scale(S, S); let bob = Math.sin(t * 2) * 1.5; glow(c, 0, -11, 24, '230,104,44', .10); ellipse(c, 0, 0, 10, 10, '#8c3540'); path(c, p => { for (let j = 0; j < 10; j++) { let a = -Math.PI / 2 + j * Math.PI / 5, r = j % 2 ? 2.8 : 7; let xx = Math.cos(a) * r, yy = Math.sin(a) * r; p[j ? 'lineTo' : 'moveTo'](xx, yy); } p.closePath() }, '#e9ae5e'); c.translate(0, -13 + bob); curves(c, [[5, -6], [26, -23, 5, -39, 13, -30]], null, '#bd846c', 1.2); ellipse(c, 0, -4, 6, 8, '#a8413f'); ellipse(c, -3, -13, 8, 6, '#d9b28a'); ellipse(c, 1, -18, 3, 4, '#ad897a'); ellipse(c, -8, -17, 3, 4, '#c39a85'); pixel(c, -7, -14, 2, '#15212a'); path(c, p => { p.moveTo(-8, -20); p.lineTo(2, -20); p.lineTo(1, -24); p.lineTo(-6, -25); p.closePath() }, '#9d3c41', '#e0ac75', .7); for (let j = 0; j < 3; j++)line(c, -4, -7 + j * 2, 3, -7 + j * 2, '#e9b65f', .8); line(c, -3, 3, -4, 9, '#d1ad8c', 1.5); line(c, 3, 3, 5, 9, '#d1ad8c', 1.5); line(c, 4, -5, 11, -13, '#be9c85', 1); c.restore(); }
function dragon(c, x, y, t) { x += Math.sin(t * .73) * W * .12; y += Math.cos(t * 1.15) * H * .021; c.save(); c.translate(x, y); c.rotate(Math.sin(t * .73) * .4); c.scale(S, S); glow(c, 0, 0, 18, '81,180,255', .24); let flap = .35 + .65 * Math.abs(Math.sin(t * 10)); for (let sign of [-1, 1]) for (let j = 0; j < 2; j++) { c.save(); c.rotate(sign * (.75 + j * .7)); ellipse(c, sign * 6, 0, 8, 2.5 * flap, '#80cde8a0'); line(c, 0, 0, sign * 13, 0, '#b5e5f6', .55); c.restore(); } line(c, 0, -5, 0, 10, '#86a8ec', 1.6); pixel(c, -1, -6, 2, '#caf7ff'); c.restore(); }
function stoneRadius() { return Math.min(W * .39, H * .19, 165 * S); }
function stoneFrame() { let ax = Math.round(tiltX * 16) / 16, ay = Math.round(tiltY * 16) / 16; return renderJade(ax, ay); }
function paintStone(alpha = 1, showLens = false) {
    const r = stoneRadius(), f = stoneFrame(), s = r * 2.48, x = stone.x - s / 2, y = stone.y - s / 2; ctx.save(); ctx.globalAlpha = alpha;
    if (showLens) { let n = f.mask.width; if (lensLayer.width !== n) { lensLayer.width = lensLayer.height = n; } let lc = lensLayer.getContext('2d'); lc.clearRect(0, 0, n, n); lc.globalCompositeOperation = 'source-over'; lc.drawImage(world, -x * n / s, -y * n / s, W * n / s, H * n / s); lc.globalCompositeOperation = 'destination-in'; lc.drawImage(f.mask, 0, 0); lc.globalCompositeOperation = 'source-over'; ctx.drawImage(lensLayer, x, y, s, s); }
    ctx.shadowColor = '#01070c'; ctx.shadowBlur = 12 * S; ctx.shadowOffsetY = 4 * S; ctx.drawImage(f.stone, x, y, s, s); ctx.restore();
}
function fireflies(c, t) { for (const m of motes) { let z = .5 + .5 * Math.sin(t * m.v * .42 + m.p + m.z * 3), scale = .55 + z * .9, x = m.x + Math.sin(t * m.v + m.p) * 22 * S * scale, y = m.y + Math.cos(t * m.v * .78 + m.p) * 16 * S * scale, a = .10 + .86 * Math.pow(.5 + .5 * Math.sin(t * 1.4 + m.p), 2.5), r = m.r * scale; if (a > .29) glow(c, x, y, (5 + 7 * z) * S, m.h > .8 ? '174,244,154' : '249,199,79', a * .36); ellipse(c, x, y, r, r * .76, `rgba(255,232,158,${a})`); if (a > .80 && z > .75) { line(c, x - 2 * S, y, x + 2 * S, y, `rgba(255,242,195,${a * .65})`, .65); line(c, x, y - 2 * S, x, y + 2 * S, `rgba(255,242,195,${a * .65})`, .65); } } }
function resize() { let rect = canvas.getBoundingClientRect(); let oldW = W, oldH = H; W = Math.max(1, rect.width); H = Math.max(1, rect.height); S = clamp(Math.min(H / 844, W / 390), .55, 1.5); D = Math.min(devicePixelRatio || 1, 1.5, 1100 / Math.max(W, H)); D = Math.max(.65, D); for (let c of [canvas, background, world, muted, plantLayer]) { c.width = Math.round(W * D); c.height = Math.round(H * D); } for (let c of [ctx, bg, wc, mc]) c.setTransform(D, 0, 0, D, 0, 0); if (initialized) { pointer.x *= W / oldW; pointer.y *= H / oldH; stone.x *= W / oldW; stone.y *= H / oldH; } else { pointer = { x: W * .5, y: H * .44 }; stone = { ...pointer }; initialized = true; } paintBackground(); resizeAscii(); dirty = true; }
// Test actual rendering, not merely the presence of the filter property.
function supportsCanvasFilters() {
    try {
        const probe = make(); probe.width = probe.height = 32;
        const c = probe.getContext('2d');
        c.filter = 'blur(3px)'; c.fillStyle = '#fff'; c.fillRect(12, 12, 8, 8);
        const blurred = c.getImageData(10, 16, 1, 1).data[3] > 0;
        c.filter = 'none'; c.clearRect(0, 0, 32, 32);
        c.filter = 'saturate(0%) brightness(50%)'; c.fillStyle = '#ff0000'; c.fillRect(0, 0, 32, 32);
        const [r, g, b] = c.getImageData(16, 16, 1, 1).data;
        return blurred && Math.abs(r - g) < 4 && Math.abs(g - b) < 4 && r > 0 && r < 100;
    } catch { return false; }
}
const nativeCanvasFilters = supportsCanvasFilters();
const blurBuffer = make(), blurContext = blurBuffer.getContext('2d', { willReadFrequently: true });
let blurScratch = null;
// Two separable box passes approximate Gaussian blur on a small buffer.
// Clamp edges to avoid transparent/dark borders. No external dependencies.
function boxPass(src, dst, w, h, r, horizontal) {
    const major = horizontal ? w : h, minor = horizontal ? h : w;
    const step = horizontal ? 4 : w * 4, lineStep = horizontal ? w * 4 : 4, n = 2 * r + 1;
    for (let j = 0; j < minor; j++) {
        const base = j * lineStep; let red = 0, green = 0, blue = 0;
        for (let k = -r; k <= r; k++) { const i = base + clamp(k, 0, major - 1) * step; red += src[i]; green += src[i + 1]; blue += src[i + 2]; }
        for (let k = 0; k < major; k++) {
            const i = base + k * step; dst[i] = red / n; dst[i + 1] = green / n; dst[i + 2] = blue / n; dst[i + 3] = 255;
            const a = base + clamp(k - r, 0, major - 1) * step, b = base + clamp(k + r + 1, 0, major - 1) * step;
            red += src[b] - src[a]; green += src[b + 1] - src[a + 1]; blue += src[b + 2] - src[a + 2];
        }
    }
}
function paintBlurredWorld() {
    const sigma = Math.max(7, 10 * S);
    if (nativeCanvasFilters) {
        ctx.save(); ctx.filter = `blur(${sigma * D}px) saturate(62%) brightness(46%)`;
        ctx.drawImage(world, 0, 0, W, H); ctx.restore(); return;
    }
    // About one sample per four CSS pixels: keep the expensive scene sharp,
    // and only downsample the hidden background. Two blur passes are O(w*h).
    const w = Math.max(1, Math.ceil(W / 4)), h = Math.max(1, Math.ceil(H / 4));
    if (blurBuffer.width !== w || blurBuffer.height !== h) { blurBuffer.width = w; blurBuffer.height = h; blurScratch = null; }
    blurContext.imageSmoothingEnabled = true; blurContext.imageSmoothingQuality = 'high';
    blurContext.drawImage(world, 0, 0, w, h);
    const frame = blurContext.getImageData(0, 0, w, h), pixels = frame.data;
    if (!blurScratch || blurScratch.length !== pixels.length) blurScratch = new Uint8ClampedArray(pixels.length);
    const radius = Math.max(1, Math.round(sigma / 4 * 1.15));
    for (let pass = 0; pass < 2; pass++) { boxPass(pixels, blurScratch, w, h, radius, true); boxPass(blurScratch, pixels, w, h, radius, false); }
    for (let i = 0; i < pixels.length; i += 4) {
        const r = pixels[i], g = pixels[i + 1], b = pixels[i + 2], l = .213 * r + .715 * g + .072 * b;
        pixels[i] = .46 * (.62 * r + .38 * l); pixels[i + 1] = .46 * (.62 * g + .38 * l); pixels[i + 2] = .46 * (.62 * b + .38 * l);
    }
    blurContext.putImageData(frame, 0, 0);
    ctx.save(); ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high'; ctx.drawImage(blurBuffer, 0, 0, W, H); ctx.restore();
}
function draw(t) {
    ctx.setTransform(D, 0, 0, D, 0, 0);
    wc.setTransform(D, 0, 0, D, 0, 0); drawSky(wc, t); for (const f of flora) { if (f.type !== 'fern' && f.sz > 85 * S) { let color = f.type === 'lily' ? '242,138,178' : f.type === 'gold' ? '249,199,79' : f.type === 'violet' ? '123,44,191' : '217,26,36'; glow(wc, f.x, f.y - f.sz * .72, f.sz * .38, color, .25); glow(wc, f.x, f.y, f.sz * .37, color, .13); } } drawAsciiBotany(wc, t); cat(wc, eggs.cat.x, eggs.cat.y, t);
    for (const m of eggs.mice) { wc.save(); wc.translate(m.x + Math.sin(t * .65 + m.p) * 6 * S, m.y); wc.scale(m.s, m.s); mouse(wc, 0, 0, t + m.p); wc.restore(); } dragon(wc, eggs.dragon.x, eggs.dragon.y, t); fireflies(wc, t);
    // Exploration NEVER uncovers the backdrop. Only Reveal transitions to the clear world.
    if (revealAmount < .999) { ctx.fillStyle = '#050b12'; ctx.fillRect(0, 0, W, H); paintBlurredWorld(); ctx.fillStyle = 'rgba(2,7,13,.12)'; ctx.fillRect(0, 0, W, H); }
    if (revealAmount > 0) { ctx.save(); ctx.globalAlpha = revealAmount; ctx.drawImage(world, 0, 0, W, H); ctx.restore(); }
    if (revealAmount < .999) paintStone(1 - revealAmount, started);
    const vign = ctx.createRadialGradient(W * .5, H * .49, Math.min(W, H) * .32, W * .5, H * .49, Math.hypot(W, H) * .67); vign.addColorStop(0, '#02040b00'); vign.addColorStop(1, '#02040b60'); ctx.fillStyle = vign; ctx.fillRect(0, 0, W, H);
}
const revealButton = document.querySelector('#reveal'), pauseButton = document.querySelector('#pause'), restart = document.querySelector('#restart'), status = document.querySelector('#status'), hint = document.querySelector('#hint'); function begin() { if (!started) { started = true; hint.classList.add('gone'); status.textContent = 'Explore pela abertura da pedra. Reveal mostra todo o jardim.'; dirty = true; } } function updateControls() { revealButton.setAttribute('aria-pressed', String(revealed)); revealButton.querySelector('span').textContent = revealed ? 'Hide' : 'Reveal'; pauseButton.setAttribute('aria-pressed', String(paused)); pauseButton.querySelector('span').textContent = paused ? 'Resume' : 'Pause'; pauseButton.querySelector('svg').innerHTML = paused ? '<path d="m9 5 11 7-11 7Z"/>' : '<path d="M9 5v14M15 5v14" stroke-width="3"/>'; }
revealButton.onclick = () => { begin(); revealed = !revealed; dirty = true; updateControls(); status.textContent = revealed ? 'The garden is revealed.' : 'The stone is visible again.'; }; pauseButton.onclick = () => { paused = !paused; dirty = true; updateControls(); status.textContent = paused ? 'Animation paused.' : 'Animation resumed.'; }; restart.onclick = () => { time = 0; started = false; drag = null; hint.classList.remove('gone'); starEnergy.fill(0); moon.dx = moon.dy = 0; tiltX = tiltY = 0; revealed = false; revealAmount = 0; paused = reduce.matches; pointer = { x: W * .5, y: H * .44 }; stone = { ...pointer }; dirty = true; updateControls(); status.textContent = 'Garden restarted.'; };
function coords(e) { let b = canvas.getBoundingClientRect(); return { x: clamp(e.clientX - b.left, 0, W), y: clamp(e.clientY - b.top, 0, H) }; }
canvas.addEventListener('pointerdown', e => { if (drag || revealed) return; let p = coords(e); if (Math.hypot(p.x - stone.x, p.y - stone.y) > stoneRadius() * 1.12) return; drag = { id: e.pointerId, x: p.x, y: p.y, ox: stone.x - p.x, oy: stone.y - p.y }; canvas.setPointerCapture(e.pointerId); });
canvas.addEventListener('pointermove', e => { if (!drag || drag.id !== e.pointerId) return; let p = coords(e); if (!started && Math.hypot(p.x - drag.x, p.y - drag.y) < 7) return; begin(); pointer.x = clamp(p.x + drag.ox, 0, W); pointer.y = clamp(p.y + drag.oy, 0, H); dirty = true; });
for (let name of ['pointerup', 'pointercancel', 'lostpointercapture']) canvas.addEventListener(name, e => { if (drag?.id === e.pointerId) drag = null; });
canvas.addEventListener('keydown', e => { if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', ' '].includes(e.key)) { e.preventDefault(); if (e.key === ' ') { pauseButton.click(); return; } begin(); pointer.x = clamp(pointer.x + (e.key === 'ArrowRight' ? 22 : e.key === 'ArrowLeft' ? -22 : 0), 0, W); pointer.y = clamp(pointer.y + (e.key === 'ArrowDown' ? 22 : e.key === 'ArrowUp' ? -22 : 0), 0, H); dirty = true; } }); reduce.addEventListener?.('change', e => { if (e.matches) { paused = true; updateControls(); dirty = true; } });
function frame(ms) { const dt = Math.min(.05, Math.max(0, (ms - last) / 1000)); last = ms; if (!document.hidden) { if (!paused) { time += dt; dirty = true; } let m = reduce.matches ? 1 : 1 - Math.exp(-dt * 14); let tx = reduce.matches ? 0 : clamp((pointer.y - stone.y) * .006, -.19, .19), ty = reduce.matches ? 0 : clamp((pointer.x - stone.x) * .006, -.25, .25); if (Math.abs(tiltX - tx) + Math.abs(tiltY - ty) > .003) { tiltX = mix(tiltX, tx, m); tiltY = mix(tiltY, ty, m); dirty = true; } if (Math.hypot(pointer.x - stone.x, pointer.y - stone.y) > .2) { stone.x = mix(stone.x, pointer.x, m); stone.y = mix(stone.y, pointer.y, m); dirty = true; } let dest = revealed ? 1 : 0; if (Math.abs(dest - revealAmount) > .003) { revealAmount = mix(revealAmount, dest, reduce.matches ? 1 : 1 - Math.exp(-dt * 5)); dirty = true; } else if (revealAmount !== dest) { revealAmount = dest; dirty = true; } if (dirty) { draw(time); dirty = false; } } requestAnimationFrame(frame); }
new ResizeObserver(resize).observe(canvas); document.addEventListener('visibilitychange', () => { dirty = true }); updateControls(); resize(); requestAnimationFrame(frame);
