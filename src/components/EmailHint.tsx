import { emailProblemOffline, typoFix } from "@/lib/emailCheck";

// Under every email field on the site: "Did you mean ana@gmail.com?" (tap to use it), or a short note
// when an address can't receive mail ("juandelacruz@gmail.com", "rh@gmail.com"). Shown once the address
// looks finished, so it doesn't nag while they type. The server checks again before anything is sent
// (api/_lib/email.ts → realRecipients), because a bounce counts against our Resend account.

export default function EmailHint({ value, onFix, className = "" }: { value: string | null | undefined; onFix?: (fixed: string) => void; className?: string }) {
  const v = (value ?? "").trim();
  const domain = v.split("@")[1] ?? "";
  if (!v.includes("@") || !/\.[a-z]{2,}$/i.test(domain)) return null;
  const fix = typoFix(v);
  const problem = fix ? null : emailProblemOffline(v);
  if (!fix && !problem) return null;
  return (
    <p className={`mt-1.5 text-[13px] leading-snug text-[#b3382c] ${className}`} role="status">
      {fix ? (
        <>
          Did you mean{" "}
          {onFix ? (
            <button type="button" className="font-semibold underline underline-offset-2" onClick={() => onFix(fix)}>
              {fix}
            </button>
          ) : (
            <strong>{fix}</strong>
          )}
          ?
        </>
      ) : (
        problem
      )}
    </p>
  );
}
