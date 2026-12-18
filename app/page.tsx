"use client";
import { useEffect, useMemo, useState } from "react";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

type Tx = { id:string; title:string; amount:number; type:"INCOME"|"EXPENSE"; category:string; note?:string|null; date:string };
const empty = { title:"", amount:"", type:"EXPENSE", category:"General", note:"", date:new Date().toISOString().slice(0,10) };
const fmt = (n:number) => "R " + (isFinite(n)?n:0).toLocaleString("en-ZA",{minimumFractionDigits:2,maximumFractionDigits:2});
const thisMonth = new Date().toISOString().slice(0,7);
const input="w-full rounded-xl bg-slate-800 border border-slate-700 px-3 py-2.5 outline-none focus:border-emerald-400 [color-scheme:dark]";

// ---------- SA Vehicle Repayment Calculator ----------
function VehicleField({label,value,onChange}:{label:string;value:string;onChange:(val:string)=>void}){
  return (
    <label className="block"><span className="text-sm text-slate-400">{label}</span>
      <input className={input+" mt-1"} type="number" step="0.01" min="0" value={value} onChange={e=>onChange(e.target.value)}/></label>
  );
}

function VehicleCalculator(){
  const [v,setV]=useState({price:"350000",deposit:"35000",tradeIn:"0",rate:"11.75",term:"72",balloon:"0",initiation:"1207.50",admin:"69"});
  const set=(k:string,val:string)=>setV(prev=>({...prev,[k]:val}));
  const price=+v.price||0, deposit=+v.deposit||0, tradeIn=+v.tradeIn||0;
  const loan=Math.max(0,price-deposit-tradeIn+(+v.initiation||0));
  const r=(+v.rate||0)/100/12, n=+v.term||0;
  const balloonAmt=price*((+v.balloon||0)/100);
  const pmt = n===0?0 : r===0 ? (loan-balloonAmt)/n
    : (loan - balloonAmt/Math.pow(1+r,n)) * r/(1-Math.pow(1+r,-n));
  const monthly=pmt+(+v.admin||0);
  const totalPaid=monthly*n+balloonAmt+deposit+tradeIn;
  const totalInterest=Math.max(0,(pmt*n+balloonAmt)-loan);
  return (
    <div className="grid md:grid-cols-2 gap-4">
      <div className="rounded-2xl bg-white/5 border border-white/10 p-5 grid sm:grid-cols-2 gap-3">
        <VehicleField label="Vehicle price (R)" value={v.price} onChange={val=>set("price",val)}/>
        <VehicleField label="Deposit (R)" value={v.deposit} onChange={val=>set("deposit",val)}/>
        <VehicleField label="Trade-in (R)" value={v.tradeIn} onChange={val=>set("tradeIn",val)}/>
        <VehicleField label="Interest rate % p.a. (prime + margin)" value={v.rate} onChange={val=>set("rate",val)}/>
        <label className="block"><span className="text-sm text-slate-400">Term (months)</span>
          <select className={input+" mt-1"} value={v.term} onChange={e=>set("term",e.target.value)}>
            {[12,24,36,48,54,60,72,84,96].map(m=><option key={m} value={m}>{m} months</option>)}
          </select></label>
        <VehicleField label="Balloon / residual % of price" value={v.balloon} onChange={val=>set("balloon",val)}/>
        <VehicleField label="Initiation fee (R, once-off, financed)" value={v.initiation} onChange={val=>set("initiation",val)}/>
        <VehicleField label="Monthly admin fee (R)" value={v.admin} onChange={val=>set("admin",val)}/>
        <p className="sm:col-span-2 text-xs text-slate-500">Estimate only. Excludes insurance, licence/registration and on-the-road fees. Balloon is payable at end of term / on trade-in.</p>
      </div>
      <div className="rounded-2xl bg-white/5 border border-white/10 p-5 space-y-3">
        <div><p className="text-sm text-slate-400">Monthly repayment</p>
          <p className="text-4xl font-bold text-emerald-400">{fmt(monthly)}<span className="text-base text-slate-400"> /month</span></p></div>
        {[["Amount financed",loan],["Repayment excl. admin fee",pmt],["Balloon payment at end",balloonAmt],
          ["Total interest",totalInterest],["Total cost (deposit + trade-in + repayments + balloon)",totalPaid]].map(([l,val])=>(
          <div key={l as string} className="flex justify-between gap-3 border-t border-white/10 pt-3 text-sm">
            <span className="text-slate-400">{l}</span><span className="font-semibold">{fmt(val as number)}</span></div>
        ))}
      </div>
    </div>
  );
}

