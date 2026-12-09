import { useEffect, useState, type FormEvent } from "react";
import { ITS_YOUR_TURN, type EventConfig } from "../../../shared/evergreenEvent";

const gold = "#b18b3d";
const paper = "#fbf8f1";
const fit = [
  "You have years of professional, corporate or leadership experience.",
  "You want to turn your expertise into a consulting, coaching or service business.",
  "You have started a business but need clearer direction and a path to revenue.",
  "You want to build profitably, with purpose and integrity.",
];
const outcomes = [
  ["Recognize what is already in your hands.", "Identify the experience, strengths and expertise that could become the foundation of your business."],
  ["Stop building in the wrong order.", "Learn which decisions need to come before a website, content or technology."],
  ["Choose a practical next step.", "Leave with one business-building action and see how experienced guidance and practical AI can support you."],
];
export function EvergreenPreview({ event }: { event: EventConfig }) {
  const [stage, setStage] = useState<"landing" | "gift">("landing");
  const [consent, setConsent] = useState(false);
  const [open, setOpen] = useState(false);
  const [firstName, setFirstName] = useState("");
  const [email, setEmail] = useState("");
  const [website, setWebsite] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [links, setLinks] = useState<{giftUrl:string;accessUrl:string}|null>(null);
  useEffect(() => {
    let active = true;
    fetch("/api/evergreen/status", {cache:"no-store"}).then(r=>r.ok?r.json():null)
      .then(v=>{if(active)setOpen(v?.open===true);}).catch(()=>{});
    return ()=>{active=false;};
  }, []);
  async function register(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!open || busy) return;
    setBusy(true); setError("");
    try {
      const q = new URLSearchParams(window.location.search);
      const response = await fetch("/api/evergreen/register", {method:"POST",headers:{"Content-Type":"application/json"},
        body:JSON.stringify({firstName,email,marketingConsent:consent,website,
          source:(q.get("utm_source")||"direct").slice(0,80),campaign:(q.get("utm_campaign")||"").slice(0,120)})});
      const data = await response.json();
      if (!response.ok || !data.ok || !data.giftUrl || !data.accessUrl) throw new Error(data.error || "Registration unavailable. Please try again.");
      setLinks({giftUrl:data.giftUrl,accessUrl:data.accessUrl}); setStage("gift");
    } catch(e) {setError(e instanceof Error?e.message:"Please try again.");}
    finally {setBusy(false);}
  }
  const ctaStyle = "inline-block rounded-sm px-6 py-4 text-base font-bold tracking-wide focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4";
  return <main className="min-h-screen" style={{ background: paper, color: "#181818" }}>
    {!open && <div className="p-3 text-center text-sm font-semibold" style={{background:"#e9dfc6"}}>Development preview only — no registrations, email or personal information are collected.</div>}
    <header className="px-6 py-16 text-center" style={{background:"#151515", color:"#fff"}}>
      <div className="mx-auto max-w-3xl">
        <div className="text-sm uppercase tracking-widest" style={{color:"#e3c575"}}>{event.brand}</div>
        <div className="mx-auto my-6 h-px w-24" style={{background:gold}}/>
        <p className="text-sm font-semibold uppercase tracking-widest">Free on-demand masterclass</p>
        <h1 className="my-5 font-serif text-5xl font-bold sm:text-7xl" style={{color:"#e3c575"}}>{event.title}</h1>
        <h2 className="text-2xl sm:text-3xl font-serif">{event.subtitle}</h2>
        <p className="mx-auto my-6 max-w-xl text-lg leading-relaxed">{event.promise}</p>
        <a href="#registration" className={ctaStyle} style={{background:"#e3c575",color:"#151515"}}>{event.cta}</a>
        <p className="mt-4 text-sm">Complimentary direction exercise with registration. Watch on your schedule.</p>
      </div>
    </header>
    <section className="mx-auto max-w-3xl px-6 py-12">
      <h2 className="font-serif text-3xl font-bold">You are not starting from scratch.</h2>
      <p className="mt-4 text-lg leading-relaxed">You've spent years leading people, solving problems and producing results for others. But building a business of your own requires different decisions. Stop treating yourself like a beginner. Start with what God has already placed in your hands.</p>
      <p className="mt-4 text-lg leading-relaxed">You don't need to spend another year trying to figure out which step comes first.</p>
      <h2 className="mt-10 font-serif text-3xl font-bold">What you'll discover</h2>
      <div className="mt-5 space-y-5">{outcomes.map(([title, body], i) => <div key={title} className="flex gap-4 border-b pb-4" style={{borderColor:"#ded6c5"}}>
        <span className="text-2xl font-serif" style={{color:"#846020"}}>0{i+1}</span><div><h3 className="font-bold text-lg">{title}</h3><p className="mt-1 leading-relaxed">{body}</p></div>
      </div>)}</div>
      <h2 className="mt-10 font-serif text-3xl font-bold">This is for you if...</h2>
      <ul className="mt-4 list-disc space-y-3 pl-6">{fit.map(x => <li key={x}>{x}</li>)}</ul>
      <p className="mt-5">This is not a promise of overnight income or an AI tool that makes decisions for you. It is an invitation to do the foundational work in the right order.</p>
      <div className="mt-10 border p-6" style={{borderColor:gold,background:"#fff"}}>
        <p className="text-sm font-semibold uppercase tracking-widest">Your complimentary registration gift</p>
        <h2 className="mt-2 font-serif text-2xl font-bold">{event.gift.title}</h2>
        <p className="mt-3">{event.gift.description}</p>
        <p className="mt-3">A practical resource to use even if we never work together.</p>
      </div>
      <h2 className="mt-10 font-serif text-3xl font-bold">Meet Tabitha Rector</h2>
      <p className="mt-4 leading-relaxed">I bring more than 30 years of business, banking, sales and leadership experience. My Christian faith informs how I serve and build. Women of any faith are welcome. My goal is to help you make sound decisions and build a business that serves your life and calling rather than consumes them.</p>
      <p className="mt-5 font-semibold">Your expertise. My business guidance. Clarity Pro™ as your strategic collaborator.</p>
    </section>
    <section id="registration" className="mx-auto max-w-2xl scroll-mt-6 px-6 pb-16">
      <div className="border p-6 sm:p-8" style={{borderColor:gold,background:"#fff"}}>
        {stage === "landing" ? <>
          <h2 className="font-serif text-3xl font-bold">It's your turn to build.</h2>
          <p className="my-4">{open?"Register for your free masterclass and complimentary exercise.":"Registration preview: the released page will request first name and email only."}</p>
          <form onSubmit={register}>
          <div className="space-y-3" aria-label="Example fields">
            <label className="block text-sm font-semibold">First name<input className="mt-1 w-full border p-3" value={open?firstName:"Example"} onChange={e=>setFirstName(e.target.value)} disabled={!open} required maxLength={120} autoComplete="given-name" /></label>
            <label className="block text-sm font-semibold">Email<input className="mt-1 w-full border p-3" type="email" value={open?email:"example@example.com"} onChange={e=>setEmail(e.target.value)} disabled={!open} required maxLength={320} autoComplete="email" /></label>
            <label className="flex items-start gap-3 text-sm"><input type="checkbox" checked={consent} onChange={e=>setConsent(e.target.checked)} className="mt-1"/>Optional: I would also like to receive business teaching and offers by email. I can unsubscribe anytime.</label>
          </div>
          {open && <div className="hidden" aria-hidden="true"><label>Leave blank<input tabIndex={-1} autoComplete="off" value={website} onChange={e=>setWebsite(e.target.value)}/></label></div>}
          {error && <p role="alert" className="mt-3 text-red-700">{error}</p>}
          <button type={open?"submit":"button"} disabled={busy} className={ctaStyle+" mt-6 w-full"} style={{background:"#181818",color:"#f2d78e"}} onClick={()=>{if(!open)setStage("gift");}}>{open?(busy?"Registering…":event.cta):"Preview registration and gift"}</button>
          </form>
          {!open && <p className="mt-3 text-xs">No real registration occurs. The recording and approved gift delivery links are not yet configured.</p>}
        </> : <div aria-live="polite">
          <h2 className="font-serif text-3xl font-bold">Your next step starts here.</h2>
          <p className="mt-3">{links?"Your registration is complete. Your exercise and recording are available below.":"Example confirmation screen. In the released journey, your gift and masterclass access will also be emailed to you."}</p>
          <h3 className="mt-6 font-bold">{event.gift.title}</h3>
          <ol className="mt-3 list-decimal space-y-3 pl-6">
            <li>Write three strengths or results you have repeatedly demonstrated.</li>
            <li>Name one problem people already trust you to solve.</li>
            <li>Identify one specific person or type of business that needs that result.</li>
            <li>Complete: I help [who] achieve [result] by [how].</li>
            <li>Choose one conversation or action you can take this week to validate the idea.</li>
          </ol>
          <p className="mt-5 text-sm">{links?"Marketing consent":"Marketing consent example"}: {consent ? "requested; confirmation still required" : "not requested"}. Gift access is the same either way.</p>
          {links ? <div className="mt-6 flex flex-wrap gap-3"><a className={ctaStyle} style={{background:"#181818",color:"#f2d78e"}} href={links.giftUrl}>Open my gift</a><a className={ctaStyle+" border"} href={links.accessUrl}>Watch the masterclass</a></div>:<p className="mt-3 text-sm font-semibold">Recording access not yet available in this preview.</p>}
          <button className={ctaStyle+" mt-5 border"} onClick={()=>{setStage("landing");setConsent(false);setLinks(null);setFirstName("");setEmail("");}}>Return to preview</button>
        </div>}
      </div>
    </section>
    <footer className="px-6 py-6 text-center text-sm" style={{background:"#151515",color:"#e3c575"}}>In His Name, By His Hand, For His Glory<br/>{event.brand}</footer>
  </main>;
}
export default function ItsYourTurn() { return <EvergreenPreview event={ITS_YOUR_TURN}/>; }
