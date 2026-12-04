"use client";

import { ChangeEvent, DragEvent, useRef, useState } from "react";

type Finding = { clause: string; whyItMatters: string; suggestedNegotiation: string };
type Analysis = { summary: string[]; riskScore: number; redFlags: Finding[]; missingProtections: string[] };

const rentalSample = `RESIDENTIAL LEASE AGREEMENT\n\nThis Lease is between Greenview Properties (Landlord) and Tenant for 12 months beginning January 1. Rent is $2,100 per month, due on the first day of each month.\n\nLate Fees: Any rent not received by 5:00 PM on the first day is subject to a $150 late fee, plus $50 per day thereafter, without limitation.\n\nRepairs: Tenant is responsible for all repairs and maintenance, including plumbing, heating, appliances, and structural issues, regardless of cause or cost.\n\nEntry: Landlord may enter the premises at any time, without notice, for inspection, repairs, or any other reason.\n\nDeposit: The security deposit is $3,000. Landlord may retain any portion for cleaning, wear and tear, or other costs as determined solely by Landlord. Deposit will be returned within 90 days.\n\nRenewal: Lease automatically renews for another 12 months unless Tenant provides written notice at least 90 days before expiration. Early termination requires payment of all rent due for the remainder of the lease. The agreement contains no additional details about dispute resolution, habitability, or tenant privacy.`;

const jobSample = `EMPLOYMENT OFFER LETTER\n\nWe are pleased to offer you the role of Senior Product Designer at Northstar Labs with a base salary of $125,000 per year, paid biweekly. Your expected start date is March 1. Employment is at-will.\n\nBonus: You may be eligible for a discretionary annual bonus of up to 20% of salary, determined exclusively by the company. You must be actively employed on the payment date to receive any bonus, regardless of when it was earned.\n\nIntellectual Property: Employee assigns to the company all inventions, ideas, works, and discoveries conceived during employment, whether or not related to company business or created using company resources.\n\nNon-Competition: For 24 months after employment ends for any reason, Employee may not work for, advise, or invest in any business that competes with the company anywhere in the world.\n\nTermination: The company may terminate employment at any time without notice. There is no severance commitment. This offer does not specify paid time off, health insurance eligibility, equity details, a process to review performance, or governing law. Please sign and return within 48 hours.`;

