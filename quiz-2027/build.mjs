// Builds the 2027 quiz: node quiz-2027/build.mjs [path for a test copy]
//   public/2027/index.html            the page (thersvpstudio.com/2027)
//   api/_lib/quiz-2027-report.ts      the same scoring and report text for the server, which writes the email
// Edit only quiz-2027/src. A test copy also has window.jump (open it with ?go=1); the real page never does.
import fs from "node:fs";
import { transformSync } from "esbuild";
const at = (p) => new URL(p, import.meta.url), src = (f) => fs.readFileSync(at("src/" + f), "utf8");
const read = src("read.js").replace("/*WORDS*/", () => src("words.js"));
const shared = ["rig.js", "kit.js", "a26.js", "a27.js", "six.js", "data.js", "roster.js", "score.js", "match.js", null, "copy.js", "who.js", "geo.js", "ph.js"].map((f) => (f ? src(f) : read)).join("\n");
const [first, ...rest] = src("app.js").split("\n");
const app = first + "\n" + src("ink.js") + "\n" + rest.join("\n").replace("/*GLOBE*/", () => src("said.js") + src("globe.js")).replace("/*MEET*/", () => src("meet.js")).replace("/*REPORT*/", () => src("report.js"));
const mux = transformSync(fs.readFileSync(at("../node_modules/mp4-muxer/build/mp4-muxer.js"), "utf8"), { minify: true }).code.replace(/<\/script/g, "<\\/script");
const page = (test) => {
  const body = test ? app.replaceAll("/*TEST*/", "") : app.replace(/\/\*TEST\*\/[\s\S]*?\/\*TEST\*\//, "");
  const js = `${shared}\n(()=>{${body}})()`;
  return src("play.html").replace("/*LORA*/", () => fs.readFileSync(at("src/lora.woff2"), "base64")).replace("/*MUX*/", () => "/* mp4-muxer, MIT, (c) Vanilagy */" + mux).replace("/*JS*/", () => (test ? js : transformSync(js, { minifyWhitespace: true, minifySyntax: true, charset: "utf8" }).code.replace(/<\/script/g, "<\\/script")));
};
fs.mkdirSync(at("../public/2027"), { recursive: true });
fs.writeFileSync(at("../public/2027/index.html"), page(false));
if (process.argv[2]) fs.writeFileSync(process.argv[2], page(true));

// what a chat app reads when somebody pastes a friend's link (vercel.json sends only those readers here)
const FRIENDS = new Function(shared + ";return A27.map(c=>[slug(c.n),c.n])")();
fs.mkdirSync(at("../public/2027/p"), { recursive: true });
for (const [s, n] of [...FRIENDS, ["map", null]]) {
  const url = "https://thersvpstudio.com/2027/" + s, title = n ? `I will be The ${n} in 2027. Who will you be?` : "The 2027 map", d = n ? "Find out who you were in 2026, and who you will be in 2027." : "Every character from the 2027 quiz lives here. Which one are you?", og = (k, v) => `<meta property="og:${k}" content="${v}">`;
  fs.writeFileSync(at(`../public/2027/p/${s}.html`), `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${title}</title><meta name="description" content="${d}"><meta name="robots" content="noindex">${og("type", "website")}${og("site_name", "The RSVP Studio")}${og("url", url)}${og("title", title)}${og("description", d)}${og("image", `https://thersvpstudio.com/2027/p/${s}.jpg`)}${og("image:width", 1200)}${og("image:height", 630)}${og("image:alt", n ? `The ${n}` : title)}<meta name="twitter:card" content="summary_large_image"><script>location.replace("/2027/index.html?who=${s}")</script></head><body><a href="${url}">${title}</a></body></html>\n`);
}

// the server's copy: words, numbers and the report, without the drawings (only each character's colour)
const colours = new Function(shared + ";return Object.fromEntries([...FIVE,...Y26,...Y27].map(c=>[c.name.slice(4),c.bg]))")();
const places = new Function(src("geo.js") + ";return Object.keys(PL)")();
const parts = new Function(src("ph.js") + ";return Object.keys(PHP)")();
const topics = new Function(read + ";return Object.fromEntries(TOPICS.map(t=>[t[0],t[1]]))")();
fs.writeFileSync(at("../api/_lib/quiz-2027-report.ts"), `// @ts-nocheck
/* eslint-disable */
// Made by quiz-2027/build.mjs from quiz-2027/src. Do not edit here.
${["data.js", "roster.js", "score.js", "match.js", "copy.js", "who.js"].map(src).join("\n")}
const BG=${JSON.stringify(colours)},TOPIC=${JSON.stringify(topics)},C=n=>({bg:BG[n]});
${src("report.js")}
const pic=(n,role)=>\`<img src="https://thersvpstudio.com/2027/mail/\${slug(n)}.gif" width="\${role=='hero'?150:112}" alt="The \${n}" style="display:block;width:\${role=='hero'?150:112}px;max-width:100%;height:auto;border:0;">\`;
const five=v=>Number.isInteger(v)&&v>=0&&v<5,PLACES=new Set(${JSON.stringify(places)});
// the same answers give the same person here and on the page. null when the answers are not possible
function read({a,b,topics}){
 if(!Array.isArray(a)||a.length!==7||!a.every(five)||!Array.isArray(b)||b.length!==5||!b.slice(1).every(five))return null;
 let T=null,b0=b[0];
 if(!five(b0)){if(!Array.isArray(topics)||!topics.length||topics.length>8||!topics.every(n=>typeof n=='string'&&Object.hasOwn(TOPIC,n)))return null;T=[...topics];b0=SC.typed(T)}
 const B=[b0,...b.slice(1)],y=SC.year26(a),w=SC.year27(y.z,B);return{B,T,y,w}
}
/** The countries and the provinces somebody can choose for the map. */
export const QUIZ_PLACES:Set<string>=PLACES;
export const QUIZ_PARTS=new Set<string>(${JSON.stringify(parts)});
type Answers={a:unknown;b:unknown;topics?:unknown};
/** The email for one set of answers. Nothing a person typed reaches this. */
export function quizReport(d:Answers):{subject:string;preview:string;html:string;was:string;me:string}|null{
 const r=read(d);return r&&{...makeReport({a:d.a,b:r.B,topics:r.T?.map(n=>TOPIC[n])},pic),was:R26[r.y.k][0],me:A27[r.w.k].n};
}
/** The same report, with a dark block on top that asks them to confirm their place for January 1. known: this email is in the match already, so what they just wrote was not saved. */
export function quizConfirm(d:Answers,link:string,day:string,known=false):{subject:string;html:string}|null{
 const r=read(d);if(!r)return null;
 const top=({T,N})=>T(known?'You’re already in the match':'Confirm your letter',28,'#ffffff')+\`<p style="font-family:Lora,Georgia,'Times New Roman',serif;margin:10px 0 20px;font-size:17px;line-height:1.45;font-weight:500;color:#dcdbf2 !important;">\${known?'You joined before with this email, so the letter and photo you just added were not saved. You can add or change them on your page.':'It goes out on '+day+', once you confirm.'}</p><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" bgcolor="#ffd36b" style="background:#ffd36b;border-radius:40px;"><a href="\${link}" style="font-family:Lora,Georgia,'Times New Roman',serif;display:block;padding:19px 20px;font-size:19px;font-weight:700;color:\${N} !important;text-decoration:none;">\${known?'Open my page':'Confirm my letter'}</a></td></tr></table><p style="font-family:Lora,Georgia,'Times New Roman',serif;margin:14px 0 0;font-size:14px;line-height:1.45;font-weight:500;color:#c9c8e6 !important;text-align:center;">\${known?'We delete everything on January&nbsp;31.':'Not you? Ignore this. We delete it on January&nbsp;5.'}</p>\`;
 return makeReport({a:d.a,b:r.B,topics:r.T?.map(n=>TOPIC[n])},pic,{top,subject:known?'You’re already in the match':'Confirm your letter',pre:known?'Open your page to see or change your letter and photo.':'It goes out on '+day+', once you confirm.'});
}
/** What the matchmaker needs to know about one person, worked out from the answers. */
export function quizPerson(d:Answers&{country:unknown}):{country:string;me:string;t:number[]}|null{
 const r=read(d);return r&&typeof d.country=='string'&&PLACES.has(d.country)?{country:d.country,me:A27[r.w.k].n,t:r.w.t.map(x=>+x.toFixed(3))}:null;
}
/** The colour of one character, and its short web name. */
/** Every character of 2027, the way it is written in an address. */
export const QUIZ_ME:string[]=R27.map(r=>slug(r[0]));
export const quizLook=(n:string):{bg:string;slug:string}=>({bg:BG[n]??'#ffd36b',slug:slug(n)});
/** Their character, the character they match, and a country that exists. */
export function quizPlace(d:Answers&{country:unknown}):{country:string;me:string;good:string}|null{
 const r=read(d);return r&&typeof d.country=='string'&&PLACES.has(d.country)?{country:d.country,me:A27[r.w.k].n,good:A27[matchOf(r.w)].n}:null;
}
`);
console.log("page", (fs.statSync(at("../public/2027/index.html")).size / 1024) | 0, "KB");
