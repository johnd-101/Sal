"use client";
import { useEffect, useMemo, useState } from "react";
import { createClient } from "@supabase/supabase-js";
const supabase=createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!,process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!);
type Tx={id:string;title:string;amount:number;type:"INCOME"|"EXPENSE";category:string;note?:string|null;date:string};
const empty={title:"",amount:"",type:"EXPENSE",category:"General",note:"",date:new Date().toISOString().slice(0,10)};
const fmt=(n:number)=>"R "+(isFinite(n)?n:0).toLocaleString("en-ZA",{minimumFractionDigits:2,maximumFractionDigits:2});
const pct=(n:number)=>(isFinite(n)?n:0).toFixed(1)+"%";
const thisMonth=new Date().toISOString().slice(0,7);
const input="w-full rounded-xl bg-slate-800 border border-slate-700 px-3 py-2.5 outline-none focus:border-emerald-400 [color-scheme:dark]";
function loadSaved<T>(key:string,fallback:T):T{
 try{const s=typeof window!=="undefined"?localStorage.getItem(key):null;return s?{...fallback,...JSON.parse(s)}:fallback;}catch{return fallback;}
}
function Field({label,value,onChange}:{label:string;value:string;onChange:(v:string)=>void}){
 return <label className="block"><span className="text-sm text-slate-400">{label}</span><input className={input+" mt-1"} type="number" step="0.01" min="0" value={value} onChange={e=>onChange(e.target.value)}/></label>;
}
function Rows({rows}:{rows:[string,number][]}){
 return <>{rows.map(([l,v])=><div key={l} className="flex justify-between gap-3 border-t border-white/10 pt-3 text-sm"><span className="text-slate-400">{l}</span><span className="font-semibold">{fmt(v)}</span></div>)}</>;
}
function VehicleCalculator(){
 const[v,setV]=useState(()=>loadSaved("budget-vehicle",{price:"350000",deposit:"35000",tradeIn:"0",rate:"11.75",term:"72",balloon:"0",initiation:"1207.50",admin:"69"}));
 useEffect(()=>{localStorage.setItem("budget-vehicle",JSON.stringify(v))},[v]);
 const set=(k:string,val:string)=>setV(p=>({...p,[k]:val}));
 const price=+v.price||0,deposit=+v.deposit||0,tradeIn=+v.tradeIn||0;
 const loan=Math.max(0,price-deposit-tradeIn+(+v.initiation||0));
 const r=(+v.rate||0)/100/12,n=+v.term||0,balloonAmt=price*((+v.balloon||0)/100);
 const pmt=n===0?0:r===0?(loan-balloonAmt)/n:(loan-balloonAmt/Math.pow(1+r,n))*r/(1-Math.pow(1+r,-n));
 const monthly=pmt+(+v.admin||0);
 return <div className="grid md:grid-cols-2 gap-4">
  <div className="rounded-2xl bg-white/5 border border-white/10 p-5 grid sm:grid-cols-2 gap-3">
   <Field label="Vehicle price (R)" value={v.price} onChange={x=>set("price",x)}/>
   <Field label="Deposit (R)" value={v.deposit} onChange={x=>set("deposit",x)}/>
   <Field label="Trade-in (R)" value={v.tradeIn} onChange={x=>set("tradeIn",x)}/>
   <Field label="Interest rate % p.a. (prime + margin)" value={v.rate} onChange={x=>set("rate",x)}/>
   <label className="block"><span className="text-sm text-slate-400">Term (months)</span><select className={input+" mt-1"} value={v.term} onChange={e=>set("term",e.target.value)}>{[12,24,36,48,54,60,72,84,96].map(m=><option key={m} value={m}>{m} months</option>)}</select></label>
   <Field label="Balloon / residual % of price" value={v.balloon} onChange={x=>set("balloon",x)}/>
   <Field label="Initiation fee (R, once-off, financed)" value={v.initiation} onChange={x=>set("initiation",x)}/>
   <Field label="Monthly admin fee (R)" value={v.admin} onChange={x=>set("admin",x)}/>
   <p className="sm:col-span-2 text-xs text-slate-500">Estimate only. Excludes insurance, licence/registration and on-the-road fees. Balloon is payable at end of term / on trade-in.</p>
  </div>
  <div className="rounded-2xl bg-white/5 border border-white/10 p-5 space-y-3">
   <div><p className="text-sm text-slate-400">Monthly repayment</p><p className="text-4xl font-bold text-emerald-400">{fmt(monthly)}<span className="text-base text-slate-400"> /month</span></p></div>
   <Rows rows={[["Amount financed",loan],["Repayment excl. admin fee",pmt],["Balloon payment at end",balloonAmt],["Total interest",Math.max(0,pmt*n+balloonAmt-loan)],["Total cost (deposit + trade-in + repayments + balloon)",monthly*n+balloonAmt+deposit+tradeIn]]}/>
  </div></div>;
}
type Plan={initial:string;monthly:string;rate:string;years:string;increase:string;goal:string};
function calcSavings(s:Plan){
 const r=(+s.rate||0)/100/12,years=Math.min(50,Math.max(0,+s.years||0));
 let balance=+s.initial||0,contributed=balance,contribution=+s.monthly||0;
 const yearly:{year:number;balance:number}[]=[];
 for(let y=1;y<=years;y++){for(let m=0;m<12;m++){balance=balance*(1+r)+contribution;contributed+=contribution;}yearly.push({year:y,balance});contribution*=1+(+s.increase||0)/100;}
 const goal=+s.goal||0;
 return{balance,contributed,interest:Math.max(0,balance-contributed),years,yearly,goal,goalPct:goal>0?Math.min(100,balance/goal*100):0};
}
function PlanCard({title,s,onChange,color}:{title:string;s:Plan;onChange:(k:string,v:string)=>void;color:string}){
 const c=calcSavings(s);
 return <div className="space-y-4"><h2 className="text-xl font-bold">{title}</h2>
  <div className="rounded-2xl bg-white/5 border border-white/10 p-5 grid sm:grid-cols-2 gap-3">
   <Field label="Starting amount (R)" value={s.initial} onChange={x=>onChange("initial",x)}/>
   <Field label="Monthly contribution (R)" value={s.monthly} onChange={x=>onChange("monthly",x)}/>
   <Field label="Interest / growth % p.a." value={s.rate} onChange={x=>onChange("rate",x)}/>
   <Field label="Years" value={s.years} onChange={x=>onChange("years",x)}/>
   <Field label="Annual contribution increase %" value={s.increase} onChange={x=>onChange("increase",x)}/>
   <Field label="Savings goal (R)" value={s.goal} onChange={x=>onChange("goal",x)}/>
  </div>
  <div className="rounded-2xl bg-white/5 border border-white/10 p-5 space-y-3">
   <div><p className="text-sm text-slate-400">Projected value after {c.years} years</p><p className={`text-3xl font-bold ${color}`}>{fmt(c.balance)}</p></div>
   {c.goal>0&&<div><div className="flex justify-between text-sm mb-1"><span className="text-slate-400">Goal {fmt(c.goal)}</span><span>{c.goalPct.toFixed(0)}%</span></div>
    <div className="h-3 rounded-full bg-slate-800 overflow-hidden"><div className="h-full bg-gradient-to-r from-emerald-500 to-teal-400" style={{width:`${c.goalPct}%`}}/></div>
    <p className="text-sm text-slate-400 mt-1">{c.balance>=c.goal?`Goal reached, ${fmt(c.balance-c.goal)} over`:`${fmt(c.goal-c.balance)} short of goal`}</p></div>}
   <Rows rows={[["Total contributed",c.contributed],["Interest / growth earned",c.interest]]}/>
   <div className="max-h-64 overflow-y-auto space-y-1 pt-2">{c.yearly.map(y=><div key={y.year} className="flex justify-between text-sm text-slate-300"><span>Year {y.year}</span><span>{fmt(y.balance)}</span></div>)}</div>
  </div></div>;
}
function SavingsCalculator(){
 const[a,setA]=useState<Plan>(()=>loadSaved("budget-savings-a",{initial:"10000",monthly:"2000",rate:"8",years:"10",increase:"5",goal:"500000"}));
 const[b,setB]=useState<Plan>(()=>loadSaved("budget-savings-b",{initial:"10000",monthly:"3000",rate:"10",years:"10",increase:"5",goal:"500000"}));
 useEffect(()=>{localStorage.setItem("budget-savings-a",JSON.stringify(a))},[a]);
 useEffect(()=>{localStorage.setItem("budget-savings-b",JSON.stringify(b))},[b]);
 const ca=calcSavings(a),cb=calcSavings(b),diff=cb.balance-ca.balance;
 return <div className="space-y-6"><div className="grid lg:grid-cols-2 gap-6">
   <PlanCard title="🏦 Plan A" s={a} color="text-emerald-400" onChange={(k,v)=>setA(p=>({...p,[k]:v}))}/>
   <PlanCard title="🏦 Plan B" s={b} color="text-sky-400" onChange={(k,v)=>setB(p=>({...p,[k]:v}))}/></div>
  <div className="rounded-2xl bg-white/5 border border-white/10 p-5 space-y-3"><h2 className="font-semibold">Plan A vs Plan B</h2>
   {([["Projected value",ca.balance,cb.balance],["Total contributed",ca.contributed,cb.contributed],["Interest / growth earned",ca.interest,cb.interest]] as [string,number,number][]).map(([l,va,vb])=>
    <div key={l} className="grid grid-cols-3 gap-3 border-t border-white/10 pt-3 text-sm"><span className="text-slate-400">{l}</span><span className="font-semibold text-emerald-400">{fmt(va)}</span><span className="font-semibold text-sky-400">{fmt(vb)}</span></div>)}
   <p className="text-sm pt-2">{diff===0?"Both plans end equal.":<><b className={diff>0?"text-sky-400":"text-emerald-400"}>{diff>0?"Plan B":"Plan A"}</b> ends <b>{fmt(Math.abs(diff))}</b> ahead.</>}</p>
   <p className="text-xs text-slate-500">Compounded monthly, contribution added at month-end. Estimate only, excludes tax and fees.</p></div></div>;
}
function KpiReport({items,month,income,expense,categoryTotals}:{items:Tx[];month:string;income:number;expense:number;categoryTotals:{category:string;total:number}[]}){
 const[report,setReport]=useState<"overview"|"cashflow"|"category"|"trend"|"savings"|"forecast">("overview");
 const cur=month||thisMonth;
 const[y,m]=cur.split("-").map(Number);
 const prevDate=new Date(y,m-2,1),prev=`${prevDate.getFullYear()}-${String(prevDate.getMonth()+1).padStart(2,"0")}`;
 const sum=(mo:string,type:string)=>items.filter(i=>i.date.slice(0,7)===mo&&i.type===type).reduce((s,i)=>s+i.amount,0);
 const pInc=sum(prev,"INCOME"),pExp=sum(prev,"EXPENSE");
 const change=(now:number,before:number)=>before===0?(now===0?"—":"new"):`${now>=before?"▲":"▼"} ${pct(Math.abs(now-before)/before*100)} vs ${prev}`;
 const days=month?new Date(y,m,0).getDate():30;
 const monthItems=items.filter(i=>i.date.slice(0,7)===cur);
 const expenses=monthItems.filter(i=>i.type==="EXPENSE"),incomes=monthItems.filter(i=>i.type==="INCOME");
 const largest=[...expenses].sort((a,b)=>b.amount-a.amount)[0];
 const largestInc=[...incomes].sort((a,b)=>b.amount-a.amount)[0];
 const savingsRate=income>0?(income-expense)/income*100:0;
 const trend=Array.from({length:12},(_,i)=>{const d=new Date(y,m-12+i,1);const mo=`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}`;return{mo,inc:sum(mo,"INCOME"),exp:sum(mo,"EXPENSE")};});
 const trend6=trend.slice(6),maxTrend=Math.max(1,...trend.flatMap(t=>[t.inc,t.exp]));
 const future=(monthlySave:number,years=10)=>calcSavings({initial:"0",monthly:String(Math.max(0,monthlySave)),rate:"8",years:String(years),increase:"0",goal:"0"}).balance;
 const tips=categoryTotals.slice(0,3).map(c=>({cat:c.category,total:c.total,share:expense?c.total/expense*100:0,cut10:c.total*0.1,cut20:c.total*0.2}));
 const avg=(arr:number[])=>arr.length?arr.reduce((s,v)=>s+v,0)/arr.length:0;
 const activeTrend=trend.filter(t=>t.inc||t.exp);
 const avgInc=avg(activeTrend.map(t=>t.inc)),avgExp=avg(activeTrend.map(t=>t.exp)),avgBal=avgInc-avgExp;
 const bestMonth=[...activeTrend].sort((a,b)=>(b.inc-b.exp)-(a.inc-a.exp))[0];
 const worstMonth=[...activeTrend].sort((a,b)=>(a.inc-a.exp)-(b.inc-b.exp))[0];
 const positiveMonths=activeTrend.filter(t=>t.inc>=t.exp).length;
 const top3Share=expense?tips.reduce((s,t)=>s+t.total,0)/expense*100:0;
 const score=Math.max(0,Math.min(100,Math.round((savingsRate>=20?40:savingsRate>0?savingsRate*2:0)+(income&&expense/income<=0.8?30:income?Math.max(0,30-(expense/income-0.8)*100):0)+(activeTrend.length?positiveMonths/activeTrend.length*30:0))));
 const Cards=({data}:{data:[string,string,string][]})=><div className="grid grid-cols-2 lg:grid-cols-3 gap-3">{data.map(([l,v,sub])=>
   <div key={l} className="rounded-xl bg-slate-900/60 border border-white/10 p-4"><p className="text-xs text-slate-400">{l}</p><p className="text-lg font-bold truncate">{v}</p><p className="text-xs text-slate-500">{sub}</p></div>)}</div>;
 const Bars=({data}:{data:typeof trend})=><div className="space-y-2">{data.map(t=>
   <div key={t.mo} className="grid grid-cols-[64px_1fr] items-center gap-3 text-xs"><span className="text-slate-400">{t.mo}</span><div className="space-y-1">
    <div className="h-2.5 rounded bg-slate-800"><div className="h-full rounded bg-emerald-500" style={{width:`${t.inc/maxTrend*100}%`}}/></div>
    <div className="h-2.5 rounded bg-slate-800"><div className="h-full rounded bg-rose-500" style={{width:`${t.exp/maxTrend*100}%`}}/></div></div>
    <span className="col-start-2 text-slate-500">Income {fmt(t.inc)} • Expenses {fmt(t.exp)} • Balance {fmt(t.inc-t.exp)}</span></div>)}
   <p className="text-xs text-slate-500 mt-2"><span className="text-emerald-400">■</span> Income <span className="text-rose-400">■</span> Expenses</p></div>;
 const SaveTips=()=><div><h3 className="font-semibold mb-2">💡 Best options to save</h3>
   {tips.length===0?<p className="text-sm text-slate-400">Add expenses to get saving options.</p>:
   <div className="space-y-2">{tips.map((t,i)=><div key={t.cat} className="rounded-xl bg-slate-900/60 border border-white/10 p-4 text-sm">
     <b>{i+1}. {t.cat}</b> — {fmt(t.total)} ({pct(t.share)} of spend). Cut 10% saves <b className="text-emerald-400">{fmt(t.cut10)}/month</b> ({fmt(t.cut10*12)}/year); cut 20% saves <b className="text-emerald-400">{fmt(t.cut20)}/month</b>. Investing the 10% cut at 8% for 10 years ≈ <b>{fmt(future(t.cut10))}</b>.</div>)}
    <div className="rounded-xl bg-slate-900/60 border border-white/10 p-4 text-sm">
     {income-expense>0?<>You have <b className="text-emerald-400">{fmt(income-expense)}</b> left. Saving it monthly at 8% for 10 years ≈ <b>{fmt(future(income-expense))}</b>. {savingsRate<20?`Aim for a 20% savings rate: ${fmt(income*0.2)}/month, ${fmt(Math.max(0,income*0.2-(income-expense)))} more than now.`:"You are at/above the 20% savings-rate target. 🎉"}</>
     :<>You are <b className="text-rose-400">{fmt(expense-income)}</b> over income. Cutting the top category above by 20%{tips[0]?` frees ${fmt(tips[0].cut20)}/month`:""} — start there.</>}
    </div></div>}</div>;
 const tabs:[typeof report,string][]=[["overview","📊 Overview"],["cashflow","💸 Cash Flow"],["category","🗂 Category"],["trend","📈 Trend"],["savings","🏦 Savings Health"],["forecast","🔮 Forecast"]];
 return <div className="rounded-2xl bg-white/5 border border-white/10 p-5 space-y-5">
  <h2 className="text-xl font-bold">📊 KPI Reports {month?`• ${month}`:"• All time (trends to "+cur+")"}</h2>
  <div className="flex flex-wrap gap-2">{tabs.map(([k,l])=><button key={k} onClick={()=>setReport(k)} className={`rounded-xl px-3 py-2 text-sm font-semibold ${report===k?"bg-emerald-500 text-black":"bg-slate-800"}`}>{l}</button>)}</div>
  {report==="overview"&&<><Cards data={[
   ["Health score",score+"/100",score>=80?"Excellent":score>=60?"Good":score>=40?"Fair":"Needs attention"],
   ["Savings rate",pct(savingsRate),income-expense>=0?"of income kept":"spending more than income"],
   ["Expense ratio",pct(income?expense/income*100:0),"of income spent"],
   ["Avg daily spend",fmt(expense/days),`${days} days`],
   ["Largest expense",largest?fmt(largest.amount):"—",largest?`${largest.title} • ${largest.category}`:"none"],
   ["Top category",categoryTotals[0]?.category||"—",categoryTotals[0]?`${fmt(categoryTotals[0].total)} • ${pct(expense?categoryTotals[0].total/expense*100:0)} of spend`:"none"],
  ]}/><div><h3 className="font-semibold mb-3">Last 6 months trend</h3><Bars data={trend6}/></div><SaveTips/></>}
  {report==="cashflow"&&<><Cards data={[
   ["Income",fmt(income),change(income,pInc)],["Expenses",fmt(expense),change(expense,pExp)],
   ["Net cash flow",fmt(income-expense),change(income-expense,pInc-pExp)],
   ["Avg daily income",fmt(income/days),`${days} days`],["Avg daily spend",fmt(expense/days),`${days} days`],
   ["Avg daily net",fmt((income-expense)/days),income>=expense?"positive":"negative"],
   ["Income entries",String(incomes.length),largestInc?`largest ${fmt(largestInc.amount)}`:"none"],
   ["Expense entries",String(expenses.length),largest?`largest ${fmt(largest.amount)}`:"none"],
   ["Avg expense",fmt(expenses.length?expense/expenses.length:0),"per expense entry"],
  ]}/><p className="text-sm text-slate-400">For every R 100 earned, you spend <b className="text-white">{fmt(income?expense/income*100:0)}</b> and keep <b className="text-emerald-400">{fmt(income?(income-expense)/income*100:0)}</b>.</p></>}
  {report==="category"&&<><Cards data={[
   ["Categories used",String(categoryTotals.length),"expense categories"],
   ["Top 3 concentration",pct(top3Share),"of all spending"],
   ["Top category",categoryTotals[0]?.category||"—",categoryTotals[0]?fmt(categoryTotals[0].total):"none"],
   ["2nd category",categoryTotals[1]?.category||"—",categoryTotals[1]?fmt(categoryTotals[1].total):"none"],
   ["3rd category",categoryTotals[2]?.category||"—",categoryTotals[2]?fmt(categoryTotals[2].total):"none"],
   ["Avg per category",fmt(categoryTotals.length?expense/categoryTotals.length:0),"across categories"],
  ]}/><div className="space-y-2">{categoryTotals.map(c=><div key={c.category} className="flex justify-between gap-3 border-t border-white/10 pt-3 text-sm"><span>{c.category} <span className="text-slate-500">({pct(expense?c.total/expense*100:0)})</span></span><span className="font-semibold">{fmt(c.total)} <span className="text-slate-500 font-normal">• 10% cut = {fmt(c.total*0.1)}/mo</span></span></div>)}</div><SaveTips/></>}
  {report==="trend"&&<><Cards data={[
   ["Avg monthly income",fmt(avgInc),`${activeTrend.length} active months`],
   ["Avg monthly expenses",fmt(avgExp),`${activeTrend.length} active months`],
   ["Avg monthly balance",fmt(avgBal),avgBal>=0?"positive":"negative"],
   ["Best month",bestMonth?.mo||"—",bestMonth?fmt(bestMonth.inc-bestMonth.exp):"none"],
   ["Worst month",worstMonth?.mo||"—",worstMonth?fmt(worstMonth.inc-worstMonth.exp):"none"],
   ["Positive months",`${positiveMonths}/${activeTrend.length}`,activeTrend.length?pct(positiveMonths/activeTrend.length*100)+" of months":"none"],
  ]}/><div><h3 className="font-semibold mb-3">Last 12 months trend</h3><Bars data={trend}/></div></>}
  {report==="savings"&&<><Cards data={[
   ["Health score",score+"/100",score>=80?"Excellent":score>=60?"Good":score>=40?"Fair":"Needs attention"],
   ["Savings rate",pct(savingsRate),"target 20%+"],
   ["Saved this period",fmt(income-expense),income-expense>=0?"kept":"overspent"],
   ["20% target",fmt(income*0.2),"per period"],
   ["Gap to 20%",fmt(Math.max(0,income*0.2-(income-expense))),savingsRate>=20?"target reached 🎉":"extra to save"],
   ["Emergency fund (3 months)",fmt(avgExp*3),"based on avg expenses"],
   ["Emergency fund (6 months)",fmt(avgExp*6),"based on avg expenses"],
   ["Months to 3-month fund",income-expense>0?String(Math.ceil(avgExp*3/(income-expense))):"—","at current saving"],
   ["Months to 6-month fund",income-expense>0?String(Math.ceil(avgExp*6/(income-expense))):"—","at current saving"],
  ]}/><SaveTips/></>}
  {report==="forecast"&&<><Cards data={[
   ["Projected yearly income",fmt(income*12),"at current period rate"],
   ["Projected yearly expenses",fmt(expense*12),"at current period rate"],
   ["Projected yearly balance",fmt((income-expense)*12),"at current period rate"],
   ["Saving balance 1 year",fmt(future(income-expense,1)),"invested at 8%"],
   ["Saving balance 5 years",fmt(future(income-expense,5)),"invested at 8%"],
   ["Saving balance 10 years",fmt(future(income-expense,10)),"invested at 8%"],
   ["At 20% rate, 5 years",fmt(future(income*0.2,5)),"invested at 8%"],
   ["At 20% rate, 10 years",fmt(future(income*0.2,10)),"invested at 8%"],
   ["Avg-balance 10 years",fmt(future(avgBal,10)),"using 12-month average"],
  ]}/><p className="text-xs text-slate-500">Forecast assumes the selected period repeats monthly and savings grow at 8% p.a. compounded monthly. Estimate only.</p></>}
 </div>;
}
export default function Home(){
 const[user,setUser]=useState<any>(null);const[authLoading,setAuthLoading]=useState(true);
 const[email,setEmail]=useState("");const[password,setPassword]=useState("");
 const[authError,setAuthError]=useState("");const[authMsg,setAuthMsg]=useState("");
 const[tab,setTab]=useState<"budget"|"vehicle"|"savings">("budget");
 const[items,setItems]=useState<Tx[]>([]);const[form,setForm]=useState(empty);
 const[editId,setEditId]=useState<string|null>(null);const[search,setSearch]=useState("");
 const[sort,setSort]=useState(()=>typeof window!=="undefined"?localStorage.getItem("budget-sort")||"date-desc":"date-desc");
 useEffect(()=>{localStorage.setItem("budget-sort",sort)},[sort]);
 const[month,setMonth]=useState(thisMonth);const[loading,setLoading]=useState(true);const[error,setError]=useState("");
 useEffect(()=>{supabase.auth.getSession().then(({data})=>{setUser(data.session?.user??null);setAuthLoading(false);});
  const{data:l}=supabase.auth.onAuthStateChange((_e,session)=>{setUser(session?.user??null);setAuthLoading(false);});
  return ()=>l.subscription.unsubscribe();},[]);
 async function signIn(e:React.FormEvent){e.preventDefault();setAuthError("");setAuthMsg("");const{error}=await supabase.auth.signInWithPassword({email,password});if(error)setAuthError(error.message);}
 async function signUp(){setAuthError("");setAuthMsg("");const{error}=await supabase.auth.signUp({email,password});if(error)setAuthError(error.message);else setAuthMsg("Account created. If email confirmation is on, check your inbox, then sign in.");}
 async function signOut(){await supabase.auth.signOut();setItems([]);}
 async function load(){setLoading(true);setError("");const{data,error}=await supabase.from("transactions").select("*").order("date",{ascending:false});
  if(error){setError(error.message);setItems([]);}else setItems((data||[]).map(t=>({...t,amount:Number(t.amount)})));setLoading(false);}
 useEffect(()=>{if(user)load();},[user]);
 const monthly=useMemo(()=>month?items.filter(i=>i.date.slice(0,7)===month):items,[items,month]);
 const filtered=useMemo(()=>{const list=monthly.filter(i=>(i.title+i.category).toLowerCase().includes(search.toLowerCase()));
  const by:Record<string,(a:Tx,b:Tx)=>number>={"date-desc":(a,b)=>b.date.localeCompare(a.date),"date-asc":(a,b)=>a.date.localeCompare(b.date),
  "amount-desc":(a,b)=>b.amount-a.amount,"amount-asc":(a,b)=>a.amount-b.amount,"title-asc":(a,b)=>a.title.localeCompare(b.title),
  "title-desc":(a,b)=>b.title.localeCompare(a.title),"category-asc":(a,b)=>(a.category||"").localeCompare(b.category||"")||b.date.localeCompare(a.date),
  "type":(a,b)=>a.type.localeCompare(b.type)||b.date.localeCompare(a.date)};
  return[...list].sort(by[sort]||by["date-desc"]);},[monthly,search,sort]);
 const income=useMemo(()=>monthly.filter(i=>i.type==="INCOME").reduce((s,i)=>s+i.amount,0),[monthly]);
 const expense=useMemo(()=>monthly.filter(i=>i.type==="EXPENSE").reduce((s,i)=>s+i.amount,0),[monthly]);
 const totals=(type:string)=>{const map=new Map<string,number>();monthly.filter(i=>i.type===type).forEach(i=>map.set(i.category||"General",(map.get(i.category||"General")||0)+i.amount));
  return[...map.entries()].map(([category,total])=>({category,total})).sort((a,b)=>b.total-a.total);};
 const categoryTotals=useMemo(()=>totals("EXPENSE"),[monthly]);
 const incomeTotals=useMemo(()=>totals("INCOME"),[monthly]);
 const fIncome=filtered.filter(i=>i.type==="INCOME").reduce((s,i)=>s+i.amount,0);
 const fExpense=filtered.filter(i=>i.type==="EXPENSE").reduce((s,i)=>s+i.amount,0);
 async function submit(e:React.FormEvent){e.preventDefault();setError("");
  const payload={title:form.title.trim(),amount:Number(form.amount),type:form.type,category:form.category.trim()||"General",note:form.note.trim()||null,date:form.date};
  const{error}=editId?await supabase.from("transactions").update(payload).eq("id",editId):await supabase.from("transactions").insert(payload);
  if(error){setError(error.message);return;}setMonth(form.date.slice(0,7));setForm(empty);setEditId(null);load();}
 async function remove(id:string){if(!confirm("Delete this transaction?"))return;const{error}=await supabase.from("transactions").delete().eq("id",id);if(error){setError(error.message);return;}load();}
 function edit(t:Tx){setEditId(t.id);setForm({title:t.title,amount:String(t.amount),type:t.type,category:t.category,note:t.note||"",date:t.date.slice(0,10)});window.scrollTo({top:0,behavior:"smooth"});}
 function exportCSV(){const esc=(x:any)=>`"${String(x??"").replace(/"/g,'""')}"`;
  const rows=[["Date","Title","Type","Category","Amount","Note"],...filtered.map(t=>[t.date.slice(0,10),t.title,t.type,t.category,t.amount.toFixed(2),t.note||""]),[],
  ["","Income","","",income.toFixed(2),""],["","Expenses","","",expense.toFixed(2),""],["","Balance","","",(income-expense).toFixed(2),""]];
  const a=document.createElement("a");a.href=URL.createObjectURL(new Blob(["\uFEFF"+rows.map(r=>r.map(esc).join(",")).join("\n")],{type:"text/csv;charset=utf-8"}));
  a.download=`budget-${month||"all"}.csv`;a.click();URL.revokeObjectURL(a.href);}
 function exportPDF(){const esc=(x:any)=>String(x??"").replace(/&/g,"&amp;").replace(/</g,"&lt;");
  const w=window.open("","_blank");if(!w){alert("Allow pop-ups to print / save PDF");return;}
  w.document.write(`<!doctype html><html><head><title>Budget ${month||"All"}</title><style>body{font-family:Arial;padding:32px;color:#111}table{width:100%;border-collapse:collapse;margin-top:16px}th,td{border-bottom:1px solid #ddd;padding:8px;text-align:left}td:last-child,th:last-child{text-align:right}.totals{margin-top:16px;text-align:right;line-height:1.8}</style></head><body>
  <h1>Budget ${month?esc(month):"All time"}</h1><div>${esc(user?.email||"")} • ${new Date().toLocaleDateString("en-ZA")}</div>
  <table><thead><tr><th>Date</th><th>Title</th><th>Type</th><th>Category</th><th>Amount</th></tr></thead><tbody>
  ${filtered.map(t=>`<tr><td>${t.date.slice(0,10)}</td><td>${esc(t.title)}${t.note?`<br><small>${esc(t.note)}</small>`:""}</td><td>${t.type}</td><td>${esc(t.category)}</td><td>${t.type==="INCOME"?"+":"-"}${fmt(t.amount)}</td></tr>`).join("")}
  </tbody></table><div class="totals">Income: <b>${fmt(income)}</b><br>Expenses: <b>${fmt(expense)}</b><br>Balance: <b>${fmt(income-expense)}</b></div>
  <script>window.onload=()=>window.print()<\/script></body></html>`);w.document.close();}
 const Chart=({title,data,color}:{title:string;data:{category:string;total:number}[];color:string})=>{
  const max=data[0]?.total||1,base=title.includes("Expense")?expense:income;
  return <div className="rounded-2xl bg-white/5 border border-white/10 p-5"><h2 className="font-semibold mb-4">{title}</h2>
   {data.length===0?<p className="text-sm text-slate-400">No data for this month.</p>:<div className="space-y-3">{data.map(d=>
    <div key={d.category}><div className="flex justify-between text-sm mb-1"><span>{d.category}</span><span className="text-slate-300">{fmt(d.total)} <span className="text-slate-500">({base?Math.round(d.total/base*100):0}%)</span></span></div>
    <div className="h-3 rounded-full bg-slate-800 overflow-hidden"><div className={`h-full rounded-full ${color}`} style={{width:`${Math.max(3,d.total/max*100)}%`}}/></div></div>)}</div>}</div>;};
 if(authLoading)return <main className="min-h-screen bg-slate-950 text-slate-300 grid place-items-center">Loading...</main>;
 if(!user)return <main className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-emerald-950 p-4 grid place-items-center">
  <form onSubmit={signIn} className="w-full max-w-sm rounded-3xl bg-white/5 border border-white/10 p-6 space-y-4 shadow-2xl">
   <h1 className="text-2xl font-bold text-center">💰 Johnd Budget</h1><p className="text-sm text-slate-400 text-center">Sign in to continue</p>
   {authError&&<div className="rounded-xl bg-rose-500/10 border border-rose-500/40 text-rose-300 px-4 py-3 text-sm">{authError}</div>}
   {authMsg&&<div className="rounded-xl bg-emerald-500/10 border border-emerald-500/40 text-emerald-300 px-4 py-3 text-sm">{authMsg}</div>}
   <input className={input} type="email" placeholder="Email" required value={email} onChange={e=>setEmail(e.target.value)}/>
   <input className={input} type="password" placeholder="Password" required value={password} onChange={e=>setPassword(e.target.value)}/>
   <button className="w-full rounded-xl bg-emerald-500 hover:bg-emerald-400 text-black font-semibold py-2.5">Sign In</button>
   <button type="button" onClick={signUp} className="w-full rounded-xl bg-slate-700 hover:bg-slate-600 py-2.5">Create Account</button></form></main>;
 return <main className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-emerald-950 p-4 sm:p-8"><div className="mx-auto max-w-5xl space-y-6">
  <div className="flex flex-wrap items-center gap-3 justify-between"><h1 className="text-3xl font-bold">💰 Johnd Budget </h1>
   <div className="flex items-center gap-2 text-sm"><span className="text-slate-400 hidden sm:inline">{user.email}</span>
   <button onClick={signOut} className="rounded-xl bg-slate-700 px-3 py-2.5">Sign Out</button></div></div>
  <div className="flex flex-wrap gap-2">
   <button onClick={()=>setTab("budget")} className={`rounded-xl px-4 py-2.5 font-semibold ${tab==="budget"?"bg-emerald-500 text-black":"bg-slate-800"}`}>💰 Budget</button>
   <button onClick={()=>setTab("vehicle")} className={`rounded-xl px-4 py-2.5 font-semibold ${tab==="vehicle"?"bg-emerald-500 text-black":"bg-slate-800"}`}>🚗 Vehicle Calculator</button>
   <button onClick={()=>setTab("savings")} className={`rounded-xl px-4 py-2.5 font-semibold ${tab==="savings"?"bg-emerald-500 text-black":"bg-slate-800"}`}>🏦 Savings Calculator</button></div>
  <div className={tab==="vehicle"?"":"hidden"}><VehicleCalculator/></div>
  <div className={tab==="savings"?"":"hidden"}><SavingsCalculator/></div>
  <div className={tab==="budget"?"space-y-6":"hidden"}>
  <div className="flex flex-wrap items-center gap-2 justify-end">
   <input type="month" className="rounded-xl bg-slate-800 border border-slate-700 px-3 py-2.5 outline-none focus:border-emerald-400 [color-scheme:dark]" value={month} onChange={e=>setMonth(e.target.value)}/>
   <button onClick={()=>setMonth(thisMonth)} className="rounded-xl bg-slate-700 px-3 py-2.5 text-sm">This Month</button>
   <button onClick={()=>setMonth("")} className={`rounded-xl px-3 py-2.5 text-sm ${month===""?"bg-emerald-500 text-black font-semibold":"bg-slate-700"}`}>All</button>
   <button onClick={exportCSV} className="rounded-xl bg-sky-600 px-3 py-2.5 text-sm">⬇ CSV</button>
   <button onClick={exportPDF} className="rounded-xl bg-rose-600 px-3 py-2.5 text-sm">🖨 PDF / Print</button></div>
  {error&&<div className="rounded-xl bg-rose-500/10 border border-rose-500/40 text-rose-300 px-4 py-3 text-sm">Supabase: {error}</div>}
  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
   {([["Balance",income-expense,"text-white"],["Income",income,"text-emerald-400"],["Expenses",expense,"text-rose-400"]] as [string,number,string][]).map(([l,v,c])=>
    <div key={l} className="rounded-2xl bg-white/5 border border-white/10 p-5"><p className="text-sm text-slate-400">{l}{month?` • ${month}`:" • All time"}</p><p className={`text-2xl font-bold ${c}`}>{fmt(v)}</p></div>)}</div>
  <div className="grid md:grid-cols-2 gap-4">
   <Chart title="Expenses by Category" data={categoryTotals} color="bg-gradient-to-r from-rose-500 to-orange-400"/>
   <Chart title="Income by Category" data={incomeTotals} color="bg-gradient-to-r from-emerald-500 to-teal-400"/></div>
  <KpiReport items={items} month={month} income={income} expense={expense} categoryTotals={categoryTotals}/>
  <form onSubmit={submit} className="rounded-2xl bg-white/5 border border-white/10 p-5 grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
   <input className={input} placeholder="Title *" required value={form.title} onChange={e=>setForm({...form,title:e.target.value})}/>
   <input className={input} placeholder="Amount *" type="number" step="0.01" min="0.01" required value={form.amount} onChange={e=>setForm({...form,amount:e.target.value})}/>
   <select className={input} value={form.type} onChange={e=>setForm({...form,type:e.target.value})}><option value="EXPENSE">Expense</option><option value="INCOME">Income</option></select>
   <input className={input} placeholder="Category" value={form.category} onChange={e=>setForm({...form,category:e.target.value})}/>
   <input className={input} type="date" value={form.date} onChange={e=>setForm({...form,date:e.target.value})}/>
   <input className={input} placeholder="Note (optional)" value={form.note} onChange={e=>setForm({...form,note:e.target.value})}/>
   <div className="flex gap-2 sm:col-span-2 lg:col-span-3">
    <button className="rounded-xl bg-emerald-500 hover:bg-emerald-400 text-black font-semibold px-5 py-2.5">{editId?"Update":"Add Transaction"}</button>
    {editId&&<button type="button" onClick={()=>{setEditId(null);setForm(empty)}} className="rounded-xl bg-slate-700 px-5 py-2.5">Cancel</button>}</div></form>
  <div className="flex flex-col sm:flex-row gap-3">
   <input className={input+" flex-1"} placeholder="Search title or category..." value={search} onChange={e=>setSearch(e.target.value)}/>
   <select className={input+" sm:w-56"} value={sort} onChange={e=>setSort(e.target.value)} aria-label="Sort transactions">
    <option value="date-desc">Sort: Date (newest first)</option><option value="date-asc">Sort: Date (oldest first)</option>
    <option value="amount-desc">Sort: Amount (highest first)</option><option value="amount-asc">Sort: Amount (lowest first)</option>
    <option value="title-asc">Sort: Title (A-Z)</option><option value="title-desc">Sort: Title (Z-A)</option>
    <option value="category-asc">Sort: Category (A-Z)</option><option value="type">Sort: Type (expense / income)</option></select></div>
  <div className="space-y-3">
   {loading?<p className="text-slate-400">Loading...</p>:filtered.length===0?<p className="text-slate-400">No transactions{month?` in ${month}`:""}.</p>:
   filtered.map(t=><div key={t.id} className="flex flex-wrap items-center gap-3 rounded-2xl bg-white/5 border border-white/10 p-4">
    <div className="flex-1 min-w-"><p className="font-semibold">{t.title} <span className="text-xs text-slate-400">• {t.category} • {t.date.slice(0,10)}</span></p>
    {t.note&&<p className="text-sm text-slate-400">{t.note}</p>}</div>
    <p className={`font-bold ${t.type==="INCOME"?"text-emerald-400":"text-rose-400"}`}>{t.type==="INCOME"?"+":"-"}{fmt(t.amount)}</p>
    <button onClick={()=>edit(t)} className="rounded-lg bg-sky-600 px-3 py-1.5 text-sm">Edit</button>
    <button onClick={()=>remove(t.id)} className="rounded-lg bg-rose-600 px-3 py-1.5 text-sm">Delete</button></div>)}
  </div>
  <div className="rounded-2xl bg-emerald-500/10 border border-emerald-500/30 p-5 flex flex-wrap gap-x-8 gap-y-2 items-center justify-between">
   <span className="font-bold">Total ({filtered.length} transaction{filtered.length===1?"":"s"}{search?`, matching "${search}"`:""})</span>
   <span className="text-sm">Income <b className="text-emerald-400">+{fmt(fIncome)}</b></span>
   <span className="text-sm">Expenses <b className="text-rose-400">-{fmt(fExpense)}</b></span>
   <span className="text-lg">Net <b className={fIncome-fExpense>=0?"text-emerald-400":"text-rose-400"}>{fmt(fIncome-fExpense)}</b></span>
  </div>
  </div>
 </div></main>;
}
