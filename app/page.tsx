"use client";
import { useEffect, useMemo, useState } from "react";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

type Tx = { id:string; title:string; amount:number; type:"INCOME"|"EXPENSE"; category:string; note?:string|null; date:string };
const empty = { title:"", amount:"", type:"EXPENSE", category:"General", note:"", date:new Date().toISOString().slice(0,10) };
const fmt = (n:number) => "R " + n.toLocaleString("en-ZA",{minimumFractionDigits:2});
const thisMonth = new Date().toISOString().slice(0,7);

export default function Home(){
  const [items,setItems]=useState<Tx[]>([]);
  const [form,setForm]=useState(empty);
  const [editId,setEditId]=useState<string|null>(null);
  const [search,setSearch]=useState("");
  const [month,setMonth]=useState(thisMonth);
  const [loading,setLoading]=useState(true);
  const [error,setError]=useState("");

  async function load(){
    setLoading(true); setError("");
    const { data, error } = await supabase
      .from("transactions")
      .select("*")
      .order("date",{ascending:false});
    if (error){ console.error(error); setError(error.message); setItems([]); }
    else setItems((data||[]).map(t=>({...t,amount:Number(t.amount)})));
    setLoading(false);
  }
  useEffect(()=>{load()},[]);

  const monthly = useMemo(()=> month ? items.filter(i=>i.date.slice(0,7)===month) : items,[items,month]);
  const filtered = monthly.filter(i=>(i.title+i.category).toLowerCase().includes(search.toLowerCase()));
  const income = useMemo(()=>monthly.filter(i=>i.type==="INCOME").reduce((s,i)=>s+i.amount,0),[monthly]);
  const expense = useMemo(()=>monthly.filter(i=>i.type==="EXPENSE").reduce((s,i)=>s+i.amount,0),[monthly]);

  const categoryTotals = useMemo(()=>{
    const map = new Map<string,number>();
    monthly.filter(i=>i.type==="EXPENSE").forEach(i=>map.set(i.category||"General",(map.get(i.category||"General")||0)+i.amount));
    return [...map.entries()].map(([category,total])=>({category,total})).sort((a,b)=>b.total-a.total);
  },[monthly]);
  const maxCat = categoryTotals[0]?.total || 1;

  const incomeTotals = useMemo(()=>{
    const map = new Map<string,number>();
    monthly.filter(i=>i.type==="INCOME").forEach(i=>map.set(i.category||"General",(map.get(i.category||"General")||0)+i.amount));
    return [...map.entries()].map(([category,total])=>({category,total})).sort((a,b)=>b.total-a.total);
  },[monthly]);
  const maxInc = incomeTotals[0]?.total || 1;

  async function submit(e:React.FormEvent){
    e.preventDefault(); setError("");
    const payload={
      title:form.title.trim(), amount:Number(form.amount), type:form.type,
      category:form.category.trim()||"General", note:form.note.trim()||null, date:form.date,
    };
    const { error } = editId
      ? await supabase.from("transactions").update(payload).eq("id",editId)
      : await supabase.from("transactions").insert(payload);
    if (error){ console.error(error); setError(error.message); return; }
    setMonth(form.date.slice(0,7));
    setForm(empty); setEditId(null); load();
  }
  async function remove(id:string){
    if(!confirm("Delete this transaction?"))return;
    const { error } = await supabase.from("transactions").delete().eq("id",id);
    if (error){ setError(error.message); return; }
    load();
  }
  function edit(t:Tx){ setEditId(t.id); setForm({title:t.title,amount:String(t.amount),type:t.type,category:t.category,note:t.note||"",date:t.date.slice(0,10)}); window.scrollTo({top:0,behavior:"smooth"}); }

  const input="w-full rounded-xl bg-slate-800 border border-slate-700 px-3 py-2.5 outline-none focus:border-emerald-400 [color-scheme:dark]";
  const Chart = ({title,data,max,color}:{title:string;data:{category:string;total:number}[];max:number;color:string}) => (
    <div className="rounded-2xl bg-white/5 border border-white/10 p-5">
      <h2 className="font-semibold mb-4">{title}</h2>
      {data.length===0 ? <p className="text-sm text-slate-400">No data for this month.</p> : (
        <div className="space-y-3">
          {data.map(d=>(
            <div key={d.category}>
              <div className="flex justify-between text-sm mb-1">
                <span>{d.category}</span>
                <span className="text-slate-300">{fmt(d.total)} <span className="text-slate-500">({expense||income ? Math.round(d.total/(title.includes("Expense")?expense:income)*100)||0 : 0}%)</span></span>
              </div>
              <div className="h-3 rounded-full bg-slate-800 overflow-hidden">
                <div className={`h-full rounded-full ${color}`} style={{width:`${Math.max(3,(d.total/max)*100)}%`}} />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );

  return (
    <main className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-emerald-950 p-4 sm:p-8">
      <div className="mx-auto max-w-5xl space-y-6">
        <div className="flex flex-wrap items-center gap-3 justify-between">
          <h1 className="text-3xl font-bold">💰 Budget CRUD</h1>
          <div className="flex items-center gap-2">
            <input type="month" className="rounded-xl bg-slate-800 border border-slate-700 px-3 py-2.5 outline-none focus:border-emerald-400 [color-scheme:dark]" value={month} onChange={e=>setMonth(e.target.value)} />
            <button onClick={()=>setMonth(thisMonth)} className="rounded-xl bg-slate-700 px-3 py-2.5 text-sm">This Month</button>
            <button onClick={()=>setMonth("")} className={`rounded-xl px-3 py-2.5 text-sm ${month===""?"bg-emerald-500 text-black font-semibold":"bg-slate-700"}`}>All</button>
          </div>
        </div>

        {error && <div className="rounded-xl bg-rose-500/10 border border-rose-500/40 text-rose-300 px-4 py-3 text-sm">Supabase: {error}</div>}

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {[["Balance",income-expense,"text-white"],["Income",income,"text-emerald-400"],["Expenses",expense,"text-rose-400"]].map(([l,v,c])=>(
            <div key={l as string} className="rounded-2xl bg-white/5 border border-white/10 p-5">
              <p className="text-sm text-slate-400">{l}{month?` • ${month}`:" • All time"}</p><p className={`text-2xl font-bold ${c}`}>{fmt(v as number)}</p>
            </div>))}
        </div>

        <div className="grid md:grid-cols-2 gap-4">
          <Chart title="Expenses by Category" data={categoryTotals} max={maxCat} color="bg-gradient-to-r from-rose-500 to-orange-400" />
          <Chart title="Income by Category" data={incomeTotals} max={maxInc} color="bg-gradient-to-r from-emerald-500 to-teal-400" />
        </div>

        <form onSubmit={submit} className="rounded-2xl bg-white/5 border border-white/10 p-5 grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
          <input className={input} placeholder="Title *" required value={form.title} onChange={e=>setForm({...form,title:e.target.value})}/>
          <input className={input} placeholder="Amount *" type="number" step="0.01" min="0.01" required value={form.amount} onChange={e=>setForm({...form,amount:e.target.value})}/>
          <select className={input} value={form.type} onChange={e=>setForm({...form,type:e.target.value})}>
            <option value="EXPENSE">Expense</option><option value="INCOME">Income</option>
          </select>
          <input className={input} placeholder="Category" value={form.category} onChange={e=>setForm({...form,category:e.target.value})}/>
          <input className={input} type="date" value={form.date} onChange={e=>setForm({...form,date:e.target.value})}/>
          <input className={input} placeholder="Note (optional)" value={form.note} onChange={e=>setForm({...form,note:e.target.value})}/>
          <div className="flex gap-2 sm:col-span-2 lg:col-span-3">
            <button className="rounded-xl bg-emerald-500 hover:bg-emerald-400 text-black font-semibold px-5 py-2.5">{editId?"Update":"Add Transaction"}</button>
            {editId && <button type="button" onClick={()=>{setEditId(null);setForm(empty)}} className="rounded-xl bg-slate-700 px-5 py-2.5">Cancel</button>}
          </div>
        </form>

        <input className={input} placeholder="Search title or category..." value={search} onChange={e=>setSearch(e.target.value)}/>

        <div className="space-y-3">
          {loading ? <p className="text-slate-400">Loading...</p> :
           filtered.length===0 ? <p className="text-slate-400">No transactions{month?` in ${month}`:""}.</p> :
           filtered.map(t=>(
            <div key={t.id} className="flex flex-wrap items-center gap-3 rounded-2xl bg-white/5 border border-white/10 p-4">
              <div className="flex-1 min-w-[180px]">
                <p className="font-semibold">{t.title} <span className="text-xs text-slate-400">• {t.category} • {t.date.slice(0,10)}</span></p>
                {t.note && <p className="text-sm text-slate-400">{t.note}</p>}
              </div>
              <p className={`font-bold ${t.type==="INCOME"?"text-emerald-400":"text-rose-400"}`}>{t.type==="INCOME"?"+":"-"}{fmt(t.amount)}</p>
              <button onClick={()=>edit(t)} className="rounded-lg bg-sky-600 px-3 py-1.5 text-sm">Edit</button>
              <button onClick={()=>remove(t.id)} className="rounded-lg bg-rose-600 px-3 py-1.5 text-sm">Delete</button>
            </div>))}
        </div>
      </div>
    </main>
  );
}