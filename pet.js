// "Bring your pet along": the visitor's photo appears in the van's rear window, their pet's name on the plate.
// Everything happens on the visitor's own device. The photo is never sent, stored or logged. Do not add an upload here.
// Uses track() from index.html, so load this file after the main script.
(function () {
var cv = document.getElementById("petpic"), x = cv.getContext("2d"), $ = function (i) { return document.getElementById(i); };
var CROP = { x: 400, y: 690, s: 640 };                                   // the square of hero.webp shown here, in its own pixels
var WIN = [[627, 1018], [829, 1018], [834, 1089], [622, 1089]];          // rear window
var PLATE = { x: 682, y: 1193, w: 94, h: 25 };                           // number plate
var S = cv.width / CROP.s, hero = new Image(), pet = null, zoom = 1, dx = 0, dy = 0, sent = {};
function once(n) { if (!sent[n]) { sent[n] = 1; track(n); } }
function name() { return $("petname").value.toUpperCase().replace(/[^\p{L}\p{N} '-]/gu, "").trim().slice(0, 10); }
function pathWin() { x.beginPath(); WIN.forEach(function (p) { x.lineTo(p[0], p[1]); }); x.closePath(); }

function draw() {
  if (!hero.naturalWidth) return;
  x.setTransform(S, 0, 0, S, -CROP.x * S, -CROP.y * S);
  x.drawImage(hero, 0, 0, 1170, 1330);
  if (pet) {
    x.save(); pathWin(); x.clip();
    var w = 212, h = 71, k = Math.max(w / pet.width, h / pet.height) * zoom, pw = pet.width * k, ph = pet.height * k;
    var mx = (pw - w) / 2, my = (ph - h) / 2;                            // the photo always fills the window
    dx = Math.max(-mx, Math.min(mx, dx)); dy = Math.max(-my, Math.min(my, dy));
    x.drawImage(pet, 728 - pw / 2 + dx, 1053.5 - ph / 2 + dy, pw, ph);
    x.globalAlpha = .16; x.fillStyle = "#ffcf7a"; x.fillRect(600, 1000, 260, 110);   // the van's warm light
    x.globalAlpha = .14; x.drawImage(hero, 0, 0, 1170, 1330);                         // a little sky left on the glass
    x.restore();
    x.save(); pathWin(); x.lineWidth = 3; x.strokeStyle = "#3a3f45"; x.lineJoin = "round"; x.stroke(); x.restore();
  }
  var n = name();
  if (n) {
    x.fillStyle = "#1d1c17"; x.fillRect(PLATE.x, PLATE.y, PLATE.w, PLATE.h);
    x.strokeStyle = "#a87a16"; x.lineWidth = 1.2; x.strokeRect(PLATE.x + 2, PLATE.y + 2, PLATE.w - 4, PLATE.h - 4);
    x.fillStyle = "#fbb51b"; x.textAlign = "center"; x.textBaseline = "middle"; x.font = "700 15px ui-monospace,Menlo,Consolas,monospace";
    x.fillText(n, PLATE.x + PLATE.w / 2, PLATE.y + PLATE.h / 2 + 1, PLATE.w - 12);
  }
}
hero.onload = draw; hero.src = "img/hero.webp";

$("petfile").onchange = function () {
  var f = this.files[0]; if (!f) return;
  var url = URL.createObjectURL(f), im = new Image();
  $("petmsg").textContent = "";
  im.onload = function () {
    var k = Math.min(1, 1400 / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement("canvas");   // big phone photos are shrunk first
    c.width = Math.max(1, Math.round(im.naturalWidth * k)); c.height = Math.max(1, Math.round(im.naturalHeight * k));
    c.getContext("2d").drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(url);
    pet = c; zoom = 1; dx = dy = 0; $("petzoom").value = 1; $("pettools").hidden = false; $("petlabel").textContent = "Choose another photo";
    draw(); once("pet_photo");
  };
  im.onerror = function () { URL.revokeObjectURL(url); $("petmsg").textContent = "That photo wouldn't open. Try a JPG or PNG."; };
  im.src = url; this.value = "";
};
$("petname").oninput = draw;
$("petzoom").oninput = function () { zoom = +this.value; draw(); };
var from = null;
cv.addEventListener("pointerdown", function (e) { if (!pet) return; from = [e.clientX, e.clientY]; cv.setPointerCapture(e.pointerId); });
cv.addEventListener("pointermove", function (e) {
  if (!from) return; var r = CROP.s / cv.clientWidth;
  dx += (e.clientX - from[0]) * r; dy += (e.clientY - from[1]) * r; from = [e.clientX, e.clientY]; draw();
});
["pointerup", "pointercancel"].forEach(function (t) { cv.addEventListener(t, function () { from = null; }); });

$("petsave").onclick = function () {
  cv.toBlob(function (b) {
    if (!b) return; once("pet_save");
    var f = new File([b], "on-the-road.png", { type: "image/png" });
    if (navigator.canShare && navigator.canShare({ files: [f] }) && matchMedia("(pointer:coarse)").matches) { navigator.share({ files: [f] }).catch(function () {}); return; }
    var a = document.createElement("a"), u = URL.createObjectURL(b); a.href = u; a.download = f.name; a.click(); setTimeout(function () { URL.revokeObjectURL(u); }, 5000);
  }, "image/png");
};
$("petwant").onclick = function () { once("pet_want"); this.disabled = true; $("petmsg").textContent = "Thank you. That helps us decide whether to make it."; };
})();
