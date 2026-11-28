import React, { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { api } from "./api";
import { ArrowLeftRight, ArrowRight, ChevronDown, Download, RefreshCw, Sparkles } from "lucide-react";
import {Modal} from "./components/ui/index.jsx";
import DossierHeader from "./report/DossierHeader.jsx";
import SectionRail from "./report/SectionRail.jsx";
import OpportunityMap from "./report/OpportunityMap.jsx";
import DeckBasket,{AddToDeck} from "./report/DeckBasket.jsx";
import HeadToHead from "./report/HeadToHead.jsx";
import {SourceCards,SourcePills} from "./report/SourcePills.jsx";
import {displayName} from "./report/companyDisplay.js";
import {stripCitationMarkers as clean} from "./citations.js";
export default function ReportWorkspace() {
  const { id } = useParams(),
    nav = useNavigate(),
    [r, setR] = useState(null),
    [busy, setBusy] = useState(""),
    [error, setError] = useState(""),
    [failure, setFailure] = useState(null),
    [comparisonFailure, setComparisonFailure] = useState(null),
    [companyInfo, setCompanyInfo] = useState(""),
    [competitive, setCompetitive] = useState({market:"",segment:"",competitors:[]}),
    [competitorDraft, setCompetitorDraft] = useState({name:"",website:"",location:"",segment:"",companyInfo:""}),
    [selectedCompetitor, setSelectedCompetitor] = useState(""),
    [reversePerspective, setReversePerspective] = useState(false),
    [view,setView]=useState(()=>localStorage.getItem('kestrel-report-view')||'executive'),
    [filters, setFilters] = useState({ department: "All", effort: "All" }),
    [open, setOpen] = useState(null),
    [summaryOpen, setSummaryOpen] = useState(false);
  const load = () => api("/reports/" + id).then((d) => {
    setR(d.report);
    setCompanyInfo(d.report.companyInfo || "");
    const landscape=d.report.competitiveLandscape?.competitors?d.report.competitiveLandscape:{market:"",segment:"",competitors:[]};setCompetitive(landscape);if(!selectedCompetitor&&landscape.competitors?.[0]?.id)setSelectedCompetitor(landscape.competitors[0].id);
  });
  useEffect(() => {
    load().catch((e) => setError(e.message));
  }, [id]);
  const list = useMemo(
    () =>
      r?.opportunities?.filter(
        (o) =>
          (filters.department === "All" ||
            (o.department || "Cross-functional") === filters.department) &&
          (filters.effort === "All" || o.effort === filters.effort),
      ) || [],
    [r, filters],
  );
  if (!r)
    return <p className="p-12 text-center">{error || "Loading report…"}</p>;
  async function run(path, label, body) {
    if (busy) return;
    setBusy(label);
    setError("");
    setFailure(null);
    try {
      const d = await api(`/reports/${id}/${path}`, { method: "POST", body });
      setR(d.report);
    } catch (e) {
      if(e.code==="TRUNCATED_OUTPUT"||e.code==="INCOMPLETE_OUTPUT")setFailure(e);else setError(e.message);
      if(e.partial) await load().catch(()=>{});
    } finally {
      setBusy("");
    }
  }
  async function saveAnswers() {
    setBusy("answers");
    try {
      const d = await api(`/reports/${id}/discovery`, {
        method: "PUT",
        body: {
          answers: r.discovery.questions.map((q) => ({
            id: q.id,
            answer: q.answer || "",
            status: q.status || "unanswered",
          })),
        },
      });
      setR(d.report);
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy("");
    }
  }
  async function saveCompanyInfo(){
    if(busy)return null;
    setBusy("company-info");setError("");
    try{const d=await api(`/reports/${id}/company-info`,{method:"PUT",body:{companyInfo}});setR(d.report);setCompanyInfo(d.report.companyInfo||"");return d.report}
    catch(e){setError(e.message);return null}
    finally{setBusy("")}
  }
  async function analyzeCompanyInfo(){
    if(busy)return;
    setBusy("company-info");setError("");
    try{
      const saved=await api(`/reports/${id}/company-info`,{method:"PUT",body:{companyInfo}});
      setR(saved.report);
      const d=await api(`/reports/${id}/confirm`,{method:"POST",body:{regenerate:true}});
      setR(d.report);setCompanyInfo(d.report.companyInfo||"");
    }catch(e){setError(e.message)}finally{setBusy("")}
  }
  async function select(o) {
    const d = await api("/ideas", {
      method: "POST",
      body: { reportId: r._id, opportunityId: o._id },
    });
    nav("/ideas/" + d.idea._id);
  }
  async function researchCompetitor(){if(busy)return;setBusy("competitor-profile");setError("");try{const d=await api(`/reports/${id}/competitors/research`,{method:"POST",body:competitorDraft});setR(d.report);setCompetitive(d.report.competitiveLandscape);setSelectedCompetitor(d.competitor.id);setCompetitorDraft({name:"",website:"",location:"",segment:"",companyInfo:""});if(!d.identityNeedsConfirmation)await compareCompetitor(d.competitor.id,d.report)}catch(e){setError(e.message)}finally{setBusy("")}}
  async function confirmCompetitor(cid){setBusy("competitor-confirm");try{const d=await api(`/reports/${id}/competitors/${cid}/confirm`,{method:"POST"});setR(d.report);setCompetitive(d.report.competitiveLandscape)}catch(e){setError(e.message)}finally{setBusy("")}}
  async function compareCompetitor(cid,baseReport,budgetMode="standard"){setBusy("competitor-compare");setError("");setComparisonFailure(null);try{const d=await api(`/reports/${id}/competitors/${cid}/compare`,{method:"POST",body:{budgetMode}});setR(d.report);setCompetitive(d.report.competitiveLandscape);return d}catch(e){if(e.code==="TRUNCATED_OUTPUT"||e.code==="INCOMPLETE_OUTPUT")setComparisonFailure({...e,competitorId:cid});else setError(e.message);if(e.partial)await load().catch(()=>{});else if(baseReport){setR(baseReport);setCompetitive(baseReport.competitiveLandscape)}}finally{setBusy("")}}
  async function recommendCompetitor(cid){setBusy("competitor-recommend");try{const d=await api(`/reports/${id}/competitors/${cid}/recommendations`,{method:"POST"});setR(d.report);setCompetitive(d.report.competitiveLandscape)}catch(e){setError(e.message)}finally{setBusy("")}}
  if (!r.identity.confirmed)
    return (
      <>
        <Head
          title="Confirm the company"
          subtitle="Research starts only after identity confirmation."
        />
        <div className="card p-6 max-w-2xl">
          <h2 className="text-2xl font-semibold">{r.identity.name}</h2>
          <p className="text-slate-500 mt-2">
            {r.identity.website || "Website not supplied"} ·{" "}
            {r.identity.location || "Location unknown"}
          </p>
          {r.companyInfo && (
            <p className="bg-amber-50 p-3 rounded-xl mt-4 text-sm">
              User-provided context attached; it will not be labeled
              independently verified.
            </p>
          )}
          <CompanyInfoFallback value={companyInfo} onChange={setCompanyInfo} onSave={saveCompanyInfo} onAnalyze={analyzeCompanyInfo} busy={!!busy} />
          <button
            className="btn btn-primary mt-5"
            disabled={!!busy}
            onClick={() => run("confirm", "research")}
          >
            {busy ? "Researching…" : "Confirm and research"}{" "}
            <ArrowRight size={15} />
          </button>
          {error && <p className="text-rose-600 mt-3">{error}</p>}
        </div>
      </>
    );
  if(r.status==="failed"||!r.summary)
    return <>
      <Head title={r.identity.name} subtitle={`${r.identity.website||"Website not supplied"} · Research evidence was not saved`} />
      {error&&<p className="bg-rose-50 text-rose-700 p-3 rounded-xl mb-4">{error}</p>}
      <section className="card p-6 max-w-3xl">
        <h2 className="text-lg font-semibold">Website research could not be completed</h2>
        <p className="text-sm text-slate-600 mt-2">Your company selection is preserved. You can retry the public website, or paste public company information and analyze it as a clearly labeled user-provided source.</p>
        <button className="btn btn-secondary mt-4" disabled={!!busy} onClick={()=>run("confirm","research",{regenerate:true})}><RefreshCw size={15}/> Retry website research</button>
        <CompanyInfoFallback value={companyInfo} onChange={setCompanyInfo} onSave={saveCompanyInfo} onAnalyze={analyzeCompanyInfo} busy={!!busy} />
      </section>
    </>;
  const departments = [
      "All",
      ...new Set(
        r.opportunities.map((o) => o.department || "Cross-functional"),
      ),
    ],
    efforts = ["All", ...new Set(r.opportunities.map((o) => o.effort))];
  return (
    <div>
      <DossierHeader report={r} view={view} onView={next=>{setView(next);localStorage.setItem('kestrel-report-view',next)}}/>
      <SectionRail view={view}/>
      <div className="flex flex-wrap gap-2 justify-end mt-3 mb-4"><button className="btn btn-secondary" disabled={!!busy} onClick={()=>run("confirm","research",{regenerate:true})}><RefreshCw size={15}/>Refresh</button><button className="btn btn-primary" disabled={!!busy} onClick={()=>run("opportunities/refine","refine",{regenerate:true})}><Sparkles size={15}/>Refine opportunities</button></div>
      {error && (
        <p className="bg-rose-50 text-rose-700 p-3 rounded-xl mb-4">{error}</p>
      )}
      {failure&&<ReportStageFailure error={failure} busy={!!busy} retryShorter={()=>run("opportunities/retry","opportunity-retry",{budgetMode:"standard"})} retryLarger={()=>run("opportunities/retry","opportunity-retry",{budgetMode:"expanded"})}/>} 
      {r.status==="partial"&&<div className="callout-assumption rounded-xl p-4 mb-4"><b>Company summary saved; opportunity generation is incomplete.</b><p className="text-sm mt-1">Retry only the short opportunity stage. Website research and the saved summary will be reused.</p><div className="flex flex-wrap gap-2 mt-3"><button className="btn btn-secondary" disabled={!!busy} onClick={()=>run("opportunities/retry","opportunity-retry",{budgetMode:"standard"})}>Retry concise output</button><button className="btn btn-secondary" disabled={!!busy} onClick={()=>run("opportunities/retry","opportunity-retry",{budgetMode:"expanded"})}>Retry with bounded larger budget</button></div></div>}
      <div className="flex gap-2 mb-4">
        <Badge text={`Research: ${r.status}`} />
        <Badge text={r.mode === "demo" ? "Simulated" : "Evidence collected"} />
        {r.generation?.provider && (
          <Badge text={`Generated: ${r.generation.provider}`} />
        )}
      </div>
      <main className="min-w-0 w-full">
      <section className="card p-6" id="overview">
        <Title text="Company overview" />
        <p className={`prose-limit text-sm ${summaryOpen?'':'line-clamp-3'}`}>
          {clean(r.summary) || "Not found in available sources."}
        </p>
        {r.summary?.length>240&&<button className="text-accent text-xs font-bold mt-2" onClick={()=>setSummaryOpen(!summaryOpen)}>{summaryOpen?'Show less':'Read more'}</button>}
        {(()=>{const fields=[["Services",r.products],["Customers",r.customers],["Priorities",r.priorities],["Activities",r.workflows]],present=fields.filter(([,items])=>items?.length),missing=fields.filter(([,items])=>!items?.length).map(([title])=>title);return <><div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-3 mt-5">{present.map(([title,items])=><article className="bg-surface-soft rounded-xl p-4 min-w-0 break-words" key={title}><p className="editorial-kicker">{title}</p><ul className="mt-2 space-y-1 text-sm">{items.slice(0,4).map(x=><li key={x}>• {x}</li>)}</ul></article>)}</div>{missing.length>0&&<span className="badge evidence-missing mt-3" title={missing.join(', ')}>Missing information ({missing.length})</span>}</>})()}
      </section>
      <AutomationScan report={r} busy={busy==='automation-scan'} onScan={()=>run('automation-scan','automation-scan')} onCreateIdea={select}/>
      {view==='analyst'&&<section className="card p-5 mt-5" id="discovery">
        <div className="flex justify-between gap-3">
          <Title
            text="Business discovery"
            sub="Answers are user-provided context. Refinement runs only when requested."
          />
          {!r.discovery?.questions?.length && (
            <button
              className="btn btn-secondary"
              disabled={!!busy}
              onClick={() => run("discovery/generate", "questions")}
            >
              Generate questions
            </button>
          )}
        </div>
        {r.discovery?.questions?.length > 0 && (
          <div className="grid md:grid-cols-2 gap-3 mt-3">
            {r.discovery.questions.map((q, i) => (
              <div className="border rounded-xl p-3" key={q.id}>
                <b className="text-sm">{clean(q.question)}</b>
                <div className="flex gap-2 mt-2">
                  <select
                    className="field w-36"
                    value={q.status || "unanswered"}
                    onChange={(e) =>
                      changeQuestion(i, { status: e.target.value })
                    }
                  >
                    <option value="unanswered">Unanswered</option>
                    <option value="answered">Answered</option>
                    <option value="unknown">Unknown</option>
                    <option value="skipped">Skipped</option>
                  </select>
                  <input
                    className="field"
                    disabled={q.status !== "answered"}
                    value={q.answer || ""}
                    onChange={(e) =>
                      changeQuestion(i, { answer: e.target.value })
                    }
                    placeholder="Answer"
                  />
                </div>
              </div>
            ))}
            <button
              className="btn btn-secondary md:col-span-2 justify-self-end"
              onClick={saveAnswers}
            >
              Save answers
            </button>
          </div>
        )}
      </section>}
      {view==='analyst'&&<CompetitiveWorkspace report={r} landscape={competitive} draft={competitorDraft} setDraft={setCompetitorDraft} selected={selectedCompetitor} setSelected={setSelectedCompetitor} reverse={reversePerspective} setReverse={setReversePerspective} busy={busy} research={researchCompetitor} confirm={confirmCompetitor} compare={compareCompetitor} recommend={recommendCompetitor} failure={comparisonFailure}/>} 
      <section className="mt-7" id="opportunities">
        <Title
          text="Where AI can help this company"
          sub="Recommendations are hypotheses; proposed problems and benefits still need validation."
        />
        <OpportunityMap opportunities={r.opportunities} onSelect={o=>{setOpen(o);document.getElementById(`opportunity-${o._id}`)?.scrollIntoView({behavior:'smooth',block:'center'})}}/>
        <div className="grid lg:grid-cols-2 gap-3 my-4"><FilterChips label="Department" values={departments} value={filters.department} onChange={v=>setFilters({...filters,department:v})}/><FilterChips label="Effort" values={efforts} value={filters.effort} onChange={v=>setFilters({...filters,effort:v})}/></div>
        <div className="space-y-3">
          {list.map((o,rank) => (
            <article id={`opportunity-${o._id}`} className="card card-hover relative overflow-hidden p-5 grid lg:grid-cols-[56px_1fr_auto] gap-4" key={o._id}>{rank===0&&<span className="absolute right-0 top-0 bg-amber-500 text-white text-[10px] font-extrabold px-3 py-1 rounded-bl-xl">RECOMMENDED PILOT</span>}
              <div className="w-11 h-11 rounded-full bg-accent-soft text-accent grid place-items-center font-bold">{String(rank+1).padStart(2,"0")}</div><div>
              <div className="flex justify-between">
                <span className="text-xs font-bold text-accent">
                  {o.department || "Cross-functional"} · {o.effort}
                </span>
                {o.needsRefresh && (
                  <span className="badge bg-amber-100 text-amber-800">
                    Needs refresh
                  </span>
                )}
              </div>
              <h3 className="text-lg font-semibold mt-2">{clean(o.title)}</h3>
              <p className="text-sm text-slate-600 mt-2">{clean(o.summary)}</p>
              <div className="grid sm:grid-cols-2 gap-3 mt-4">
                <Fact label="Target user" value={o.targetUser} />
                <Fact label="Task" value={o.problem} />
                <Fact label="Why it fits" value={o.fit} />
                <Fact label="Benefit link" value={o.benefitCausalLink} />
              </div>
              <button
                className="text-accent font-semibold text-sm flex gap-1 mt-4"
                onClick={() => setOpen(o)}
              >
                <ChevronDown size={15} /> See it in action
              </button>
              <div className="flex gap-2 mt-4 flex-wrap">
                <Badge
                  text={
                    (o.sourceReferences || []).length
                      ? "Source-backed context"
                      : "Needs validation"
                  }
                />
                {o.assumptions?.length > 0 && <Badge text="Assumption" />}
              </div>
              </div><div className="flex lg:flex-col gap-2 self-center"><button className="btn btn-primary" onClick={() => select(o)}>Explore solution <ArrowRight size={14}/></button><AddToDeck item={{id:`opportunity:${o._id}`,type:'opportunity',title:o.title,content:[o.summary,o.problem,o.fit].filter(Boolean)}}/></div>
            </article>
          ))}
        </div>
      </section>
      <Modal open={Boolean(open)} onClose={()=>setOpen(null)} title={open?.title||"Opportunity example"}><Badge text="Illustrative — not real company data"/><WorkflowDiagram opportunity={open}/></Modal>
      {r.opportunities[0] && (
        <section className="card border-cyan-200 p-5 mt-5">
          <Title text="Recommended pilot" />
          <b>{clean(r.opportunities[0].title)}</b>
          <p className="text-sm mt-2">{clean(r.opportunities[0].pilot)}</p>
          <p className="text-xs text-amber-700 mt-2">
            Evidence gaps:{" "}
            {(r.opportunities[0].missingInformation || r.gaps || []).join(
              " · ",
            ) || "Baseline required."}
          </p>
          <div className="mt-3"><AddToDeck item={{id:`pilot:${r.opportunities[0]._id}`,type:'pilot',title:`Pilot · ${r.opportunities[0].title}`,content:[r.opportunities[0].pilot,...(r.opportunities[0].metrics||[])].filter(Boolean)}}/></div>
        </section>
      )}
      {view==='analyst'&&<details className="card p-5 mt-5" id="sources">
        <summary className="font-semibold cursor-pointer">
          Sources and assumptions ({r.sources.length} sources)
        </summary>
        <div className="mt-4"><SourceCards sources={r.sources}/><div className="mt-5"><h3 className="font-semibold">Claims and assumptions</h3>{r.claims.map(c=><p className="text-sm py-2 border-b border-token" key={c.id}><span className={`badge mr-2 ${c.kind==='verified'?'evidence-verified':'evidence-assumption'}`}>{c.kind}</span>{c.text} <SourcePills refs={c.sourceIndexes} sources={r.sources}/></p>)}</div></div>
      </details>}
      </main><DeckBasket/>
    </div>
  );
  function changeQuestion(i, patch) {
    setR({
      ...r,
      discovery: {
        ...r.discovery,
        questions: r.discovery.questions.map((x, n) =>
          n === i ? { ...x, ...patch } : x,
        ),
      },
    });
  }
}
function AutomationScan({report,busy,onScan,onCreateIdea}){
 const scan=report.automationScan,groups=scan?[...new Set(scan.checks.map(x=>x.area))]:[],missing=scan?.checks?.filter(x=>x.status==='not_found_on_checked_pages')||[];
 const matchIdea=check=>report.opportunities?.find(o=>String(`${o.title} ${o.summary} ${o.problem} ${o.solution}`).toLowerCase().includes(String(check.suggestion||'').toLowerCase().split(' ')[0]));
 return <section className="card p-5 mt-5 scroll-mt-20" id="automation"><div className="flex flex-wrap justify-between gap-3"><Title text="Website automation scan" sub="Rule-based signals from public pages on the confirmed company website."/><button className="btn btn-secondary" disabled={busy} onClick={onScan}><RefreshCw size={15}/>{busy?'Scanning public pages…':scan?'Rescan':'Scan website'}</button></div>{!scan?<div className="empty-state">Run a read-only scan of up to 8 public HTTPS pages. It does not submit forms, sign in, or inspect private systems.</div>:<><div className="grid md:grid-cols-[150px_1fr] gap-5 items-center"><div className="aspect-square rounded-full grid place-items-center bg-accent-soft"><div className="w-[76%] h-[76%] rounded-full bg-white dark:bg-slate-900 grid place-items-center text-center"><div><b className="text-2xl">{scan.maturity.overall??'—'}</b><p className="text-xs">{scan.maturity.band}</p></div></div></div><div><p className="text-sm">Based on {scan.pagesChecked.length} pages, scanned {new Date(scan.scannedAt).toLocaleString()}.</p><details className="mt-2 text-sm"><summary className="font-semibold cursor-pointer">Pages checked</summary><ul>{scan.pagesChecked.map(p=><li key={p.url}><a className="text-accent break-all" href={p.url} target="_blank" rel="noreferrer">{p.title||p.url}</a></li>)}</ul></details><details className="mt-2 text-sm"><summary className="font-semibold cursor-pointer">How this is calculated</summary><p className="mt-2 text-muted">{scan.maturity.formula} No score is shown with fewer than 3 pages.</p></details></div></div><div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3 mt-5">{scan.maturity.areas.map(a=><div className="bg-surface-soft rounded-xl p-3" key={a.area}><div className="flex justify-between text-sm"><b>{a.area}</b><span>{a.score??'—'}%</span></div><progress className="w-full mt-2" max="100" value={a.score||0}/></div>)}</div><div className="mt-6 space-y-3">{groups.map(area=><details open key={area} className="border border-token rounded-xl p-4"><summary className="font-semibold cursor-pointer">{area}</summary><div className="mt-3 space-y-2">{scan.checks.filter(x=>x.area===area).map(check=>{const op=matchIdea(check);return <div className="grid md:grid-cols-[1fr_auto] gap-3 border-t border-token pt-3" key={check.id}><div><div className="flex flex-wrap gap-2 items-center"><b className="text-sm">{check.label}</b><span className={`badge ${check.status==='found'?'evidence-verified':check.status==='not_checked'?'evidence-missing':'evidence-assumption'}`}>{check.status==='found'?'Found':check.status==='not_checked'?'Not checked':`Not found on the ${scan.pagesChecked.length} pages checked`}</span></div>{check.evidence&&<a title={check.evidence.shortSnippet} className="text-xs text-accent" href={check.evidence.url} target="_blank" rel="noreferrer">Evidence: {check.evidence.shortSnippet}</a>}{check.suggestion&&<p className="text-sm mt-1"><b>Possible opportunity:</b> {check.suggestion}</p>}</div><div className="flex flex-wrap gap-2">{check.suggestion&&<button className="btn btn-secondary" disabled={!op} title={op?'Create from matching saved opportunity':'No matching saved opportunity is available yet'} onClick={()=>op&&onCreateIdea(op)}>Create idea from this</button>}<AddToDeck item={{id:`automation:${check.id}`,type:'automation_scan',title:check.label,content:[check.status,check.evidence?.shortSnippet,check.suggestion].filter(Boolean)}}/></div></div>})}</div></details>)}</div><div className="mt-6"><h3 className="font-semibold">Technology hints</h3><p className="text-xs text-muted">Detected from page code; these are hints, not a complete inventory.</p><div className="flex flex-wrap gap-2 mt-2">{scan.techStack.length?scan.techStack.map(t=><a href={t.evidenceUrl} target="_blank" rel="noreferrer" className="badge bg-accent-soft text-accent" key={`${t.name}-${t.evidenceUrl}`}>{t.name} · {t.category}</a>):<span className="text-sm text-muted">No known signatures found.</span>}</div></div>{missing.length>0&&<div className="mt-6"><h3 className="font-semibold">Questions to ask the client</h3><ul className="text-sm mt-2">{missing.map(x=><li key={x.id}>• {x.question}</li>)}</ul></div>}<p className="callout-assumption rounded-xl p-3 mt-5 text-sm">This scan cannot see private apps, internal workflows, login-protected portals, or WhatsApp automation behind the scenes. “Not found” applies only to the checked pages.</p></>}</section>
}
function CompetitiveWorkspace({report,landscape,draft,setDraft,selected,setSelected,reverse,setReverse,busy,research,confirm,compare,recommend,failure}){
  const competitors=landscape.competitors||[],competitor=competitors.find(x=>x.id===selected)||competitors[0],comparison=competitor?.comparison,rows=comparison?.comparisons||[],mainName=report.companyName||report.identity.name,competitorName=competitor?.profile?.officialName||competitor?.name||"Competitor",leftName=reverse?competitorName:mainName,rightName=reverse?mainName:competitorName;
  const viewRows=rows.map(row=>reverse?{...row,mainCompanyEvidence:row.competitorEvidence,competitorEvidence:row.mainCompanyEvidence,mainSourceReferences:row.competitorSourceReferences,competitorSourceReferences:row.mainSourceReferences,assessment:row.assessment==="main_advantage"?"competitor_advantage":row.assessment==="competitor_advantage"?"main_advantage":row.assessment}:row);
  const leftSources=reverse?(competitor?.sources||[]):(report.sources||[]),rightSources=reverse?(report.sources||[]):(competitor?.sources||[]),recommendations=(competitor?.recommendations||[]).filter(x=>x.intendedFor===(reverse?'competitor':'main_company'));
  function downloadSection(){const content=[`Competitive landscape: ${displayName({name:leftName,website:report.identity.website})} vs ${displayName({name:rightName,website:competitor?.website})}`,'',...viewRows.flatMap(row=>[row.dimension,row.observedDifference||'No evidence found',row.suggestedAction?`Next step: ${row.suggestedAction}`:''])].join('\n'),url=URL.createObjectURL(new Blob([content],{type:'text/plain'})),link=document.createElement('a');link.href=url;link.download='competitive-landscape.txt';link.click();URL.revokeObjectURL(url)}
  return <section className="card p-5 mt-5 scroll-mt-20 competitive-section" id="competitive"><div className="flex flex-wrap items-start justify-between gap-4 mb-5"><div><h2 className="text-[28px] font-semibold">Competitive landscape</h2><p className="text-sm text-muted">{competitor?`${displayName({name:leftName,website:report.identity.website})} vs ${displayName({name:rightName,website:competitor.website})} · ${new Date(competitor.researchDate||report.researchDate||Date.now()).toLocaleDateString()}`:'Research a competitor to begin.'}</p></div>{comparison&&<div className="flex gap-2 no-print"><button className="btn btn-secondary" title="Switch perspective" aria-label="Switch perspective" onClick={()=>setReverse(!reverse)}><ArrowLeftRight size={16}/>Switch perspective</button><button className="btn btn-secondary" onClick={downloadSection}><Download size={16}/>Download section</button></div>}</div>
    <div className="grid md:grid-cols-4 gap-3"><input className="field" value={draft.name} onChange={e=>setDraft({...draft,name:e.target.value})} placeholder="Competitor name" aria-label="Competitor name"/><input className="field" type="url" value={draft.website} onChange={e=>setDraft({...draft,website:e.target.value})} placeholder="Official website" aria-label="Competitor website"/><input className="field" value={draft.location} onChange={e=>setDraft({...draft,location:e.target.value})} placeholder="Location (optional)"/><input className="field" value={draft.segment} onChange={e=>setDraft({...draft,segment:e.target.value})} placeholder="Business segment (optional)"/></div>
    <details className="mt-3"><summary className="text-sm font-semibold cursor-pointer">Paste competitor information if website extraction fails</summary><textarea className="field min-h-28 mt-2" value={draft.companyInfo} onChange={e=>setDraft({...draft,companyInfo:e.target.value})} placeholder="Public information supplied by the user; saved as a clearly labeled source."/></details>
    <button className="btn btn-primary mt-3" disabled={!!busy||draft.name.trim().length<2||!draft.website} onClick={research}>{busy?.startsWith('competitor')?'Researching…':'Research and compare'}</button>
    {competitors.length>0&&<div className="flex flex-wrap gap-2 mt-5">{competitors.map(c=><button title={c.profile?.officialName||c.name} key={c.id} className={`btn ${c.id===selected?'btn-primary':'btn-secondary'}`} onClick={()=>setSelected(c.id)}>{displayName({name:c.profile?.officialName||c.name,website:c.website})}<span className="text-[10px] opacity-70">{c.status?.replaceAll('_',' ')}</span></button>)}</div>}
    {competitor&&<><div className="grid lg:grid-cols-2 gap-4 mt-5"><CompanyProfile name={mainName} website={report.identity.website} profile={{industry:report.industry,relevantMarket:landscape.market,summary:report.summary,products:report.products,customers:report.customers,digitalFeatures:[],aiCapabilities:[],missingInformation:report.gaps}} sources={report.sources} date={report.researchDate}/><CompanyProfile name={competitorName} website={competitor.profile?.officialWebsite||competitor.website} profile={competitor.profile} sources={competitor.sources} date={competitor.researchDate}/></div>
      {failure?.competitorId===competitor.id&&<ComparisonFailure error={failure} busy={!!busy} retryShorter={()=>compare(competitor.id,null,"standard")} retryLarger={()=>compare(competitor.id,null,"larger")}/>} 
      {competitor.identityStatus==='needs_confirmation'&&<div className="callout-assumption p-4 rounded-xl mt-4"><b>Confirm researched identity</b><p className="text-sm">The returned company name differs from the name entered. Review the profile and website before comparing.</p><button className="btn btn-secondary mt-2" onClick={()=>confirm(competitor.id)}>Confirm this competitor</button></div>}
      {competitor.identityStatus==='confirmed'&&!comparison&&<button className="btn btn-primary mt-4" disabled={!!busy} onClick={()=>compare(competitor.id)}>Generate pairwise comparison</button>}
      {comparison&&<><div className="mt-6"><h3 className="font-semibold">Comparative executive summary</h3><p className="text-sm text-slate-600 max-w-4xl">{comparison.executiveSummary||'No evidence found'}</p></div>
        <HeadToHead rows={viewRows} mainName={leftName} competitorName={rightName} mainWebsite={reverse?(competitor?.profile?.officialWebsite||competitor?.website):report.identity.website} competitorWebsite={reverse?report.identity.website:(competitor?.profile?.officialWebsite||competitor?.website)} mainSources={leftSources} competitorSources={rightSources}/>
        {!competitor.recommendations?.length&&<button className="btn btn-primary mt-5" disabled={!!busy} onClick={()=>recommend(competitor.id)}>Generate supported AI differentiation</button>}
        {recommendations.length>0&&<div className="mt-6"><Title text={`AI and automation proposals for ${leftName}`} sub="Each proposal is tied to saved comparison evidence and remains a hypothesis until validated."/><div className="grid lg:grid-cols-2 gap-4">{recommendations.map((x,i)=><article className="border rounded-xl p-4" key={i}><span className="badge bg-[#dcece7] text-[#246b62]">{x.strategicRole.replaceAll('_',' ')}</span><h4 className="font-semibold mt-2">{x.title}</h4><p className="text-sm mt-2">{x.solution}</p><Fact label="Who uses it" value={x.user}/><List title="Workflow" items={x.workflow}/><Fact label="Example input" value={x.exampleInput}/><Fact label="Example output" value={x.exampleOutput}/><List title="Required data" items={x.requiredData}/><Fact label="Human oversight" value={x.humanOversight}/><Fact label="Small pilot" value={x.pilot}/><List title="Evaluation metrics" items={x.metrics}/></article>)}</div></div>}
      </>}
    </>}
  </section>
}
function CompanyProfile({name,website,profile={},sources=[],date}){const facts=[profile.industry,profile.relevantMarket,date&&new Date(date).toLocaleDateString()].filter(Boolean),lists=[["Products and services",profile.products],["Target customers",profile.customers],["Public digital features",profile.digitalFeatures],["Published AI capabilities",profile.aiCapabilities]],present=lists.filter(([,items])=>items?.length),missing=lists.filter(([,items])=>!items?.length).map(([title])=>title),short=displayName({name,website});return <article className="border border-token rounded-xl p-5 bg-surface min-w-0 break-words"><p className="editorial-kicker">Company profile</p><h3 className="text-xl font-semibold" title={name}>{short}</h3>{website&&<a className="text-sm text-accent break-words" href={website} target="_blank" rel="noreferrer">{website}</a>}{facts.length>0&&<p className="text-xs text-muted mt-2">{facts.join(' · ')}</p>}{profile.summary&&<details className="mt-3"><summary className="text-sm cursor-pointer line-clamp-2">{profile.summary}</summary><p className="text-sm mt-2">{profile.summary}</p></details>}<div className="grid sm:grid-cols-2 gap-3 mt-4">{present.map(([title,items])=><List key={title} title={title} items={items}/>)}</div>{missing.length>0&&<span className="badge evidence-missing mt-3" title={missing.join(', ')}>Missing information ({missing.length})</span>}<details className="mt-4"><summary className="text-sm font-semibold cursor-pointer">Sources ({sources.length})</summary><div className="flex flex-wrap gap-1 mt-2"><SourcePills refs={sources.map((_,i)=>i)} sources={sources}/></div></details></article>}
function SourceRefs({refs=[],sources=[]}){return <SourcePills refs={refs} sources={sources}/>}
function assessmentLabel(value){return{difference_identified:'Difference found',difference_identifyed:'Difference found',main_advantage:'Main company appears stronger',competitor_advantage:'Competitor appears stronger',insufficient_evidence:'Insufficient evidence',no_difference:'No difference'}[value]||String(value||'Insufficient evidence').replaceAll('_',' ')}
function FilterChips({label,values,value,onChange}){return <div><p className="label mb-2">{label}</p><div className="flex flex-wrap gap-2">{values.map(x=><button key={x} className={`badge border ${value===x?'bg-accent-soft text-accent border-cyan-300':'bg-surface text-muted border-token'}`} onClick={()=>onChange(x)}>{x}</button>)}</div></div>}
function WorkflowDiagram({opportunity}){const fallback=[opportunity?.example?.input,opportunity?.example?.aiAction,opportunity?.example?.output,opportunity?.example?.nextAction,opportunity?.example?.humanHandoff].filter(Boolean),steps=opportunity?.workflowSteps?.length?opportunity.workflowSteps:fallback;return steps.length?<div className="flex flex-col sm:flex-row gap-2 mt-5 items-stretch">{steps.slice(0,6).map((step,i)=><React.Fragment key={`${step}-${i}`}><div className="flex-1 bg-surface-soft rounded-xl p-3"><span className="w-6 h-6 rounded-full bg-accent-soft text-accent grid place-items-center text-xs font-bold">{i+1}</span><p className="text-xs mt-2">{step}</p></div>{i<steps.length-1&&<ArrowRight className="text-accent self-center shrink-0" size={16}/>}</React.Fragment>)}</div>:<div className="empty-state mt-4">Workflow steps are not available yet. Generate the selected opportunity detail first.</div>}
function ReportStageFailure({error,busy,retryShorter,retryLarger}){const labels={opportunity_summary:'Opportunity summary',automation_opportunities:'Opportunity summaries',comparison_group:'Competitor comparison',competitor_profile:'Competitor profile',company_summary:'Company overview'},stage=labels[error.operation]||String(error.operation||'AI stage').replaceAll('_',' '),canRetry=['opportunity_summary','automation_opportunities'].includes(error.operation);return <section className="callout-assumption rounded-xl p-4 mb-4"><b>{stage} could not finish. Your completed sections are saved.</b>{canRetry&&<div className="flex flex-wrap gap-2 mt-3"><button className="btn btn-secondary" disabled={busy} onClick={retryShorter}>Retry shorter</button><button className="btn btn-secondary" disabled={busy} onClick={retryLarger}>Retry with a bounded larger budget (may cost more)</button></div>}<details className="mt-3 text-xs text-slate-600"><summary className="cursor-pointer font-semibold">Technical diagnostics</summary><p className="mt-2">Stage: {error.operation||'Unavailable'} · budget: {error.requestedOutputTokens??'Unavailable'} · finish: {error.finishReason||'Unavailable'} · output: {error.outputTokens??'Unavailable'} · reasoning: {error.reasoningTokens??'Not reported'}</p></details></section>}
function ComparisonFailure({error,busy,retryShorter,retryLarger}){return <section className="callout-assumption rounded-xl p-4 mt-4"><b>Competitor comparison could not finish. Your completed comparison groups are saved.</b><p className="text-sm mt-1">Retrying resumes at the first unfinished three-dimension group and does not repeat company or competitor research.</p><div className="flex flex-wrap gap-2 mt-3"><button className="btn btn-secondary" disabled={busy} onClick={retryShorter}>Retry shorter</button><button className="btn btn-secondary" disabled={busy} onClick={retryLarger}>Retry comparison with 8,000-token budget (may cost more)</button></div><details className="mt-3 text-xs text-slate-600"><summary className="cursor-pointer font-semibold">Technical diagnostics</summary><p className="mt-2">Stage: {error.operation||'comparison_group'} · requested budget: {error.requestedOutputTokens??'Unavailable'} · finish reason: {error.finishReason||'Unavailable'} · output tokens: {error.outputTokens??'Unavailable'} · reasoning tokens: {error.reasoningTokens??'Not reported'}</p></details></section>}
function CompanyInfoFallback({value,onChange,onSave,onAnalyze,busy}){
  return <div className="border border-slate-200 rounded-xl p-4 mt-5">
    <label className="font-semibold text-sm" htmlFor="company-info-fallback">Paste company information</label>
    <p className="text-xs text-slate-500 mt-1">This is saved separately and labeled user-provided, not independently verified. Do not paste secrets or personal data.</p>
    <textarea id="company-info-fallback" className="field min-h-36 mt-3" value={value} onChange={e=>onChange(e.target.value)} placeholder="Paste a public company description, services, customers, workflows, or priorities." />
    <div className="flex flex-wrap gap-2 mt-3">
      <button type="button" className="btn btn-secondary" disabled={busy||value.trim().length<20} onClick={onSave}>Save information</button>
      <button type="button" className="btn btn-primary" disabled={busy||value.trim().length<20} onClick={onAnalyze}>Analyze supplied information</button>
    </div>
  </div>
}
function Head({ title, subtitle, actions }) {
  return (
    <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-5">
      <div>
        <p className="text-xs font-bold text-accent">COMPANY REPORT</p>
        <h1 className="text-3xl font-semibold">{title}</h1>
        <p className="text-sm text-slate-500">{subtitle}</p>
      </div>
      <div className="flex gap-2">{actions}</div>
    </div>
  );
}
function Title({ text, sub }) {
  return (
    <div className="mb-3">
      <h2 className="text-lg font-semibold">{text}</h2>
      {sub && <p className="text-sm text-slate-500">{sub}</p>}
    </div>
  );
}
function List({ title, items = [] }) {
  return (
    <div>
      <b className="text-sm">{title}</b>
      {items.length ? (
        <ul className="text-sm text-slate-600 mt-2 space-y-1">
          {items.map((x, i) => (
            <li key={i}>• {x}</li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-slate-400 mt-2">
          Not found in available sources.
        </p>
      )}
    </div>
  );
}
function Fact({ label, value }) {
  if(!value)return null;
  return (
    <div className="text-sm">
      <b className="text-xs text-slate-500">{label}</b>
      <p>{clean(value) || "Needs validation"}</p>
    </div>
  );
}
function Badge({ text }) {
  return <span className="badge bg-slate-100 text-slate-700">{text}</span>;
}
function Select({ value, values, set }) {
  return (
    <select
      className="field w-auto"
      value={value}
      onChange={(e) => set(e.target.value)}
    >
      {values.map((x) => (
        <option key={x}>{x}</option>
      ))}
    </select>
  );
}
