import React, { useEffect, useMemo, useState } from "react";
import {
  Routes,
  Route,
  Navigate,
  NavLink,
  useNavigate,
  useParams,
  Link,
  useLocation,
} from "react-router-dom";
import { api } from "./api";
import PresentationBuilder from "./PresentationBuilder.jsx";
import ReportWorkspace from "./ReportWorkspace.jsx";
import IdeaWorkspace from "./IdeaWorkspace.jsx";
import CreateDeck from "./CreateDeck.jsx";
import {
  LayoutDashboard,
  Search,
  FileText,
  Presentation,
  Users,
  Settings,
  LogOut,
  Plus,
  ArrowRight,
  CheckCircle2,
  AlertTriangle,
  FlaskConical,
  Menu,
  X,
  Download,
  Send,
  MessageSquare,
  ShieldCheck,
  ChevronRight,
  PanelLeftClose,
  PanelLeftOpen,
  Moon,
  Sun,
  Command,
  Eye,
  EyeOff,
  Activity,
  Zap,
  Trash2,
} from "lucide-react";
import {Avatar, EmptyState, Skeleton, StatusPill, Toast} from "./components/ui/index.jsx";
import {PresentationBasketInsert} from "./report/DeckBasket.jsx";
import Logo from "./components/brand/Logo.jsx";
import {migrateBrandStorage} from "./brandStorage.js";
import {validateAuth} from "./authValidation.js";
import {LineChart,Line,ResponsiveContainer} from "recharts";
const C = React.createContext();
const useApp = () => React.useContext(C);
const cx = (...x) => x.filter(Boolean).join(" ");
const statusStyle = {
  draft: "bg-slate-100 text-slate-700",
  pending_review: "bg-amber-100 text-amber-800",
  changes_requested: "bg-rose-100 text-rose-700",
  approved: "bg-emerald-100 text-emerald-700",
};
export default function App() {
  const [user, setUser] = useState(undefined);
  const [toast, setToast] = useState("");
  useEffect(() => {
    migrateBrandStorage();
    api("/auth/me")
      .then((x) => setUser(x.user))
      .catch(() => setUser(null));
  }, []);
  const notify = (x) => {
    setToast(x);
    setTimeout(() => setToast(""), 3500);
  };
  if (user === undefined)
    return (
      <div className="min-h-screen grid place-items-center text-accent font-bold">
        <div className="flex flex-col items-center gap-4"><Logo variant="tile" size={52}/>Loading Kestrel…</div>
      </div>
    );
  return (
    <C.Provider value={{ user, setUser, notify }}>
      {toast && (
        <Toast>{toast}</Toast>
      )}
      <Routes>
        <Route path="/login" element={<Auth />} />
        <Route path="/register" element={<Auth register />} />
        <Route
          path="/*"
          element={user ? <Shell /> : <Navigate to="/login" />}
        />
      </Routes>
    </C.Provider>
  );
}
function Auth({ register = false }) {
  const nav = useNavigate(),
    { setUser } = useApp();
  const [form, setForm] = useState({
      name: "",
      email: "",
      password: "",
      organizationName: "",
    }),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [showPassword,setShowPassword]=useState(false),
    [capsLock,setCapsLock]=useState(false),
    [errors,setErrors]=useState({}),
    [dark,setDark]=useState(()=>localStorage.getItem('kestrel-theme')==='dark'||(!localStorage.getItem('kestrel-theme')&&matchMedia('(prefers-color-scheme: dark)').matches));
  useEffect(()=>{document.title=`${register?'Create workspace':'Sign in'} | Kestrel`;return()=>{document.title='Kestrel'}},[register]);
  useEffect(()=>{document.documentElement.classList.toggle('dark',dark);localStorage.setItem('kestrel-theme',dark?'dark':'light')},[dark]);
  function validate(){const next=validateAuth(form,{register});setErrors(next);return!Object.keys(next).length}
  async function submit(e) {
    e.preventDefault();
    if(busy||!validate())return;
    setBusy(true);
    setError("");
    try {
      const d = await api(`/auth/${register ? "register" : "login"}`, {
        method: "POST",
        body: register ? form : { email: form.email, password: form.password },
      });
      setUser(d.user);
      nav("/");
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <AuthLayout register={register} dark={dark} setDark={setDark}>
        <form onSubmit={submit} noValidate className="auth-card w-full max-w-[420px]" aria-busy={busy}>
          <p className="text-accent font-bold text-sm tracking-wider">
            {register ? "CREATE YOUR WORKSPACE" : "WELCOME BACK"}
          </p>
          <h2 className="text-3xl font-semibold mt-2">
            {register ? "Create workspace" : "Sign in to Kestrel"}
          </h2>
          <p className="text-muted text-sm mt-2 mb-7">{register?'Set up a workspace for evidence-backed pitch decks.':'Continue your research, review, and presentation work.'}</p>
          {error && (
            <div role="alert" aria-live="assertive" className="bg-rose-50 text-rose-700 border border-rose-200 p-3 rounded-lg mb-4 text-sm">
              {error}
            </div>
          )}
          {register && (
            <>
              <Input
                label="Your name"
                id="auth-name"
                autoComplete="name"
                value={form.name}
                onChange={(v) => setForm({ ...form, name: v })}
                error={errors.name}
              />
              <Input
                label="Organization"
                id="auth-organization"
                autoComplete="organization"
                value={form.organizationName}
                onChange={(v) => setForm({ ...form, organizationName: v })}
                error={errors.organizationName}
              />
            </>
          )}
          <Input
            label="Email"
            id="auth-email"
            type="email"
            inputMode="email"
            autoComplete="email"
            value={form.email}
            onChange={(v) => setForm({ ...form, email: v })}
            error={errors.email}
          />
          <div className="relative"><Input label="Password" id="auth-password" type={showPassword?"text":"password"} autoComplete={register?'new-password':'current-password'} value={form.password} onChange={(v) => setForm({ ...form, password: v })} onKeyUp={e=>setCapsLock(e.getModifierState('CapsLock'))} onBlur={()=>setCapsLock(false)} hint={register ? "At least 10 characters" : ""} error={errors.password}/><button type="button" className="auth-password-toggle" aria-label={showPassword?"Hide password":"Show password"} aria-pressed={showPassword} onClick={()=>setShowPassword(!showPassword)}>{showPassword?<EyeOff size={17}/>:<Eye size={17}/>}</button>{capsLock&&<p className="-mt-3 mb-4 text-xs text-amber-700" role="status">Caps Lock is on.</p>}</div>
          <button type="submit" disabled={busy} className="btn btn-primary w-full min-h-11 mt-1">
            {busy && <span className="auth-spinner" aria-hidden="true"/>}{busy ? "Please wait…" : register ? "Create account" : "Sign in"}
            {!busy&&<ArrowRight size={17} />}
          </button>
          <p className="text-sm text-center mt-6 text-slate-500">
            {register ? "Already have an account?" : "New to Kestrel?"}{" "}
            <Link
              className="text-accent font-semibold"
              to={register ? "/login" : "/register"}
            >
              {register ? "Sign in" : "Create workspace"}
            </Link>
          </p>
          <div className="flex items-center justify-between mt-7 pt-5 border-t border-token text-xs text-muted"><span>Evidence-backed pitch decks</span><button type="button" className="btn btn-ghost p-2" onClick={()=>setDark(x=>!x)} aria-label={`Switch to ${dark?'light':'dark'} theme`}>{dark?<Sun size={16}/>:<Moon size={16}/>}</button></div>
        </form>
    </AuthLayout>
  );
}
function AuthLayout({children}){return <main className="auth-shell min-h-screen"><section className="auth-brand-panel"><Brand light/><div className="auth-brand-copy"><div className="auth-process-pill">RESEARCH → REVIEW → PITCH</div><h1>Pitch decks where <span>every claim keeps its source.</span></h1><p>Research a company, find the opportunity, and present it. Evidence labeled, human approved.</p></div><AuthPreview/><div className="auth-values">{[[Search,'Sourced research'],[Presentation,'Editable decks'],[ShieldCheck,'Review before sending']].map(([Icon,label])=><div key={label}><Icon size={18}/><span>{label}</span></div>)}</div></section><section className="auth-form-panel"><div className="auth-mobile-brand"><Brand light/><span>Evidence-backed pitch decks</span></div>{children}</section></main>}
function AuthPreview(){return <div className="auth-preview" aria-label="Sample presentation preview"><span className="auth-sample">Sample</span><div className="auth-slide-sample"><span className="text-[10px] font-bold tracking-widest text-cyan-700">OPPORTUNITY</span><h3>Turn evidence into action</h3><p>Focus the pitch on a verified workflow gap.</p><p>Show the pilot path and human checkpoint.</p><p>Keep every material claim linked to its source.</p><div className="flex flex-wrap gap-2 mt-4"><span className="evidence-verified">Verified</span><span className="evidence-user">User-provided</span><span className="evidence-assumption">Assumption</span></div></div><div className="auth-score"><span>Evidence score</span><b>8/10</b></div><div className="auth-approved"><CheckCircle2 size={15}/>Approved by reviewer</div></div>}
function Brand({ light }) {
  return <Logo variant="wordmark" size={38} className={light?'text-white':''}/>;
}
function Shell() {
  const [open, setOpen] = useState(false),
    [collapsed, setCollapsed] = useState(false),
    [palette,setPalette]=useState(false),
    [breadcrumb,setBreadcrumb]=useState('Overview'),
    [dark,setDark]=useState(()=>localStorage.getItem('kestrel-theme')==='dark'||(!localStorage.getItem('kestrel-theme')&&matchMedia('(prefers-color-scheme: dark)').matches)),
    { user, setUser } = useApp(),
    nav = useNavigate(),
    location = useLocation();
  useEffect(()=>{document.documentElement.classList.toggle('dark',dark);localStorage.setItem('kestrel-theme',dark?'dark':'light')},[dark]);
  useEffect(()=>{const key=e=>{if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='k'){e.preventDefault();setPalette(x=>!x)}if(e.key==='Escape')setPalette(false)};addEventListener('keydown',key);return()=>removeEventListener('keydown',key)},[]);
  useEffect(()=>{let active=true;const parts=location.pathname.split('/').filter(Boolean),section=parts[0],id=parts[1],fallback={reports:'Report',ideas:'Idea',presentations:'Presentation'}[section]||section?.replaceAll('-',' ')||'Overview';setBreadcrumb(fallback);if(id&&['reports','ideas','presentations'].includes(section))api(`/${section}/${id}`).then(data=>{if(!active)return;const item=data.report||data.idea||data.presentation;setBreadcrumb(item?.companyName||item?.identity?.name||item?.title||fallback)}).catch(()=>{});return()=>{active=false}},[location.pathname]);
  const links = [
    ["/", LayoutDashboard, "Overview"],
    ["/research", Search, "New research"],
    ["/reports", FileText, "Reports & ideas"],
    ["/presentations", Presentation, "Presentations"],
    ["/reviews", ShieldCheck, "Review queue"],
    ["/settings", Settings, "Settings"],
  ];
  if (user.roles.includes("admin")) links.push(["/admin", Users, "Admin"]);
  async function logout() {
    await api("/auth/logout", { method: "POST" });
    setUser(null);
    nav("/login");
  }
  return (
    <div className="min-h-screen">
      <aside
        className={cx(
          "app-sidebar fixed z-40 inset-y-0 left-0 text-white p-3 flex flex-col transition-all lg:translate-x-0",
          collapsed ? "lg:w-[76px]" : "w-64",
          open ? "translate-x-0" : "-translate-x-full",
        )}
      >
        <div className="flex justify-between items-center min-h-10">
          {!collapsed && <Brand light />}
          {collapsed && <Logo variant="tile" size={40}/>} 
          <button className="lg:hidden" onClick={() => setOpen(false)}>
            <X />
          </button>
        </div>
        <nav className="mt-8 space-y-1">
          {links.map(([to, I, label]) => (
            <NavLink
              key={to}
              end={to === "/"}
              onClick={() => setOpen(false)}
              to={to}
              className={({ isActive }) =>
                cx(
                  "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium",
                  isActive
                    ? "bg-white/10 text-white shadow-inner"
                    : "text-slate-400 hover:bg-white/5 hover:text-white",
                )
              }
            >
              <I size={18} />
              {!collapsed && label}
            </NavLink>
          ))}
        </nav>
        <button
          onClick={logout}
          className="mt-auto flex items-center gap-3 text-slate-400 hover:text-white px-3 py-2"
        >
          <LogOut size={18} /> {!collapsed && "Sign out"}
        </button>
        <button className="hidden lg:flex items-center gap-3 text-slate-400 hover:text-white px-3 py-2 mt-1" onClick={()=>setCollapsed(!collapsed)} aria-label={collapsed?"Expand sidebar":"Collapse sidebar"}>{collapsed?<PanelLeftOpen size={18}/>:<PanelLeftClose size={18}/>} {!collapsed&&"Collapse"}</button>
      </aside>
      <div className={collapsed?"lg:pl-[76px] transition-all":"lg:pl-64 transition-all"}>
        <header className="app-topbar h-16 border-b flex items-center px-5 lg:px-7 justify-between sticky top-0 z-30">
          <button className="lg:hidden" onClick={() => setOpen(true)}>
            <Menu />
          </button>
          <div className="hidden md:flex items-center gap-3 text-sm text-slate-500">
            <button className="btn btn-ghost p-2" onClick={()=>setCollapsed(!collapsed)} aria-label={collapsed?'Expand left navigation':'Collapse left navigation'} title={collapsed?'Expand left navigation':'Collapse left navigation'}>{collapsed?<PanelLeftOpen size={18}/>:<PanelLeftClose size={18}/>}</button>
            <span>Kestrel <span className="mx-2 text-slate-300">/</span> <span className="text-slate-800 capitalize">{breadcrumb}</span></span>
          </div>
          <div className="flex items-center gap-3">
            <button className="btn btn-secondary hidden sm:flex text-muted" onClick={()=>setPalette(true)}><Command size={15}/> Search <kbd className="text-[10px] border border-token rounded px-1">⌘K</kbd></button>
            <button className="btn btn-ghost p-2" onClick={()=>setDark(!dark)} aria-label="Toggle color theme">{dark?<Sun size={18}/>:<Moon size={18}/>}</button>
            <div className="text-right">
              <p className="text-sm font-semibold">{user.name}</p>
              <p className="text-xs text-slate-500 capitalize">
                {user.roles.join(" · ")}
              </p>
            </div>
            <Avatar name={user.name}/>
          </div>
        </header>
        <main className={cx("page-enter w-full p-4 sm:p-6 lg:p-8 mx-auto",location.pathname.startsWith('/reports/')?'max-w-[1280px]':'max-w-[1180px]')}>
          <Routes>
            <Route index element={<Dashboard />} />
            <Route path="research" element={<Research />} />
            <Route path="reports" element={<Reports />} />
            <Route path="reports/:id" element={<ReportWorkspace />} />
          <Route path="ideas/:id" element={<IdeaWorkspace />} />
            <Route path="presentations" element={<Presentations />} />
            <Route path="presentations/new" element={<CreateDeck />} />
            <Route path="presentations/:id" element={<PresentationRoute />} />
            <Route path="reviews" element={<Reviews />} />
            <Route path="settings" element={<SettingsPage />} />
            <Route path="admin" element={<Admin />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </main>
      </div>
      {palette&&<div className="fixed inset-0 z-[60] bg-slate-950/50 backdrop-blur-sm flex justify-center pt-[12vh] px-4" onMouseDown={()=>setPalette(false)}><div className="card shadow-2xl w-full max-w-xl h-fit overflow-hidden" onMouseDown={e=>e.stopPropagation()}><div className="p-4 border-b border-token flex items-center gap-3"><Search size={18} className="text-muted"/><input autoFocus className="bg-transparent outline-none flex-1 text-ink" placeholder="Jump to reports, presentations, reviews…"/></div><div className="p-2"><button className="w-full flex items-center gap-3 p-3 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800 text-left" onClick={()=>{nav('/presentations/new');setPalette(false)}}><Plus size={17} className="text-accent"/><span>Create deck</span><ChevronRight size={14} className="ml-auto text-slate-400"/></button>{links.slice(0,5).map(([to,I,label])=><button key={to} className="w-full flex items-center gap-3 p-3 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800 text-left" onClick={()=>{nav(to);setPalette(false)}}><I size={17} className="text-accent"/><span>{label}</span><ChevronRight size={14} className="ml-auto text-slate-400"/></button>)}</div></div></div>}
    </div>
  );
}
function PresentationRoute(){const{id}=useParams();return <><PresentationBuilder/><PresentationBasketInsert presentationId={id}/></>}
function NotFound(){return <div className="min-h-[60vh] grid place-items-center text-center"><div><Logo variant="tile" size={64}/><h1 className="mt-5">Page not found</h1><p className="text-muted mt-2">Return to the Kestrel workspace to continue.</p><Link className="btn btn-primary mt-5" to="/">Go to overview</Link></div></div>}
function PageHead({ eyebrow = "WORKSPACE", title, desc, action }) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-7">
      <div>
        <p className="text-accent text-xs font-bold tracking-wider">
          {eyebrow}
        </p>
        <h1 className="text-3xl font-semibold mt-1">{title}</h1>
        {desc && <p className="text-slate-500 mt-2">{desc}</p>}
      </div>
      {action}
    </div>
  );
}
function Dashboard() {
  const [d, setD] = useState(null);
  useEffect(() => {
    api("/dashboard").then(setD);
  }, []);
  return (
    <>
      <PageHead
        title="Good decisions start with evidence"
        desc="Research carefully, design a small pilot, and keep a human in the approval loop."
        action={
          <Link to="/research" className="btn btn-primary">
            <Plus size={17} /> New research
          </Link>
        }
      />
      {d?.demoMode && (
        <div className="card p-4 mb-6 border-cyan-200 bg-cyan-50 dark:bg-cyan-950/20 flex gap-3">
          <FlaskConical className="text-accent shrink-0" />
          <div>
            <b>Demo mode is active</b>
            <p className="text-sm text-slate-600">
              Research and AI text are simulated and clearly labeled. Review and
              PowerPoint export are fully functional.
            </p>
          </div>
        </div>
      )}
      <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {[
          ["Reports", d?.reports],
          ["Selected ideas", d?.ideas],
          ["Presentations", d?.presentations],
          ["Awaiting review", d?.pending],
          ["Approved", d?.approved],
        ].map(([x, n], i) => (
          <div className="card p-5" key={x}>
            <p className="text-sm text-slate-500">{x}</p>
            <div className="flex items-end justify-between mt-3"><p className="metric-number text-3xl font-semibold">{n ?? "—"}</p><div className="w-16 h-8"><ResponsiveContainer width="100%" height="100%"><LineChart data={[1,2,3,4,5].map((v,k)=>({v:(Number(n)||1)*(k+2)/7+(k%2)}))}><Line type="monotone" dataKey="v" stroke={i===4?'#16a34a':i===3?'#f59e0b':'#0e7490'} strokeWidth={2} dot={false}/></LineChart></ResponsiveContainer></div></div>
          </div>
        ))}
      </div>
      <div className="grid lg:grid-cols-3 gap-5 mt-6">
        <div className="card p-6 lg:col-span-2">
          <h2 className="font-semibold text-lg">The Kestrel workflow</h2>
          <div className="grid sm:grid-cols-4 gap-5 mt-6">
            {[
              ["1", "Research", "Confirm identity and inspect evidence"],
              ["2", "Design", "Rank ideas and define a pilot"],
              ["3", "Review", "Approve a specific version"],
              ["4", "Export", "Generate editable PPTX"],
            ].map((x) => (
              <div key={x[0]}>
                <span className="w-8 h-8 rounded-full bg-cyan-100 text-cyan-800 grid place-items-center font-bold text-sm">
                  {x[0]}
                </span>
                <b className="block mt-3 text-sm">{x[1]}</b>
                <p className="text-xs text-slate-500 mt-1">{x[2]}</p>
              </div>
            ))}
          </div>
        </div>
        <div className="card p-6 gradient-mesh text-white">
          <p className="text-cyan-200 text-xs font-bold">DESIGN PRINCIPLE</p>
          <h3 className="text-xl mt-3 font-semibold">
            Automate the predictable. Assist the judgment calls.
          </h3>
          <p className="text-slate-400 text-sm mt-3">
            Every proposal separates ordinary automation from the places where
            AI may add value.
          </p>
        </div>
      </div>
    </>
  );
}
function Research() {
  const nav = useNavigate(),
    [f, setF] = useState({
      name: "",
      website: "",
      location: "",
      notes: "",
      companyInfo: "",
    }),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  async function go(e) {
    e.preventDefault();
    setBusy(true);
    try {
      const d = await api("/reports", { method: "POST", body: f });
      nav("/reports/" + d.report._id);
    } catch (e) {
      setError(e.message);
      setBusy(false);
    }
  }
  return (
    <>
      <PageHead
        eyebrow="COMPANY RESEARCH"
        title="Who are we researching?"
        desc="Confirm the identity, then collect an official website or clearly labeled user-provided evidence."
      />
      <form onSubmit={go} className="card p-6 max-w-3xl">
        <div className="grid sm:grid-cols-2 gap-x-5">
          <Input
            label="Company name *"
            value={f.name}
            onChange={(v) => setF({ ...f, name: v })}
          />
          <Input
            label="Official website (optional)"
            type="url"
            value={f.website}
            onChange={(v) => setF({ ...f, website: v })}
            placeholder="https://example.com"
          />
          <Input
            label="City or country"
            value={f.location}
            onChange={(v) => setF({ ...f, location: v })}
          />
        </div>
        <label className="label mt-2">
          Company information supplied by you (optional)
        </label>
        <textarea
          className="field min-h-36"
          value={f.companyInfo}
          onChange={(e) => setF({ ...f, companyInfo: e.target.value })}
          placeholder="Paste a company description, priorities, workflows, or discovery notes. This will be labeled as user-provided and not independently verified."
        />
        <p className="text-xs text-slate-500 mt-2">
          Do not paste secrets, personal data, or restricted documents.
        </p>
        <label className="label mt-5">Private working notes (optional)</label>
        <textarea
          className="field min-h-20"
          value={f.notes}
          onChange={(e) => setF({ ...f, notes: e.target.value })}
          placeholder="Notes for your team; these are not treated as research evidence."
        />
        {error && <p className="text-rose-600 text-sm mt-3">{error}</p>}
        <div className="mt-5 flex justify-end">
          <button className="btn btn-primary" disabled={busy}>
            {busy ? "Creating…" : "Continue to identity check"}{" "}
            <ArrowRight size={17} />
          </button>
        </div>
      </form>
    </>
  );
}
function Reports() {
  const [list, setList] = useState([]),[loaded,setLoaded]=useState(false),[query,setQuery]=useState(""),[view,setView]=useState("table"),[deleting,setDeleting]=useState(""),[deleteError,setDeleteError]=useState("");
  useEffect(() => {
    api("/reports").then((d) => setList(d.reports)).finally(()=>setLoaded(true));
  }, []);
  const shown=list.filter(r=>(r.companyName||r.identity.name).toLowerCase().includes(query.toLowerCase()));
  async function deleteResearch(report){const name=report.companyName||report.identity?.name||'this company';if(!window.confirm(`Delete the research for ${name}? This also permanently deletes its ideas, rehearsal sessions, and presentations. This cannot be undone.`))return;setDeleting(report._id);setDeleteError('');try{await api(`/reports/${report._id}`,{method:'DELETE'});setList(current=>current.filter(x=>x._id!==report._id))}catch(error){setDeleteError(error.message)}finally{setDeleting('')}}
  return (
    <>
      <PageHead
        title="Reports & opportunities"
        desc="Saved research is visible to members of your organization."
        action={
          <Link to="/research" className="btn btn-primary">
            <Plus size={16} /> New
          </Link>
        }
      />
      <div className="flex flex-wrap gap-3 mb-4"><div className="field max-w-sm flex items-center gap-2"><Search size={16} className="text-muted"/><input className="bg-transparent outline-none flex-1" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search reports"/></div><div className="ml-auto flex bg-surface-soft rounded-lg p-1"><button className={cx("px-3 py-1.5 rounded-md text-xs font-semibold",view==='table'&&'bg-surface shadow-sm')} onClick={()=>setView('table')}>Table</button><button className={cx("px-3 py-1.5 rounded-md text-xs font-semibold",view==='cards'&&'bg-surface shadow-sm')} onClick={()=>setView('cards')}>Cards</button></div></div>
      {deleteError&&<p className="bg-rose-50 text-rose-700 p-3 rounded-xl mb-4">{deleteError}</p>}
      {!loaded ? <div className="grid gap-3">{[1,2,3].map(x=><Skeleton key={x} className="h-20"/>)}</div> : (
      <div className={view==='cards'?"grid md:grid-cols-2 xl:grid-cols-3 gap-4":"card overflow-hidden"}>
        <div className="divide-y divide-slate-100">
          {shown.length ? (
            shown.map((r) => (
              <div className="p-2 flex items-center gap-2 hover:bg-slate-50" key={r._id}>
              <Link className="p-3 flex min-w-0 flex-1 items-center justify-between" to={"/reports/" + r._id}>
                <div>
                  <b>{r.companyName||r.identity.name}</b>
                  <p className="text-sm text-slate-500 mt-1">
                    {r.identity.location || "Location unknown"} · Updated{" "}
                    {new Date(r.updatedAt).toLocaleDateString()}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <StatusPill status={r.status}/>
                  <ChevronRight size={18} />
                </div>
              </Link><button className="btn btn-secondary text-rose-700 shrink-0" disabled={Boolean(deleting)} onClick={()=>deleteResearch(r)} aria-label={`Delete research for ${r.companyName||r.identity.name}`}><Trash2 size={15}/><span className="hidden sm:inline">{deleting===r._id?'Deleting…':'Delete'}</span></button></div>
            ))
          ) : (
            <EmptyState title="No matching reports" description="Start new research or adjust your search."/>
          )}
        </div>
      </div>)}
    </>
  );
}
function ReportDetail() {
  const { id } = useParams(),
    nav = useNavigate(),
    [r, setR] = useState(null),
    [busy, setBusy] = useState(false),
    [researchOptions,setResearchOptions]=useState(null),
    [researchError,setResearchError]=useState(null),
    [companyInfo,setCompanyInfo]=useState(''),
    { notify } = useApp();
  useEffect(() => {
    api("/reports/" + id).then(d=>{setR(d.report);setCompanyInfo(d.report.companyInfo||'')}).catch(error=>notify(error.message));
    api(`/reports/${id}/research-options`).then(setResearchOptions).catch(()=>setResearchOptions(null));
  }, [id]);
  if (!r) return <Loading />;
  async function confirm(fresh=false) {
    setBusy(true);
    setResearchError(null);
    try {
      if(companyInfo.trim()&&companyInfo.trim()!==String(r.companyInfo||'').trim())await api(`/reports/${id}/company-info`,{method:'PUT',body:{companyInfo}});
      const d = await api(`/reports/${id}/confirm`, { method: "POST",body:{fresh,useSaved:!fresh} });
      setR(d.report);
      notify(d.cached?'Saved research reused':d.running?'Research is already running':"Research completed");
    } catch (e) {
      setResearchError(e);
    } finally {
      setBusy(false);
    }
  }
  async function select(op) {
    const d = await api("/ideas", {
      method: "POST",
      body: { reportId: r._id, opportunityId: op._id },
    });
    nav("/ideas/" + d.idea._id);
  }
  if (!r.identity.confirmed)
    return (
      <>
        <PageHead
          eyebrow="IDENTITY CHECK"
          title="Confirm the company"
          desc="Kestrel will not silently assume this is the right business."
        />
        <div className="card p-7 max-w-2xl">
          <p className="text-sm text-slate-500">Company</p>
          <h2 className="text-2xl font-semibold mt-1">{r.identity.name}</h2>
          <dl className="grid sm:grid-cols-2 gap-4 mt-6 text-sm">
            <div>
              <dt className="text-slate-500">Website</dt>
              <dd className="font-medium mt-1">
                {r.identity.website || "Not supplied"}
              </dd>
            </div>
            <div>
              <dt className="text-slate-500">Location</dt>
              <dd className="font-medium mt-1">
                {r.identity.location || "Not supplied"}
              </dd>
            </div>
          </dl>
          <div className="bg-amber-50 p-4 rounded-xl mt-6 text-sm">
            <b>Before continuing</b>
            <p className="text-slate-600 mt-1">
              Confirm that these details identify the intended company. Demo
              results will be simulated, not live web research.
            </p>
          </div>
          {researchOptions?.cached&&<div className="bg-cyan-50 text-cyan-950 p-4 rounded-xl mt-4 text-sm"><b>Recent saved research is available</b><p className="mt-1">Researched {new Date(researchOptions.cached.researchDate).toLocaleString()}. Reusing it makes no live provider call.</p></div>}
          <label className="block mt-4"><span className="label">Paste company information (optional fallback)</span><textarea id="company-information" className="field min-h-28" value={companyInfo} onChange={event=>setCompanyInfo(event.target.value)} placeholder="Paste public company information here…"/></label>
          {researchError&&<ResearchLimitPanel error={researchError} cached={researchOptions?.cached} busy={busy} retry={()=>confirm(true)}/>} 
          <button
            onClick={()=>confirm(false)}
            disabled={busy}
            className="btn btn-primary mt-6"
          >
            <CheckCircle2 size={17} />
            {busy ? "Researching…" : researchOptions?.cached?"Use saved research":"Yes, research this company"}
          </button>
          {researchOptions?.cached&&<button onClick={()=>confirm(true)} disabled={busy} className="btn btn-secondary mt-6 ml-2">Run fresh research</button>}
        </div>
      </>
    );
  return (
    <>
      <PageHead
        eyebrow={r.mode === "demo" ? "SIMULATED RESEARCH" : "VERIFIED RESEARCH"}
        title={r.identity.name}
        desc={`${r.industry || "Industry unknown"} · researched ${new Date(r.researchDate).toLocaleDateString()}`}
      />
      <div className="grid lg:grid-cols-3 gap-5">
        <section className="card p-6 lg:col-span-2">
          <h2 className="font-semibold text-lg">Company brief</h2>
          <p className="text-slate-600 mt-3 leading-7">{r.summary}</p>
          <div className="grid sm:grid-cols-2 gap-5 mt-6">
            <List title="Products & services" items={r.products} />
            <List title="Public priorities" items={r.priorities} />
            <List title="Visible workflows" items={r.workflows} />
            <List title="Known gaps" items={r.gaps} />
          </div>
        </section>
        <aside className="card p-6">
          <h2 className="font-semibold">Claim quality</h2>
          <div className="space-y-3 mt-4">
            {r.claims.map((c) => (
              <div
                key={c.id}
                className="border border-slate-100 rounded-xl p-3"
              >
                <span
                  className={cx(
                    "badge",
                    c.kind === "verified"
                      ? "bg-emerald-100 text-emerald-700"
                      : "bg-amber-100 text-amber-700",
                  )}
                >
                  {c.kind}
                </span>
                <p className="text-sm mt-2">{c.text}</p>
              </div>
            ))}
          </div>
          <p className="text-xs text-slate-500 mt-5">
            {r.sources.length
              ? `${r.sources.length} public sources attached`
              : "No live sources in demo mode."}
          </p>
        </aside>
      </div>
      <h2 className="text-xl font-semibold mt-8 mb-4">
        Ranked automation opportunities
      </h2>
      <p className="text-sm text-slate-500 mb-4">
        Scores are estimates (six equal 1–5 criteria, maximum 30), not objective
        facts.
      </p>
      <div className="grid lg:grid-cols-2 gap-5">
        {r.opportunities.map((o, i) => (
          <article className="card p-6" key={o._id}>
            <div className="flex justify-between">
              <span className="text-xs font-bold text-accent">
                RANK {i + 1}
              </span>
              <span className="badge bg-cyan-50 text-cyan-800">
                {o.scores.total}/30 estimate
              </span>
            </div>
            <h3 className="text-xl font-semibold mt-3">{o.title}</h3>
            <p className="text-slate-600 text-sm mt-2">{o.summary}</p>
            <div className="grid sm:grid-cols-2 gap-3 mt-5 text-sm">
              <div className="bg-slate-50 p-3 rounded-xl">
                <b>AI helps</b>
                <p className="text-slate-600 mt-1">{o.aiRole}</p>
              </div>
              <div className="bg-slate-50 p-3 rounded-xl">
                <b>Ordinary automation</b>
                <p className="text-slate-600 mt-1">{o.automationRole}</p>
              </div>
            </div>
            <p className="text-xs text-slate-500 mt-4">
              {o.rankingExplanation}
            </p>
            <button onClick={() => select(o)} className="btn btn-primary mt-5">
              Develop this idea <ArrowRight size={16} />
            </button>
          </article>
        ))}
      </div>
    </>
  );
}
function IdeaEditor() {
  const { id } = useParams(),
    nav = useNavigate(),
    [f, setF] = useState(null),
    [busy, setBusy] = useState(false),
    { notify } = useApp();
  useEffect(() => {
    api("/ideas/" + id).then((d) => setF(d.idea));
  }, [id]);
  const calc = useMemo(() => {
    if (!f?.calculator) return null;
    const x = f.calculator,
      h =
        (((x.tasksPerMonth * x.minutesPerTask) / 60) * x.timeSavedPercent) /
        100,
      v = h * x.hourlyCost,
      n = v - x.monthlyOperatingCost;
    return { h, v, n, p: n > 0 ? x.implementationCost / n : null };
  }, [f?.calculator]);
  if (!f) return <Loading />;
  const set = (k, v) => setF({ ...f, [k]: v });
  async function save() {
    setBusy(true);
    try {
      const d = await api("/ideas/" + id, { method: "PUT", body: f });
      setF(d.idea);
      notify("Idea saved");
    } catch (e) {
      notify(e.message);
    } finally {
      setBusy(false);
    }
  }
  async function outline() {
    await save();
    const d = await api("/presentations", {
      method: "POST",
      body: { ideaId: id },
    });
    nav("/presentations/" + d.presentation._id);
  }
  return (
    <>
      <PageHead
        eyebrow="IDEA & PILOT"
        title="Shape the opportunity"
        desc="Replace assumptions with what you learn during discovery."
        action={
          <button onClick={save} className="btn btn-secondary">
            {busy ? "Saving…" : "Save draft"}
          </button>
        }
      />
      <div className="grid lg:grid-cols-3 gap-5">
        <div className="card p-6 lg:col-span-2 space-y-4">
          <Input
            label="Idea title"
            value={f.title}
            onChange={(v) => set("title", v)}
          />
          <Area
            label="Problem to investigate"
            value={f.problem}
            onChange={(v) => set("problem", v)}
          />
          <Area
            label="Proposed solution"
            value={f.solution}
            onChange={(v) => set("solution", v)}
          />
          <div className="grid sm:grid-cols-2 gap-4">
            <Input
              label="Pilot timeline"
              value={f.timeline}
              onChange={(v) => set("timeline", v)}
            />
            <Input
              label="Pilot scope"
              value={f.pilotScope}
              onChange={(v) => set("pilotScope", v)}
            />
          </div>
          <Tags
            label="Deliverables"
            value={f.deliverables}
            onChange={(v) => set("deliverables", v)}
          />
          <Tags
            label="Assumptions to validate"
            value={f.assumptions}
            onChange={(v) => set("assumptions", v)}
          />
        </div>
        <aside className="card p-6 h-fit">
          <h2 className="font-semibold">Practical roadmap</h2>
          {[
            "Baseline the current workflow",
            "Confirm data and permissions",
            "Build a bounded pilot",
            "Measure with agreed metrics",
            "Review before scaling",
          ].map((x, i) => (
            <div className="flex gap-3 mt-4 text-sm" key={x}>
              <span className="text-accent font-bold">0{i + 1}</span>
              <span>{x}</span>
            </div>
          ))}
          <button onClick={outline} className="btn btn-primary w-full mt-6">
            Create pitch outline <ArrowRight size={16} />
          </button>
        </aside>
      </div>
      <section className="card p-6 mt-5">
        <h2 className="text-lg font-semibold">Cost & benefit calculator</h2>
        <p className="text-sm text-slate-500 mt-1">
          Capacity value is not guaranteed cash savings. Use measured inputs.
        </p>
        <div className="grid sm:grid-cols-3 lg:grid-cols-6 gap-3 mt-5">
          {[
            ["tasksPerMonth", "Tasks / month"],
            ["minutesPerTask", "Minutes / task"],
            ["timeSavedPercent", "Time saved %"],
            ["hourlyCost", "Hourly cost"],
            ["monthlyOperatingCost", "Monthly ops cost"],
            ["implementationCost", "One-time cost"],
          ].map(([k, l]) => (
            <Input
              key={k}
              label={l}
              type="number"
              value={f.calculator?.[k] ?? 0}
              onChange={(v) =>
                set("calculator", { ...(f.calculator || {}), [k]: Number(v) })
              }
            />
          ))}
        </div>
        {calc && (
          <div className="grid sm:grid-cols-4 gap-3 mt-5">
            {[
              ["Hours saved", calc.h.toFixed(1)],
              ["Capacity value", money(calc.v)],
              ["Net monthly benefit", money(calc.n)],
              [
                "Payback",
                calc.p === null
                  ? "Not meaningful"
                  : calc.p.toFixed(1) + " months",
              ],
            ].map((x) => (
              <div className="bg-slate-50 p-4 rounded-xl" key={x[0]}>
                <p className="text-xs text-slate-500">{x[0]}</p>
                <b className="block mt-1">{x[1]}</b>
              </div>
            ))}
          </div>
        )}
        <p className="text-xs text-slate-500 mt-4">
          Formula: tasks × minutes ÷ 60 × time-saved % = hours saved; hours ×
          hourly cost − monthly operating cost = net monthly benefit.
        </p>
      </section>
    </>
  );
}
function Presentations() {
  const [list, setList] = useState([]);
  useEffect(() => {
    api("/presentations").then((d) => setList(d.presentations));
  }, []);
  return (
    <>
      <PageHead
        title="Presentations"
        desc="Each export remains tied to its approved content version."
        action={<Link to="/presentations/new" className="btn btn-primary"><Plus size={16}/>Create deck</Link>}
      />
      <TableList list={list} />
    </>
  );
}
function Reviews() {
  const [list, setList] = useState([]),
    { user } = useApp();
  useEffect(() => {
    api("/presentations").then((d) =>
      setList(
        d.presentations.filter(
          (x) =>
            x.status === "pending_review" || x.status === "changes_requested",
        ),
      ),
    );
  }, []);
  return (
    <>
      <PageHead
        eyebrow="HUMAN REVIEW"
        title="Review queue"
        desc={
          user.roles.includes("reviewer")
            ? "Inspect sources, assumptions, and every slide before approving."
            : "Reviewer access is required to approve content."
        }
      />
      <TableList list={list} />
    </>
  );
}
function TableList({ list }) {
  return (
    <div className="card overflow-hidden">
      {list.length ? (
        list.map((p) => (
          <Link
            key={p._id}
            to={"/presentations/" + p._id}
            className="p-5 border-b last:border-0 border-slate-100 flex items-center justify-between hover:bg-slate-50"
          >
            <div>
              <b>{p.title}</b>
              <p className="text-sm text-slate-500 mt-1">
                Version {p.version} · by {p.owner?.name || "Team member"}
              </p>
            </div>
            <span className={cx("badge", statusStyle[p.status])}>
              {p.status.replace("_", " ")}
            </span>
          </Link>
        ))
      ) : (
        <Empty text="Nothing here yet." />
      )}
    </div>
  );
}
function PresentationEditor() {
  const { id } = useParams(),
    [p, setP] = useState(null),
    [comment, setComment] = useState(""),
    [busy, setBusy] = useState(false),
    { user, notify } = useApp();
  const load = () =>
    api("/presentations/" + id).then((d) => setP(d.presentation));
  useEffect(load, [id]);
  if (!p) return <Loading />;
  const v = p.versions.find((x) => x.version === p.version);
  const canEdit = ["draft", "changes_requested"].includes(p.status);
  const reviewer = user.roles.some((r) => ["reviewer", "admin"].includes(r));
  function patch(k, val) {
    const vs = p.versions.map((x) =>
      x.version === p.version ? { ...x, [k]: val } : x,
    );
    setP({ ...p, title: k === "title" ? val : p.title, versions: vs });
  }
  function slide(i, k, val) {
    patch(
      "slides",
      v.slides.map((s, n) => (n === i ? { ...s, [k]: val } : s)),
    );
  }
  async function save() {
    setBusy(true);
    try {
      const d = await api("/presentations/" + id, {
        method: "PUT",
        body: { ...v, title: p.title, version: p.version },
      });
      setP(d.presentation);
      notify("New version saved; any prior approval was invalidated");
    } catch (e) {
      notify(e.message);
    } finally {
      setBusy(false);
    }
  }
  async function act(name) {
    setBusy(true);
    try {
      const d = await api(`/presentations/${id}/${name}`, {
        method: "POST",
        body: { version: p.version },
      });
      setP(d.presentation);
      notify(
        name === "approve"
          ? "Version approved"
          : name === "submit"
            ? "Submitted for review"
            : "Changes requested",
      );
    } catch (e) {
      notify(e.message);
    } finally {
      setBusy(false);
    }
  }
  async function addComment() {
    if (!comment.trim()) return;
    await api(`/presentations/${id}/comments`, {
      method: "POST",
      body: { body: comment },
    });
    setComment("");
    load();
  }
  async function exportPpt() {
    setBusy(true);
    try {
      await api(`/presentations/${id}/export`, { method: "POST" });
      await load();
      notify("Editable PowerPoint generated");
    } catch (e) {
      notify(e.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <PageHead
        eyebrow="PRESENTATION CONTENT PREVIEW"
        title={p.title}
        desc="This is a content preview, not an exact PowerPoint render."
        action={
          <span className={cx("badge", statusStyle[p.status])}>
            {p.status.replace("_", " ")}
          </span>
        }
      />
      {p.approval?.selfApproval && (
        <div className="bg-amber-50 border border-amber-200 p-3 rounded-xl mb-5 text-sm">
          <b>Self-approval recorded:</b> the owner approved this version while
          holding the Reviewer role.
        </div>
      )}
      <div className="grid xl:grid-cols-[1fr_320px] gap-5">
        <div>
          <div className="card p-5 mb-5">
            <Input
              label="Presentation title"
              disabled={!canEdit}
              value={p.title}
              onChange={(x) => patch("title", x)}
            />
            <div className="grid sm:grid-cols-4 gap-3">
              <Input
                label="Audience"
                disabled={!canEdit}
                value={v.audience}
                onChange={(x) => patch("audience", x)}
              />
              <Input
                label="Tone"
                disabled={!canEdit}
                value={v.tone}
                onChange={(x) => patch("tone", x)}
              />
              <Input
                label="Language"
                disabled={!canEdit}
                value={v.language}
                onChange={(x) => patch("language", x)}
              />
              <Input
                label="Theme"
                disabled={!canEdit}
                value={v.theme}
                onChange={(x) => patch("theme", x)}
              />
            </div>
          </div>
          <div className="space-y-5">
            {v.slides.map((s, i) => (
              <div className="card overflow-hidden" key={i}>
                <div className="gradient-mesh text-white px-5 py-3 flex justify-between">
                  <b className="text-sm">
                    {String(i + 1).padStart(2, "0")} · {s.title}
                  </b>
                  <span className="text-xs text-slate-400">Slide</span>
                </div>
                <div className="p-5">
                  <Input
                    label="Slide title"
                    disabled={!canEdit}
                    value={s.title}
                    onChange={(x) => slide(i, "title", x)}
                  />
                  <Tags
                    label="Content bullets"
                    disabled={!canEdit}
                    value={s.content}
                    onChange={(x) => slide(i, "content", x)}
                  />
                  <Area
                    label="Speaker notes"
                    disabled={!canEdit}
                    value={s.notes}
                    onChange={(x) => slide(i, "notes", x)}
                  />
                  {s.assumptions?.length > 0 && (
                    <div className="bg-amber-50 text-amber-800 text-xs p-3 rounded-lg">
                      <b>Assumptions:</b> {s.assumptions.join(" • ")}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
        <aside className="space-y-5">
          <div className="card p-5 sticky top-24">
            <p className="text-xs font-bold text-accent">
              VERSION {p.version}
            </p>
            <h2 className="font-semibold mt-2">Review controls</h2>
            <p className="text-xs text-slate-500 mt-2">
              Any edit creates a new version and invalidates approval.
            </p>
            <div className="space-y-2 mt-5">
              {canEdit && (
                <>
                  <button
                    disabled={busy}
                    onClick={save}
                    className="btn btn-secondary w-full"
                  >
                    Save new version
                  </button>
                  <button
                    disabled={busy}
                    onClick={() => act("submit")}
                    className="btn btn-primary w-full"
                  >
                    <Send size={16} /> Submit for review
                  </button>
                </>
              )}
              {p.status === "pending_review" && reviewer && (
                <>
                  <button
                    disabled={busy}
                    onClick={() => act("approve")}
                    className="btn bg-emerald-600 text-white w-full"
                  >
                    <CheckCircle2 size={16} /> Approve version {p.version}
                  </button>
                  <button
                    disabled={busy}
                    onClick={() => act("request-changes")}
                    className="btn btn-secondary w-full"
                  >
                    <AlertTriangle size={16} /> Request changes
                  </button>
                </>
              )}
              {p.status === "approved" && reviewer && (
                <button
                  disabled={busy}
                  onClick={exportPpt}
                  className="btn btn-primary w-full"
                >
                  <Presentation size={16} /> Generate PPTX
                </button>
              )}
            </div>
            {p.exports?.map((ex) => (
              <a
                key={ex._id}
                className="btn btn-secondary w-full mt-3"
                href={`/api/presentations/${p._id}/download/${ex._id}`}
              >
                <Download size={16} /> Download v{ex.version}
              </a>
            ))}
            <hr className="my-5 border-slate-100" />
            <h3 className="font-semibold text-sm flex gap-2">
              <MessageSquare size={16} /> Review comments
            </h3>
            <div className="space-y-3 mt-3 max-h-48 overflow-auto">
              {p.comments?.map((c, i) => (
                <div className="text-xs bg-slate-50 p-3 rounded-lg" key={i}>
                  <b>{c.author?.name || "Team member"}</b>
                  <p className="mt-1 text-slate-600">{c.body}</p>
                </div>
              ))}
            </div>
            <textarea
              className="field mt-3 text-sm"
              rows="3"
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Add a review note…"
            />
            <button
              onClick={addComment}
              className="btn btn-secondary w-full mt-2 text-sm"
            >
              Add comment
            </button>
          </div>
        </aside>
      </div>
    </>
  );
}
function ResearchLimitPanel({error,cached,busy,retry}){
  const reset=error.resetAt||error.retryAt,wait=reset?Math.max(0,Math.ceil((new Date(reset)-Date.now())/1000)):Number(error.retryAfterSeconds||0),[remaining,setRemaining]=useState(wait);
  useEffect(()=>{if(!reset&&!wait)return;const timer=setInterval(()=>setRemaining(Math.max(0,reset?Math.ceil((new Date(reset)-Date.now())/1000):remaining-1)),1000);return()=>clearInterval(timer)},[reset,wait,remaining]);
  return <div role="alert" className="border border-rose-200 bg-rose-50 text-rose-950 rounded-xl p-4 mt-4"><b>Live research could not start</b><p className="text-sm mt-1">{error.message}</p>{remaining>0&&<p className="text-xs mt-2">Retry available in {remaining} seconds.</p>}<div className="flex flex-wrap gap-2 mt-3">{cached&&<span className="badge bg-white">Saved research available</span>}<button className="btn btn-secondary" onClick={()=>document.getElementById('company-information')?.focus()}>Paste company information</button><button className="btn btn-secondary" disabled={busy||remaining>0} onClick={retry}>Retry</button></div>{error.technicalHint&&<details className="text-xs mt-3"><summary>Technical details</summary><p>{error.technicalHint.provider} · HTTP {error.technicalHint.statusCode} · {error.diagnosticId}</p></details>}</div>
}
function SettingsPage() {
  const { user,notify } = useApp(),[ai,setAi]=useState(null),[gmail,setGmail]=useState(null),[researchUsage,setResearchUsage]=useState(null);
  useEffect(()=>{api('/presentation-ai/status').then(setAi).catch(()=>{});api('/email/google/status').then(setGmail).catch(()=>{});api('/research/usage').then(setResearchUsage).catch(()=>{})},[]);
  async function connectGmail(){try{const d=await api('/email/google/connect');location.assign(d.url)}catch(e){notify(e.message)}}
  async function disconnectGmail(){try{await api('/email/google/disconnect',{method:'DELETE'});setGmail({enabled:true,connected:false});notify('Gmail disconnected.')}catch(e){notify(e.message)}}
  return (
    <>
      <PageHead
        title="Settings"
        desc="Personal and organization preferences."
      />
      <div className="grid lg:grid-cols-2 gap-5">
        <div className="card p-6">
          <h2 className="font-semibold">Profile</h2>
          <dl className="mt-5 space-y-4 text-sm">
            <div>
              <dt className="text-slate-500">Name</dt>
              <dd className="font-semibold">{user.name}</dd>
            </div>
            <div>
              <dt className="text-slate-500">Email</dt>
              <dd className="font-semibold">{user.email}</dd>
            </div>
            <div>
              <dt className="text-slate-500">Roles</dt>
              <dd className="capitalize font-semibold">
                {user.roles.join(", ")}
              </dd>
            </div>
          </dl>
        </div>
        <div className="card p-6">
          <h2 className="font-semibold">AI configuration</h2>
          <p className="text-sm text-slate-600 mt-3">
            API credentials are configured only on the server. They are never
            entered or exposed in this browser interface.
          </p>
          {ai&&<div className="bg-slate-50 text-sm p-4 rounded-xl mt-5"><b>Presentation AI</b><p className="mt-1">{ai.label}</p><p className="text-xs text-slate-500 mt-1">{ai.provider} · {ai.model||'No model configured'}</p>{ai.limits&&<dl className="grid grid-cols-2 gap-x-4 gap-y-1 text-xs mt-3"><dt>Per-call ceiling</dt><dd>{ai.limits.ceiling} tokens</dd><dt>Concepts</dt><dd>{ai.limits.concepts} tokens</dd><dt>Storyline</dt><dd>{ai.limits.storyline} tokens</dd><dt>Slide batch</dt><dd>{ai.limits.slides} tokens</dd><dt>Deck guard</dt><dd>{ai.limits.total} tokens</dd></dl>}</div>}
          {researchUsage?.usage&&<div className="bg-slate-50 text-sm p-4 rounded-xl mt-4"><b>Live research usage</b><p className="mt-1">Runs today: {researchUsage.usage.day.used} of {researchUsage.usage.day.limit}</p><progress className="w-full mt-2" max={researchUsage.usage.day.limit} value={researchUsage.usage.day.used}/><p className="text-xs text-slate-500 mt-2">Daily reset: {new Date(researchUsage.usage.day.resetAt).toLocaleString()} · Hourly: {researchUsage.usage.hour.used} of {researchUsage.usage.hour.limit}</p>{researchUsage.overall&&<p className="text-xs mt-1">Overall active jobs: {researchUsage.overall.active} of {researchUsage.overall.limit}</p>}</div>}
          {gmail?.enabled&&<div className="bg-slate-50 text-sm p-4 rounded-xl mt-4"><b>Gmail sending</b><p className="mt-1">{gmail.connected?'Connected with gmail.send permission':'Not connected'}</p><button className="btn btn-secondary mt-3" onClick={gmail.connected?disconnectGmail:connectGmail}>{gmail.connected?'Disconnect':'Connect Gmail'}</button></div>}
          <div className="bg-cyan-50 text-cyan-900 text-sm p-4 rounded-xl mt-5">
            Demo mode uses labeled simulated results. It never silently
            substitutes fake results after a failed live request.
          </div>
        </div>
      </div>
    </>
  );
}
function Admin() {
  const [users, setUsers] = useState([]),
    { user } = useApp();
  useEffect(() => {
    if (user.roles.includes("admin"))
      api("/admin/users").then((d) => setUsers(d.users));
  }, []);
  if (!user.roles.includes("admin"))
    return <Empty text="Administrator access is required." />;
  async function toggle(u, r) {
    const roles = u.roles.includes(r)
      ? u.roles.filter((x) => x !== r)
      : [...u.roles, r];
    if (!roles.length) return;
    const d = await api("/admin/users/" + u._id + "/roles", {
      method: "PATCH",
      body: { roles },
    });
    setUsers(users.map((x) => (x._id === u._id ? d.user : x)));
  }
  return (
    <>
      <PageHead
        eyebrow="ADMINISTRATION"
        title="People & roles"
        desc="Role changes are recorded in the audit trail."
      />
      <div className="card divide-y divide-slate-100">
        {users.map((u) => (
          <div
            className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            key={u._id}
          >
            <div>
              <b>{u.name}</b>
              <p className="text-sm text-slate-500">{u.email}</p>
            </div>
            <div className="flex gap-2">
              {["admin", "analyst", "reviewer"].map((r) => (
                <button
                  key={r}
                  onClick={() => toggle(u, r)}
                  className={cx(
                    "badge border",
                    u.roles.includes(r)
                      ? "bg-cyan-100 text-cyan-800 border-cyan-200"
                      : "bg-white text-slate-500 border-slate-200",
                  )}
                >
                  {r}
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>
    </>
  );
}
function Input({ label, hint, error, onChange, id, ...p }) {
  return (
    <div className="block mb-4">
      <label className="label" htmlFor={id}>{label}</label>
      <input
        id={id}
        aria-invalid={Boolean(error)}
        aria-describedby={error?`${id}-error`:hint?`${id}-hint`:undefined}
        className={`field min-h-11 text-base disabled:bg-slate-50 disabled:text-slate-500 ${error?'border-rose-500':''}`}
        onChange={(e) => onChange?.(e.target.value)}
        {...p}
      />
      {error?<span id={`${id}-error`} className="text-xs text-rose-700 mt-1 block">{error}</span>:hint&&<span id={`${id}-hint`} className="text-xs text-slate-500">{hint}</span>}
    </div>
  );
}
function Area({ label, onChange, ...p }) {
  return (
    <label className="block mb-4">
      <span className="label">{label}</span>
      <textarea
        className="field min-h-24 disabled:bg-slate-50"
        onChange={(e) => onChange?.(e.target.value)}
        {...p}
      />
    </label>
  );
}
function Tags({ label, value = [], onChange, disabled }) {
  return (
    <label className="block mb-4">
      <span className="label">
        {label}{" "}
        <span className="font-normal text-slate-400">— one per line</span>
      </span>
      <textarea
        disabled={disabled}
        className="field min-h-24 disabled:bg-slate-50"
        value={value.join("\n")}
        onChange={(e) => onChange(e.target.value.split("\n").filter(Boolean))}
      />
    </label>
  );
}
function List({ title, items = [] }) {
  return (
    <div>
      <h3 className="font-semibold text-sm">{title}</h3>
      <ul className="mt-2 space-y-2 text-sm text-slate-600">
        {items.map((x, i) => (
          <li className="flex gap-2" key={i}>
            <span className="text-accent">•</span>
            {x}
          </li>
        ))}
      </ul>
    </div>
  );
}
function Loading() {
  return <div className="p-20 text-center text-slate-500">Loading…</div>;
}
function Empty({ text }) {
  return (
    <div className="p-14 text-center text-slate-500">
      <FileText className="mx-auto mb-3 opacity-40" />
      {text}
    </div>
  );
}
const money = (n) =>
  new Intl.NumberFormat(undefined, {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(n || 0);
