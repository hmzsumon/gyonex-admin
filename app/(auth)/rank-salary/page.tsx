"use client";

import Link from "next/link";
import { useState } from "react";
import { salaryApi, type Config, type Rule } from "@/redux/salaryApi";

const fields = [
  ["direct", "Direct referrals"], ["investment", "Direct investment ($)"],
  ["generations", "Generations (1–10)"], ["team", "Team members"],
  ["volume", "Team investment ($)"], ["salary", "Monthly salary ($)"],
] as const;
const input = "block w-full rounded-lg border border-neutral-700 bg-neutral-900 p-2 text-white";
const button = "rounded-lg bg-teal-300 px-4 py-2 font-semibold text-black disabled:opacity-40";
function failure(err: unknown) {
  return (err as { data?: { message?: string } })?.data?.message || "Request failed. Refresh and check the latest status.";
}

export default function SalarySettings() {
  const { data, isError, refetch } = salaryApi.useSalaryRulesQuery();
  const [save, { isLoading }] = salaryApi.useSaveSalaryMutation();
  const [draft, setDraft] = useState<Config>();
  const [message, setMessage] = useState("");
  const config = draft ?? data;
  if (!config) return isError ? <button onClick={() => refetch()}>Retry loading ranks</button> : <p>Loading…</p>;
  const { rules, version } = config;
  function change(rows: Rule[]) {
    setDraft({ version, rules: rows });
    setMessage("Unsaved changes");
  }
  function edit(index: number, patch: Partial<Rule>) {
    change(rules.map((row, i) => i === index ? { ...row, ...patch } : row));
  }
  return (
    <main className="mx-auto max-w-5xl space-y-6 p-4 text-white">
      <h1 className="text-2xl font-bold">Rank &amp; Salary</h1>
      <Link className={button + " inline-block"} href="/rank-salary/reviews">Review users &amp; pay salaries</Link>
      <form onSubmit={async e => {
        e.preventDefault();
        try {
          setDraft(await save(config).unwrap());
          setMessage("Conditions published.");
        } catch (err) { setMessage(failure(err)); }
      }}>
        <fieldset disabled={isLoading} className="space-y-4">
          <h2 className="text-xl font-semibold">Salary conditions</h2>
          {rules.map((row, index) => (
            <div key={index} className="grid gap-3 rounded-xl border border-neutral-700 p-4 sm:grid-cols-3">
              <label className="sm:col-span-2">Rank {index + 1}
                <input className={input} required maxLength={80} value={row.name} onChange={e => edit(index, { name: e.target.value })} />
              </label>
              <button type="button" className="text-red-400" onClick={() => change(rules.filter((_, i) => i !== index))}>Remove rank</button>
              {fields.map(([key, label]) => (
                <label key={key} className="text-sm text-neutral-300">{label}
                  <input type="number" required className={input} step={label.includes("$") ? "0.01" : 1}
                    min={key === "generations" ? 1 : key === "salary" ? 0.01 : 0} max={key === "generations" ? 10 : undefined}
                    value={Number.isNaN(row[key]) ? "" : row[key]} onChange={e => edit(index, { [key]: e.target.valueAsNumber })} />
                </label>
              ))}
            </div>
          ))}
          <button type="button" className="mr-4 rounded-lg border p-2" disabled={rules.length >= 100}
            onClick={() => change([...rules, { name: "", direct: 0, investment: 0, generations: 10, team: 0, volume: 0, salary: 0 }])}>+ Add condition</button>
          <button className={button}>{isLoading ? "Saving…" : "Save conditions"}</button>
          <p role="status">{message}</p>
        </fieldset>
      </form>
    </main>
  );
}
