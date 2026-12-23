import { lazy, Suspense, useState } from "react";
import { Check, Copy } from "lucide-react";
import { trackEvent } from "@/lib/analytics";
import { keyFor, niceError, rememberKey, setEmail } from "./api";
import { copyText, inAppBrowser } from "./share";

const AuthModal = lazy(() => import("@/pages/home/components/AuthModal"));

// The owner's key: the only way back to an unsaved tree. Shown until the tree is saved to an
// account (then any phone opens it). Inside Instagram's or Facebook's browser the tree only knows
// it's yours in that browser, so saving matters most there and the card says so.

export function KeyCard({ code }: { code: string }) {
  const key = keyFor(code);
  const [copied, setCopied] = useState(false);
  const [auth, setAuth] = useState(false);
  const inApp = inAppBrowser();
  if (!key) return null;
  return (
    <section className="pk-key" aria-label="Keep your tree safe">
      <h3>Keep your tree safe</h3>
      <p>
        {inApp
          ? `You're in ${inApp === "instagram" ? "Instagram's" : inApp === "facebook" ? "Facebook's" : "an app's"} browser, so only this browser knows the tree is yours. Save it to open your gifts on any phone.`
          : "Save it to open your gifts on Christmas Day on any phone. Or keep this key:"}
      </p>
      <code>{key}</code>
      <div className="pk-actions" style={{ flexWrap: "wrap", marginBottom: 0 }}>
        <button
          className="pk-btn pk-btn-ink pk-btn-wide"
          onClick={() => {
            trackEvent("pamasko_save_start", { in_app: inApp ?? "no" });
            setAuth(true);
          }}
        >
          Save with Google or email
        </button>
        <button
          className="pk-btn pk-btn-line"
          onClick={async () => {
            const ok = await copyText(key);
            setCopied(ok);
            if (ok) setTimeout(() => setCopied(false), 2500);
          }}
          aria-label="Copy your key"
        >
          {copied ? <Check size={18} /> : <Copy size={18} />} {copied ? "Copied" : "Copy key"}
        </button>
      </div>
      {auth && (
        <Suspense fallback={null}>
          <AuthModal open onClose={() => setAuth(false)} initialMode="signup" next={`/pamasko/${code}`} />
        </Suspense>
      )}
    </section>
  );
}

/** "Is this your tree?": the owner on another phone types their key. */
export function EnterKey({ code, onDone }: { code: string; onDone: () => void }) {
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState("");
  const [auth, setAuth] = useState(false);
  if (!open)
    return (
      <button className="pk-link" style={{ fontWeight: 500, fontSize: 13.5 }} onClick={() => setOpen(true)}>
        Is this your tree?
      </button>
    );
  return (
    <div style={{ marginTop: 10 }}>
      <label className="pk-label" htmlFor="pk-key">
        Your tree's key
      </label>
      <div style={{ display: "flex", gap: 8 }}>
        <input id="pk-key" className="pk-input" placeholder="ABCD-EFGH" autoCapitalize="characters" autoComplete="off" value={value} onChange={(e) => setValue(e.target.value.toUpperCase())} />
        <button
          className="pk-btn pk-btn-line"
          onClick={() => {
            const clean = value.replace(/[^A-Z0-9]/g, "");
            if (clean.length !== 8) return;
            rememberKey(code, `${clean.slice(0, 4)}-${clean.slice(4)}`);
            onDone();
          }}
        >
          Open
        </button>
      </div>
      <p className="pk-small" style={{ margin: "10px 0 0" }}>
        Saved it to an account?{" "}
        <button className="pk-link" style={{ fontSize: "inherit", padding: 0 }} onClick={() => setAuth(true)}>
          Sign in
        </button>
      </p>
      {auth && (
        <Suspense fallback={null}>
          <AuthModal open onClose={() => setAuth(false)} initialMode="signin" next={`/pamasko/${code}`} />
        </Suspense>
      )}
    </div>
  );
}

/** "Email me at midnight": one field, no account. Saved trees already get it at the account's email. */
export function NotifyCard({ code, notify, onSet }: { code: string; notify: boolean; onSet: () => void }) {
  const [email, setValue] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  if (notify || done) {
    return (
      <p className="pk-notify-on">
        <Check size={16} strokeWidth={3} /> We'll email you at midnight when your gifts open.
      </p>
    );
  }
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || busy) return;
    setBusy(true);
    setErr(null);
    try {
      await setEmail(code, email);
      trackEvent("pamasko_notify_set", {});
      setDone(true);
      onSet();
    } catch (x) {
      setErr(niceError(x));
    } finally {
      setBusy(false);
    }
  };
  return (
    <form className="pk-notify" onSubmit={(e) => void submit(e)}>
      <h3>Get an email at midnight 🎁</h3>
      <p>We'll tell you the second your gifts open on Christmas.</p>
      <div className="pk-notify-row">
        <input className="pk-input" type="email" inputMode="email" autoComplete="email" placeholder="you@email.com" value={email} onChange={(e) => setValue(e.target.value)} aria-label="Your email" />
        <button className="pk-btn pk-btn-gold" type="submit" disabled={busy || !email.trim()}>
          {busy ? "…" : "Notify me"}
        </button>
      </div>
      {err && <p className="pk-err" style={{ margin: "8px 0 0" }}>{err}</p>}
    </form>
  );
}
