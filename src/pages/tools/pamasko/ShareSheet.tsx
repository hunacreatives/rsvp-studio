import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Check, Copy, Download, MessageCircle } from "lucide-react";
import Sheet from "./Sheet";
import { trackEvent } from "@/lib/analytics";
import { possessive, shortUrl, treeUrl } from "./api";
import { STORY_TREE_H, STORY_TREE_PAD, STORY_TREE_PAD_BOTTOM, treeStory, type Palette, type StoryTree } from "./story";
import { canShareFile, copyText, download, inAppBrowser, isPhone, shareImage, shareLink } from "./share";

// "Share to your story": the story picture of their own tree, made as the sheet opens so the tap
// can go straight to the share sheet (phones only allow that right after a tap). Every story button
// also copies the link, because the story's link sticker is where it goes: the steps say so.

function IgIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <rect x="3" y="3" width="18" height="18" rx="5" />
      <circle cx="12" cy="12" r="4.2" />
      <circle cx="17.4" cy="6.6" r="1.1" fill="currentColor" stroke="none" />
    </svg>
  );
}
function FbIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M13.5 21v-7.2h2.4l.4-2.8h-2.8V9.2c0-.8.2-1.4 1.4-1.4h1.5V5.3c-.3 0-1.1-.1-2.1-.1-2.1 0-3.6 1.3-3.6 3.7V11H8.3v2.8h2.4V21h2.8z" />
    </svg>
  );
}

type Where = "instagram" | "facebook";

// The story picture takes up to 1.5 s on a phone, and the story tiles wait for it: the tree page
// makes it ahead (storyPicture, when the tree has drawn and the page is idle), so the sheet opens
// with it ready and the first tap on a tile opens Instagram. One per tree, gift count and colours.
const pictures = new Map<string, Promise<Blob>>();
export function storyPicture(key: string, tree: StoryTree, getStill: () => HTMLCanvasElement | null, palette: Palette): Promise<Blob> {
  let p = pictures.get(key);
  if (!p) {
    p = (async () => treeStory(getStill() ?? (await fallbackStill()), tree, palette))();
    pictures.set(key, p);
    p.catch(() => pictures.delete(key));
  }
  return p;
}

