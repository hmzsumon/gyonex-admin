"use client";

import Link from "next/link";
import { useState } from "react";
import { salaryApi, type Review, type RosterQuery } from "@/redux/salaryApi";

const usd = (amount: number) => amount.toLocaleString("en-US", { style: "currency", currency: "USD" });
const button = "rounded-lg bg-teal-300 px-4 py-2 text-sm font-semibold text-black disabled:opacity-40";
const outline = "rounded-lg border border-white/20 px-3 py-2 text-sm disabled:opacity-40";
const labels = { all: "All users", eligible: "Eligible · unpaid", pending: "Not eligible", paid: "Paid" };
const colors = { eligible: "text-teal-300", pending: "text-amber-300", paid: "text-blue-300" };

function SalaryDetails({ id, close, reload }: { id: string; close: () => void; reload: () => void }) {
  const { currentData: user, isFetching, isError, refetch } = salaryApi.useReviewSalaryQuery(id, { refetchOnMountOrArgChange: true });
  const [pay, { isLoading }] = salaryApi.usePaySalaryMutation();
  const [message, setMessage] = useState("");
  const busy = isFetching || isLoading;
  async function confirm(person: Review, rule: Review["rules"][number]) {
    if (!window.confirm("Credit " + usd(rule.salary) + " to " + person.name + " (" + person.customerId +
      ") for " + rule.name + " · " + person.month + "? This will increase the main balance.")) return;
    setMessage("");
    try {
      const { userId, customerId, month, version } = person;
      await pay({ userId, customerId, month, version, rank: rule.name, amount: rule.salary }).unwrap();
      setMessage("Salary credited · " + usd(rule.salary) + " · " + customerId);
    } catch (err) {
      setMessage((err as { data?: { message?: string } }).data?.message || "Check the payment status before retrying.");
    } finally {
      void refetch();
      reload();
    }
  }
  return (
    <section className="space-y-4 rounded-xl border border-teal-300/30 bg-neutral-950 p-4" aria-label="Salary details">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-semibold">{user?.name} · {id}</h2>
        <button className={outline} disabled={isLoading} onClick={close}>Close details</button>
      </div>
      <p role="status">{isLoading ? "Processing payment…" : isFetching ? "Checking eligibility…" : message}</p>
      {isError ? <button className={outline} onClick={refetch}>Retry review</button> : user && <>
        <p className="text-sm text-teal-300">{user.month} · {user.paid
          ? "Paid · " + user.paid.rankAtMonth + " · " + usd(user.paid.amount)
          : user.rules.some(r => r.eligible) ? "Awaiting admin payment" : "No eligible rank yet"}</p>
        {user.rules.map(rule => {
          const conditions = [
            ["Active direct referrals", rule.directCount, rule.direct, false],
            ["Direct investment", rule.invested, rule.investment, true],
            ["Active team members", rule.members, rule.team, false],
            ["Team investment", rule.total, rule.volume, true],
          ] as const;
          return (
            <article key={rule.name} className="rounded-xl border border-neutral-800 bg-neutral-900 p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="font-semibold">{rule.name} · {usd(rule.salary)}</h3>
                  <p className="text-sm text-neutral-300">Levels 1–{rule.generations} · {rule.eligible ? "Eligible" : "Conditions remaining"}</p>
                </div>
                {!user.paid && rule.eligible && <button className={button} disabled={busy}
                  onClick={() => confirm(user, rule)}>Pay {usd(rule.salary)}</button>}
              </div>
              <div className="mt-4 grid gap-4 md:grid-cols-2">
                {conditions.map(([label, value, target, money]) => (
                  <div key={label} className="text-sm">
                    <div className="flex flex-wrap justify-between gap-1">
                      <span>{label}</span>
                      <span className={value >= target ? "text-teal-300" : "text-amber-300"}>
                        {money ? usd(value) : value} / {money ? usd(target) : target}
                      </span>
                    </div>
                    <progress aria-label={label} className="mt-2 block h-1.5 w-full accent-teal-400"
                      max={target || 1} value={target ? Math.min(target, Math.max(0, value)) : 1} />
                  </div>
                ))}
              </div>
            </article>
          );
        })}
        <h3 className="font-semibold">Recent salary payments</h3>
        {!user.history.length && <p className="text-sm text-neutral-400">No main balance salary payments recorded.</p>}
        {user.history.map(row => <p className="text-sm" key={row.month}>
          {row.month} · {row.rankAtMonth} · {usd(row.amount)} · {new Date(row.paidAt).toLocaleString("en-GB", { timeZone: "Asia/Dhaka" })} Dhaka
        </p>)}
      </>}
    </section>
  );
}

