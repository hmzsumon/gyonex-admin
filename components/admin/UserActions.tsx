"use client";

import { useState, type FormEvent } from "react";
import { ArrowDownLeft, ArrowUpRight, Pencil, Wallet, X } from "lucide-react";
import toast from "react-hot-toast";
import {
  type AdminUserRow,
  useEditUserProfileMutation,
  useAdjustUserBalanceMutation,
} from "@/redux/features/admin/adminUsersApi";

const currency = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
const field = "mt-1.5 w-full rounded-lg border border-white/15 bg-[#0B0D12] px-3 py-2.5 text-sm text-white outline-none focus:border-teal-400";
const button = "inline-flex items-center justify-center gap-1.5 rounded-lg border px-4 py-2.5 text-sm font-medium disabled:opacity-50";
const positive = "border-teal-400/30 bg-teal-400/10 text-teal-300 hover:bg-teal-400/15";
const negative = "border-rose-400/30 bg-rose-400/10 text-rose-300 hover:bg-rose-400/15";
const plain = "border-white/15 text-white/85 hover:bg-white/5";
type Mode = "profile" | "add" | "deduct";

function message(error: unknown) {
  const data = (error as { data?: { message?: string; error?: string } })?.data;
  return data?.message || data?.error || "Unable to confirm the change. Refresh to check the account.";
}

export default function UserActions({ user, locked }: { user: AdminUserRow; locked?: number }) {
  const [mode, setMode] = useState<Mode | null>(null);
  return (
    <section className="rounded-2xl border border-white/10 bg-[#0E1014] p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-semibold">Manage account</h2>
          <p className="mt-1 text-xs text-white/60">{user.customerId} · {user.email}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button className={button + " " + (mode === "profile" ? positive : plain)}
            aria-expanded={mode === "profile"} onClick={() => setMode("profile")}>
            <Pencil size={15} /> Edit profile
          </button>
          <button className={button + " " + positive} aria-expanded={mode === "add"} onClick={() => setMode("add")}>
            <ArrowDownLeft size={17} /> Add balance
          </button>
          <button className={button + " " + negative} aria-expanded={mode === "deduct"} onClick={() => setMode("deduct")}>
            <ArrowUpRight size={17} /> Deduct balance
          </button>
        </div>
      </div>
      {mode && (
        <ActionForm key={user._id + mode} user={user} locked={locked} mode={mode} close={() => setMode(null)} />
      )}
    </section>
  );
}