export default function ShareSheet({
  tree,
  storyKey,
  getStill,
  palette,
  onClose,
}: {
  tree: StoryTree;
  storyKey: string;
  getStill: () => HTMLCanvasElement | null;
  palette: Palette;
  onClose: () => void;
}) {
  const url = treeUrl(tree.code);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const [copied, setCopied] = useState(false);
  const [chatCopied, setChatCopied] = useState(false);
  const [where, setWhere] = useState<Where>("instagram");
  // after a story tap: which tile was tapped and whether the link made it to the clipboard
  const [tapped, setTapped] = useState<{ where: Where; ok: boolean } | null>(null);
  const [banner, setBanner] = useState(false);
  const bannerTimer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(bannerTimer.current), []);
  const inApp = inAppBrowser();
  const blobRef = useRef<Blob | null>(null);

  useEffect(() => {
    let live = true;
    let made: string | null = null;
    (async () => {
      try {
        const blob = await storyPicture(storyKey, tree, getStill, palette);
        if (!live) return;
        blobRef.current = blob;
        setFile(new File([blob], `pamasko-${tree.code}.png`, { type: "image/png" }));
        made = URL.createObjectURL(blob);
        setPreview(made);
      } catch {
        if (live) setFailed(true);
      }
    })();
    return () => {
      live = false;
      if (made) URL.revokeObjectURL(made);
    };
    // made once per opening of the sheet
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const copy = async () => {
    const ok = await copyText(url);
    setCopied(ok);
    trackEvent("pamasko_copy_link", { where: "sheet" });
    if (ok) setTimeout(() => setCopied(false), 2500);
  };

  const toStory = async (where: Where) => {
    // the link first (no await: the share sheet must open within the tap). The banner sits at the
    // top of the screen, so it still shows above the phone's share sheet.
    void copyText(url).then((ok) => {
      setTapped({ where, ok });
      setBanner(true);
      window.clearTimeout(bannerTimer.current);
      bannerTimer.current = window.setTimeout(() => setBanner(false), 7000);
    });
    trackEvent("pamasko_story", { where, in_app: inApp ?? "no" });
    setWhere(where);
    if (file) await shareImage(file);
  };

  const toChat = async () => {
    const text = `Leave me a gift under my Pamasko tree 🎄 It opens at midnight on Christmas!`;
    trackEvent("pamasko_send_chat", {});
    const r = await shareLink(url, text);
    if (r === "unsupported") {
      const ok = await copyText(`${text} ${url}`);
      setChatCopied(ok);
      if (ok) setTimeout(() => setChatCopied(false), 3000);
    }
  };

  const save = () => {
    if (blobRef.current) download(blobRef.current, `pamasko-${tree.code}.png`);
    trackEvent("pamasko_save_story", {});
  };

  return (
    <Sheet label="Share your tree" onClose={onClose}>
        {banner && tapped && createPortal(
          <div className={`pk-banner${tapped.ok ? "" : " is-warn"}`} role="status" onClick={() => setBanner(false)}>
            <span className="pk-banner-icon">{tapped.ok ? <Check size={18} strokeWidth={3} /> : <Copy size={16} />}</span>
            <span>
              <b>{tapped.ok ? "Your link is copied" : "Copy your link first"}</b>
              {tapped.ok ? <>Paste it in a <span className="pk-sticker">🔗 Link</span> sticker</> : <>Tap Copy link below, then paste it in a Link sticker</>}
            </span>
          </div>,
          document.body,
        )}
        <h2>Share your tree</h2>
        <p className="pk-small" style={{ margin: "0 0 4px" }}>
          Post it on your story so friends can leave you gifts. They open at midnight on Christmas.
        </p>

        <div className="pk-story">
          {preview ? (
            <img src={preview} alt={`${possessive(tree.name)} tree, ready for your story`} />
          ) : (
            <div className="pk-story-busy">{failed ? "Couldn't make the picture." : "Making your story…"}</div>
          )}
        </div>
        {preview && (inApp || !isPhone()) && (
          <p className="pk-small" style={{ textAlign: "center", margin: "-6px 0 14px" }}>
            {isPhone() ? "Press and hold the picture, then Save." : "Save the picture, then post it from your phone."}
          </p>
        )}

        <div className="pk-share-grid">
          <button className={`pk-share${tapped?.where === "instagram" && tapped.ok ? " is-done" : ""}`} onClick={() => void toStory("instagram")} disabled={!preview && !failed}>
            <span className="pk-app pk-app-ig"><IgIcon />{tapped?.where === "instagram" && tapped.ok && <i className="pk-app-check"><Check size={12} strokeWidth={3.5} /></i>}</span>
            Instagram story
            <small>{preview || failed ? "Copies your link" : "Getting it ready…"}</small>
          </button>
          <button className={`pk-share${tapped?.where === "facebook" && tapped.ok ? " is-done" : ""}`} onClick={() => void toStory("facebook")} disabled={!preview && !failed}>
            <span className="pk-app pk-app-fb"><FbIcon />{tapped?.where === "facebook" && tapped.ok && <i className="pk-app-check"><Check size={12} strokeWidth={3.5} /></i>}</span>
            Facebook story
            <small>{preview || failed ? "Copies your link" : "Getting it ready…"}</small>
          </button>
        </div>

        <Steps where={where} sheet={!!file && !inApp && canShareFile(file)} inApp={!!inApp} onSave={save} copied={!!tapped?.ok} />

        <div style={{ marginTop: 14 }}>
          <button className={`pk-copy${copied ? " is-done" : ""}`} onClick={() => void copy()} aria-label="Copy your tree's link">
            <span>{shortUrl(tree.code)}</span>
            <em>{copied ? <><Check size={16} /> Copied</> : <><Copy size={16} /> Copy link</>}</em>
          </button>
        </div>
        <div className="pk-actions" style={{ marginBottom: 0 }}>
          <button className="pk-btn pk-btn-line pk-btn-wide" onClick={() => void toChat()}>
            {chatCopied ? <><Check size={18} /> Copied. Paste it in your chat</> : <><MessageCircle size={18} /> Send to a group chat</>}
          </button>
          <button className="pk-btn pk-btn-line" onClick={save} disabled={!preview} aria-label="Save the picture">
            <Download size={18} />
          </button>
        </div>
    </Sheet>
  );
}

function Steps({ where, sheet, inApp, onSave, copied }: { where: Where; sheet: boolean; inApp: boolean; onSave: () => void; copied: boolean }) {
  const ig = where === "instagram";
  const app = ig ? "Instagram" : "Facebook";
  return (
    <ol className="pk-steps" aria-live="polite">
      <li className={copied ? "is-done" : ""}>
        {copied ? (
          <>
            <b>Link copied.</b> Nothing to type.
          </>
        ) : (
          <>
            Tap <b>{app} story</b>. We copy your link.
          </>
        )}
      </li>
      <li>
        {sheet ? (
          <>
            Choose <b>{app}</b>, then <b>{ig ? "Story" : "Your story"}</b>. Your picture is already in.
          </>
        ) : inApp ? (
          <>
            Press and hold the picture to <b>save</b> it, then add it to your {app} story.
          </>
        ) : (
          <>
            <button className="pk-link" style={{ padding: 0, fontSize: "inherit" }} onClick={onSave}>
              Save the picture
            </button>
            , then add it to your {app} story.
          </>
        )}
      </li>
      <li>
        Add a <span className="pk-sticker">🔗 Link</span> sticker and <b>paste</b>. Done!
      </li>
    </ol>
  );
}

/** When the 3D tree can't draw (no WebGL), the story uses the drawn tree instead. */
async function fallbackStill(): Promise<HTMLCanvasElement> {
  const img = new Image();
  img.src = "/pamasko/tree-still.png";
  await img.decode();
  const cv = document.createElement("canvas");
  cv.width = img.naturalWidth;
  cv.height = img.naturalHeight;
  cv.getContext("2d")!.drawImage(img, 0, 0);
  // the file is rendered like the live still: STORY_TREE_W × STORY_TREE_H plus the faded space above and below
  if (img.naturalHeight === STORY_TREE_H + STORY_TREE_PAD + STORY_TREE_PAD_BOTTOM) {
    cv.dataset.padTop = String(STORY_TREE_PAD);
    cv.dataset.padBottom = String(STORY_TREE_PAD_BOTTOM);
  }
  return cv;
}