// ---------- Savings Calculator ----------
type SavingsPlan={initial:string;monthly:string;rate:string;years:string;increase:string;goal:string};
function calcSavings(s:SavingsPlan){
  const r=(+s.rate||0)/100/12, years=Math.min(50,Math.max(0,+s.years||0));
  let balance=+s.initial||0, contributed=balance, contribution=+s.monthly||0;
  const yearly:{year:number;balance:number;contributed:number}[]=[];
  for(let y=1;y<=years;y++){
    for(let m=0;m<12;m++){ balance=balance*(1+r)+contribution; contributed+=contribution; }
    yearly.push({year:y,balance,contributed});
    contribution*=1+((+s.increase||0)/100);
  }
  return {balance,contributed,interest:Math.max(0,balance-contributed),years,yearly,
    goal:+s.goal||0,goalPct:(+s.goal||0)>0?Math.min(100,balance/(+s.goal)*100):0};
}
function SavingsPlanCard({title,s,onChange,color}:{title:string;s:SavingsPlan;onChange:(k:string,val:string)=>void;color:string}){
  const c=calcSavings(s);
  return (
    <div className="space-y-4">
      <h2 className="text-xl font-bold">{title}</h2>
      <div className="rounded-2xl bg-white/5 border border-white/10 p-5 grid sm:grid-cols-2 gap-3 content-start">
        <VehicleField label="Starting amount (R)" value={s.initial} onChange={val=>onChange("initial",val)}/>
        <VehicleField label="Monthly contribution (R)" value={s.monthly} onChange={val=>onChange("monthly",val)}/>
        <VehicleField label="Interest / growth % p.a." value={s.rate} onChange={val=>onChange("rate",val)}/>
        <VehicleField label="Years" value={s.years} onChange={val=>onChange("years",val)}/>
        <VehicleField label="Annual contribution increase %" value={s.increase} onChange={val=>onChange("increase",val)}/>
        <VehicleField label="Savings goal (R)" value={s.goal} onChange={val=>onChange("goal",val)}/>
      </div>
      <div className="rounded-2xl bg-white/5 border border-white/10 p-5 space-y-3">
        <div><p className="text-sm text-slate-400">Projected value after {c.years} years</p>
          <p className={`text-3xl font-bold ${color}`}>{fmt(c.balance)}</p></div>
        {c.goal>0 && <div>
          <div className="flex justify-between text-sm mb-1"><span className="text-slate-400">Goal {fmt(c.goal)}</span><span>{c.goalPct.toFixed(0)}%</span></div>
          <div className="h-3 rounded-full bg-slate-800 overflow-hidden"><div className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-400" style={{width:`${c.goalPct}%`}}/></div>
          <p className="text-sm text-slate-400 mt-1">{c.balance>=c.goal?`Goal reached, ${fmt(c.balance-c.goal)} over`:`${fmt(c.goal-c.balance)} short of goal`}</p>
        </div>}
        {[["Total contributed",c.contributed],["Interest / growth earned",c.interest]].map(([l,val])=>(
          <div key={l as string} className="flex justify-between gap-3 border-t border-white/10 pt-3 text-sm">
            <span className="text-slate-400">{l}</span><span className="font-semibold">{fmt(val as number)}</span></div>
        ))}
        <div className="max-h-64 overflow-y-auto space-y-1 pt-2">
          {c.yearly.map(y=>(
            <div key={y.year} className="flex justify-between text-sm text-slate-300">
              <span>Year {y.year}</span><span>{fmt(y.balance)}</span></div>
          ))}
        </div>
      </div>
    </div>
  );
}
function SavingsCalculator(){
  const [planA,setPlanA]=useState<SavingsPlan>({initial:"10000",monthly:"2000",rate:"8",years:"10",increase:"5",goal:"500000"});
  const [planB,setPlanB]=useState<SavingsPlan>({initial:"10000",monthly:"3000",rate:"10",years:"10",increase:"5",goal:"500000"});
  const a=calcSavings(planA), b=calcSavings(planB);
  const diff=b.balance-a.balance;
  return (
    <div className="space-y-6">
      <div className="grid lg:grid-cols-2 gap-6">
        <SavingsPlanCard title="🏦 Plan A" s={planA} color="text-emerald-400"
          onChange={(k,val)=>setPlanA(prev=>({...prev,[k]:val}))}/>
        <SavingsPlanCard title="🏦 Plan B" s={planB} color="text-sky-400"
          onChange={(k,val)=>setPlanB(prev=>({...prev,[k]:val}))}/>
      </div>
      <div className="rounded-2xl bg-white/5 border border-white/10 p-5 space-y-3">
        <h2 className="font-semibold">Plan A vs Plan B</h2>
        {[["Projected value",a.balance,b.balance],["Total contributed",a.contributed,b.contributed],
          ["Interest / growth earned",a.interest,b.interest]].map(([l,va,vb])=>(
          <div key={l as string} className="grid grid-cols-3 gap-3 border-t border-white/10 pt-3 text-sm">
            <span className="text-slate-400">{l}</span>
            <span className="font-semibold text-emerald-400">{fmt(va as number)}</span>
            <span className="font-semibold text-sky-400">{fmt(vb as number)}</span></div>
        ))}
        <p className="text-sm pt-2">{diff===0?"Both plans end equal.":
          <><b className={diff>0?"text-sky-400":"text-emerald-400"}>{diff>0?"Plan B":"Plan A"}</b> ends <b>{fmt(Math.abs(diff))}</b> ahead.</>}</p>
        <p className="text-xs text-slate-500">Compounded monthly, contribution added at month-end. Estimate only, excludes tax and fees.</p>
      </div>
    </div>
  );
}

