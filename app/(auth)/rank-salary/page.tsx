"use client";

import { useState } from "react";
import { salaryApi, type Config, type Rule, type Review } from "@/redux/salaryApi";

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

function Payments() {
  const [review, { isFetching }] = salaryApi.useLazyReviewSalaryQuery();
  const [pay, { isLoading }] = salaryApi.usePaySalaryMutation();
  const [id, setId] = useState("");
  const [info, show] = useState<Review>();
  const [message, setMessage] = useState("");
  const busy = isLoading || isFetching;
  async function lookup() {
    show(undefined);
    setMessage("");
    try { show(await review(id.trim(), false).unwrap()); }
    catch (err) { setMessage(failure(err)); }
  }
  async function credit(person: Review, rank: Rule) {
    if (!window.confirm("Credit $" + rank.salary + " to " + person.name + " (" + person.customerId +
      ") for " + rank.name + " · " + person.month + "? This changes the main balance.")) return;
    show(undefined);
    try {
      await pay({ userId: person.userId, customerId: person.customerId, version: person.version,
        month: person.month, rank: rank.name, amount: rank.salary }).unwrap();
      setMessage("Credited $" + rank.salary + " to " + person.customerId + " for " + person.month + ".");
    } catch (err) { setMessage(failure(err)); }
  }
  return (
    <section className="space-y-3 rounded-xl border border-neutral-700 p-4">
      <h2 className="text-xl font-semibold">Pay monthly salary</h2>
      <p className="text-sm text-neutral-400">One payment per customer per month (Dhaka time). Choose one eligible rank. Counts use active members and AI Trade balances.</p>
      <form className="flex flex-wrap gap-2" onSubmit={e => { e.preventDefault(); void lookup(); }}>
        <input required disabled={busy} className={input + " min-w-0 flex-1"} placeholder="Customer ID" aria-label="Customer ID"
          value={id} onChange={e => { setId(e.target.value); show(undefined); setMessage(""); }} />
        <button className={button} disabled={busy || !id.trim()}>Check eligibility</button>
      </form>
      <p role="status">{busy ? "Processing…" : message}</p>
      {info && <>
        <h3>{info.name} · {info.customerId} · {info.month}</h3>
        {info.paid ? <p className="text-teal-300">Paid · {info.paid.rankAtMonth} · ${info.paid.amount}</p> :
          info.rules.map(r => (
            <div key={r.name} className="flex flex-wrap items-center justify-between gap-3 border-t border-neutral-800 py-3">
              <div>
                <strong>{r.name}</strong>
                <p className="text-sm text-neutral-400">Direct {r.directCount}/{r.direct} · ${r.invested}/${r.investment}</p>
                <p className="text-sm text-neutral-400">Levels 1–{r.generations} · {r.members}/{r.team} members · ${r.total}/${r.volume}</p>
              </div>
              <button type="button" disabled={busy || !r.eligible} className={button}
                onClick={() => credit(info, r)}>{r.eligible ? "Pay $" + r.salary : "Not eligible"}</button>
            </div>
          ))}
      </>}
    </section>
  );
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
      <Payments key={version} />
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
