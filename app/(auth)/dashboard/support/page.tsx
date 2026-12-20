"use client";

import { useState } from "react";
import { supportApi, type Contact } from "@/redux/supportApi";

export default function SupportSettings() {
  const { data, isError, refetch } = supportApi.useSupportContactsQuery();
  const [save, { isLoading }] = supportApi.useSaveContactsMutation();
  const [draft, setDraft] = useState<Contact[]>();
  const [status, setStatus] = useState("");
  if (!data) return isError ? <button onClick={() => refetch()}>Retry loading contacts</button> : <p>Loading contacts…</p>;
  const rows = draft ?? data;
  function edit(next: Contact[]) {
    setDraft(next);
    setStatus("Unsaved changes");
  }

  return (
    <form className="mx-auto max-w-3xl space-y-4 p-4 text-white" onSubmit={async event => {
      event.preventDefault();
      const result = await save(rows);
      if (result.data) {
        setDraft(result.data);
        setStatus("Saved");
      } else {
        const detail = result.error && "data" in result.error ? result.error.data as { message?: string } : undefined;
        setStatus(detail?.message || "Save failed. Please retry.");
      }
    }}>
      <h1 className="text-2xl font-semibold">Support contacts</h1>
      <p className="text-sm text-neutral-400">The first email also powers the Email support button. Save to publish all changes.</p>
      <fieldset disabled={isLoading} className="space-y-4">
        {rows.map((row, index) => (
          <div key={row.id} className="grid gap-3 rounded-xl border border-neutral-700 p-4 sm:grid-cols-2">
            <div className="flex justify-between capitalize sm:col-span-2">
              {index + 1}. {row.kind}
              <button type="button" className="text-red-400" onClick={() => edit(rows.filter(item => item.id !== row.id))}>Delete</button>
            </div>
            {(["title", "badge", "value", "link"] as const).map(field =>
              field === "link" && row.kind === "email" ? null : (
                <label key={field} className="text-sm">
                  {{ title: "Title", badge: "Badge (optional)", value: row.kind === "email" ? "Email address" : "Display text", link: "Link (t.me, wa.me or tel:)" }[field]}
                  <input className="mt-1 w-full rounded border border-neutral-700 bg-neutral-900 p-2"
                    required={field !== "badge"} type={field === "value" && row.kind === "email" ? "email" : "text"}
                    maxLength={field === "link" ? 500 : field === "value" ? 254 : field === "badge" ? 60 : 100}
                    value={row[field]} onChange={e => edit(rows.map(item => item.id === row.id ? { ...item, [field]: e.target.value } : item))} />
                </label>
              ))}
          </div>
        ))}
        {!rows.length && <p>Saving will hide all support contacts.</p>}
        <div className="flex flex-wrap gap-3">
          {(["email", "telegram", "hotline"] as const).map(kind => (
            <button key={kind} type="button" disabled={rows.length >= 30} className="rounded border p-2 capitalize"
              onClick={() => edit([...rows, { id: crypto.randomUUID(), kind, title: kind[0].toUpperCase() + kind.slice(1), badge: "", value: "", link: "" }])}>
              + {kind}
            </button>
          ))}
        </div>
        <button className="rounded bg-emerald-400 px-4 py-2 font-semibold text-black" type="submit">{isLoading ? "Saving…" : "Save changes"}</button>
        <p role="status">{status}</p>
      </fieldset>
    </form>
  );
}
