"use client";

import { useEffect, useRef, useState } from "react";
import { loadWidget, turnstileSiteKey } from "@/redux/challenge";

type Props = {
  action: "login" | "admin_login";
  onToken: (token: string | null) => void;
};

export default function SignInTurnstile({ action, onToken }: Props) {
  const container = useRef<HTMLDivElement>(null);
  const [attempt, setAttempt] = useState(0);
  const [status, setStatus] = useState<"loading" | "ready" | "failed" | "disabled">("loading");

  useEffect(() => {
    const target = container.current;
    if (!target) return;
    let active = true;
    let remove: (() => void) | undefined;
    const update = (state: typeof status, token: string | null) => {
      if (!active) return;
      onToken(token);
      setStatus(state);
    };
    const fail = () => update("failed", null);
    const start = async () => {
      update("loading", null);
      const sitekey = turnstileSiteKey();
      if (!sitekey) return update("disabled", "");
      const widget = await loadWidget();
      if (!active) return;
      const id = widget.render(target, {
        sitekey,
        action,
        theme: "dark",
        size: target.clientWidth < 300 ? "compact" : "flexible",
        retry: "never",
        "refresh-expired": "auto",
        callback: (token: string) => update("ready", token),
        "expired-callback": () => update("loading", null),
        "error-callback": fail,
        "timeout-callback": fail,
        "unsupported-callback": fail,
      });
      remove = () => widget.remove(id);
    };
    void start().catch(fail);
    return () => {
      active = false;
      remove?.();
    };
  }, [action, attempt, onToken]);

  return (
    <div hidden={status === "disabled"}>
      <div ref={container} aria-label="Cloudflare security verification" className="min-h-[65px]" />
      {status === "failed" && (
        <button type="button" onClick={() => setAttempt((value) => value + 1)}
          className="mt-2 text-sm text-cyan-300 underline">
          Retry security verification
        </button>
      )}
    </div>
  );
}
