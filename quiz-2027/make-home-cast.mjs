// The characters on the homepage band (src/pages/home/components/QuizBand.tsx): node quiz-2027/make-home-cast.mjs
// Takes only the five people of the share picture out of the quiz's own drawings, so the homepage doesn't load the rest.
import fs from "node:fs"; import { build } from "esbuild";
const at = (p) => new URL(p, import.meta.url).pathname, src = (f) => fs.readFileSync(at("src/" + f), "utf8");
const CAST = ["Runner", "Learner", "Traveler", "Kind One", "Dancer"], all = new Function(["rig.js", "kit.js", "a26.js", "a27.js"].map(src).join("\n") + ";return Y27")();
// helpers that a26.js and a27.js keep between their characters
const helpers = (f) => src(f).split("\n").filter((l) => /^(const|let|function) /.test(l) && !/^const Y2\d=\[/.test(l)).join("\n");
const cast = CAST.map((n) => all.find((c) => c.name === "The " + n).draw.toString().replace(/^draw/, "function")).join(",\n");
const out = await build({ stdin: { contents: `${src("rig.js")}\n${src("kit.js")}\n${helpers("a26.js")}\n${helpers("a27.js")}\nexport const cast=[${cast}];`, loader: "js" }, bundle: true, minify: true, format: "esm", target: "es2020", write: false,
  banner: { js: "/* eslint-disable */\n// Made by quiz-2027/make-home-cast.mjs from the quiz's own characters. Do not edit by hand." } });
fs.writeFileSync(at("../src/pages/home/components/quizCast.js"), out.outputFiles[0].text);
console.log(out.outputFiles[0].text.length, "bytes");
