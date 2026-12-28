import { quizLook } from "./quiz-2027-report.js";
import { ROUNDS } from "./quiz-2027-meet.js";

// The emails of the match: "here is your match", "not this time", "you both said yes", "your other friend said yes too",
// and "your handle was taken off".
// Same look as the quiz: one colour, one character, one button. Nobody else's handle is ever written in an
// email: it is only on the page behind the link, so a forwarded email gives nothing away.

const SITE = "https://thersvpstudio.com", NAVY = "#25265e", PAIR = "#e6defa", SERIF = "font-family:Lora,Georgia,'Times New Roman',serif;";
const and = (l: string[]) => (l.length < 2 ? l.join("") : `${l.slice(0, -1).join(", ")} and ${l[l.length - 1]}`);

// no lone word on a last line, and no date split over two lines
const tidy = (t: string) => t.replace(/January (\d)/g, "January&nbsp;$1").replace(/ (\S+) (\S+)$/, " $1&nbsp;$2");

function mail(o: { bg: string; who: string[]; lead: string; title: string; text: string; button: string; link: string; foot: string; why?: string; widths?: number[]; /** our name in a dark band on top, for somebody who may have forgotten us */ band?: string; /** when, and what happens then: under the button */ steps?: [string, string][]; /** right above the button */ by?: string }) {
  const many = o.who.length > 1, bg = many ? PAIR : o.bg, ink = bg === NAVY ? "#ffffff" : NAVY, size = o.who.length > 2 ? 112 : many ? 168 : 190;
  // one character stands on its own colour. Two or three stand together, so those pictures all share one colour (mail/pair)
  const art = o.who.map((n, i) => { const w = o.widths?.[i] ?? size; return `<td align="center" valign="bottom" style="padding:0;font-size:0;line-height:0;"><img src="${SITE}/2027/mail/${many ? "pair/" : ""}${quizLook(n).slug}.gif" width="${w}" alt="The ${n}" style="display:block;width:${w}px;max-width:100%;height:auto;border:0;"></td>`; }).join("");
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"><meta name="supported-color-schemes" content="light"><title>${o.title}</title><link href="https://fonts.googleapis.com/css2?family=Lora:wght@500;700&amp;display=swap" rel="stylesheet"><style>:root{color-scheme:light only}@media only screen and (max-width:520px){.out{padding:0!important}.px{padding-left:24px!important;padding-right:24px!important}}</style></head><body style="margin:0;padding:0;background:#e9e8f5;" bgcolor="#e9e8f5"><div style="display:none;max-height:0;overflow:hidden;opacity:0;">${o.text}</div><table role="presentation" width="100%" cellpadding="0" cellspacing="0" bgcolor="#e9e8f5" style="background:#e9e8f5;"><tr><td class="out" align="center" style="padding:24px 12px;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;">
${o.band ? `<tr><td class="px" bgcolor="#000727" style="background:#000727;padding:22px 32px;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td valign="middle"><a href="${SITE}/2027"><img src="${SITE}/brand/logotype-white.png" width="124" alt="The RSVP Studio" style="display:block;width:124px;height:auto;border:0;"></a></td><td valign="middle" align="right" style="${SERIF}font-size:18px;line-height:1.25;font-weight:700;color:#ffd36b !important;">${o.band}</td></tr></table></td></tr>` : ""}
<tr><td class="px" bgcolor="${bg}" style="background:${bg};padding:28px 32px 20px;">${o.band ? "" : `<a href="${SITE}/2027"><img src="${SITE}/brand/logotype-${ink === NAVY ? "dark" : "white"}.png" width="84" alt="The RSVP Studio" style="display:block;width:84px;height:auto;border:0;margin:0 0 28px;"></a>`}<p style="${SERIF}margin:0;font-size:18px;line-height:1.3;font-weight:700;color:${ink} !important;">${o.lead}</p><p style="${SERIF}margin:6px 0 0;font-size:42px;line-height:1.04;font-weight:700;letter-spacing:-.02em;color:${ink} !important;">${o.title}</p>${art ? `<table role="presentation" align="center" cellpadding="0" cellspacing="0" style="margin:22px auto 0;"><tr>${art}</tr></table>` : ""}</td></tr>
<tr><td class="px" bgcolor="#ffffff" style="background:#ffffff;padding:30px 32px 32px;"><p style="${SERIF}margin:0 0 22px;font-size:19px;line-height:1.45;font-weight:500;color:${NAVY} !important;">${tidy(o.text)}</p>${o.by ? `<p style="${SERIF}margin:0 0 16px;font-size:18px;line-height:1.4;font-weight:700;color:${NAVY} !important;text-align:center;">${tidy(o.by)}</p>` : ""}<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" bgcolor="${NAVY}" style="background:${NAVY};border-radius:40px;"><a href="${o.link}" style="${SERIF}display:block;padding:19px 20px;font-size:19px;font-weight:700;color:#ffffff !important;text-decoration:none;">${o.button}</a></td></tr></table><p style="${SERIF}margin:16px 0 0;font-size:14px;line-height:1.45;font-weight:500;color:#5a5b85 !important;text-align:center;">${o.foot}</p>${(o.steps ?? []).length ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:26px 0 0;">${o.steps!.map(([when, then]) => `<tr><td style="${SERIF}border-top:1px solid #dcdbf0;padding:13px 0 14px;"><p style="margin:0;font-size:15px;line-height:1.35;font-weight:700;color:#5a5b85 !important;">${tidy(when)}</p><p style="margin:3px 0 0;font-size:18px;line-height:1.4;font-weight:500;color:${NAVY} !important;">${tidy(then)}</p></td></tr>`).join("")}</table>` : ""}</td></tr>
<tr><td class="px" bgcolor="#000727" style="background:#000727;padding:24px 32px 28px;"><p style="margin:0;font-family:-apple-system,Helvetica,Arial,sans-serif;font-size:13px;line-height:1.7;color:#c9c8e6 !important;">${o.why ?? `You get this because you joined the 2027 match at thersvpstudio.com/2027. We delete everything on January&nbsp;31. <a href="${o.link}" style="color:#c9c8e6 !important;text-decoration:underline;">Leave the match</a>`}<br>The RSVP Studio, a Huna Creatives brand, Philippines</p></td></tr>
</table></td></tr></table></body></html>`;
}

/** match: your letter is here · none · both: you both said yes · third: the other friend too · wait: you have not confirmed · nudge: you have not answered */
export type MailKind = "match" | "none" | "both" | "third" | "wait" | "nudge";
/** kind: what this group is. others: their characters. */
export function meetMail(what: MailKind, d: { round: number; kind: "date" | "friend"; me: string; others: string[]; link: string }): { subject: string; html: string } {
  const r = ROUNDS.find((x) => x.round === d.round) ?? ROUNDS[0], more = ROUNDS.find((x) => x.round === d.round + 1), names = d.others.map((n) => `The ${n}`), many = d.others.length > 1, all = many ? "all" : "both";
  if (what === "both") {
    return {
      subject: `You ${all} said yes`,
      html: mail({ bg: quizLook(d.others[0] ?? d.me).bg, who: [d.me, ...d.others], lead: "Good news", title: many ? "All of you said yes" : "You both said yes", text: `${and(["You", ...names])} can say hello now. Open your page to see who wrote to you.`, button: "See who it is", link: d.link, foot: "Meet in a public place the first time, and tell a friend where you are." }),
    };
  }
  if (what === "third") {
    return {
      subject: "Your other friend said yes too",
      html: mail({ bg: PAIR, who: [d.me, ...d.others], lead: "More good news", title: "All of you said yes", text: `${and(["You", ...names])} can all say hello now. Open your page to see how.`, button: "See who it is", link: d.link, foot: "Meet in a public place the first time, and tell a friend where you are." }),
    };
  }
  if (what === "none") {
    return {
      subject: "About your match",
      html: mail({ bg: quizLook(d.me).bg, who: [d.me], lead: d.round === 1 ? "Happy New Year" : "About your match", title: more ? "Not yet" : "Not this time", text: more ? `Nobody was the right fit yet. You’re still in, and we look again on ${more.day}.` : "Nobody was the right fit this time. Thank you for playing.", button: more ? "Bring a friend" : "Open my page", link: d.link, foot: more ? "More people means a better match." : "We delete your details on January 31." }),
    };
  }
  if (what === "wait") {
    return {
      // a day later people have forgotten us: who we are, what they did, what happens next, and until when
      subject: "Your 2027 match letter isn’t sent yet",
      html: mail({ band: "The 2027 quiz", bg: quizLook(d.me).bg, who: [d.me], lead: `Remember The ${d.me}?`, title: "Your letter isn’t sent&nbsp;yet",
        text: `That was you in our 2027 quiz. Then you wrote a letter to ${d.kind === "friend" ? "a pen pal" : "someone"} you haven’t met. It’s still with us, and it needs one tap from you before we can send it.`,
        steps: [[`${r.day}, 8 PM`, `If we find your ${d.kind === "friend" ? "pen pal" : "match"}, you read each other’s letters.`], ["If you both say yes", "You see each other’s photo and handle, and can say hello."]],
        by: `Confirm before 12 noon on ${r.day}, Manila time.`, button: "Confirm my letter", link: d.link, foot: "Not you? Ignore this. We delete it on January 5.",
        why: "You get this because this email address was used to join the 2027 match at thersvpstudio.com/2027. The RSVP Studio makes online invitations, and this quiz." }),
    };
  }
  if (what === "nudge") {
    return {
      subject: "Somebody is waiting for your answer",
      html: mail({ bg: quizLook(d.me).bg, who: [d.me], lead: many ? "Your letters are still open" : "Your letter is still open", title: "Somebody wrote to you", text: `Say yes or no by 11:59 PM on ${r.last}, Manila time. After that the letter closes.`, button: many ? "Read the letters" : "Read the letter", link: d.link, foot: "If it’s a no, they’re never told." }),
    };
  }
  return {
    subject: many ? "Two letters are here for you" : "A letter is here for you",
    // who wrote it is for the page to show
    html: mail({ bg: quizLook(d.me).bg, who: [d.me], lead: d.round === 1 ? "Happy New Year" : "Your match", title: many ? "Two letters are here for you" : "A letter is here for you", text: `Say yes or no by 11:59 PM on ${r.last}, Manila time. ${many ? "We introduce only the people who say yes." : "We only introduce you if you both say yes."}`, button: many ? "Open the letters" : "Open the letter", link: d.link, foot: "If it’s a no, they’re never told." }),
  };
}

/** For people who left their email before December 28. */
export function openMail(): { subject: string; html: string } {
  return {
    subject: "The 2027 quiz is open",
    html: mail({ bg: PAIR, who: ["Learner", "Kind One"], widths: [182, 154], lead: "You asked us to tell you", title: "The quiz is open", text: "Find out who you will be in 2027. You can also meet your match, or a pen pal, on January 1.", button: "Start the quiz", link: `${SITE}/2027`, foot: "It’s free, and there’s no sign-up.", why: "You get this because you left your email at thersvpstudio.com/2027. We’ve now deleted your address." }),
  };
}

/** The check came back after they were already in: the letter or photo has to change before anybody sees it. */
/** in_: did they confirm already? If not, somebody else may have typed this email. */
export function againMail(what: "letter" | "photo", why: string, me: string, link: string, in_: boolean): { subject: string; html: string } {
  return {
    subject: what === "letter" ? "Your letter needs a change" : "Please choose another photo",
    html: mail({ bg: quizLook(me).bg, who: [me], lead: "The 2027 match", title: what === "letter" ? "Please change your letter" : "Please change your photo", text: why, button: what === "letter" ? "Change my letter" : "Change my photo", link, foot: `${in_ ? "You’re still in. " : ""}Nobody has seen this ${what}, and nobody will.${in_ ? "" : " Not you? Ignore this email."}`,
      why: in_ ? undefined : "You get this because this email address was used to join the 2027 match at thersvpstudio.com/2027. It isn’t confirmed yet. If nobody confirms it, we delete it on January&nbsp;5." }),
  };
}

/** Anyone can take a handle off without an account, so the person whose place it was hears about it. */
export function goneMail(handle: string): { subject: string; html: string } {
  return {
    subject: "You’re out of the 2027 match",
    html: mail({ bg: quizLook("Kind One").bg, who: ["Kind One"], lead: "The 2027 match", title: "You’re out", text: `Somebody asked us to take @${handle} off the match, so we deleted your place and your details. If that wasn’t you, reply to this email and we’ll help.`, button: "Play the quiz", link: `${SITE}/2027`, foot: "Your quiz result and your story aren’t affected.", why: "You get this because this email address was in the 2027 match. It isn’t any more." }),
  };
}
