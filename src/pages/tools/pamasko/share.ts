// Sharing a tree: copy the link, send it to a chat, or put the story image in the phone's share
// sheet (where Instagram and Facebook offer "Story"). Instagram's and Facebook's own browsers
// can't hand an image to the share sheet, so there the image is shown to press and hold instead.

export type InApp = "instagram" | "facebook" | "tiktok" | null;

export function inAppBrowser(): InApp {
  const ua = navigator.userAgent || "";
  if (/Instagram/i.test(ua)) return "instagram";
  if (/FBAN|FBAV|FB_IAB|FBIOS|Messenger/i.test(ua)) return "facebook";
  if (/musical_ly|TikTok|BytedanceWebview/i.test(ua)) return "tiktok";
  return null;
}

export const isPhone = () => /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && /Macintosh/.test(navigator.userAgent));

/** Copies text; works in older in-app browsers too (no Clipboard API there). Never throws. */
export async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // fall through to the old way
  }
  try {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.top = "0";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    ta.setSelectionRange(0, text.length);
    const ok = document.execCommand("copy");
    ta.remove();
    return ok;
  } catch {
    return false;
  }
}

/** Whether this browser can put an image file into the share sheet. */
export function canShareFile(file: File) {
  try {
    return !!navigator.canShare && navigator.canShare({ files: [file] });
  } catch {
    return false;
  }
}

/** The share sheet with the image. Must be called straight from the tap (the image made beforehand).
 *  "shared" | "cancelled" | "unsupported". */
export async function shareImage(file: File, text?: string): Promise<"shared" | "cancelled" | "unsupported"> {
  if (!canShareFile(file)) return "unsupported";
  try {
    // Text alongside the file makes some apps (Instagram) skip the Story option, so the image goes alone.
    await navigator.share({ files: [file], ...(text ? { text } : {}) });
    return "shared";
  } catch (e) {
    return e instanceof DOMException && e.name === "AbortError" ? "cancelled" : "unsupported";
  }
}

/** The share sheet with a link and a line (for Messenger, Viber, WhatsApp…). */
export async function shareLink(url: string, text: string): Promise<"shared" | "cancelled" | "unsupported"> {
  if (!navigator.share) return "unsupported";
  try {
    await navigator.share({ url, text });
    return "shared";
  } catch (e) {
    return e instanceof DOMException && e.name === "AbortError" ? "cancelled" : "unsupported";
  }
}

export function download(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

/** Phones with 4 cores or fewer get lighter glass (no live blur over the moving tree). */
export const LITE = typeof navigator !== "undefined" && (navigator.hardwareConcurrency ?? 8) <= 4;

/** While the page scrolls, sets --pk-p (0 → 1 over half a screen) for the tree easing back under
 *  the panel. One write per frame, and nothing at all for reduced motion. */
export function watchBackdrop(): () => void {
  if (typeof window === "undefined" || matchMedia("(prefers-reduced-motion: reduce)").matches) return () => undefined;
  const root = document.documentElement;
  let raf = 0;
  const onScroll = () => {
    if (raf) return;
    raf = requestAnimationFrame(() => {
      raf = 0;
      const p = Math.min(1, Math.max(0, window.scrollY / (window.innerHeight * 0.5)));
      root.style.setProperty("--pk-p", p.toFixed(3));
    });
  };
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();
  return () => {
    window.removeEventListener("scroll", onScroll);
    if (raf) cancelAnimationFrame(raf);
    root.style.removeProperty("--pk-p");
  };
}