export default function Home(){
  const [user,setUser]=useState<any>(null);
  const [authLoading,setAuthLoading]=useState(true);
  const [email,setEmail]=useState(""); const [password,setPassword]=useState("");
  const [authError,setAuthError]=useState(""); const [authMsg,setAuthMsg]=useState("");
  const [tab,setTab]=useState<"budget"|"vehicle"|"savings">("budget");

  const [items,setItems]=useState<Tx[]>([]);
  const [form,setForm]=useState(empty);
  const [editId,setEditId]=useState<string|null>(null);
  const [search,setSearch]=useState("");
  const [sort,setSort]=useState(()=>typeof window!=="undefined"?localStorage.getItem("budget-sort")||"date-desc":"date-desc");
  useEffect(()=>{localStorage.setItem("budget-sort",sort)},[sort]);
  const [month,setMonth]=useState(thisMonth);
  const [loading,setLoading]=useState(true);
  const [error,setError]=useState("");

  useEffect(()=>{
    supabase.auth.getSession().then(({data})=>{setUser(data.session?.user??null);setAuthLoading(false);});
    const {data:listener}=supabase.auth.onAuthStateChange((_e,session)=>setUser(session?.user??null));
    return ()=>listener.subscription.unsubscribe();
  },[]);

  async function signIn(e:React.FormEvent){e.preventDefault();setAuthError("");setAuthMsg("");
    const {error}=await supabase.auth.signInWithPassword({email,password});
    if(error)setAuthError(error.message);}
  async function signUp(){setAuthError("");setAuthMsg("");
    const {error}=await supabase.auth.signUp({email,password});
    if(error)setAuthError(error.message); else setAuthMsg("Account created. If email confirmation is on, check your inbox, then sign in.");}
  async function signOut(){await supabase.auth.signOut();setItems([]);}

  async function load(){
    setLoading(true); setError("");
    const { data, error } = await supabase.from("transactions").select("*").order("date",{ascending:false});
    if (error){ console.error(error); setError(error.message); setItems([]); }
    else setItems((data||[]).map(t=>({...t,amount:Number(t.amount)})));
    setLoading(false);
  }
  useEffect(()=>{ if(user) load(); },[user]);

  const monthly = useMemo(()=> month ? items.filter(i=>i.date.slice(0,7)===month) : items,[items,month]);
  const filtered = useMemo(()=>{
    const list=monthly.filter(i=>(i.title+i.category).toLowerCase().includes(search.toLowerCase()));
    const by:Record<string,(a:Tx,b:Tx)=>number>={
      "date-desc":(a,b)=>b.date.localeCompare(a.date),
      "date-asc":(a,b)=>a.date.localeCompare(b.date),
      "amount-desc":(a,b)=>b.amount-a.amount,
      "amount-asc":(a,b)=>a.amount-b.amount,
      "title-asc":(a,b)=>a.title.localeCompare(b.title),
      "title-desc":(a,b)=>b.title.localeCompare(a.title),
      "category-asc":(a,b)=>(a.category||"").localeCompare(b.category||"")||b.date.localeCompare(a.date),
      "type":(a,b)=>a.type.localeCompare(b.type)||b.date.localeCompare(a.date),
    };
    return [...list].sort(by[sort]||by["date-desc"]);
  },[monthly,search,sort]);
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
    const payload={title:form.title.trim(),amount:Number(form.amount),type:form.type,category:form.category.trim()||"General",note:form.note.trim()||null,date:form.date};
    const { error } = editId ? await supabase.from("transactions").update(payload).eq("id",editId)
                             : await supabase.from("transactions").insert(payload);
    if (error){ console.error(error); setError(error.message); return; }
    setMonth(form.date.slice(0,7)); setForm(empty); setEditId(null); load();
  }
  async function remove(id:string){
    if(!confirm("Delete this transaction?"))return;
    const { error } = await supabase.from("transactions").delete().eq("id",id);
    if (error){ setError(error.message); return; } load();
  }
  function edit(t:Tx){ setEditId(t.id); setForm({title:t.title,amount:String(t.amount),type:t.type,category:t.category,note:t.note||"",date:t.date.slice(0,10)}); window.scrollTo({top:0,behavior:"smooth"}); }


  function exportCSV(){
    const esc=(x:any)=>`"${String(x??"").replace(/"/g,'""')}"`;
    const rows=[["Date","Title","Type","Category","Amount","Note"],
      ...filtered.map(t=>[t.date.slice(0,10),t.title,t.type,t.category,t.amount.toFixed(2),t.note||""]),
      [],["","Income","","",income.toFixed(2),""],["","Expenses","","",expense.toFixed(2),""],["","Balance","","",(income-expense).toFixed(2),""]];
    const blob=new Blob(["\uFEFF"+rows.map(r=>r.map(esc).join(",")).join("\n")],{type:"text/csv;charset=utf-8"});
    const a=document.createElement("a"); a.href=URL.createObjectURL(blob);
    a.download=`budget-${month||"all"}.csv`; a.click(); URL.revokeObjectURL(a.href);
  }
  function exportPDF(){
    const esc=(x:any)=>String(x??"").replace(/&/g,"&amp;").replace(/</g,"&lt;");
    const w=window.open("","_blank"); if(!w){alert("Allow pop-ups to print / save PDF");return;}
    w.document.write(`<!doctype html><html><head><title>Budget ${month||"All"}</title>
      <style>body{font-family:Arial,sans-serif;padding:32px;color:#111}h1{margin:0 0 4px}
      table{width:100%;border-collapse:collapse;margin-top:16px}th,td{border-bottom:1px solid #ddd;padding:8px;text-align:left}
      td:last-child,th:last-child{text-align:right}.totals{margin-top:16px;text-align:right;line-height:1.8}
      @media print{button{display:none}}</style></head><body>
      <h1>Budget ${month?esc(month):"All time"}</h1><div>${esc(user?.email||"")} • ${new Date().toLocaleDateString("en-ZA")}</div>
      <table><thead><tr><th>Date</th><th>Title</th><th>Type</th><th>Category</th><th>Amount</th></tr></thead><tbody>
      ${filtered.map(t=>`<tr><td>${t.date.slice(0,10)}</td><td>${esc(t.title)}${t.note?`<br><small>${esc(t.note)}</small>`:""}</td><td>${t.type}</td><td>${esc(t.category)}</td><td>${t.type==="INCOME"?"+":"-"}${fmt(t.amount)}</td></tr>`).join("")}
      </tbody></table>
      <div class="totals">Income: <b>${fmt(income)}</b><br>Expenses: <b>${fmt(expense)}</b><br>Balance: <b>${fmt(income-expense)}</b></div>
      <script>window.onload=()=>window.print()<\/script></body></html>`);
    w.document.close();
  }

  const Chart = ({title,data,max,color}:{title:string;data:{category:string;total:number}[];max:number;color:string}) => (
    <div className="rounded-2xl bg-white/5 border border-white/10 p-5">
      <h2 className="font-semibold mb-4">{title}</h2>
      {data.length===0 ? <p className="text-sm text-slate-400">No data for this month.</p> : (
        <div className="space-y-3">{data.map(d=>(
          <div key={d.category}>
            <div className="flex justify-between text-sm mb-1"><span>{d.category}</span>
              <span className="text-slate-300">{fmt(d.total)} <span className="text-slate-500">({expense||income ? Math.round(d.total/(title.includes("Expense")?expense:income)*100)||0 : 0}%)</span></span></div>
            <div className="h-3 rounded-full bg-slate-800 overflow-hidden"><div className={`h-full rounded-full ${color}`} style={{width:`${Math.max(3,(d.total/max)*100)}%`}} /></div>
          </div>))}</div>)}
    </div>
  );

  if(authLoading) return <main className="min-h-screen bg-slate-950 text-slate-300 grid place-items-center">Loading...</main>;

  if(!user) return (
    <main className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-emerald-950 p-4 grid place-items-center">
      <form onSubmit={signIn} className="w-full max-w-sm rounded-3xl bg-white/5 border border-white/10 p-6 space-y-4 shadow-2xl">
        <h1 className="text-2xl font-bold text-center">💰 Budget CRUD</h1>
        <p className="text-sm text-slate-400 text-center">Sign in to continue</p>
        {authError && <div className="rounded-xl bg-rose-500/10 border border-rose-500/40 text-rose-300 px-4 py-3 text-sm">{authError}</div>}
        {authMsg && <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/40 text-emerald-300 px-4 py-3 text-sm">{authMsg}</div>}
        <input className={input} type="email" placeholder="Email" required value={email} onChange={e=>setEmail(e.target.value)}/>
        <input className={input} type="password" placeholder="Password" required value={password} onChange={e=>setPassword(e.target.value)}/>
        <button className="w-full rounded-xl bg-emerald-500 hover:bg-emerald-400 text-black font-semibold py-2.5">Sign In</button>
        <button type="button" onClick={signUp} className="w-full rounded-xl bg-slate-700 hover:bg-slate-600 py-2.5">Create Account</button>
      </form>
    </main>
  );

  return (
    <main className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-emerald-950 p-4 sm:p-8">
      <div className="mx-auto max-w-5xl space-y-6">
        <div className="flex flex-wrap items-center gap-3 justify-between">
          <h1 className="text-3xl font-bold">💰 Budget CRUD</h1>
          <div className="flex items-center gap-2 text-sm">
            <span className="text-slate-400 hidden sm:inline">{user.email}</span>
            <button onClick={signOut} className="rounded-xl bg-slate-700 px-3 py-2.5">Sign Out</button>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <button onClick={()=>setTab("budget")} className={`rounded-xl px-4 py-2.5 font-semibold ${tab==="budget"?"bg-emerald-500 text-black":"bg-slate-800"}`}>💰 Budget</button>
          <button onClick={()=>setTab("vehicle")} className={`rounded-xl px-4 py-2.5 font-semibold ${tab==="vehicle"?"bg-emerald-500 text-black":"bg-slate-800"}`}>🚗 Vehicle Calculator</button>
          <button onClick={()=>setTab("savings")} className={`rounded-xl px-4 py-2.5 font-semibold ${tab==="savings"?"bg-emerald-500 text-black":"bg-slate-800"}`}>🏦 Savings Calculator</button>
        </div>

        {tab==="vehicle" ? <VehicleCalculator/> : tab==="savings" ? <SavingsCalculator/> : (<>
        <div className="flex flex-wrap items-center gap-2 justify-end">
          <input type="month" className="rounded-xl bg-slate-800 border border-slate-700 px-3 py-2.5 outline-none focus:border-emerald-400 [color-scheme:dark]" value={month} onChange={e=>setMonth(e.target.value)} />
          <button onClick={()=>setMonth(thisMonth)} className="rounded-xl bg-slate-700 px-3 py-2.5 text-sm">This Month</button>
          <button onClick={()=>setMonth("")} className={`rounded-xl px-3 py-2.5 text-sm ${month===""?"bg-emerald-500 text-black font-semibold":"bg-slate-700"}`}>All</button>
          <button onClick={exportCSV} className="rounded-xl bg-sky-600 px-3 py-2.5 text-sm">⬇ CSV</button>
          <button onClick={exportPDF} className="rounded-xl bg-rose-600 px-3 py-2.5 text-sm">🖨 PDF / Print</button>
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

        <div className="flex flex-col sm:flex-row gap-3">
          <input className={input+" flex-1"} placeholder="Search title or category..." value={search} onChange={e=>setSearch(e.target.value)}/>
          <select className={input+" sm:w-56"} value={sort} onChange={e=>setSort(e.target.value)} aria-label="Sort transactions">
            <option value="date-desc">Sort: Date (newest first)</option>
            <option value="date-asc">Sort: Date (oldest first)</option>
            <option value="amount-desc">Sort: Amount (highest first)</option>
            <option value="amount-asc">Sort: Amount (lowest first)</option>
            <option value="title-asc">Sort: Title (A-Z)</option>
            <option value="title-desc">Sort: Title (Z-A)</option>
            <option value="category-asc">Sort: Category (A-Z)</option>
            <option value="type">Sort: Type (expense / income)</option>
          </select>
        </div>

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
        </>)}
      </div>
    </main>
  );
}
