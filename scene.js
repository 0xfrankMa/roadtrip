// The living scene behind the first screen: the van drives, evening comes as you scroll, and it parks by the lake.
// Day is a short silent loop (CLIPS), dusk a change of its colours, night a still picture with moving fire, water and lights.
// No WebGL, "reduce motion", a data saver, or ?still=1: still pictures instead, nothing breaks. A clip that does not play: its first picture stays.
(function () {
// To put in other recordings, change the file. tall = phone, wide = desktop. Muted, seamless, no sound track, under 3 MB.
var CLIPS = { tall: "media/day_tall.mp4", wide: "media/day_wide.mp4" };
var STILL = { tall: ["img/day_tall.webp", "img/night_tall.webp", "img/dusk_tall.png"], wide: ["img/day_wide.webp", "img/night_wide.webp", "img/dusk_wide.png"] };
// size of the day and night pictures; low = where the van's wheels stand (0 top, 1 bottom), kept above the buttons on a phone; x = what stays in when the sides are cut
var SIZE = { tall: [[720, 1558], [1156, 2150]], wide: [[1600, 900], [1920, 1080]] }, LOW = { tall: [.785, .75], wide: [.8, .95] }, SIDE = { tall: [.5, .68], wide: [.5, .85] };
// picture of the night -> the camp's own pixels (scale, move x, move y)
var CAMP = { tall: [1, 0, -430], wide: [1 / .72, -1510.67, -288] };

var trip = document.getElementById("trip"), stage = document.getElementById("stage"), cv = document.getElementById("gl");
var caps = Array.from(stage.querySelectorAll(".cap")), pics = Array.from(stage.querySelectorAll(".pic0"));
var saver = navigator.connection && navigator.connection.saveData;
var calm = matchMedia("(prefers-reduced-motion:reduce)").matches || /[?&]still=1/.test(location.search) || saver;
var flip = /[?&]a=phone\b/.test(location.search), light = flip ? 1 : 0, shown = "";   // light: 0 day, 1 night

function clamp(x) { return Math.max(0, Math.min(1, x)); }
function ease(a, b, x) { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); }
function progress() { var r = trip.getBoundingClientRect(); return clamp(-r.top / Math.max(1, r.height - innerHeight)); }
// the day passes as you scroll. Opened (or sent ahead) into the night: morning comes first, then the same day
function target() { var p = progress(); return Math.max(.4 * ease(.26, .48, p) + .6 * ease(.62, .8, p), flip ? 1 - ease(.06, .24, p) : 0); }
function shape() { return stage.clientWidth > stage.clientHeight ? "wide" : "tall"; }
function box(n, W, H) {             // left, top, width, height of the day (0) or night (1) picture on the screen
  var k = shape(), z = SIZE[k][n], s = Math.max(W / z[0], H / z[1]), w = z[0] * s, h = z[1] * s, y = k === "tall" ? H - 165 - h * LOW[k][n] : (H - h) * LOW[k][n];
  return [(W - w) * SIDE[k][n], Math.max(H - h, Math.min(0, y)), w, h];
}
function paint() {                  // text and the still pictures, also used without WebGL
  var n = Math.min(caps.length - 1, Math.floor(progress() * caps.length * .999)), W = stage.clientWidth, H = stage.clientHeight, key = shape() + W + "x" + H;
  caps.forEach(function (c, i) { c.classList.toggle("on", i === n); });
  stage.classList.toggle("night", light > .3);
  stage.style.setProperty("--k", ease(.68, .96, light).toFixed(3)); stage.style.setProperty("--v", ease(.15, .4, light).toFixed(3));
  document.body.classList.toggle("riding", trip.getBoundingClientRect().bottom > 90); document.body.classList.toggle("dark", light > .3);
  if (key !== shown) { shown = key; pics.forEach(function (e, i) { var b = box(i, W, H); e.style.backgroundImage = "url(" + STILL[shape()][i] + ")"; e.style.backgroundSize = b[2] + "px " + b[3] + "px"; e.style.backgroundPosition = b[0] + "px " + b[1] + "px"; }); }
}
window.trip = { flip: function () { flip = target() < .5; if (calm) { light = target(); paint(); } return flip; } };

var FS = [
"precision highp float;",
"uniform sampler2D D,N,Q;uniform vec4 a,b;uniform vec3 m;uniform float H,q,t,k;uniform vec2 zn;",
"float dn(float a,float b,float x){return 1.-smoothstep(a,b,x);}",
"float blob(vec2 p,vec2 c,float r){vec2 d=(p-c)/r;return exp(-dot(d,d)*2.);}",
"float rnd(float n){return fract(sin(n*91.7)*4375.5);}",
"vec3 camp(vec2 u){",               // the camp's fixed places are pixels of the camp picture
" vec2 p=u*zn*m.x+m.yz,z=vec2(836.,743.);",
" float ze=blob(p,z,46.),lo=640.+max(0.,p.x-760.)*.7,wa=smoothstep(440.,480.,p.y)*dn(lo-20.,lo,p.y)*smoothstep(430.,500.,p.x)*(1.-min(1.,ze*3.));",
" vec2 w=u;w.x+=wa*sin(p.y*.17+sin(p.x*.011+t*.3)*1.6+t*1.2)*2./m.x/zn.x;",
" vec3 o=texture2D(N,w).rgb;",
" o+=wa*.013*sin(p.y*.24+sin(p.x*.017-t*.4)*2.+t*1.5);",
" float f=.5+.25*sin(t*7.3)+.15*sin(t*12.7+1.)+.1*sin(t*3.1);",
" o+=vec3(1.,.55,.2)*(blob(p,vec2(760.,908.),95.)*.2+blob(p,vec2(900.,900.),130.)*.13)*f;",
" o+=vec3(1.,.8,.45)*blob(p,vec2(355.,662.),110.)*.1*(.5+.5*sin(t*1.4));",
" o+=vec3(1.,.95,.75)*blob(p,z,90.)*.22*(.5+.5*sin(t*.9));",
" for(int i=0;i<12;i++){float n=float(i);",      // fireflies
"  vec2 c=vec2(480.+rnd(n)*640.+sin(t*.31+n*2.)*46.,640.+rnd(n+20.)*520.+cos(t*.27+n)*34.);",
"  o+=vec3(1.,.86,.45)*blob(p,c,5.5)*(.5+.5*sin(t*(.8+rnd(n+7.))+n*3.));}",
" return o;}",
"void main(){vec2 p=vec2(gl_FragCoord.x/q,H-gl_FragCoord.y/q);vec3 o=vec3(0.);",
" if(k<.96){vec2 u=(p-a.xy)/a.zw;o=texture2D(D,u).rgb;",
"  o=mix(o,min(vec3(1.),o*texture2D(Q,u).rgb*3.),smoothstep(.0,.38,k));",      // the colours the same road has at dusk
"  o=mix(o,o*vec3(.13,.15,.26)+vec3(.03,.05,.10),smoothstep(.42,.74,k));}",
" if(k>.66)o=mix(o,camp((p-b.xy)/b.zw)*1.16,smoothstep(.68,.96,k));",
" gl_FragColor=vec4(o,1.);}"
].join("\n");

function start() {
  var gl = cv.getContext("webgl", { alpha: false, antialias: false, powerPreference: "low-power" }); if (!gl) return false;
  function sh(type, src) { var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; }
  var pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, "attribute vec2 v;void main(){gl_Position=vec4(v,0.,1.);}")); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS));
  gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(pr)); gl.useProgram(pr);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  var v = gl.getAttribLocation(pr, "v"); gl.enableVertexAttribArray(v); gl.vertexAttribPointer(v, 2, gl.FLOAT, false, 0, 0);
  var u = {}; "D N Q a b m H q t k zn".split(" ").forEach(function (n) { u[n] = gl.getUniformLocation(pr, n); });
  function put(unit, src) { gl.activeTexture(gl.TEXTURE0 + unit); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, src); }
  [0, 1, 2].forEach(function (i) { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]].forEach(function (p) { gl.texParameteri(gl.TEXTURE_2D, p[0], p[1]); }); });
  gl.uniform1i(u.D, 0); gl.uniform1i(u.N, 1); gl.uniform1i(u.Q, 2);

  var now = null, sets = {};
  function load(k) {                // the pictures and the clip for this shape of screen; the other one only if the phone is turned
    if (now) now.clip.pause();
    var s = sets[k]; if (s) { now = s; s.fresh = true; return; }
    s = now = sets[k] = { im: [], got: 0, live: false, fresh: false, clip: document.createElement("video") };
    STILL[k].forEach(function (src, i) { var im = s.im[i] = new Image(); im.onload = function () { s.got++; s.fresh = true; }; im.src = src; });
    var c = s.clip; c.muted = c.defaultMuted = c.loop = c.playsInline = true; c.setAttribute("muted", ""); c.setAttribute("playsinline", ""); c.preload = "auto"; c.disableRemotePlayback = true;
    c.style.cssText = "position:absolute;width:2px;height:2px;opacity:0;pointer-events:none"; stage.appendChild(c);     // some phones only play a clip that is in the page
    c.addEventListener("timeupdate", function () { if (c.currentTime > 0) s.live = true; }); c.src = CLIPS[k];
    if (c.requestVideoFrameCallback) { var tick = function () { s.next = true; c.requestVideoFrameCallback(tick); }; c.requestVideoFrameCallback(tick); }
  }
  ["touchend", "click"].forEach(function (e) { addEventListener(e, function () { if (now && light < .96 && seen && now.clip.paused) now.clip.play().catch(function () {}); }, { passive: true }); });   // a phone on low power waits for a touch

  var seen = true, last = 0, clock = 0, at = -1;
  function rest() { if (now && !now.clip.paused) now.clip.pause(); }
  if ("IntersectionObserver" in window) new IntersectionObserver(function (e) { seen = e[0].isIntersecting; if (seen) { last = 0; wake(); } else rest(); }).observe(trip);
  document.addEventListener("visibilitychange", function () { if (document.hidden) rest(); else { last = 0; wake(); } });
  var asked = false; function wake() { if (!asked) { asked = true; requestAnimationFrame(frame); } }
  function frame(ms) {
    asked = false; if (!seen || document.hidden) return; wake();
    var dt = last ? Math.min(.05, (ms - last) / 1000) : .016; last = ms; clock += dt;
    var to = target(), far = to - light; light += Math.sign(far) * Math.min(Math.abs(far), dt * Math.max(.05, Math.min(.36, Math.abs(far) * 3)));      // never faster than about three seconds from day to night
    paint();
    var k = shape(); if (!now || now !== sets[k]) load(k); var s = now, c = s.clip; if (s.got < 3) return;
    if (s.fresh) { s.fresh = false; s.im.forEach(function (im, i) { put(i, im); }); at = -1; }
    if (light < .96) { if (c.paused && !s.asking) { s.asking = true; c.play().then(function () { s.asking = false; }, function () { setTimeout(function () { s.asking = false; }, 3000); }); }
      if (s.live && c.readyState > 1 && (c.requestVideoFrameCallback ? s.next : c.currentTime !== at)) { s.next = false; at = c.currentTime; put(0, c); } }
    else if (!c.paused) c.pause();
    var W = stage.clientWidth, H = stage.clientHeight, q = Math.min(devicePixelRatio || 1, 1.75), pw = Math.round(W * q), ph = Math.round(H * q);
    if (cv.width !== pw || cv.height !== ph) { cv.width = pw; cv.height = ph; gl.viewport(0, 0, pw, ph); }
    gl.uniform4fv(u.a, box(0, W, H)); gl.uniform4fv(u.b, box(1, W, H)); gl.uniform3fv(u.m, CAMP[k]); gl.uniform2fv(u.zn, SIZE[k][1]);
    gl.uniform1f(u.H, H); gl.uniform1f(u.q, q); gl.uniform1f(u.t, clock % 1000); gl.uniform1f(u.k, light);
    gl.drawArrays(gl.TRIANGLES, 0, 3); cv.style.opacity = 1;
  }
  cv.addEventListener("webglcontextlost", function () { seen = false; cv.style.opacity = 0; calm = true; still(); });
  // the still picture is on the screen first, then the rest is fetched
  if (document.readyState === "complete") wake(); else { addEventListener("load", wake); }
  return true;
}
function still() { function go() { light = target(); paint(); } addEventListener("scroll", go, { passive: true }); addEventListener("resize", go); go(); }

paint();
var ok = false;
if (!calm) try { ok = start(); } catch (e) { console.warn("scene: still pictures instead,", e.message); }
if (!ok) { calm = true; still(); }
})();