function ActionForm({ user, locked, mode, close }: {
  user: AdminUserRow;
  locked?: number;
  mode: Mode;
  close: () => void;
}) {
  const [profile, setProfile] = useState({
    name: user.name ?? "", email: user.email ?? "", phone: user.phone ?? "",
    country: user.country ?? "", updatedAt: user.updatedAt,
  });
  const [draft, setDraft] = useState({ amount: "", reason: "" });
  const [requestId, setRequestId] = useState(() => crypto.randomUUID());
  const [review, setReview] = useState(false);
  const [error, setError] = useState("");
  const [edit, editStatus] = useEditUserProfileMutation();
  const [adjust, adjustStatus] = useAdjustUserBalanceMutation();
  const busy = editStatus.isLoading || adjustStatus.isLoading;
  const [before] = useState(user.m_balance ?? 0);
  const adding = mode === "add";
  const amount = Number(draft.amount);
  const after = Number((before + (adding ? amount : -amount)).toFixed(8));
  const invalid = !/^\d{1,12}(?:\.\d{1,2})?$/.test(draft.amount) || amount <= 0;
  const insufficient = !adding && after < Math.max(0, locked ?? 0);
  const fields = [
    ["name", "Name", "text"], ["email", "Email", "email"],
    ["phone", "Phone", "tel"], ["country", "Country", "text"],
  ] as const;
  const changed = fields.filter(([key]) => profile[key].trim() !== (user[key] ?? ""));
  const profileMode = mode === "profile";
  const blocked = profileMode
    ? !changed.length || !profile.name.trim() || !profile.email.trim()
    : invalid || insufficient || draft.reason.trim().length < 3;
  const title = profileMode ? "Edit profile" : adding ? "Add to main balance" : "Deduct from main balance";

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (busy || blocked) return;
    if (!review) {
      setReview(true);
      return;
    }
    setError("");
    try {
      const id = user._id;
      const result = profileMode
        ? await edit({ id, ...profile }).unwrap()
        : await adjust({ id, direction: mode, ...draft, expectedBalance: before, requestId }).unwrap();
      toast.success(result.message);
      close();
    } catch (err) {
      setError(message(err));
    }
  }

  return (
    <form onSubmit={submit} className="mt-5 border-t border-white/10 pt-5">
      <div className="mb-4 flex items-center justify-between gap-3">
        <h3 className="flex items-center gap-2 text-sm font-semibold text-white">
          {profileMode ? <Pencil size={16} /> : <Wallet size={16} />} {title}
        </h3>
        <button type="button" aria-label="Close form" disabled={busy} onClick={close} className="p-1 text-white/60"><X size={18} /></button>
      </div>
      <fieldset disabled={busy || review} className="grid gap-4 sm:grid-cols-2">
        {profileMode ? fields.map(([key, label, type]) => (
          <label key={key} className="text-xs text-white/65">
            {label}
            <input className={field} type={type} value={profile[key]} required={key === "name" || key === "email"}
              maxLength={{ name: 100, email: 254, phone: 25, country: 80 }[key]}
              onChange={e => setProfile({ ...profile, [key]: e.target.value })} />
          </label>
        )) : (
          <>
            <label className="text-xs text-white/65">Amount (USD)
              <input className={field} inputMode="decimal" placeholder="0.00" required maxLength={15} value={draft.amount}
                onChange={e => setDraft({ ...draft, amount: e.target.value })} />
            </label>
            <label className="text-xs text-white/65">Reason
              <input className={field} required minLength={3} maxLength={160} value={draft.reason}
                placeholder="Reason for the adjustment" onChange={e => setDraft({ ...draft, reason: e.target.value })} />
            </label>
          </>
        )}
      </fieldset>
      {profileMode ? (
        <>
          {changed.some(([key]) => key === "email") && (
            <p className="mt-3 text-sm text-amber-300">Changing email signs the user out and requires verification of the new address.</p>
          )}
          {review && changed.map(([key, label]) => (
            <p key={key} className="mt-2 break-all text-sm text-white/70">
              {label} · {user[key] || "Empty"} → <strong className="text-white">{profile[key] || "Empty"}</strong>
            </p>
          ))}
        </>
      ) : (
        <div className="mt-4">
          <dl className="grid grid-cols-2 gap-3 rounded-xl border border-white/10 bg-black/20 p-4 text-xs text-white/60 sm:grid-cols-3">
            <div><dt>Current balance</dt><dd className="mt-1 text-base text-white">{currency.format(before)}</dd></div>
            <div><dt>Adjustment</dt><dd className={`mt-1 text-base ${adding ? "text-teal-300" : "text-rose-300"}`}>
              {invalid ? "—" : (adding ? "+" : "−") + currency.format(amount)}
            </dd></div>
            <div><dt>New balance</dt><dd className="mt-1 text-base text-white">{invalid || insufficient ? "—" : currency.format(after)}</dd></div>
          </dl>
          {!adding && !!locked && <p className="mt-2 text-xs text-white/60">Loan reserve {currency.format(locked)}</p>}
          {draft.amount && (invalid || insufficient) && <p className="mt-2 text-sm text-rose-300">
            {invalid ? "Enter a positive amount with up to two decimals." : "Insufficient available balance."}
          </p>}
        </div>
      )}
      {error && <p role="alert" className="mt-3 text-sm text-rose-300">{error}</p>}
      <div className="mt-5 flex flex-wrap justify-end gap-2">
        <button type="button" disabled={busy} className={button + " " + plain}
          onClick={() => {
            if (!review) return close();
            setReview(false);
            setError("");
            setRequestId(crypto.randomUUID());
          }}>
          {review ? "Back" : "Cancel"}
        </button>
        <button type="submit" disabled={busy || blocked} className={button + " " + (mode === "deduct" ? negative : positive)}>
          {busy ? "Saving…" : !review ? "Review changes" : profileMode ? "Confirm changes" : adding ? "Confirm addition" : "Confirm deduction"}
        </button>
      </div>
    </form>
  );
}
