import { useEffect, useMemo, useState } from "react";
import {
  ArrowRight, ArrowUpRight, AudioLines, ChevronDown, ChevronRight, Download,
  CircleHelp, Command, Compass, FolderKanban, Globe2, LayoutTemplate, Menu,
  MoreHorizontal, Plus, Settings2, Sparkles, WandSparkles, X, Zap
} from "lucide-react";

type WebsiteCode = { title: string; summary: string; html: string; css: string; javascript: string; designNotes: string[] };
type Project = { id: string; name: string; brief: string; updated: string; status: "Draft" | "Planning" | "Planned" | "Built"; plan?: WebsitePlan; code?: WebsiteCode };
type WebsitePlan = {
  projectTitle: string;
  oneLineSummary: string;
  positioning: string;
  targetAudience: string[];
  primaryGoals: string[];
  pages: { name: string; purpose: string; keySections: string[] }[];
  visualDirection: string;
  visualSystem: { palette: string; typography: string; imagery: string; interaction: string };
  keyFeatures: string[];
  contentGuidance: string[];
  assumptions: string[];
  openQuestions: string[];
};

const starterProjects: Project[] = [];

function buildPreviewDocument(site: WebsiteCode) {
  const safeMarkup = site.html
    .replace(new RegExp("<script\\b[^>]*>", "gi"), "")
    .replace(new RegExp("<\\/script\\s*>", "gi"), "")
    .replace(new RegExp("<(iframe|object|embed|form)\\b[^>]*>[\\s\\S]*?<\\/\\1>", "gi"), "")
    .replace(new RegExp("<(iframe|object|embed|form)\\b[^>]*\\/?\\s*>", "gi"), "")
    .replace(new RegExp("\\son[a-z]+\\s*=\\s*(\\x22[^\\x22]*\\x22|\\x27[^\\x27]*\\x27|[^\\s>]+)", "gi"), "")
    .replace(new RegExp("(href|src)\\s*=\\s*([\\x22\\x27])\\s*javascript:[\\s\\S]*?\\2", "gi"), '$1="#"');
  const safeCss = site.css.split("</style").join("<\\/style");
  const safeJs = site.javascript.split("</script").join("<\\/script");
  const title = site.title.replace(/[<>&"]/g, "");
  return '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; img-src data: https:; media-src data: https:; style-src \'unsafe-inline\'; font-src data: https:; script-src \'unsafe-inline\'; connect-src \'none\'; form-action \'none\'; frame-src \'none\'; object-src \'none\'; base-uri \'none\'"><title>' + title + '</title><style>' + safeCss + '</style></head><body>' + safeMarkup + '<script>' + safeJs + '</script></body></html>';
}

function downloadTextFile(filename: string, content: string) {
  const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}

const examples = [
  { title: "A studio for the next generation", type: "Creative portfolio", prompt: "A bold, editorial portfolio for an independent creative studio. Dark background, oversized typography, considered motion and a striking project gallery." },
  { title: "Make room for good things", type: "Lifestyle commerce", prompt: "A premium lifestyle store for thoughtful everyday objects. Warm minimalism, tactile product photography, a clear shopping journey and editorial storytelling." },
  { title: "Clarity for complex work", type: "SaaS landing page", prompt: "A polished website for a modern software company. Strong positioning, clear product explanation, customer use cases, pricing and a confident conversion path." }
];

function App() {
  const [activeView, setActiveView] = useState<"home" | "projects" | "settings">("home");
  const [prompt, setPrompt] = useState("");
  const [projectName, setProjectName] = useState("");
  const [activeProjectId, setActiveProjectId] = useState("");
  const [projects, setProjects] = useState<Project[]>(() => {
    try { return JSON.parse(localStorage.getItem("nyx-projects") || "[]") as Project[]; }
    catch { return starterProjects; }
  });
  const [showWorkspace, setShowWorkspace] = useState(false);
  const [mobileNav, setMobileNav] = useState(false);
  const [notice, setNotice] = useState("");
  const [selectedExample, setSelectedExample] = useState<number | null>(null);
  const [plan, setPlan] = useState<WebsitePlan | null>(null);
  const [isPlanning, setIsPlanning] = useState(false);
  const [planError, setPlanError] = useState("");
  const [planModel, setPlanModel] = useState("");
  const [code, setCode] = useState<WebsiteCode | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [generationError, setGenerationError] = useState("");
  const [generationModel, setGenerationModel] = useState("");
  const [changeRequest, setChangeRequest] = useState("");
  const [isIterating, setIsIterating] = useState(false);
  const [iterationError, setIterationError] = useState("");
  const [codeView, setCodeView] = useState<"preview" | "html" | "css" | "javascript">("preview");
  const [aiStatus, setAiStatus] = useState<"checking" | "connected" | "not-configured" | "unavailable">("checking");
  const [aiModel, setAiModel] = useState("");

  useEffect(() => {
    if (activeView !== "settings") return;
    let cancelled = false;
    fetch("/api/status")
      .then(response => {
        if (!response.ok) throw new Error("Status unavailable");
        return response.json();
      })
      .then(data => {
        if (cancelled) return;
        setAiStatus(data.aiConfigured ? "connected" : "not-configured");
        setAiModel(typeof data.model === "string" ? data.model : "");
      })
      .catch(() => {
        if (!cancelled) setAiStatus("unavailable");
      });
    return () => { cancelled = true; };
  }, [activeView]);

  const greeting = useMemo(() => {
    const hour = new Date().getHours();
    return hour < 12 ? "Good morning." : hour < 18 ? "Good afternoon." : "Good evening.";
  }, []);

  function saveProjects(next: Project[]) {
    setProjects(next);
    localStorage.setItem("nyx-projects", JSON.stringify(next));
  }

  function startProject(value = prompt) {
    const clean = value.trim();
    if (!clean) {
      setNotice("Tell NYX what you want to make first.");
      return;
    }
    const name = projectName.trim() || clean.split(/[.!?]/)[0].slice(0, 42) || "Untitled project";
    const project: Project = {
      id: crypto.randomUUID(),
      name,
      brief: clean,
      updated: new Date().toISOString(),
      status: "Planning"
    };
    setActiveProjectId(project.id);
    setProjectName(name);
    setPlan(null);
    setPlanError("");
    setCode(null);
    setGenerationError("");
    saveProjects([project, ...projects]);
    setPrompt(clean);
    setShowWorkspace(true);
    setNotice("");
  }

  async function planWithNyx() {
    if (prompt.trim().length < 12) {
      setPlanError("Add a little more detail to your brief first.");
      return;
    }
    setIsPlanning(true);
    setPlanError("");
    setPlan(null);
    try {
      const response = await fetch("/api/plan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ brief: prompt.trim() })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "NYX could not plan this project.");
      const nextPlan = data.plan as WebsitePlan;
      setPlan(nextPlan);
      setCode(null);
      setGenerationError("");
      setPlanModel(typeof data.model === "string" ? data.model : "");
      if (activeProjectId) {
        saveProjects(projects.map(project => project.id === activeProjectId
          ? { ...project, name: projectName.trim() || nextPlan.projectTitle, plan: nextPlan, code: undefined, status: "Planned", updated: new Date().toISOString() }
          : project
        ));
      }
    } catch (error) {
      setPlanError(error instanceof Error ? error.message : "NYX is temporarily unavailable.");
    } finally {
      setIsPlanning(false);
    }
  }

  async function generateWebsite() {
    if (prompt.trim().length < 12) {
      setGenerationError("Add more detail to the project brief first.");
      return;
    }
    setIsGenerating(true);
    setGenerationError("");
    try {
      const response = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ brief: prompt.trim(), plan })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "NYX could not generate this website.");
      const nextCode = data.site as WebsiteCode;
      setCode(nextCode);
      setGenerationModel(typeof data.model === "string" ? data.model : "");
      setCodeView("preview");
      if (activeProjectId) {
        saveProjects(projects.map(project => project.id === activeProjectId
          ? { ...project, name: projectName.trim() || nextCode.title, code: nextCode, status: "Built", updated: new Date().toISOString() }
          : project
        ));
      }
    } catch (error) {
      setGenerationError(error instanceof Error ? error.message : "NYX Build is temporarily unavailable.");
    } finally {
      setIsGenerating(false);
    }
  }

  async function iterateWebsite() {
    if (!code || changeRequest.trim().length < 4) {
      setIterationError("Describe the change you want NYX to make.");
      return;
    }
    setIsIterating(true);
    setIterationError("");
    try {
      const response = await fetch("/api/iterate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ brief: prompt.trim(), changeRequest: changeRequest.trim(), site: code })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "NYX could not apply that change.");
      const nextCode = data.site as WebsiteCode;
      setCode(nextCode);
      setGenerationModel(typeof data.model === "string" ? data.model : generationModel);
      setCodeView("preview");
      setChangeRequest("");
      if (activeProjectId) {
        saveProjects(projects.map(project => project.id === activeProjectId
          ? { ...project, code: nextCode, updated: new Date().toISOString() }
          : project
        ));
      }
    } catch (error) {
      setIterationError(error instanceof Error ? error.message : "NYX Build is temporarily unavailable.");
    } finally {
      setIsIterating(false);
    }
  }

  function updateGeneratedFile(field: "html" | "css" | "javascript", value: string) {
    if (!code) return;
    const nextCode = { ...code, [field]: value };
    setCode(nextCode);
    if (activeProjectId) {
      saveProjects(projects.map(project => project.id === activeProjectId
        ? { ...project, code: nextCode, updated: new Date().toISOString() }
        : project
      ));
    }
  }

  function exportWebsite() {
    if (!code) return;
    const title = code.title.replace(/[<>&"]/g, "");
    const index = '<!doctype html>\\n<html lang="en">\\n<head>\\n<meta charset="utf-8">\\n<meta name="viewport" content="width=device-width, initial-scale=1">\\n<title>' + title + '</title>\\n<link rel="stylesheet" href="styles.css">\\n</head>\\n<body>\\n' + code.html + '\\n<script src="script.js"></script>\\n</body>\\n</html>';
    downloadTextFile("index.html", index);
    downloadTextFile("styles.css", code.css);
    downloadTextFile("script.js", code.javascript);
  }

  function openProject(project: Project) {
    setActiveProjectId(project.id);
    setProjectName(project.name);
    setPrompt(project.brief);
    setPlan(project.plan || null);
    setCode(project.code || null);
    setGenerationError("");
    setPlanError("");
    setShowWorkspace(true);
    setActiveView("home");
  }

  function go(view: "home" | "projects" | "settings") {
    setActiveView(view);
    setShowWorkspace(false);
    setMobileNav(false);
  }

  return (
    <div className="app-shell">
      <aside className={`sidebar ${mobileNav ? "sidebar-open" : ""}`}>
        <div className="brand-lockup" onClick={() => go("home")} role="button" tabIndex={0}>
          <div className="brand-mark"><span>n</span><i /></div>
          <span className="brand-name">nyx<span>studio</span></span>
          <button className="mobile-close icon-button" onClick={() => setMobileNav(false)} aria-label="Close menu"><X size={18} /></button>
        </div>

        <button className="workspace-switcher">
          <div className="workspace-avatar">P</div>
          <span><strong>Personal workspace</strong><small>Free workspace</small></span>
          <ChevronDown size={15} className="muted-icon" />
        </button>

        <div className="nav-label">WORKSPACE</div>
        <nav className="main-nav">
          <button className={activeView === "home" && !showWorkspace ? "active" : ""} onClick={() => go("home")}><Sparkles size={17} /> <span>New creation</span><span className="nav-shortcut">⌘ K</span></button>
          <button className={activeView === "projects" ? "active" : ""} onClick={() => go("projects")}><FolderKanban size={17} /> <span>Projects</span><span className="nav-count">{projects.length || ""}</span></button>
          <button onClick={() => { setNotice("The inspiration library is coming soon."); }}><Compass size={17} /> <span>Explore</span></button>
        </nav>

        <div className="nav-label recent-label">RECENT PROJECTS</div>
        <div className="recent-list">
          {projects.slice(0, 5).map(project => (
            <button key={project.id} className="recent-project" onClick={() => openProject(project)}>
              <span className="project-dot" /> <span>{project.name}</span>
            </button>
          ))}
          {projects.length === 0 && <p className="empty-recent">Your next big thing goes here.</p>}
        </div>

        <div className="sidebar-bottom">
          <div className="agent-status"><span className="status-pulse" /><span>NYX systems</span><span className="status-live">READY</span></div>
          <button className={activeView === "settings" ? "active" : ""} onClick={() => go("settings")}><Settings2 size={17} /><span>Settings</span></button>
          <button onClick={() => setNotice("Help and documentation are being prepared.")}><CircleHelp size={17} /><span>Help & feedback</span><ArrowUpRight size={13} className="help-arrow" /></button>
          <div className="profile-row"><div className="profile-avatar">P</div><div><strong>Personal account</strong><small>Workspace owner</small></div><MoreHorizontal size={17} className="muted-icon" /></div>
        </div>
      </aside>

      {mobileNav && <div className="mobile-scrim" onClick={() => setMobileNav(false)} />}

      <main className="main-area">
        <header className="topbar">
          <button className="mobile-menu icon-button" onClick={() => setMobileNav(true)} aria-label="Open menu"><Menu size={19} /></button>
          <div className="breadcrumbs"><span>NYX Studio</span><ChevronRight size={14} /><strong>{showWorkspace ? "New project" : activeView === "home" ? "Create" : activeView === "projects" ? "Projects" : "Settings"}</strong></div>
          <div className="topbar-right"><span className="plan-pill"><span /> Early access</span><button className="top-help" onClick={() => setNotice("NYX is your creative and technical partner for the web.")}><CircleHelp size={17} /></button><div className="top-avatar">P</div></div>
        </header>

        {notice && <div className="notice"><span>{notice}</span><button onClick={() => setNotice("")}><X size={14} /></button></div>}

        {activeView === "home" && !showWorkspace && (
          <section className="home-content">
            <div className="hero-kicker"><span className="kicker-line" /> YOUR IDEAS, IN THEIR ELEMENT <span className="kicker-line" /></div>
            <div className="hero-heading">
              <h1>{greeting}<br /><span>What are we</span> <em>making?</em></h1>
              <p>From a first thought to a fully realised website.<br className="desktop-break" /> Bring the idea. NYX will help shape what comes next.</p>
            </div>

            <div className="composer-wrap">
              <div className="composer">
                <div className="composer-top"><span className="composer-label"><WandSparkles size={15} /> START WITH AN IDEA</span><span className="composer-hint">Be as specific or as rough as you like.</span></div>
                <textarea value={prompt} onChange={e => setPrompt(e.target.value)} placeholder="I want to build a website for..." rows={3} onKeyDown={e => { if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) startProject(); }} />
                <div className="composer-bottom">
                  <div className="composer-tools"><button onClick={() => setNotice("Reference uploads will be available when project assets are connected.")}><Plus size={16} /> <span>Add reference</span></button><button onClick={() => setNotice("Voice input is not connected yet.")}><AudioLines size={16} /> <span>Voice</span></button></div>
                  <button className="create-button" onClick={() => startProject()} disabled={!prompt.trim()}>Start creating <ArrowRight size={16} /></button>
                </div>
              </div>
              <div className="composer-foot"><span><Command size={12} /> + Enter to start</span><span>Every great website starts somewhere.</span></div>
            </div>

            <div className="inspiration-section">
              <div className="section-heading"><div><span className="eyebrow">A LITTLE INSPIRATION</span><h2>Start somewhere.</h2></div><button className="text-link" onClick={() => setNotice("More starting points are on the way.")}>Explore ideas <ArrowUpRight size={14} /></button></div>
              <div className="example-grid">
                {examples.map((example, index) => (
                  <button className={`example-card example-${index + 1} ${selectedExample === index ? "example-selected" : ""}`} key={example.title} onClick={() => { setSelectedExample(index); setPrompt(example.prompt); setNotice("Starting point added to your prompt. Make it yours, then start creating."); }}>
                    <div className="example-art">
                      {index === 0 && <div className="art-portfolio"><span>INDEPENDENT<br />BY DESIGN.</span><i>SELECTED WORK — 2026</i><div className="art-orbit" /></div>}
                      {index === 1 && <div className="art-store"><span>objects<br /><i>with</i> intention.</span><div className="art-object" /><small>THE EVERYDAY EDIT</small></div>}
                      {index === 2 && <div className="art-saas"><div className="saas-window"><span /><span /><span /><div className="saas-chart"><i /><i /><i /><i /><i /></div></div><b>Make work<br />flow better.</b></div>}
                      <span className="example-arrow"><ArrowUpRight size={16} /></span>
                    </div>
                    <div className="example-meta"><div><strong>{example.title}</strong><small>{example.type}</small></div><ArrowRight size={15} /></div>
                  </button>
                ))}
              </div>
            </div>

            <div className="bottom-note"><div className="note-icon"><Zap size={16} /></div><p><strong>More than a prompt box.</strong> NYX is being built to plan, create, test and evolve real websites—with you in control.</p><span>01 / 04</span></div>
          </section>
        )}

        {activeView === "home" && showWorkspace && (
          <section className="workspace-content">
            <div className="workspace-heading"><button className="back-link" onClick={() => setShowWorkspace(false)}>← Back to create</button><span className="draft-tag">PROJECT DRAFT</span></div>
            <div className="workspace-title"><div><span className="eyebrow">YOUR NEXT BUILD</span><h1>{projectName || prompt.split(/[.!?]/)[0] || "Untitled project"}</h1><p>Your brief is saved in this browser. This is the starting point for your build.</p></div><button className="secondary-button" onClick={() => { setShowWorkspace(false); setActiveView("home"); }}>Edit brief</button></div>
            <div className="workspace-grid">
              <div className="brief-panel"><div className="panel-heading"><span><Sparkles size={16} /> PROJECT BRIEF</span><span className="draft-tag">SAVED LOCALLY</span></div><div className="brief-body"><label>WHAT YOU WANT TO BUILD</label><p>{prompt}</p><label>PROJECT NAME</label><input value={projectName} onChange={e => setProjectName(e.target.value)} placeholder="Give your project a name" /><button className="save-button" onClick={() => { const updated = projects.map(p => p.id === activeProjectId ? {...p, name: projectName || p.name, updated: new Date().toISOString()} : p); saveProjects(updated); setNotice("Project details saved."); }}>Save changes</button></div></div>
              <div className="next-panel"><div className="panel-heading"><span><WandSparkles size={16} /> BUILD PIPELINE</span><span className="pipeline-state">FOUNDATION</span></div><div className="pipeline-list"><div className="pipeline-step current"><span className="step-number">01</span><div><strong>Understand the brief</strong><small>Project idea captured</small></div><span className="step-state">READY</span></div><div className={`pipeline-step ${plan ? "current" : ""}`}><span className="step-number">02</span><div><strong>Plan the experience</strong><small>{plan ? "NYX plan generated" : "Site map, content and direction"}</small></div><span className={`step-state ${plan ? "" : "pending"}`}>{plan ? "READY" : "NEXT"}</span></div><div className="pipeline-step"><span className="step-number">03</span><div><strong>Generate the website</strong><small>Design and production code</small></div><span className="step-state pending">PENDING</span></div><div className="pipeline-step"><span className="step-number">04</span><div><strong>Preview and refine</strong><small>Responsive testing and iteration</small></div><span className="step-state pending">PENDING</span></div></div><div className="pipeline-action"><button className="create-button" onClick={planWithNyx} disabled={isPlanning || prompt.trim().length < 12}>{isPlanning ? <><span className="button-spinner" /> NYX is thinking</> : <><Sparkles size={15} /> {plan ? "Regenerate plan" : "Plan with NYX"} <ArrowRight size={15} /></>}</button><span>Uses your connected server-side model.</span></div>{planError && <p className="plan-error" role="alert">{planError}</p>}<div className="pipeline-foot"><div className="lock-icon"> <Globe2 size={15} /> </div><p>Website code generation, live preview and publishing are still under development. Your project brief is stored in this browser.</p></div></div>
            </div>
            {plan && <section className="generated-plan"><div className="plan-header"><div><span className="eyebrow">NYX PROJECT INTELLIGENCE</span><h2>{plan.projectTitle}</h2><p>{plan.oneLineSummary}</p></div><span className="plan-ready">PLAN READY</span></div><div className="plan-overview"><div><label>POSITIONING</label><p>{plan.positioning}</p></div><div><label>VISUAL DIRECTION</label><p>{plan.visualDirection}</p></div></div><div className="plan-columns"><div className="plan-block"><h3>Who it's for</h3><ul>{plan.targetAudience.map((item, i) => <li key={i}>{item}</li>)}</ul><h3>What it needs to achieve</h3><ul>{plan.primaryGoals.map((item, i) => <li key={i}>{item}</li>)}</ul></div><div className="plan-block"><h3>Core features</h3><ul>{plan.keyFeatures.map((item, i) => <li key={i}>{item}</li>)}</ul><h3>Content direction</h3><ul>{plan.contentGuidance.map((item, i) => <li key={i}>{item}</li>)}</ul></div></div><div className="plan-pages"><div className="plan-section-title"><h3>Site architecture</h3><span>{plan.pages.length} PAGES</span></div>{plan.pages.map((page, i) => <article className="plan-page" key={page.name}><span className="plan-page-number">{String(i + 1).padStart(2, "0")}</span><div><strong>{page.name}</strong><p>{page.purpose}</p><div className="page-tags">{page.keySections.map((section, j) => <span key={j}>{section}</span>)}</div></div></article>)}</div><div className="plan-visual-system"><h3>Visual system</h3><div><section><label>PALETTE</label><p>{plan.visualSystem.palette}</p></section><section><label>TYPOGRAPHY</label><p>{plan.visualSystem.typography}</p></section><section><label>IMAGERY</label><p>{plan.visualSystem.imagery}</p></section><section><label>INTERACTION</label><p>{plan.visualSystem.interaction}</p></section></div></div>{(plan.assumptions.length > 0 || plan.openQuestions.length > 0) && <div className="plan-columns plan-notes"><div className="plan-block"><h3>Assumptions</h3><ul>{plan.assumptions.map((item, i) => <li key={i}>{item}</li>)}</ul></div><div className="plan-block"><h3>Questions to resolve</h3><ul>{plan.openQuestions.map((item, i) => <li key={i}>{item}</li>)}</ul></div></div>}<div className="plan-footnote">Generated by NYX{planModel ? ` · ${planModel}` : ""}. Review the assumptions before moving into production.</div></section>}
            {plan && <div className="pipeline-action generation-action"><button className="create-button" onClick={generateWebsite} disabled={isGenerating}>{isGenerating ? "NYX is building..." : code ? "Regenerate website" : "Generate website"} <ArrowRight size={15} /></button><span>Creates editable HTML, CSS and JavaScript files.</span></div>}
            {generationError && <p className="plan-error" role="alert">{generationError}</p>}
            {code && <section className="generated-site-panel"><div className="generated-site-heading"><div><span className="eyebrow">NYX BUILD OUTPUT</span><h2>{code.title}</h2><p>{code.summary}</p></div><button className="export-button" onClick={exportWebsite}><Download size={14} /> Export source</button></div><div className="code-toolbar"><div className="code-tabs"><button className={codeView === "preview" ? "selected" : ""} onClick={() => setCodeView("preview")}>Preview</button><button className={codeView === "html" ? "selected" : ""} onClick={() => setCodeView("html")}>HTML</button><button className={codeView === "css" ? "selected" : ""} onClick={() => setCodeView("css")}>CSS</button><button className={codeView === "javascript" ? "selected" : ""} onClick={() => setCodeView("javascript")}>JS</button></div><span className="preview-isolated">ISOLATED PREVIEW</span></div>{codeView === "preview" ? <iframe className="website-preview" title="Generated website preview" sandbox="allow-scripts" referrerPolicy="no-referrer" srcDoc={buildPreviewDocument(code)} /> : <textarea className="generated-code-editor" spellCheck={false} value={code[codeView]} onChange={event => updateGeneratedFile(codeView, event.target.value)} />}{code.designNotes.length > 0 && <div className="design-notes"><strong>NYX build notes</strong>{code.designNotes.map((note, i) => <span key={i}>{note}</span>)}</div>}<div className="iteration-panel"><div><strong>Keep shaping it with NYX.</strong><p>Describe a change. NYX will update the existing website, not start over.</p></div><textarea value={changeRequest} onChange={event => setChangeRequest(event.target.value)} placeholder="Make the hero more editorial, add a pricing section, simplify the navigation..." rows={2} /><div className="iteration-actions"><span>{iterationError && <span className="plan-error">{iterationError}</span>}</span><button className="create-button" onClick={iterateWebsite} disabled={isIterating || changeRequest.trim().length < 4}>{isIterating ? "Applying changes..." : "Apply change"} <ArrowRight size={15} /></button></div></div><div className="generated-site-footer">Generated by NYX{generationModel ? " · " + generationModel : ""} · Edit the source or export the three files to continue.</div></section>}
            <div className="workspace-callout"><Sparkles size={18} /><div><strong>{code ? "Your first website has been generated." : plan ? "Your first NYX plan is ready." : "The foundation is in place."}</strong><p>{code ? "Inspect the isolated preview, edit the source files and export your website." : plan ? "Review the site map and creative direction, then generate your first website." : "NYX can plan this project when a model connection is configured. Website generation and visual editing are the next milestones."}</p></div></div>
          </section>
        )}

        {activeView === "projects" && (
          <section className="simple-page"><div className="page-intro"><span className="eyebrow">YOUR WORK, IN ONE PLACE</span><h1>Projects</h1><p>Every idea deserves room to become something.</p></div>{projects.length ? <div className="project-list">{projects.map(project => <button key={project.id} className="project-row" onClick={() => openProject(project)}><div className="project-file"><LayoutTemplate size={19} /></div><div className="project-row-info"><strong>{project.name}</strong><small>Updated {new Date(project.updated).toLocaleDateString()}</small></div><span className="draft-tag">{project.status}</span><ArrowUpRight size={17} /></button>)}</div> : <div className="empty-projects"><div className="empty-icon"><FolderKanban size={24} /></div><h3>A clean slate.</h3><p>Your projects will live here. Start with an idea and let’s give it shape.</p><button className="create-button" onClick={() => go("home")}>Create a project <ArrowRight size={16} /></button></div>}</section>
        )}

        {activeView === "settings" && (
          <section className="simple-page"><div className="page-intro"><span className="eyebrow">YOUR SPACE</span><h1>Settings</h1><p>Workspace preferences and account controls.</p></div><div className="settings-card"><div><strong>Personal workspace</strong><p>Your independent NYX Studio workspace.</p></div><span className="draft-tag">PERSONAL</span></div><div className="settings-card"><div><strong>Project storage</strong><p>Drafts are currently stored in this browser only.</p></div><span className="setting-value">Local storage</span></div><div className="settings-card"><div><strong>NYX model connection</strong><p>{aiStatus === "connected" ? "Server-side model connection is configured." : aiStatus === "not-configured" ? "Add OPENAI_API_KEY to your hosting environment to enable planning and generation." : aiStatus === "checking" ? "Checking server configuration." : "Could not check the server configuration. Deploy the API routes to enable this check."}</p>{aiModel && <small className="model-name">{aiModel}</small>}</div><span className={aiStatus === "connected" ? "setting-value connected-setting" : "setting-value pending-setting"}>{aiStatus === "connected" ? "Connected" : aiStatus === "checking" ? "Checking" : aiStatus === "unavailable" ? "Unavailable" : "Not configured"}</span></div><div className="settings-card"><div><strong>Publishing</strong><p>Hosting and custom domain connections will be configured here.</p></div><span className="setting-value pending-setting">Coming later</span></div></section>
        )}

        <footer className="app-footer"><span>NYX STUDIO <i>·</i> BUILD BEYOND THE PROMPT</span><span>Independent by design.</span></footer>
      </main>
    </div>
  );
}

export default App;