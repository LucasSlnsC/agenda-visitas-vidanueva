"use client";

import Script from "next/script";
import { useEffect } from "react";

declare global {
  interface Window {
    agendaTurnstileCallback?: (token: string) => void;
    agendaTurnstileExpired?: () => void;
  }
}

export function Turnstile({ siteKey, onToken }: { siteKey?: string; onToken: (token: string) => void }) {
  useEffect(() => {
    window.agendaTurnstileCallback = onToken;
    window.agendaTurnstileExpired = () => onToken("");
    return () => {
      delete window.agendaTurnstileCallback;
      delete window.agendaTurnstileExpired;
    };
  }, [onToken]);

  if (!siteKey) return null;
  return (
    <>
      <Script src="https://challenges.cloudflare.com/turnstile/v0/api.js" async defer />
      <div className="cf-turnstile" data-sitekey={siteKey} data-callback="agendaTurnstileCallback" data-expired-callback="agendaTurnstileExpired" />
    </>
  );
}
