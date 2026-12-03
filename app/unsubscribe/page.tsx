"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";

function UnsubscribeContent() {
  const searchParams = useSearchParams();
  const email = searchParams.get("email") || "";
  const token = searchParams.get("token") || "";

  const [status, setStatus] = useState<"loading" | "success" | "error">(
    "loading"
  );
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    if (!email || !token) {
      setStatus("error");
      setErrorMessage("This unsubscribe link is missing required details.");
      return;
    }

    let cancelled = false;

    fetch("/api/email/unsubscribe", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, token }),
    })
      .then(async (res) => {
        const data = await res.json().catch(() => ({}));
        if (cancelled) return;
        if (res.ok && data.success) {
          setStatus("success");
        } else {
          setStatus("error");
          setErrorMessage(data.error || "Unable to process your request.");
        }
      })
      .catch(() => {
        if (cancelled) return;
        setStatus("error");
        setErrorMessage("Network error. Please try again.");
      });

    return () => {
      cancelled = true;
    };
  }, [email, token]);

  return (
    <div className="min-h-screen bg-[#fafafa] flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white rounded-3xl border border-[#eaeaea] shadow-sm overflow-hidden">
        <div className="h-1.5 bg-[#e8590c]" />
        <div className="p-8 text-center">
          <div className="inline-flex items-center gap-1.5 bg-[#fff4ed] border border-[#fed7aa] rounded-xl px-3.5 py-1.5 mb-6">
            <span className="text-sm font-black text-[#e8590c] tracking-tight">
              PROOFA
            </span>
            <span className="text-[10px] font-bold text-[#9a3412] uppercase tracking-widest">
              PREFERENCES
            </span>
          </div>

          {status === "loading" && (
            <>
              <h1 className="text-xl font-black text-[#18181b] mb-2">
                Updating your preferences...
              </h1>
              <p className="text-sm text-[#52525b]">
                Please wait a moment while we unsubscribe{" "}
                <span className="font-semibold text-[#18181b]">{email}</span>.
              </p>
            </>
          )}

          {status === "success" && (
            <>
              <h1 className="text-xl font-black text-[#18181b] mb-2">
                You&apos;re unsubscribed
              </h1>
              <p className="text-sm text-[#52525b] leading-relaxed mb-6">
                <span className="font-semibold text-[#18181b]">{email}</span>{" "}
                has been removed from Proofa marketing &amp; broadcast emails.
                You will still receive essential account or billing notices if
                applicable.
              </p>
              <Link
                href="/"
                className="inline-block w-full bg-[#e8590c] hover:bg-[#d44d0b] text-white text-sm font-bold py-3.5 px-6 rounded-2xl transition-colors"
              >
                Return to Proofa
              </Link>
            </>
          )}

          {status === "error" && (
            <>
              <h1 className="text-xl font-black text-[#18181b] mb-2">
                Invalid Unsubscribe Link
              </h1>
              <p className="text-sm text-[#52525b] leading-relaxed mb-6">
                {errorMessage} If you still wish to opt out, reply to any Proofa
                email or message{" "}
                <a
                  href="mailto:hello@proofa.ng"
                  className="text-[#e8590c] font-semibold underline"
                >
                  hello@proofa.ng
                </a>
                .
              </p>
              <Link
                href="/"
                className="inline-block w-full bg-[#18181b] text-white text-sm font-bold py-3.5 px-6 rounded-2xl transition-colors"
              >
                Back to Proofa
              </Link>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export default function UnsubscribePage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#fafafa] flex items-center justify-center p-4 text-sm text-[#52525b]">
          Loading...
        </div>
      }
    >
      <UnsubscribeContent />
    </Suspense>
  );
}