function Icon({ name, size = 20 }: { name: string; size?: number }) {
  const common = { width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  if (name === "spark") return <svg {...common}><path d="m12 3 1.9 5.8L20 11l-6.1 2.2L12 19l-1.9-5.8L4 11l6.1-2.2L12 3Z"/><path d="m19 14 .9 2.1L22 17l-2.1.9L19 20l-.9-2.1L16 17l2.1-.9L19 14Z"/></svg>;
  if (name === "file") return <svg {...common}><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z"/><path d="M14 2v6h6M8 13h8M8 17h8"/></svg>;
  if (name === "sun") return <svg {...common}><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42"/></svg>;
  if (name === "moon") return <svg {...common}><path d="M20.9 13A9 9 0 0 1 11 3.1 9 9 0 1 0 20.9 13Z"/></svg>;
  if (name === "check") return <svg {...common}><path d="m5 12 4 4L19 6"/></svg>;
  return <svg {...common}><path d="M12 5v14m-7-7h14"/></svg>;
}

export default function FinePrintApp() {
  const [text, setText] = useState("");
  const [fileName, setFileName] = useState("");
  const [analysis, setAnalysis] = useState<Analysis | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [dark, setDark] = useState(false);
  const [copied, setCopied] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);

  async function extractPdf(file: File) {
    setError(""); setAnalysis(null); setFileName(file.name);
    if (file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf")) { setError("Please choose a PDF file."); return; }
    if (file.size > 15 * 1024 * 1024) { setError("PDF must be 15 MB or smaller."); return; }
    try {
      const pdfjs = await import("pdfjs-dist");
      pdfjs.GlobalWorkerOptions.workerSrc = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjs.version}/pdf.worker.min.mjs`;
      const bytes = new Uint8Array(await file.arrayBuffer());
      const pdf = await pdfjs.getDocument({ data: bytes }).promise;
      const pages: string[] = [];
      for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
        const page = await pdf.getPage(pageNum);
        const content = await page.getTextContent();
        pages.push(content.items.map((item: any) => "str" in item ? item.str : "").join(" "));
      }
      const extracted = pages.join("\n\n").trim();
      if (!extracted) throw new Error("No selectable text found. This may be a scanned PDF; try pasting its text instead.");
      setText(extracted);
    } catch (e) { setError(e instanceof Error ? e.message : "Could not read this PDF."); setFileName(""); }
  }

  function onDrop(event: DragEvent<HTMLDivElement>) { event.preventDefault(); const file = event.dataTransfer.files?.[0]; if (file) void extractPdf(file); }
  function onFileChange(event: ChangeEvent<HTMLInputElement>) { const file = event.target.files?.[0]; if (file) void extractPdf(file); event.target.value = ""; }

  async function scan() {
    setError(""); setAnalysis(null); setLoading(true);
    try {
      const response = await fetch("/api/analyze", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Something went wrong.");
      setAnalysis(data);
    } catch (e) { setError(e instanceof Error ? e.message : "Could not analyze the document. Please try again."); }
    finally { setLoading(false); }
  }

  async function copySummary() {
    if (!analysis) return;
    const risk = analysis.riskScore >= 7 ? "High" : analysis.riskScore >= 4 ? "Medium" : "Lower";
    const content = `FinePrint AI document review\nRisk score: ${analysis.riskScore}/10 (${risk})\n\n${analysis.summary.map(item => `• ${item}`).join("\n")}\n\nPotential red flags:\n${analysis.redFlags.map(item => `• ${item.clause}: ${item.whyItMatters}`).join("\n") || "• No specific red flags identified."}\n\nInformational only, not legal advice.`;
    try { await navigator.clipboard.writeText(content); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch { setError("Clipboard access was blocked by your browser."); }
  }

  const riskLabel = analysis ? analysis.riskScore >= 7 ? "High risk" : analysis.riskScore >= 4 ? "Medium risk" : "Lower risk" : "";
  const riskStyle = analysis ? analysis.riskScore >= 7 ? "bg-red-50 text-red-700 border-red-200" : analysis.riskScore >= 4 ? "bg-amber-50 text-amber-800 border-amber-200" : "bg-emerald-50 text-emerald-800 border-emerald-200" : "";

  return <main className={dark ? "dark min-h-screen" : "min-h-screen"}>
    <div className="mx-auto max-w-6xl px-5 pb-16 sm:px-8">
      <header className="flex h-[84px] items-center justify-between border-b border-black/[.07] dark:border-white/10">
        <a href="#top" className="flex items-center gap-2.5 font-semibold tracking-tight"><span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#34765b] text-white"><Icon name="file" size={19}/></span><span className="text-[19px]">FinePrint<span className="text-[#34765b]"> AI</span></span></a>
        <div className="flex items-center gap-3"><span className="hidden text-xs text-muted sm:block dark:text-gray-400">Your documents stay private</span><button aria-label="Toggle color theme" onClick={() => setDark(!dark)} className="surface flex h-10 w-10 items-center justify-center rounded-xl border border-black/10 bg-white transition hover:bg-gray-50 dark:text-gray-100"><Icon name={dark ? "sun" : "moon"} size={18}/></button></div>
      </header>

      <section id="top" className="mx-auto max-w-3xl pb-10 pt-14 text-center sm:pt-[72px]">
        <div className="mx-auto mb-5 inline-flex items-center gap-2 rounded-full border border-[#d6e7dc] bg-[#edf6f0] px-3.5 py-1.5 text-xs font-medium text-[#34765b]"><Icon name="spark" size={15}/> Clarity before you sign</div>
        <h1 className="text-4xl font-semibold leading-[1.12] tracking-[-.045em] sm:text-[58px]">The fine print, <span className="text-[#34765b]">made clear.</span></h1>
        <p className="subtle mx-auto mt-5 max-w-xl text-[16px] leading-7 text-muted sm:text-lg">Spot contract clauses worth a second look. Get a plain-English summary, potential red flags, and questions to ask before you sign.</p>
      </section>

      <section className="surface mx-auto max-w-4xl rounded-3xl border border-black/[.07] bg-white p-5 shadow-card sm:p-8">
        <div className="mb-5 flex flex-wrap items-end justify-between gap-3"><div><label htmlFor="contract" className="text-sm font-semibold">Your document</label><p className="subtle mt-1 text-xs text-muted">Paste the text below or upload a PDF to get started.</p></div><div className="flex flex-wrap gap-2"><button onClick={() => { setText(rentalSample); setFileName(""); setAnalysis(null); setError(""); }} className="soft rounded-lg bg-[#f3f5f2] px-3 py-2 text-xs font-medium text-[#405148] transition hover:bg-[#e8eee9] dark:text-gray-200">Sample Rental Agreement</button><button onClick={() => { setText(jobSample); setFileName(""); setAnalysis(null); setError(""); }} className="soft rounded-lg bg-[#f3f5f2] px-3 py-2 text-xs font-medium text-[#405148] transition hover:bg-[#e8eee9] dark:text-gray-200">Sample Job Offer</button></div></div>
        <textarea id="contract" value={text} onChange={e => { setText(e.target.value); setFileName(""); setAnalysis(null); }} placeholder="Paste your contract, rental agreement, or offer letter here…" className="field min-h-[230px] w-full resize-y rounded-2xl border border-[#e4e8e4] bg-[#fbfcfa] p-4 text-sm leading-6 text-ink outline-none transition placeholder:text-[#a0aaa3] focus:border-[#74a88d] focus:ring-4 focus:ring-[#34765b]/10 sm:min-h-[270px]" />
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3"><span className="text-xs text-muted dark:text-gray-400">{text.length.toLocaleString()} / 50,000 characters{fileName ? ` · ${fileName}` : ""}</span><input ref={fileInput} type="file" accept="application/pdf,.pdf" onChange={onFileChange} className="hidden"/><div onDragOver={e => e.preventDefault()} onDrop={onDrop} className="flex items-center gap-2"><span className="hidden text-[11px] text-muted sm:inline">Drop a PDF here, or</span><button onClick={() => fileInput.current?.click()} className="flex items-center gap-1.5 rounded-lg border border-[#e2e7e2] px-3 py-2 text-xs font-medium text-[#405148] transition hover:border-[#9bbca7] hover:bg-[#f7faf7] dark:text-gray-200"><Icon name="file" size={15}/> Upload PDF</button></div></div>
        {error && <div role="alert" className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">{error}</div>}
        <button disabled={loading || text.trim().length < 80} onClick={scan} className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-[#34765b] px-5 py-4 text-sm font-semibold text-white shadow-sm transition hover:bg-[#286449] disabled:cursor-not-allowed disabled:opacity-45"><Icon name="spark" size={18}/>{loading ? "Reviewing your document…" : "Scan for Red Flags"}</button>
        <p className="mt-3 text-center text-[11px] leading-5 text-muted dark:text-gray-400">AI can make mistakes. This is informational, not legal advice. Don’t include sensitive personal information.</p>
      </section>

      {loading && <section aria-label="Loading analysis" className="surface mx-auto mt-8 max-w-4xl animate-pulse rounded-3xl border border-black/[.07] bg-white p-6 sm:p-8"><div className="h-5 w-44 rounded bg-gray-200"/><div className="mt-5 h-24 rounded-2xl bg-gray-100"/><div className="mt-5 grid gap-4 sm:grid-cols-2"><div className="h-36 rounded-2xl bg-gray-100"/><div className="h-36 rounded-2xl bg-gray-100"/></div></section>}

      {analysis && !loading && <section aria-live="polite" className="mx-auto mt-8 max-w-4xl space-y-5">
        <div className="surface rounded-3xl border border-black/[.07] bg-white p-6 shadow-card sm:p-8"><div className="flex flex-wrap items-center justify-between gap-4"><div><div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[.12em] text-[#34765b]"><Icon name="spark" size={15}/> Your document review</div><h2 className="mt-2 text-2xl font-semibold tracking-tight">Here’s what stands out</h2></div><div className="flex items-center gap-3"><div className={`rounded-full border px-3 py-1.5 text-xs font-semibold ${riskStyle}`}>{riskLabel}</div><div className="text-right"><span className="text-2xl font-semibold">{analysis.riskScore}</span><span className="text-sm text-muted"> / 10</span><div className="text-[10px] text-muted">risk score</div></div></div></div>
          <div className="soft mt-6 rounded-2xl bg-[#f7f9f6] p-5"><h3 className="text-sm font-semibold">In plain English</h3><ul className="mt-3 space-y-2.5">{analysis.summary.map((item, index) => <li key={index} className="flex gap-2.5 text-sm leading-6 text-[#526057] dark:text-gray-300"><span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#34765b]"/>{item}</li>)}</ul></div>
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3"><h3 className="text-lg font-semibold">Potential red flags <span className="ml-1 text-sm font-normal text-muted">({analysis.redFlags.length})</span></h3><button onClick={copySummary} className="flex items-center gap-2 rounded-lg border border-[#dfe5df] px-3 py-2 text-xs font-medium transition hover:bg-[#f6f8f5] dark:text-gray-200">{copied ? <Icon name="check" size={15}/> : <Icon name="file" size={15}/>} {copied ? "Copied to clipboard" : "Copy Summary to Share"}</button></div>
          {analysis.redFlags.length === 0 ? <div className="mt-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-5 text-sm text-emerald-900">No specific red flags were identified in the provided text. This is not a guarantee that the document is risk-free.</div> : <div className="mt-3 grid gap-3">{analysis.redFlags.map((flag, index) => <article key={index} className={`rounded-2xl border p-5 ${analysis.riskScore >= 7 ? "border-red-200 bg-red-50/70" : analysis.riskScore >= 4 ? "border-amber-200 bg-amber-50/70" : "border-emerald-200 bg-emerald-50/60"}`}><div className="mb-3 flex items-center gap-2"><span className={`h-2 w-2 rounded-full ${analysis.riskScore >= 7 ? "bg-red-500" : analysis.riskScore >= 4 ? "bg-amber-500" : "bg-emerald-500"}`}/><span className="text-[11px] font-semibold uppercase tracking-wider text-muted">Flag {index + 1}</span></div><p className="text-sm font-semibold leading-6">“{flag.clause}”</p><p className="mt-2 text-sm leading-6 text-[#58645c]"><strong className="text-[#35433a]">Why it matters: </strong>{flag.whyItMatters}</p><p className="mt-2 text-sm leading-6 text-[#58645c]"><strong className="text-[#35433a]">What you could ask: </strong>{flag.suggestedNegotiation}</p></article>)}</div>}
          {analysis.missingProtections.length > 0 && <div className="mt-6 border-t border-black/[.07] pt-5"><h3 className="text-sm font-semibold">Protections not found in the text</h3><p className="mt-1 text-xs text-muted">These may be addressed elsewhere in your full agreement.</p><div className="mt-3 flex flex-wrap gap-2">{analysis.missingProtections.map((item, index) => <span key={index} className="rounded-full border border-[#e0e6df] bg-white px-3 py-1.5 text-xs text-[#526057]">{item}</span>)}</div></div>}
          <p className="mt-6 rounded-xl bg-[#f6f7f4] p-3 text-[11px] leading-5 text-muted">This AI-generated review is for informational purposes only and does not constitute legal advice. Laws vary by location; consult a qualified legal professional for advice about your situation.</p>
        </div>
      </section>}

      {!analysis && !loading && <section className="mx-auto mt-9 max-w-4xl"><div className="grid gap-3 sm:grid-cols-3">{[{ n: "01", title: "Add your document", desc: "Paste text or upload a PDF securely." }, { n: "02", title: "Get a clearer picture", desc: "AI flags clauses and missing protections." }, { n: "03", title: "Know what to ask", desc: "Take useful questions into your next conversation." }].map(step => <div key={step.n} className="flex gap-3 rounded-2xl border border-black/[.06] bg-white/70 p-4 dark:bg-[#18211c]"><span className="text-xs font-semibold text-[#34765b]">{step.n}</span><div><h3 className="text-xs font-semibold">{step.title}</h3><p className="mt-1 text-xs leading-5 text-muted dark:text-gray-400">{step.desc}</p></div></div>)}</div></section>}
      <footer className="mt-14 text-center text-[11px] text-muted dark:text-gray-400">FinePrint AI is an informational tool—not a substitute for professional legal advice.</footer>
    </div>
  </main>;
}
