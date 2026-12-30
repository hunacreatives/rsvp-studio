import { Component, type ReactNode } from "react";
import { reportError } from "@/lib/errorReport";

// A crash in one page shows a calm message instead of a blank screen. Going to
// another page (a new resetKey) clears it — without rebuilding the pages that
// didn't crash, so layouts and their loaded data stay put.

/**
 * Reload with fresh copies of the page's files. A file asked for in the middle of a deploy can answer
 * "not found", and a browser may keep that answer: a plain reload then reuses it and fails again. So
 * each of our script and style files this page asked for is fetched again past the browser's cache
 * (which replaces the kept answer) before reloading. Gives up waiting after 8 seconds.
 */
async function reloadFresh() {
  try {
    const files = new Set(
      performance
        .getEntriesByType("resource")
        .map((e) => e.name)
        .filter((u) => u.startsWith(`${window.location.origin}/assets/`) && /\.(js|css)$/.test(u)),
    );
    await Promise.race([
      Promise.allSettled([...files].map((u) => fetch(u, { cache: "reload" }).then((r) => r.arrayBuffer()))),
      new Promise((done) => setTimeout(done, 8000)),
    ]);
  } catch {
    /* reload anyway */
  }
  window.location.reload();
}

type Props = { children: ReactNode; fallback?: (reset: () => void) => ReactNode; resetKey?: string };

export default class ErrorBoundary extends Component<Props, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error: unknown) {
    console.error("Page crashed:", error);
    reportError(error, { via: "page crash" });
    // After a new deploy, an open tab can ask for a page file that no longer exists.
    // Reload to pick up the new version instead of showing an error: once per deploy, not once
    // per session (a reload within the last minute means it didn't help, so show the message).
    const msg = error instanceof Error ? error.message : String(error);
    if (/dynamically imported module|Importing a module script failed|Loading chunk|Unable to preload CSS|not a valid JavaScript MIME type/i.test(msg)) {
      try {
        const last = Number(sessionStorage.getItem("rs-reloaded") ?? 0);
        if (!last || Date.now() - last > 60_000) {
          sessionStorage.setItem("rs-reloaded", String(Date.now()));
          void reloadFresh();
        }
      } catch {
        /* storage blocked: show the normal message */
      }
    }
  }

  reset = () => this.setState({ failed: false });

  componentDidUpdate(prev: Props) {
    if (this.state.failed && prev.resetKey !== this.props.resetKey) this.reset();
  }

  render() {
    if (!this.state.failed) return this.props.children;
    if (this.props.fallback) return this.props.fallback(this.reset);
    return (
      <div className="grid min-h-[70vh] place-items-center px-4 py-20 text-center" style={{ background: "var(--warm-white)" }}>
        <div className="max-w-md">
          <p className="eyebrow">Something went wrong</p>
          <h1 className="mt-3 font-display text-[2rem] font-semibold leading-tight text-[var(--ink)]">This page didn’t load properly</h1>
          <p className="mt-3 text-[15px] text-[var(--slate)]">
            Please refresh the page. If it keeps happening, email us at{" "}
            <a href="mailto:hello@thersvpstudio.com" className="text-link">
              hello@thersvpstudio.com
            </a>{" "}
            and tell us what you were doing.
          </p>
          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <button className="btn btn-primary" onClick={() => void reloadFresh()}>
              Refresh the page
            </button>
            <a className="btn btn-ghost" href="/">
              Go to homepage
            </a>
          </div>
        </div>
      </div>
    );
  }
}