export default function SalaryReviews() {
  const [request, setRequest] = useState<RosterQuery>({ search: "", status: "all" });
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState("");
  const [previous, setPrevious] = useState<(string | undefined)[]>([]);
  const { currentData: data, isFetching, isError, refetch } = salaryApi.useSalaryUsersQuery(request, {
    refetchOnMountOrArgChange: true,
  });
  function filter(status: RosterQuery["status"]) {
    setPrevious([]);
    setRequest({ search: search.trim(), status });
  }
  return (
    <main className="mx-auto max-w-6xl space-y-5 p-4 text-white">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Rank &amp; Salary · User reviews</h1>
          <p className="mt-1 text-sm text-neutral-400">{data?.month} · Dhaka time · Admin pays one eligible rank per user each month.</p>
        </div>
        <Link className={outline} href="/rank-salary">Salary conditions</Link>
      </header>
      {selected ? <SalaryDetails key={selected} id={selected} reload={refetch}
        close={() => { setSelected(""); void refetch(); }} /> : <>
        <form className="flex flex-wrap gap-2" onSubmit={e => {
          e.preventDefault();
          if (search.trim() === request.search && !request.after) void refetch();
          else filter(request.status);
        }}>
          <input className="min-w-0 flex-1 rounded-lg border border-neutral-700 bg-neutral-900 p-2"
            type="search" aria-label="Name or customer ID" placeholder="Name or customer ID" maxLength={100}
            value={search} onChange={e => setSearch(e.target.value)} />
          <button className={button}>Search</button>
        </form>
        <div className="flex flex-wrap gap-2">
          {(Object.keys(labels) as RosterQuery["status"][]).map(status =>
            <button key={status} aria-pressed={status === request.status}
              className={status === request.status ? button : outline} onClick={() => filter(status)}>{labels[status]}</button>)}
        </div>
        {isError ? <button className={outline} onClick={refetch}>Retry loading customers</button> :
          isFetching ? <p>Checking ranks…</p> : data && <>
            <div className="divide-y divide-neutral-800 overflow-hidden rounded-xl border border-neutral-800 bg-neutral-950">
              {data.rows.map(row => (
                <div key={row.userId} className="grid items-center gap-3 p-4 sm:grid-cols-[1fr_1.5fr_1fr_auto]">
                  <div><strong>{row.name}</strong><p className="text-sm text-neutral-400">{row.customerId}</p></div>
                  <div>{row.paid ? <p>{row.paid.rankAtMonth} · {usd(row.paid.amount)}</p>
                    : row.eligible.length ? row.eligible.map(r => <p key={r.name}>{r.name} · {usd(r.salary)}</p>) : "No eligible rank"}</div>
                  <span className={colors[row.status]}>{labels[row.status]}</span>
                  <button className={outline} onClick={() => setSelected(row.customerId)}>View details</button>
                </div>
              ))}
              {!data.rows.length && <p className="p-5">{data.next ? "No matches in this batch. Continue to the next page." : "No matching customers."}</p>}
            </div>
            <div className="flex justify-between">
              <button className={outline} disabled={!previous.length} onClick={() => {
                setRequest({ ...request, after: previous.at(-1) });
                setPrevious(previous.slice(0, -1));
              }}>Previous</button>
              <button className={outline} disabled={!data.next} onClick={() => {
                setPrevious([...previous, request.after]);
                setRequest({ ...request, after: data.next ?? undefined });
              }}>Next</button>
            </div>
          </>}
      </>}
    </main>
  );
}
