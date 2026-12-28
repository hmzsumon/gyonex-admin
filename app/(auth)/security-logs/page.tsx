"use client";
import {useState} from "react";
import {apiSlice} from "@/redux/features/api/apiSlice";

type Job={_id:string;state:string;started?:string;finished?:string;lastSuccess?:string;heartbeat?:string;
  overdue?:boolean;elapsedMs?:number;scanned?:number;created?:number;requestId?:string};
const localTime=(date?:string)=>date ? new Date(date).toLocaleString("en-GB",{timeZone:"Asia/Dhaka"}) : "—";
type Row=Record<string,string>;
const audit=apiSlice.injectEndpoints({endpoints:b=>({
  securityJobs:b.query<{jobs:Job[]},void>({query:()=>"/admin/security-workers",keepUnusedDataFor:0}),
  unlockSecurity:b.mutation<{success:boolean},string>({query:requestId=>({url:"/admin/security-unlock",method:"POST",body:{requestId}})}),
  securityEvents:b.query<{rows:Row[];more:boolean},string>({
    query:q=>"/admin/security-logs?"+q,keepUnusedDataFor:0
  })
})});
export default function Logs(){
  const [unlock,result]=audit.useUnlockSecurityMutation();
  const [filter,setFilter]=useState("");
  const [page,setPage]=useState(1);
  const jobs=audit.useSecurityJobsQuery(undefined,{pollingInterval:60000});
  const {currentData:data,isError,refetch}=audit.useSecurityEventsQuery(filter+"&page="+page);
  return <main className="mx-auto max-w-5xl space-y-4 p-4 text-white">
    <header className="flex justify-between"><h1 className="text-xl font-semibold">Security Logs</h1>
      <button onClick={()=>{void refetch();void jobs.refetch()}}>Refresh</button></header>
    <p className="text-sm text-neutral-400">Dhaka time · Exact matches · IP may identify a proxy.</p>
    <details className="rounded-xl border border-neutral-700 p-3">
      <summary className="cursor-pointer font-medium">Workers and scheduled jobs</summary>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        {jobs.isError?"Status unavailable":jobs.isLoading?"Loading…":!jobs.data?.jobs.length?"No worker reports yet":
          jobs.data.jobs.map(job=><div key={job._id} className="min-w-0 rounded-lg bg-neutral-900 p-3 text-sm">
            <p className="font-semibold">{job._id} · <span className={job.overdue||job.state==="failed"?"text-orange-300":"text-teal-300"}>
              {job.overdue?"Heartbeat overdue":job.state}</span></p>
            {job.heartbeat?<p>Last heartbeat {localTime(job.heartbeat)}</p>:<>
              <p>Started {localTime(job.started)}</p>
              <p>Last success {localTime(job.lastSuccess)}</p>
              {job.elapsedMs!=null&&<p>Duration {job.elapsedMs} ms</p>}
              {job.scanned!=null&&<p>Scanned {job.scanned} · Profit records {job.created}</p>}
              {job.requestId&&<button type="button" className="mt-2 underline" onClick={()=>{setFilter("requestId="+job.requestId);setPage(1)}}>Show log</button>}
            </>}
          </div>)}
      </div>
    </details>
    <p role="status">{result.isSuccess?"Lock cleared":result.isError?"Unable to unlock":""}</p>
    <form className="grid grid-cols-1 sm:grid-cols-2 gap-2 md:grid-cols-4" onSubmit={e=>{
      e.preventDefault();
      const params=new URLSearchParams();
      new FormData(e.currentTarget).forEach((v,k)=>{if(v)params.set(k,["from","to"].includes(k)?String(v)+":00+06:00":String(v));});
      setFilter(params.toString());setPage(1);
    }}>
      {["actor","target","email","ip","country","city","event","outcome","risk","reference","requestId","from","to"].map(k=>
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
