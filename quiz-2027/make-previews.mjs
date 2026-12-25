// The pictures people see when the link is pasted in a chat: node quiz-2027/make-previews.mjs <work folder>
// One general card and one for each 2027 character, 1200x630. The middle square holds everything that
// matters, because WhatsApp and others often crop to it.
import fs from "node:fs"; import { execFileSync as run } from "node:child_process";
const at = (p) => new URL(p, import.meta.url).pathname, src = (f) => fs.readFileSync(at("src/" + f), "utf8"), W = process.argv[2];
const Q = new Function(["rig.js", "kit.js", "a26.js", "a27.js", "six.js", "data.js", "roster.js", "copy.js", "who.js"].map(src).join("\n") + ";return{ALL:[...FIVE,...Y26,...Y27],A27,slug}")();
const N = "#25265e", C = (n) => Q.ALL.find((c) => c.name == "The " + n), T = { Dancer: 0.3, "Famous One": 3, "Creative One": 2, Traveler: 3.4 };
const who = (n, x, h, cls = "", bottom = 26) => `<div class="c ${cls}" style="left:${x}px;height:${h}px;width:${(h * 400) / 430}px;bottom:${bottom}px">${C(n).draw(T[n] ?? 1.2)}</div>`;
const ink = (bg) => (bg == N ? "#fff" : N);
const general = `<section style="background:#ffd36b;color:${N}"><h1 style="font-size:78px;top:44px">Who will you be<br>in 2027?</h1>${who("Runner", 118, 330, "", 14)}${who("Learner", 358, 350, "", 14)}${who("Traveler", 600, 400, "", 14)}${who("Rich One", 846, 350, "", 14)}${who("Dancer", 1080, 330, "", 14)}</section>`;
const card = (n) => { const bg = C(n).bg, size = Math.min(100, Math.floor(1130 / (n.length + 4))), side = Q.A27.map((c) => c.n).filter((m) => m != n && C(m).bg != bg), i = Q.A27.findIndex((c) => c.n == n);
  return `<section class="${bg == N ? "dk" : ""}" style="background:${bg};color:${ink(bg)}"><h2>In 2027, I will be</h2><h1 style="font-size:${size}px;top:${Math.round(136 - size * 0.58)}px">The ${n}</h1>${who(side[(i * 5 + 2) % side.length], 170, 330, "s")}${who(side[(i * 7 + 9) % side.length], 1030, 330, "s")}<b class="q" style="left:170px">?</b><b class="q" style="left:1030px">?</b>${who(n, 600, n == "Free One" ? 350 : 420, "", 56)}<p>Who will you be?</p></section>`; };
const cards = [["preview", general], ...Q.A27.map((c) => [Q.slug(c.n), card(c.n)])];
fs.mkdirSync(at("../public/2027/p"), { recursive: true });
for (let k = 0; k < cards.length; k += 7) {
  const part = cards.slice(k, k + 7), html = `${W}/previews-${k}.html`, png = `${W}/previews-${k}.png`;
  fs.writeFileSync(html, `<meta charset=utf8><link href="https://fonts.googleapis.com/css2?family=Lora:wght@600;700&display=block" rel=stylesheet><style>*{margin:0;box-sizing:border-box}body{width:1200px}section{position:relative;width:1200px;height:630px;overflow:hidden;font-family:Lora,Georgia,serif;text-align:center}h1,h2,p{position:absolute;left:0;right:0;font-weight:700;letter-spacing:-.015em;line-height:1.02}h2{top:30px;font-size:46px}p{bottom:16px;font-size:46px}.c{position:absolute;transform:translateX(-50%)}.c svg{width:100%;height:100%;display:block;overflow:visible}.s{filter:brightness(0);opacity:.13}.dk .s{filter:brightness(0) invert(1);opacity:.16}.q{position:absolute;bottom:112px;transform:translateX(-50%);font-size:124px;line-height:1;opacity:.95;color:#fff}.n{font-family:Lora;font-weight:700;text-anchor:middle}</style>${part.map((c) => c[1]).join("")}`);
  run("/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", ["--headless=new", "--hide-scrollbars", "--user-data-dir=" + W + "/chr-prev", "--virtual-time-budget=6000", `--window-size=1200,${630 * part.length}`, "--screenshot=" + png, "file://" + html], { stdio: "ignore" });
  part.forEach(([name], i) => run("ffmpeg", ["-v", "error", "-y", "-i", png, "-vf", `crop=1200:630:0:${630 * i}`, "-q:v", "2", at(`../public/2027/${name == "preview" ? "" : "p/"}${name}.jpg`)]));
}
console.log(cards.length, "cards");
