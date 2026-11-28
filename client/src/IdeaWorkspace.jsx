import React, { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { api } from "./api";
import { ArrowRight, Sparkles } from "lucide-react";
import {Stepper, Tabs, ProgressBar} from "./components/ui/index.jsx";
import EmailComposer from "./EmailComposer.jsx";
import { stripCitationMarkers as clean } from "./citations.js";
export default function IdeaWorkspace() {
  const { id } = useParams(),
    nav = useNavigate(),
    [idea, setIdea] = useState(),
    [busy, setBusy] = useState(""),
    [message, setMessage] = useState(""),
    [failure, setFailure] = useState(null),
    [strategyFailures, setStrategyFailures] = useState([]),
    [rehearsal,setRehearsal]=useState(null),
    [rehearsals,setRehearsals]=useState([]),
    [pitchTab,setPitchTab]=useState("pitch"),
    [setup, setSetup] = useState({
      audience: "Executive team",
      theme: "executive_editorial",
      slideCount: 8,
      aspectRatio: "16:9",
    });
  useEffect(() => {
    api("/ideas/" + id)
      .then((x) => { setIdea(x.idea); setStrategyFailures(savedStrategyFailures(x.idea)); })
      .catch((e) => setMessage(e.message));
  }, [id]);
  useEffect(()=>{api(`/ideas/${id}/rehearsals`).then(x=>setRehearsals(x.sessions||[])).catch(()=>{})},[id]);
  if (!idea)
    return (
      <p className="p-12 text-center">{message || "Loading opportunity…"}</p>
    );
  const set = (k, v) => setIdea({ ...idea, [k]: v });
  async function run(k, work) {
    if (busy) return;
    setBusy(k);
    setMessage("");
    setFailure(null);
    try {
      await work();
    } catch (e) {
      if(e.code==="TRUNCATED_OUTPUT"||e.code==="INCOMPLETE_OUTPUT")setFailure(e);else setMessage(e.message);
    } finally {
      setBusy("");
    }
  }
  const save = () =>
    run("save", async () => {
      const x = await api("/ideas/" + id, { method: "PUT", body: idea });
      setIdea(x.idea);
      setMessage("Draft saved.");
    });
  const strategy = (stage = "all") =>
    run(stage === "all" ? "strategy" : `strategy-${stage}`, async () => {
      const x = await api(`/ideas/${id}/strategy${stage === "all" ? "" : `/${stage}`}`, {
        method: "POST",
        body: {
          audience: "Business owner",
          regenerate: stage !== "all",
        },
      });
      setIdea(x.idea);
      setStrategyFailures(x.failedStages || []);
      if (x.failedStages?.length) setMessage(`${stageLabel(x.failedStages[0].stage)} could not finish. Your completed strategy sections are saved.`);
      else setMessage(x.strategyComplete ? "Strategy generated and saved." : "Completed strategy sections were saved.");
    });
  const analyze = (budgetMode="standard") =>
    run("analyze", async () => {
      const x = await api(`/ideas/${id}/analyze`, {method:"POST",body:{budgetMode,regenerate:Boolean(idea.analysis?.title)}});
      setIdea(x.idea);
      setMessage("Detailed analysis saved for this selected opportunity.");
    });
  const pitch = () =>
    run("pitch", async () => {
      const x = await api(`/ideas/${id}/pitch`, {
        method: "POST",
        body: {
          audience: setup.audience,
          goal: "Agree a discovery-led pilot",
          tone: "Clear and pragmatic",
          language: "English",
          length: "Medium",
          regenerate: Boolean(idea.pitch?.executiveSummary),
        },
      });
      setIdea(x.idea);
    });
  const present = (budgetMode="standard") =>
    run("present", async () => {
      const x = await api("/presentations", {
        method: "POST",
        body: { ideaId: id, ...setup, budgetMode },
      });
      nav("/presentations/" + x.presentation._id);
    });
  const startRehearsal=(persona,targetQuestions,mode='free',timerSeconds=0)=>run('rehearsal-start',async()=>{const mcq=mode!=='free',x=await api(`/ideas/${id}/rehearsals${mcq?'/mcq':''}`,{method:'POST',body:mcq?{persona,questionCount:targetQuestions,mode,timerSeconds}:{persona,targetQuestions}});setRehearsal(x.session);setRehearsals(v=>[x.session,...v]);});
  const answerRehearsal=(answer,skipped=false)=>run('rehearsal-answer',async()=>{const x=await api(`/rehearsals/${rehearsal._id}/answer`,{method:'POST',body:{answer,skipped}});setRehearsal(x.session);setRehearsals(v=>v.map(s=>s._id===x.session._id?x.session:s));});
  const retryWeakest=()=>run('rehearsal-retry',async()=>{const x=await api(`/rehearsals/${rehearsal._id}/retry-weakest`,{method:'POST'});setRehearsal(x.session)});
  const cancelRehearsal=()=>run('rehearsal-cancel',async()=>{const x=await api(`/rehearsals/${rehearsal._id}/cancel`,{method:'POST'});setRehearsal(x.session)});
  const deleteRehearsal=sessionId=>run('rehearsal-delete',async()=>{await api(`/rehearsals/${sessionId}`,{method:'DELETE'});setRehearsals(v=>v.filter(s=>s._id!==sessionId));if(rehearsal?._id===sessionId)setRehearsal(null)});
  const answerMcq=(questionId,selectedOptionIds,timeMs)=>run('rehearsal-mcq',async()=>{const x=await api(`/rehearsals/${rehearsal._id}/mcq-answer`,{method:'POST',body:{questionId,selectedOptionIds,timeMs}});setRehearsal(x.session);setRehearsals(v=>v.map(s=>s._id===x.session._id?x.session:s));if(x.generationError)setFailure(x.generationError)});
  const retryNextMcq=()=>run('rehearsal-next',async()=>{const x=await api(`/rehearsals/${rehearsal._id}/mcq-next`,{method:'POST'});setRehearsal(x.session);setRehearsals(v=>v.map(s=>s._id===x.session._id?x.session:s));setMessage('The next MCQ is ready.')});
  const answerMixed=answer=>run('rehearsal-answer',async()=>{const x=await api(`/rehearsals/${rehearsal._id}/mixed-answer`,{method:'POST',body:{answer}});setRehearsal(x.session)});
  const retryMissed=()=>run('rehearsal-retry',async()=>{const x=await api(`/rehearsals/${rehearsal._id}/retry-missed`,{method:'POST'});setRehearsal(x.session);setRehearsals(v=>[x.session,...v])});
  return (
    <div>
      {failure&&<StageFailure error={failure} busy={!!busy} retryShorter={failure.operation==='rehearsal_mcq'&&rehearsal?retryNextMcq:()=>present("standard")} retryLarger={failure.operation==='rehearsal_mcq'&&rehearsal?retryNextMcq:()=>present("larger")}/>} 
      <Head
        title={idea.title}
        actions={
          <>
            <button className="btn btn-secondary" disabled={!!busy} onClick={save}>
              {busy === "save" ? "Saving…" : "Save draft"}
            </button>
            <button className="btn btn-secondary" disabled={!!busy} onClick={()=>analyze("standard")}>
              <Sparkles size={15}/>{busy==="analyze"?"Analyzing…":idea.analysis?.title?"Regenerate detail":"Analyze selected opportunity"}
            </button>
            <button className="btn btn-primary" disabled={!!busy} onClick={()=>strategy()}>
              <Sparkles size={15} />
              {busy === "strategy"
                ? "Generating…"
                : idea.buildVsBuy?.options?.length
                  ? "Generate missing strategy"
                  : "Generate strategy"}
            </button>
          </>
        }
      />
      <div className="card p-4 mb-5 overflow-auto"><Stepper steps={["Brief","Strategy","Readiness","Pitch"]} current={idea.pitch?.executiveSummary?3:idea.pilotPlan?.hypothesis?2:idea.buildVsBuy?.options?.length?1:0}/></div>
      {message && <p className="bg-slate-100 p-3 rounded-xl mb-4">{message}</p>}
      {strategyFailures.map(item=><div className="bg-rose-50 border border-rose-200 text-rose-800 p-4 rounded-xl mb-4" key={item.stage}><b>{stageLabel(item.stage)} failed</b><p className="text-sm mt-1">{item.message || "This stage could not finish. Your completed sections are saved."}</p><button className="btn btn-secondary mt-3" disabled={!!busy} onClick={()=>strategy(item.stage)}>Retry {stageLabel(item.stage).toLowerCase()}</button></div>)}
      <Section title="Opportunity brief">
        <div className="grid md:grid-cols-2 gap-4">
          <Field
            label="Title"
            value={idea.title}
            set={(v) => set("title", v)}
          />
          <Field
            label="Timeline"
            value={idea.timeline}
            set={(v) => set("timeline", v)}
          />
          <Area
            label="Problem to validate"
            value={idea.problem}
            set={(v) => set("problem", v)}
          />
          <Area
            label="Proposed solution"
            value={idea.solution}
            set={(v) => set("solution", v)}
          />
          <Area
            label="Pilot scope"
            value={idea.pilotScope}
            set={(v) => set("pilotScope", v)}
          />
          <Area
            label="Assumptions — one per line"
            value={(idea.assumptions || []).join("\n")}
            set={(v) => set("assumptions", lines(v))}
          />
        </div>
      </Section>
      {idea.analysis?.title&&<Section title="Detailed opportunity analysis" sub="Generated only after selection and saved independently."><div className="grid md:grid-cols-2 gap-4"><Fact label="Target user" value={idea.analysis.targetUser}/><Fact label="AI role" value={idea.analysis.aiRole}/><Fact label="Automation role" value={idea.analysis.automationRole}/><Fact label="Human oversight" value={idea.analysis.humanOversight}/><List label="Workflow" items={idea.analysis.workflowSteps}/><List label="Required data" items={idea.analysis.requiredData}/><List label="Risks" items={idea.analysis.risks}/><List label="Success metrics" items={idea.analysis.metrics}/></div></Section>}
      <Section
        title="Build vs buy vs hybrid"
        sub="Capability-level comparison without invented prices."
      >
        {idea.buildVsBuy?.options?.length ? (
          <>
            <div className="grid lg:grid-cols-3 gap-3">
              {idea.buildVsBuy.options.map((o, i) => (
                <article className="border rounded-xl p-4" key={i}>
                  <b>{o.approach}</b>
                  <Fact label="Setup" value={o.setupEffort} />
                  <Fact label="Customization" value={o.customization} />
                  <Fact label="Data" value={o.dataHandling} />
                  <Fact label="Maintenance" value={o.maintenance} />
                  <Fact label="Dependency" value={o.vendorDependency} />
                </article>
              ))}
            </div>
            <Fact
              label="Recommendation"
              value={idea.buildVsBuy.recommendation}
            />
          </>
        ) : (
          <Empty />
        )}
      </Section>
      <div className="mt-5">
        <Section title="Measurable pilot plan" inline action={!idea.pilotPlan?.hypothesis&&idea.buildVsBuy?.options?.length?<button className="btn btn-secondary" disabled={!!busy} onClick={()=>strategy("pilot")}>{busy==="strategy-pilot"?"Generating…":"Retry pilot plan"}</button>:null}>
          {idea.pilotPlan?.hypothesis ? (
            <>
              <Fact label="Hypothesis" value={idea.pilotPlan.hypothesis} />
              <Fact label="Workflow" value={idea.pilotPlan.workflow} />
              <List label="Pilot users" items={idea.pilotPlan.pilotUsers} />
              <List label="Required data" items={idea.pilotPlan.requiredData} />
              <List label="Deliverables" items={idea.pilotPlan.deliverables} />
              <List label="Timeline assumptions" items={idea.pilotPlan.timelineAssumptions} />
              <List
                label="Baseline measurements"
                items={idea.pilotPlan.baselineMeasurements}
              />
              <List
                label="Business success criteria"
                items={idea.pilotPlan.successCriteria}
              />
              <List
                label="AI quality checks"
                items={idea.pilotPlan.aiQualityChecks}
              />
              <Fact label="Human review" value={idea.pilotPlan.humanReview} />
              <List
                label="Stop conditions"
                items={idea.pilotPlan.stopConditions}
              />
              <List label="Revise conditions" items={idea.pilotPlan.reviseConditions} />
              <List label="Expand conditions" items={idea.pilotPlan.expandConditions} />
            </>
          ) : (
            <Empty />
          )}
        </Section>
      </div>
      <Section
        title="Pitch package"
        action={
          <button className="btn btn-secondary" disabled={!!busy} onClick={pitch}>
            <Sparkles size={15} />
            {busy === "pitch"
              ? "Generating…"
              : idea.pitch?.executiveSummary
                ? "Regenerate pitch"
                : "Generate pitch"}
          </button>
        }
      >
        {idea.pitch?.executiveSummary ? (
          <div><Tabs value={pitchTab} onChange={setPitchTab} items={[{value:"pitch",label:"Pitch"},{value:"proposal",label:"Proposal"},{value:"outreach",label:"Outreach email"}]}/><div className="grid md:grid-cols-2 gap-4 mt-4">{pitchTab==="pitch"&&<><Text title="Executive summary" value={idea.pitch.executiveSummary}/><Text title="Elevator pitch" value={idea.pitch.elevatorPitch}/></>}{pitchTab==="proposal"&&<><Text title="Pilot proposal" value={idea.pitch.pilotProposal}/><Text title="Detailed proposal" value={idea.pitch.detailedProposal}/></>}{pitchTab==="outreach"&&<EmailComposer idea={idea} notify={setMessage}/>}</div></div>
        ) : (
          <Empty />
        )}
      </Section>
      <RehearsalPanel session={rehearsal} history={rehearsals} busy={busy} onStart={startRehearsal} onAnswer={answerRehearsal} onAnswerMcq={answerMcq} onAnswerMixed={answerMixed} onRetry={retryWeakest} onRetryMissed={retryMissed} onRetryNext={retryNextMcq} onCancel={cancelRehearsal} onDelete={deleteRehearsal} onOpen={setRehearsal}/>
      <Section title="Client meeting brief">
        {idea.meetingBrief?.companySummary ? (
          <div className="grid md:grid-cols-2 gap-4">
            <Fact label="Audience" value={idea.meetingBrief.audience} />
            <Fact label="Why it fits" value={idea.meetingBrief.fit} />
            <Fact
              label="Demonstration scenario"
              value={idea.meetingBrief.demonstrationScenario}
            />
            <Fact label="Next step" value={idea.meetingBrief.nextStep} />
            <List
              label="Discovery questions"
              items={idea.meetingBrief.discoveryQuestions}
            />
            <List label="Assumptions" items={idea.meetingBrief.assumptions} />
          </div>
        ) : (
          <Empty />
        )}
      </Section>
      <Section
        title="Create presentation"
        sub={idea.pitch?.executiveSummary?"The outline is saved first; slide content is then saved in batches of three.":"Generate and save the pitch first. Presentation generation will not create it implicitly."}
      >
        <div className="grid sm:grid-cols-4 gap-3">
          <Select
            label="Audience"
            value={setup.audience}
            values={[
              "Executive team",
              "Business owner",
              "Operations team",
              "Technical team",
            ]}
            set={(v) => setSetup({ ...setup, audience: v })}
          />
          <Select
            label="Slides"
            value={setup.slideCount}
            values={[5, 8, 10, 12, 15, 20]}
            set={(v) => setSetup({ ...setup, slideCount: Number(v) })}
          />
          <Select
            label="Theme"
            value={setup.theme}
            values={[
              "executive_editorial",
              "corporate_strategy",
              "modern_dark",
              "midnight_gradient",
              "clean_consulting",
              "bold_startup",
            ]}
            set={(v) => setSetup({ ...setup, theme: v })}
          />
          <Select
            label="Aspect"
            value={setup.aspectRatio}
            values={["16:9", "4:3"]}
            set={(v) => setSetup({ ...setup, aspectRatio: v })}
          />
        </div>
        <button className="btn btn-primary mt-4" disabled={!!busy||!idea.pitch?.executiveSummary} onClick={()=>present("standard")}>
          {busy === "present" ? "Generating…" : "Open slide builder"}
          <ArrowRight size={15} />
        </button>
      </Section>
    </div>
  );
}
function RehearsalPanel({session,history,busy,onStart,onAnswer,onAnswerMcq,onAnswerMixed,onRetry,onRetryMissed,onRetryNext,onCancel,onDelete,onOpen}){
 session=cleanRehearsal(session);
 const[persona,setPersona]=useState('founder'),[count,setCount]=useState(5),[mode,setMode]=useState('mcq'),[answer,setAnswer]=useState(''),[timer,setTimer]=useState(0),[remaining,setRemaining]=useState(0);const pending=session?.status==='active'?session.turns?.at(-1):null;
 useEffect(()=>{if(!timer){setRemaining(0);return}setRemaining(timer);const handle=setInterval(()=>setRemaining(x=>Math.max(0,x-1)),1000);return()=>clearInterval(handle)},[timer,pending?.question]);
 function speak(){const Recognition=window.SpeechRecognition||window.webkitSpeechRecognition;if(!Recognition)return;const recognition=new Recognition();recognition.lang='en-IN';recognition.onresult=e=>setAnswer(x=>`${x} ${e.results[0][0].transcript}`.trim());recognition.start()}
 async function submit(skipped=false){await onAnswer(answer,skipped);setAnswer('')}
 const labels={founder:'Owner or founder',operations:'Operations head',it:'IT head',finance:'Finance head',skeptic:'Skeptic'};
 if(!session)return <Section title="Rehearse" sub="Recommended answers are based on saved evidence, not absolute truth."><div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-3"><Select label="Mode" value={mode} values={['mcq','mixed','free']} labels={{mcq:'MCQ practice',mixed:'Mixed',free:'Free answer only'}} set={v=>{setMode(v);setCount(v==='free'?3:5)}}/><Select label="Idea" value="Selected opportunity" values={['Selected opportunity']} set={()=>{}}/><Select label="Client persona" value={persona} values={Object.keys(labels)} labels={labels} set={setPersona}/><Select label="Questions" value={count} values={mode==='free'?[3,5,7]:[5,8,10]} set={v=>setCount(Number(v))}/><Select label="Timer" value={timer} values={[0,60,90,120]} labels={{0:'Off',60:'60 seconds',90:'90 seconds',120:'120 seconds'}} set={v=>setTimer(Number(v))}/></div><button className="btn btn-primary mt-4" disabled={!!busy} onClick={()=>onStart(persona,count,mode,timer)}>{busy==='rehearsal-start'?'Generating practice round…':'Start rehearsal'}</button>{history.length>0&&<History sessions={history} labels={labels} onOpen={onOpen} onDelete={onDelete}/>}</Section>;
 if(session.mode==='mcq'||session.mode==='mixed')return <McqPanel session={session} busy={busy} labels={labels} onAnswer={onAnswerMcq} onAnswerMixed={onAnswerMixed} onRetryMissed={onRetryMissed} onRetryNext={onRetryNext} onCancel={onCancel} onClose={()=>onOpen(null)} history={history} onOpen={onOpen} onDelete={onDelete}/>;
 return <Section title="Rehearse" sub="Practice feedback is subjective and evidence-bounded; it is not an objective assessment.">{!session?<><div className="grid sm:grid-cols-3 gap-3"><Select label="Client persona" value={persona} values={Object.keys(labels)} labels={labels} set={setPersona}/><Select label="Questions" value={count} values={[3,5,7]} set={v=>setCount(Number(v))}/><div className="self-end"><button className="btn btn-primary w-full" disabled={!!busy} onClick={()=>onStart(persona,count)}>{busy==='rehearsal-start'?'Client is thinking…':'Start rehearsal'}</button></div></div></>:<><div className="flex flex-wrap justify-between gap-2 mb-4"><div><span className="badge bg-accent-soft text-accent">{labels[session.persona]}</span><span className="text-xs ml-2">{session.status} · {session.turns.filter(x=>x.answer!==undefined).length}/{session.targetQuestions}</span></div><div className="flex gap-2">{session.status==='active'&&<button className="btn btn-secondary" disabled={!!busy} onClick={onCancel}>Cancel</button>}<button className="btn btn-secondary" onClick={()=>onOpen(null)}>Close</button></div></div><div className="space-y-4">{session.turns.map((turn,index)=><div key={index}><div className="bg-slate-900 text-white rounded-2xl rounded-bl-sm p-4 max-w-2xl"><p className="text-xs opacity-70">Client question {index+1}</p><p>{turn.question}</p></div>{turn.answer!==undefined&&<div className="ml-auto mt-2 bg-accent-soft rounded-2xl rounded-br-sm p-4 max-w-2xl"><p>{turn.skipped?'Question skipped':turn.answer}</p></div>}{turn.feedback&&<details className="border border-token rounded-xl p-4 mt-2" open={index===session.turns.length-1}><summary className="font-semibold cursor-pointer">Practice feedback</summary><div className="grid sm:grid-cols-5 gap-2 mt-3">{Object.entries(turn.feedback.scores).map(([key,value])=><div key={key}><p className="text-xs capitalize">{key.replace('businessImpact','business impact')}</p><progress max="5" value={value}/><b className="text-xs">{value}/5</b></div>)}</div><ul className="text-sm mt-3">{turn.feedback.comments.map((x,i)=><li key={i}>• {x}</li>)}</ul><div className="bg-surface-soft rounded-xl p-3 mt-3"><b className="text-xs">Better answer</b><p className="text-sm mt-1">{turn.feedback.betterAnswer}</p><button className="btn btn-secondary mt-2" onClick={()=>navigator.clipboard.writeText(turn.feedback.betterAnswer)}>Copy</button>{turn.feedback.unsupportedFacts?.length>0&&<p className="text-xs text-amber-700 mt-2">Review unsupported names or numbers: {turn.feedback.unsupportedFacts.join(', ')}</p>}</div></details>}</div>)}</div>{pending&&pending.answer===undefined&&<div className="mt-5"><div className="flex flex-wrap gap-2 mb-2"><Select label="Optional timer" value={timer} values={[0,60,90,120]} labels={{0:'Off',60:'60 seconds',90:'90 seconds',120:'120 seconds'}} set={v=>setTimer(Number(v))}/>{remaining>0&&<b className="self-end pb-2">{remaining}s</b>}</div><textarea className="field min-h-36" maxLength="1500" value={answer} onChange={e=>setAnswer(e.target.value)} placeholder="Type your answer…"/><p className="text-xs text-muted text-right">{answer.length}/1500</p><div className="flex flex-wrap gap-2"><button className="btn btn-primary" disabled={!!busy||answer.trim().length<2} onClick={()=>submit(false)}>{busy==='rehearsal-answer'?'Client is thinking…':'Submit answer'}</button>{('SpeechRecognition'in window||'webkitSpeechRecognition'in window)&&<button className="btn btn-secondary" disabled={!!busy} onClick={speak}>Use microphone</button>}<button className="btn btn-secondary" disabled={!!busy} onClick={()=>submit(true)}>Skip question</button></div></div>}{session.status==='complete'&&session.summary&&<div className="callout-assumption rounded-xl p-4 mt-5"><h3 className="font-semibold">Practice feedback summary</h3><p className="text-sm mt-2">Weakest areas: {session.summary.weakest.join(', ')}.</p><p className="text-sm">Question to revisit: {session.summary.worstQuestion}</p><ul className="text-sm mt-2">{session.summary.tips?.map((x,i)=><li key={i}>• {x}</li>)}</ul><button className="btn btn-secondary mt-3" disabled={!!busy} onClick={onRetry}>Retry weakest question</button></div>}</>}{history.length>0&&<details className="mt-6"><summary className="font-semibold cursor-pointer">Practice history ({history.length})</summary><div className="space-y-2 mt-2">{history.map(item=><div className="flex justify-between items-center border border-token rounded-xl p-3" key={item._id}><button className="text-left" onClick={()=>onOpen(item)}><b>{labels[item.persona]}</b><p className="text-xs text-muted">{new Date(item.createdAt).toLocaleString()} · {item.status}</p></button><button className="btn btn-secondary" onClick={()=>onDelete(item._id)}>Delete</button></div>)}</div></details>}</Section>
}
function McqPanel({session,busy,labels,onAnswer,onAnswerMixed,onRetryMissed,onRetryNext,onCancel,onClose,history,onOpen,onDelete}){
 session=cleanRehearsal(session);
 const[index,setIndex]=useState(0),[selected,setSelected]=useState(''),[answer,setAnswer]=useState(''),[remaining,setRemaining]=useState(session.timerSeconds||0),[started,setStarted]=useState(Date.now());const turn=session.turns[index],isMcq=turn?.kind==='mcq',answered=isMcq&&turn.selectedOptionIds!==undefined;
 useEffect(()=>{setSelected('');setAnswer('');setStarted(Date.now());setRemaining(session.timerSeconds||0)},[index,session._id]);
 useEffect(()=>{if(!answered||index>=session.turns.length-1)return;const handle=setTimeout(()=>setIndex(current=>current===index?index+1:current),1200);return()=>clearTimeout(handle)},[answered,index,session.turns.length]);
 useEffect(()=>{if(!isMcq||answered||!session.timerSeconds)return;const handle=setInterval(()=>setRemaining(x=>{if(x<=1){clearInterval(handle);onAnswer(turn.questionId,[],Date.now()-started);return 0}return x-1}),1000);return()=>clearInterval(handle)},[index,answered,isMcq,session.timerSeconds]);
 useEffect(()=>{const key=e=>{if(!isMcq||answered)return;const options=turn.question.options||[],number=Number(e.key);if(number>=1&&number<=options.length)setSelected(options[number-1].id);if(['ArrowDown','ArrowRight','ArrowUp','ArrowLeft'].includes(e.key)){e.preventDefault();const current=Math.max(0,options.findIndex(x=>x.id===selected)),direction=['ArrowDown','ArrowRight'].includes(e.key)?1:-1;setSelected(options[(current+direction+options.length)%options.length]?.id||'')}if(e.key==='Enter'&&selected)onAnswer(turn.questionId,[selected],Date.now()-started)};addEventListener('keydown',key);return()=>removeEventListener('keydown',key)},[isMcq,answered,selected,index]);
 if(!turn&&session.status!=='complete')return <Section title="Rehearse"><p>The next MCQ has not been generated yet. Your completed answers are saved.</p><button className="btn btn-primary mt-3" disabled={!!busy} onClick={onRetryNext}>{busy==='rehearsal-next'?'Generating…':'Retry next MCQ'}</button></Section>;
 return <Section title="Rehearse" sub="Recommended answers are based on saved evidence, not absolute truth."><div className="flex flex-wrap justify-between gap-3"><div><span className="badge bg-accent-soft text-accent">{labels[session.persona]}</span><b className="ml-2">{Math.min(index+1,session.turns.length)} of {session.targetQuestions}</b></div><div className="flex gap-2">{remaining>0&&<span className="badge bg-amber-100 text-amber-900" aria-live="polite">{remaining}s</span>}{session.status==='active'&&<button className="btn btn-secondary" disabled={!!busy} onClick={onCancel}>Cancel</button>}<button className="btn btn-secondary" onClick={onClose}>Close</button></div></div><progress className="w-full mt-3" max={session.targetQuestions} value={session.status==='complete'?session.targetQuestions:index+1}/>{isMcq&&<div className="mt-5"><p className="editorial-kicker">{turn.skill?.replaceAll('_',' ')}</p><h3 className="text-xl font-semibold mt-1">{turn.question.stem}</h3><div className="grid gap-3 mt-4" role="radiogroup">{turn.question.options.map((option,i)=>{const chosen=(answered?turn.selectedOptionIds?.[0]:selected)===option.id,correct=answered&&turn.question.correctOptionIds?.includes(option.id);return <button key={option.id} role="radio" aria-checked={chosen} disabled={answered} onClick={()=>setSelected(option.id)} className={`text-left border-2 rounded-xl p-4 ${correct?'border-emerald-600 bg-emerald-50':answered&&chosen?'border-rose-600 bg-rose-50':chosen?'border-cyan-700 bg-accent-soft':'border-token'}`}><b className="mr-2">{i+1}.</b>{option.text}{answered&&<span className="block text-xs mt-2 font-semibold">{correct?'✓ Recommended answer':chosen?'✕ Your answer':'Not selected'}{turn.question.optionNotes?.find(x=>x.id===option.id)?.why?` — ${turn.question.optionNotes.find(x=>x.id===option.id).why}`:''}</span>}</button>})}</div>{!answered?<button className="btn btn-primary mt-4" disabled={!!busy||!selected} onClick={()=>onAnswer(turn.questionId,[selected],Date.now()-started)}>{busy==='rehearsal-mcq'?'Checking…':'Submit answer'}</button>:<div className={`rounded-xl p-4 mt-4 ${turn.correct?'bg-emerald-50 text-emerald-900':'bg-rose-50 text-rose-900'}`}><b>{turn.correct?'✓ Correct':'✕ Not the recommended answer'}</b><p className="text-sm mt-1">{turn.question.explanation}</p><div className="flex flex-wrap gap-1 mt-2">{turn.question.evidenceRefs?.map(x=><span className="badge bg-white text-slate-700" title="Saved report evidence reference" key={x}>{x}</span>)}</div>{index<session.turns.length-1&&<button className="btn btn-secondary mt-3" onClick={()=>setIndex(index+1)}>Next</button>}</div>}</div>}{turn?.kind==='open'&&<div className="mt-5"><h3 className="text-xl font-semibold">{turn.question}</h3>{turn.answer===undefined?<><textarea className="field min-h-36 mt-4" maxLength="1500" value={answer} onChange={e=>setAnswer(e.target.value)}/><button className="btn btn-primary mt-3" disabled={!!busy||answer.trim().length<2} onClick={()=>onAnswerMixed(answer)}>{busy==='rehearsal-answer'?'Grading…':'Submit free answer'}</button></>:<p className="mt-3">{turn.answer}</p>}</div>}{session.status==='complete'&&session.summary&&<div className="mt-6"><div className="text-center"><b className="text-4xl text-accent">{session.summary.percent}%</b><p>Practice score</p></div><div className="grid sm:grid-cols-2 gap-3 mt-4">{Object.entries(session.summary.perSkill||{}).map(([skill,value])=><div key={skill}><div className="flex justify-between text-sm"><b>{skill.replaceAll('_',' ')}</b><span>{value.percent}%</span></div><progress className="w-full" max="100" value={value.percent}/></div>)}</div><p className="text-sm mt-3">Weakest skills: {(session.summary.weakest||[]).join(', ')||'None'}.</p><ul className="text-sm mt-2">{session.summary.tips?.map((x,i)=><li key={i}>• {x}</li>)}</ul><div className="flex flex-wrap gap-2 mt-4">{session.summary.missedQuestionIds?.length>0&&<button className="btn btn-secondary" disabled={!!busy} onClick={onRetryMissed}>Retry missed</button>}<button className="btn btn-primary" onClick={onClose}>Save and finish</button></div></div>}<History sessions={history} labels={labels} onOpen={onOpen} onDelete={onDelete}/></Section>
}
function History({sessions,labels,onOpen,onDelete}){return <details className="mt-6"><summary className="font-semibold cursor-pointer">Practice history ({sessions.length})</summary><div className="space-y-2 mt-2">{sessions.map(item=><div className="flex justify-between items-center border border-token rounded-xl p-3" key={item._id}><button className="text-left" onClick={()=>onOpen(item)}><b>{labels[item.persona]} · {item.mode||'free'}</b><p className="text-xs text-muted">{new Date(item.createdAt).toLocaleString()} · {item.status}{item.summary?.percent!==undefined?` · ${item.summary.percent}%`:''}</p></button><button className="btn btn-secondary" onClick={()=>onDelete(item._id)}>Delete</button></div>)}</div></details>}
function cleanRehearsal(session){
 if(!session)return session;
 return {...session,turns:(session.turns||[]).map(turn=>({...turn,question:typeof turn.question==='string'?clean(turn.question):turn.question?{...turn.question,stem:clean(turn.question.stem),explanation:clean(turn.question.explanation),options:(turn.question.options||[]).map(option=>({...option,text:clean(option.text)})),optionNotes:(turn.question.optionNotes||[]).map(note=>({...note,why:clean(note.why)}))}:turn.question,feedback:turn.feedback?{...turn.feedback,comments:(turn.feedback.comments||[]).map(clean),betterAnswer:clean(turn.feedback.betterAnswer)}:turn.feedback})),summary:session.summary?{...session.summary,worstQuestion:clean(session.summary.worstQuestion),tips:(session.summary.tips||[]).map(clean)}:session.summary};
}
function Head({ title, actions }) {
  return (
    <div className="flex justify-between gap-4 mb-5">
      <div>
        <p className="text-xs font-bold text-accent">
          SELECTED OPPORTUNITY
        </p>
        <h1 className="text-3xl font-semibold">{title}</h1>
        <p className="text-sm text-slate-500">
          Validate assumptions, design a pilot, then prepare the pitch.
        </p>
      </div>
      <div className="flex gap-2">{actions}</div>
    </div>
  );
}
function Section({ title, sub, action, children, inline }) {
  return (
    <section className={`card p-5 ${inline ? "" : "mt-5"}`}>
      <div className="flex justify-between mb-4">
        <div>
          <h2 className="text-lg font-semibold">{title}</h2>
          {sub && <p className="text-sm text-slate-500">{sub}</p>}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}
function Field({ label, value = "", set }) {
  return (
    <label>
      <span className="label">{label}</span>
      <input
        className="field"
        value={value}
        onChange={(e) => set(e.target.value)}
      />
    </label>
  );
}
function Area({ label, value = "", set }) {
  return (
    <label>
      <span className="label">{label}</span>
      <textarea
        className="field min-h-28"
        value={value}
        onChange={(e) => set(e.target.value)}
      />
    </label>
  );
}
function Fact({ label, value }) {
  return (
    <div className="mt-3 text-sm">
      <b className="text-xs text-slate-500">{label}</b>
      <p>{clean(value) || "Needs confirmation"}</p>
    </div>
  );
}
function List({ label, items = [] }) {
  return (
    <div className="mt-3 text-sm">
      <b className="text-xs text-slate-500">{label}</b>
      {items?.length ? (
        <ul>
          {items.map((x, i) => (
            <li key={i}>• {clean(x)}</li>
          ))}
        </ul>
      ) : (
        <p>Baseline required</p>
      )}
    </div>
  );
}
function Empty() {
  return (
    <p className="text-sm text-slate-500 bg-slate-50 p-4 rounded-xl">
      Generate strategy to populate this section.
    </p>
  );
}
function Select({ label, value, values, set, labels = {} }) {
  return (
    <label>
      <span className="label">{label}</span>
      <select
        className="field"
        value={value}
        onChange={(e) => set(e.target.value)}
      >
        {values.map((x) => (
          <option key={x} value={x}>{labels[x] || String(x).replaceAll("_", " ")}</option>
        ))}
      </select>
    </label>
  );
}
function Text({ title, value }) {
  const displayed = clean(value);
  return (
    <article className="border rounded-xl p-4">
      <b>{title}</b>
      <p className="text-sm whitespace-pre-wrap mt-2">{displayed}</p>
      <button
        className="text-accent text-xs mt-2"
        onClick={() => navigator.clipboard.writeText(displayed)}
      >
        Copy
      </button>
    </article>
  );
}
const lines = (v) =>
  v
    .split("\n")
    .map((x) => x.trim())
    .filter(Boolean);

const stageLabel = stage => ({solution:"Solution blueprint",pilot:"Pilot plan",brief:"Meeting brief"}[stage] || "Strategy stage");
function savedStrategyFailures(idea){
  return ["solution","pilot","brief"].flatMap(stage=>{
    const job=idea?.generationJobs?.[`strategy_${stage}`];
    if(!job||!["failed","rate_limited"].includes(job.status))return[];
    return[{stage,operation:job.operation,code:job.errorCode,message:job.errorCode==="SCHEMA_VALIDATION_ERROR"?`${stageLabel(stage)} returned invalid structured data after one repair attempt. Saved sections are unchanged.`:`${stageLabel(stage)} did not finish. Saved sections are unchanged.`}];
  });
}

function StageFailure({error,busy,retryShorter,retryLarger}){
  const labels={presentation_structure:"Presentation outline",slide_batch:"Slide content",pitch_summary:"Pitch summary",pitch_detail:"Detailed pitch",opportunity_detail:"Detailed opportunity"},stage=labels[error.operation]||String(error.operation||"AI stage").replaceAll("_"," ");
  return <section className="callout-assumption rounded-xl p-4 mb-4"><b>{stage} could not finish. Your completed sections are saved.</b><div className="flex flex-wrap gap-2 mt-3"><button className="btn btn-secondary" disabled={busy} onClick={retryShorter}>Retry shorter</button><button className="btn btn-secondary" disabled={busy} onClick={retryLarger}>Retry with 8,000-token budget (may cost more)</button></div><details className="mt-3 text-xs text-slate-600"><summary className="cursor-pointer font-semibold">Technical diagnostics</summary><dl className="grid grid-cols-2 gap-1 mt-2"><dt>Stage</dt><dd>{error.operation||"Unavailable"}</dd><dt>Requested budget</dt><dd>{error.requestedOutputTokens??"Unavailable"}</dd><dt>Finish reason</dt><dd>{error.finishReason||"Unavailable"}</dd><dt>Output tokens</dt><dd>{error.outputTokens??"Unavailable"}</dd><dt>Reasoning tokens</dt><dd>{error.reasoningTokens??"Not reported"}</dd></dl></details></section>
}
