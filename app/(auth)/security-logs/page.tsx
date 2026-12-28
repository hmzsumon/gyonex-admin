"use client";
import {useState} from "react";
import {apiSlice} from "@/redux/features/api/apiSlice";

type Row=Record<string,string>;
const audit=apiSlice.injectEndpoints({endpoints:b=>({
  unlockSecurity:b.mutation<{success:boolean},string>({query:requestId=>({url:"/admin/security-unlock",method:"POST",body:{requestId}})}),
  securityEvents:b.query<{rows:Row[];more:boolean},string>({
    query:q=>"/admin/security-logs?"+q,keepUnusedDataFor:0
  })
})});
export default function Logs(){
  const [unlock,result]=audit.useUnlockSecurityMutation();
  const [filter,setFilter]=useState("");
  const [page,setPage]=useState(1);
  const {currentData:data,isError,refetch}=audit.useSecurityEventsQuery(filter+"&page="+page);
  return <main className="mx-auto max-w-5xl space-y-4 p-4 text-white">
    <header className="flex justify-between"><h1 className="text-xl font-semibold">Security Logs</h1>
      <button onClick={()=>refetch()}>Refresh</button></header>
    <p className="text-sm text-neutral-400">Dhaka time · Exact matches · IP may identify a proxy.</p>
    <p role="status">{result.isSuccess?"Lock cleared":result.isError?"Unable to unlock":""}</p>
    <form className="grid grid-cols-2 gap-2 md:grid-cols-4" onSubmit={e=>{
      e.preventDefault();
      const params=new URLSearchParams();
      new FormData(e.currentTarget).forEach((v,k)=>{if(v)params.set(k,["from","to"].includes(k)?String(v)+":00+06:00":String(v));});
      setFilter(params.toString());setPage(1);
    }}>
      {["actor","email","ip","event","outcome","risk","reference","requestId","from","to"].map(k=>
        <label key={k} className="text-sm capitalize">{k==="actor"?"Customer ID":k}
          <input name={k} type={["from","to"].includes(k)?"datetime-local":"text"} className="block w-full rounded bg-neutral-800 p-2"/></label>)}
      <button className="self-end rounded bg-teal-300 p-2 text-black">Search</button>
    </form>
    {isError?"Access denied or logs unavailable":!data?"Loading…":!data.rows.length?"No matching events":data.rows.map(r=>
      <details key={r.requestId} className="rounded-xl border border-neutral-700 p-3 [overflow-wrap:anywhere]">
        <summary className="cursor-pointer">
          <span className={r.risk==="high"?"text-orange-300":"text-teal-300"}>{r.status} · {r.outcome}</span> {r.event}
          <p className="text-sm text-neutral-400">{new Date(r.at).toLocaleString("en-GB",{timeZone:"Asia/Dhaka"})} · {r.actor||"—"} · {r.ip}</p>
        </summary>
        {Number(r.status)===429&&<button disabled={result.isLoading} onClick={()=>{if(confirm("Clear this temporary lock?"))void unlock(r.requestId)}}>Unlock</button>}
        {Object.entries(r).map(([k,v])=><p key={k} className="text-sm">{k} · {v}</p>)}
      </details>)}
    <nav className="flex justify-between"><button disabled={page===1} onClick={()=>setPage(page-1)}>Previous</button>{page}
      <button disabled={!data?.more} onClick={()=>setPage(page+1)}>Next</button></nav>
  </main>
}
