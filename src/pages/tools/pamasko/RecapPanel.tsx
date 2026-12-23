import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Check, Copy, Film, Image as ImageIcon } from "lucide-react";
import { trackEvent } from "@/lib/analytics";
import type { Letter } from "./api";
import { Cancelled, prepareRecap, recapPhoto, recapVideo } from "./recap";
import { copyText, download, inAppBrowser, shareImage } from "./share";

// The Christmas recap, after the last gift: the 25-second video and the photo, made on the phone as
// soon as this shows, so one tap shares either (phones only open the share sheet right after a tap).
// Every share copies the Pamasko link for the story's link sticker.

const LINK = "https://thersvpstudio.com/pamasko";

export default function RecapPanel({ name, letters, getStill }: { name: string; letters: Letter[]; getStill: () => HTMLCanvasElement | null }) {
  const [quotes, setQuotes] = useState(true);
  const [photo, setPhoto] = useState<File | null>(null);
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const [video, setVideo] = useState<File | null>(null);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [progress, setProgress] = useState(0);
  const [failed, setFailed] = useState(false);
  const [banner, setBanner] = useState<boolean | null>(null);
  const bannerTimer = useRef<number | undefined>(undefined);
  const inApp = inAppBrowser();

  useEffect(() => () => window.clearTimeout(bannerTimer.current), []);

  useEffect(() => {
    let stop = false;
    const urls: string[] = [];
    setVideo(null);
    setVideoUrl(null);
    setProgress(0);
    setFailed(false);
    (async () => {
      try {
        const r = await prepareRecap({ name, letters, quotes, still: getStill() });
        if (stop) return;
        const p = await recapPhoto(r);
        if (stop) return;
        const pf = new File([p], "my-christmas-recap.png", { type: "image/png" });
        const pu = URL.createObjectURL(pf);
        urls.push(pu);
        setPhoto(pf);
        setPhotoUrl(pu);
        const v = await recapVideo(r, (x) => !stop && setProgress(x), () => stop);
        if (stop) return;
        const vu = URL.createObjectURL(v);
        urls.push(vu);
        setVideo(v);
        setVideoUrl(vu);
        trackEvent("pamasko_recap_made", { quotes: quotes ? 1 : 0 });
      } catch (e) {
        if (!(e instanceof Cancelled) && !stop) setFailed(true);
      }
    })();
    return () => {
      stop = true;
      urls.forEach((u) => URL.revokeObjectURL(u));
    };
    // remade when the quotes switch changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [quotes]);

  const share = async (kind: "video" | "photo") => {
    const file = kind === "video" ? video : photo;
    if (!file) return;
    // the link first (no await: the share sheet must open within the tap)
    void copyText(LINK).then((ok) => {
      setBanner(ok);
      window.clearTimeout(bannerTimer.current);
      bannerTimer.current = window.setTimeout(() => setBanner(null), 7000);
    });
    trackEvent("pamasko_recap_share", { kind, in_app: inApp ?? "no" });
    const r = await shareImage(file);
    if (r === "unsupported") download(file, file.name);
  };

  const making = !video && !failed;
  return (
    <>
      {banner !== null &&
        createPortal(
          <div className={`pk-banner${banner ? "" : " is-warn"}`} role="status" onClick={() => setBanner(null)}>
            <span className="pk-banner-icon">{banner ? <Check size={18} strokeWidth={3} /> : <Copy size={16} />}</span>
            <span>
              <b>{banner ? "Link copied" : "Couldn't copy the link"}</b>
              {banner ? (
                <>
                  Paste it in a <span className="pk-sticker">🔗 Link</span> sticker
                </>
              ) : (
                <>Add thersvpstudio.com/pamasko to a Link sticker</>
              )}
            </span>
          </div>,
          document.body,
        )}
      <h2>Your Christmas recap</h2>
      <p className="pk-small pk-rows" style={{ margin: "0 0 4px" }}>
        <span>A little video of everyone who left you a gift.</span>
        <span>Post it on your story to thank them.</span>
      </p>

      <div className="pk-story pk-recap">
        {videoUrl ? (
          <video src={videoUrl} poster={photoUrl ?? undefined} autoPlay muted loop playsInline />
        ) : photoUrl ? (
          <img src={photoUrl} alt="Your Christmas recap" />
        ) : (
          <div className="pk-story-busy">{failed ? "Couldn't make the recap." : "Wrapping your recap…"}</div>
        )}
        {making && photoUrl && (
          <div className="pk-recap-making" aria-live="polite">
            <span>Making your video</span>
            <i style={{ transform: `scaleX(${Math.max(0.04, progress)})` }} />
          </div>
        )}
      </div>

      <label className="pk-switch">
        <span>Show quotes from the letters</span>
        <input type="checkbox" role="switch" checked={quotes} onChange={(e) => setQuotes(e.target.checked)} />
        <i aria-hidden="true" />
      </label>

      <div className="pk-share-grid">
        <button className="pk-share" onClick={() => void share("video")} disabled={!video}>
          <span className="pk-app pk-app-ink"><Film size={26} /></span>
          Share video
          <small>{video ? "25 seconds, with music" : failed ? "Couldn't make it" : `Making… ${Math.round(progress * 100)}%`}</small>
        </button>
        <button className="pk-share" onClick={() => void share("photo")} disabled={!photo}>
          <span className="pk-app pk-app-gold"><ImageIcon size={26} /></span>
          Share photo
          <small>One picture</small>
        </button>
      </div>
      <p className="pk-small pk-rows" style={{ textAlign: "center", margin: "12px 0 0" }}>
        {inApp ? (
          <>
            <span>Saving doesn't work in this app's browser.</span>
            <span>Open this page in Safari or Chrome.</span>
          </>
        ) : (
          <>
            <span>Pick Instagram, Facebook or TikTok.</span>
            <span>We copy the link for your Link sticker.</span>
          </>
        )}
      </p>
    </>
  );
}
