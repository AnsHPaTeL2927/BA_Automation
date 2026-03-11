import { useState } from "react";

// ─── CONFIG ───────────────────────────────────────────────────────────────────
const MODEL      = "claude-sonnet-4-20250514";
const MAX_TOKENS = 8000; // ✅ FIXED: was 1000, caused JSON cutoff error

const NOTION_HUB_ID  = "320287ee-7eca-8132-b32e-eda0522c4a78";
const NOTION_HUB_URL = "https://www.notion.so/320287ee7eca8132b32eeda0522c4a78";

// ─── NOTION PAGES ─────────────────────────────────────────────────────────────
const NOTION_PAGES = [
  { id: "320287ee-7eca-81ab-be73-c3b1788d95c4", title: "Mobile App Login Flow",          tag: "Mobile",     date: "2026-03-10" },
  { id: "320287ee-7eca-8188-a366-ef5483fdf27f", title: "E-Commerce Checkout Redesign",   tag: "E-Commerce", date: "2026-03-09" },
  { id: "320287ee-7eca-81aa-902f-ffc58cc3806d", title: "HR Leave Management System",     tag: "HR",         date: "2026-03-08" },
  { id: "320287ee-7eca-814f-ba6b-ec1c87087d9d", title: "Customer Support Ticket System", tag: "Support",    date: "2026-03-07" },
  { id: "320287ee-7eca-8102-b44b-e97ac344a4b8", title: "Inventory Management Dashboard", tag: "Operations", date: "2026-03-06" },
  { id: "320287ee-7eca-8017-9b9e-f849135fcc5f", title: "Customer Portal Redesign",       tag: "Portal",     date: "2026-03-11" },
];

const PAGE_CONTENT = {
  "320287ee-7eca-81ab-be73-c3b1788d95c4": `Meeting: Mobile App Login Flow — March 10, 2026
Attendees: PM Riya, BA Arjun, Dev Lead Karan

- Users drop off at login — only email/password supported
- Add Google and Apple social login
- Smoother forgot password experience needed
- OTP via SMS as alternative to password
- Sessions active 30 days unless manually logged out
- Remember Me checkbox on login screen
- Biometric login (fingerprint/face ID) for returning mobile users
- Lock account after 5 failed attempts, send unlock email

Priority: High — blocking Q2 launch`,

  "320287ee-7eca-8188-a366-ef5483fdf27f": `Meeting: Checkout Flow Redesign — March 9, 2026
Attendees: Product Owner Sneha, BA Team, UX Designer Priya

- 68% cart abandonment at payment step
- Too many steps confuse users
- No guest checkout — forced account creation is frustrating
- Coupon code field hard to find
- No order summary visible during payment
- Delivery date estimate missing
- Users want to save multiple delivery addresses
- PayPal and UPI payment options needed
- Mobile checkout broken on Android

Goal: Reduce cart abandonment by 30% in Q2`,

  "320287ee-7eca-81aa-902f-ffc58cc3806d": `Meeting: HR Leave Management Portal — March 8, 2026
Attendees: HR Head Meena, IT Manager Suresh, BA Komal

- Employees apply for leave from web and mobile
- Manager notified instantly when team member applies
- Leave balance visible on dashboard (earned, sick, casual)
- Multi-level approval: manager first, then HR
- HR configures leave types and entitlements per role
- Auto-reject if employee applies during blackout period
- Calendar view showing all team leaves for managers
- Payroll integration to auto-deduct LOP
- Cancel approved leave up to 24 hours before
- Monthly leave reports exportable to Excel`,

  "320287ee-7eca-814f-ba6b-ec1c87087d9d": `Meeting: Support Ticket System Revamp — March 7, 2026
Attendees: Support Head Vikram, BA Team, CTO Rahul

Problems:
- Tickets getting lost, no assignment workflow
- Customers have no ticket status visibility
- Agents cannot see customer purchase history
- No SLA tracking — deadlines breached unnoticed
- No escalation rules for critical issues

Features wanted:
- Customer portal to raise and track tickets
- Auto-assign tickets by category and agent workload
- SLA timer with color-coded urgency on every ticket
- Email/SMS updates on status change
- Agent view: full customer history — orders, past tickets
- Auto-escalate if unresolved after 24hrs
- CSAT survey after ticket closure
- Manager dashboard: open/closed/SLA breach metrics`,

  "320287ee-7eca-8102-b44b-e97ac344a4b8": `Meeting: Warehouse Inventory Dashboard — March 6, 2026
Attendees: Operations Manager Deepak, BA Priyanka, Dev Team

Problems:
- Stock tracked in Excel — error prone
- No real-time visibility on low stock
- Purchase orders raised manually via email
- No barcode scanning
- Paper-based picking lists

Requirements:
- Real-time stock dashboard per warehouse
- Auto-alert when stock falls below reorder threshold
- Raise and approve purchase orders in system
- Barcode/QR scan for stock-in and stock-out
- Batch and expiry tracking for perishables
- Stock transfer between warehouses with approval
- Reports: stock aging, turnover rate, shrinkage
- Role-based access: staff vs managers vs finance`,

  "320287ee-7eca-8017-9b9e-f849135fcc5f": `Meeting: Customer Portal Redesign — March 11, 2026
Attendees: PM Sarah, Dev Lead Mike, BA Team

- Login with email and social accounts (Google, Microsoft)
- Dashboard showing recent orders, invoices, support tickets
- Filter and search order history
- Reorder button on past orders — high priority
- Mobile experience broken, needs responsive design
- Finance team: export invoice data to CSV/Excel
- Support: customers can attach files when raising tickets`,
};

// ─── PROMPT ───────────────────────────────────────────────────────────────────
const SYSTEM_PROMPT = `You are a senior Business Analyst. Convert raw meeting notes into production-quality user stories.

STRICT RULES:
1. Create one user story per distinct feature/requirement
2. Keep each story focused and atomic
3. Acceptance criteria must be specific and testable (3-4 per story)
4. Story points scale: 1=trivial, 2=small, 3=medium, 5=large, 8=complex, 13=epic
5. Output ONLY valid JSON — no markdown, no backticks, no commentary

JSON FORMAT (respond with this exact structure):
{
  "projectTitle": "short project name",
  "summary": "2 sentence overview",
  "riskLevel": "Low|Medium|High",
  "stories": [
    {
      "id": "US-001",
      "title": "short action title",
      "role": "user type",
      "goal": "what they want to do",
      "benefit": "why they want it",
      "acceptanceCriteria": ["criterion 1", "criterion 2", "criterion 3"],
      "priority": "High|Medium|Low",
      "storyPoints": 3,
      "tags": ["tag1", "tag2"],
      "techNotes": "optional dependency or tech note"
    }
  ],
  "flowDiagram": "flowchart TD\n  A[Start] --> B[Step 1]\n  B --> C[Step 2]\n  C --> D[End]"
}`;

// ─── COLOURS ──────────────────────────────────────────────────────────────────
const PRI_STYLE = {
  High:   { bg:"#fff0f0", border:"#fca5a5", text:"#b91c1c", dot:"#ef4444" },
  Medium: { bg:"#fffbeb", border:"#fcd34d", text:"#92400e", dot:"#f59e0b" },
  Low:    { bg:"#f0fdf4", border:"#86efac", text:"#166534", dot:"#22c55e" },
};
const TAG_PALETTE = [
  ["#ede9fe","#5b21b6"], ["#dbeafe","#1e40af"], ["#fce7f3","#9d174d"],
  ["#d1fae5","#065f46"], ["#ffedd5","#9a3412"], ["#e0f2fe","#075985"],
];

// ─── SMALL COMPONENTS ─────────────────────────────────────────────────────────
function Tag({ label, index }) {
  const [bg, color] = TAG_PALETTE[index % TAG_PALETTE.length];
  return (
    <span style={{ background:bg, color, borderRadius:5, padding:"1px 8px",
      fontSize:10.5, fontFamily:"monospace", fontWeight:600 }}>#{label}</span>
  );
}

function PtBar({ pts }) {
  const color = pts >= 8 ? "#ef4444" : pts >= 5 ? "#f59e0b" : "#22c55e";
  return (
    <div>
      <div style={{ display:"flex", justifyContent:"space-between", marginBottom:3 }}>
        <span style={{ fontSize:9, color:"#9ca3af", fontFamily:"monospace", letterSpacing:"0.08em" }}>EFFORT</span>
        <span style={{ fontSize:9, color, fontFamily:"monospace", fontWeight:700 }}>{pts}/13 pts</span>
      </div>
      <div style={{ background:"#e5e7eb", borderRadius:99, height:5 }}>
        <div style={{ width:`${Math.min(100,(pts/13)*100)}%`, height:"100%",
          background:color, borderRadius:99, transition:"width 0.5s ease" }} />
      </div>
    </div>
  );
}

// ─── STORY CARD ───────────────────────────────────────────────────────────────
function StoryCard({ story, idx, onSave, saving }) {
  const [acOpen, setAcOpen]   = useState(false);
  const [tnOpen, setTnOpen]   = useState(false);
  const p = PRI_STYLE[story.priority] || PRI_STYLE.Medium;

  return (
    <div style={{ background:"#fff", borderRadius:14, border:`1px solid ${p.border}`,
      boxShadow:"0 2px 10px rgba(0,0,0,0.05)", overflow:"hidden",
      animation:`cardIn 0.3s ease ${idx*0.05}s both`,
      transition:"transform 0.15s,box-shadow 0.15s" }}
      onMouseEnter={e=>{ e.currentTarget.style.transform="translateY(-3px)"; e.currentTarget.style.boxShadow="0 10px 28px rgba(0,0,0,0.11)"; }}
      onMouseLeave={e=>{ e.currentTarget.style.transform="translateY(0)";    e.currentTarget.style.boxShadow="0 2px 10px rgba(0,0,0,0.05)"; }}>

      {/* Card header */}
      <div style={{ background:"linear-gradient(135deg,#1e1b4b,#312e81)",
        padding:"10px 14px", display:"flex", justifyContent:"space-between", alignItems:"center" }}>
        <span style={{ color:"#a5b4fc", fontFamily:"monospace", fontSize:11, fontWeight:700 }}>{story.id}</span>
        <div style={{ display:"flex", gap:5, alignItems:"center" }}>
          <span style={{ background:p.bg, color:p.text, borderRadius:99,
            padding:"2px 9px", fontSize:10.5, fontWeight:700, display:"flex", alignItems:"center", gap:4 }}>
            <span style={{ width:5, height:5, borderRadius:"50%", background:p.dot, display:"inline-block" }}></span>
            {story.priority}
          </span>
          <span style={{ background:"rgba(255,255,255,0.12)", color:"#e0e7ff",
            borderRadius:99, padding:"2px 9px", fontSize:10.5, fontWeight:700, fontFamily:"monospace" }}>
            {story.storyPoints}pt
          </span>
        </div>
      </div>

      <div style={{ padding:"14px 15px" }}>
        {/* Title */}
        <p style={{ fontSize:13.5, fontWeight:700, color:"#111827", marginBottom:9, lineHeight:1.4 }}>
          {story.title}
        </p>

        {/* Story statement */}
        <div style={{ background:"#f8f7ff", borderLeft:"3px solid #6366f1",
          borderRadius:"0 7px 7px 0", padding:"8px 11px", marginBottom:10,
          fontSize:12, color:"#374151", lineHeight:1.65, fontStyle:"italic" }}>
          As a <b style={{color:"#6366f1"}}>{story.role}</b>, I want{" "}
          <b style={{color:"#111827"}}>{story.goal}</b> so that{" "}
          <span style={{color:"#4b5563"}}>{story.benefit}</span>
        </div>

        {/* Tags */}
        {story.tags?.length > 0 && (
          <div style={{ display:"flex", flexWrap:"wrap", gap:4, marginBottom:9 }}>
            {story.tags.map((t,i) => <Tag key={t} label={t} index={i} />)}
          </div>
        )}

        {/* Effort bar */}
        <div style={{ marginBottom:10 }}>
          <PtBar pts={story.storyPoints} />
        </div>

        {/* AC toggle */}
        <button onClick={()=>setAcOpen(!acOpen)} style={{
          width:"100%", background:"none", border:"1px solid #e5e7eb", borderRadius:7,
          padding:"6px 11px", fontSize:11.5, color:"#6366f1", cursor:"pointer",
          fontWeight:600, display:"flex", justifyContent:"space-between", alignItems:"center",
          marginBottom: acOpen ? 0 : 4 }}>
          <span>✓ Acceptance Criteria ({story.acceptanceCriteria?.length || 0})</span>
          <span style={{ transform: acOpen?"rotate(180deg)":"rotate(0)", transition:"0.2s" }}>▼</span>
        </button>
        {acOpen && (
          <ul style={{ margin:"6px 0 0", padding:0, listStyle:"none",
            background:"#f9fafb", borderRadius:7, overflow:"hidden" }}>
            {(story.acceptanceCriteria || []).map((c,i) => (
              <li key={i} style={{ display:"flex", gap:8, padding:"7px 11px",
                borderBottom: i < story.acceptanceCriteria.length-1 ? "1px solid #f3f4f6":"none",
                fontSize:11.5, color:"#374151", lineHeight:1.5 }}>
                <span style={{ color:"#22c55e", fontWeight:700, flexShrink:0 }}>✓</span>{c}
              </li>
            ))}
          </ul>
        )}

        {/* Tech notes */}
        {story.techNotes && (
          <div style={{ marginTop:7 }}>
            <button onClick={()=>setTnOpen(!tnOpen)} style={{
              background:"none", border:"none", padding:"3px 0",
              fontSize:10.5, color:"#9ca3af", cursor:"pointer", fontFamily:"monospace" }}>
              {tnOpen?"▲":"▼"} Tech Notes
            </button>
            {tnOpen && (
              <div style={{ background:"#fffbeb", borderRadius:6, padding:"7px 10px",
                fontSize:11.5, color:"#78350f", lineHeight:1.6, marginTop:3,
                border:"1px solid #fde68a" }}>💡 {story.techNotes}</div>
            )}
          </div>
        )}
      </div>

      {/* Footer */}
      <div style={{ padding:"9px 14px", borderTop:"1px solid #f3f4f6",
        display:"flex", gap:6, justifyContent:"flex-end", background:"#fafafa" }}>
        <button onClick={()=>{
          const a = document.createElement("a");
          a.href = URL.createObjectURL(new Blob([JSON.stringify(story,null,2)],{type:"application/json"}));
          a.download = `${story.id}.json`; a.click();
        }} style={{ background:"#fff", border:"1px solid #d1d5db", color:"#374151",
          borderRadius:6, padding:"5px 11px", fontSize:11, cursor:"pointer", fontWeight:600 }}>
          ↓ JSON
        </button>
        <button onClick={()=>onSave(story)} disabled={saving} style={{
          background: saving?"#c7d2fe":"linear-gradient(135deg,#6366f1,#8b5cf6)",
          color:"#fff", border:"none", borderRadius:6, padding:"5px 13px",
          fontSize:11, cursor:saving?"not-allowed":"pointer", fontWeight:700, opacity:saving?0.75:1 }}>
          {saving?"⟳ Saving…":"→ Notion"}
        </button>
      </div>
    </div>
  );
}

// ─── SCENARIO SELECTOR ────────────────────────────────────────────────────────
function ScenarioCard({ icon, title, desc, selected, onClick }) {
  return (
    <div onClick={onClick} style={{
      flex:1, background: selected ? "linear-gradient(135deg,rgba(99,102,241,0.2),rgba(139,92,246,0.15))"
        : "rgba(255,255,255,0.04)",
      border: selected ? "2px solid #6366f1":"2px solid rgba(255,255,255,0.08)",
      borderRadius:14, padding:"18px 20px", cursor:"pointer", transition:"all 0.2s",
      transform: selected ? "scale(1.02)":"scale(1)" }}>
      <div style={{ fontSize:28, marginBottom:10 }}>{icon}</div>
      <h3 style={{ color:"#e0e7ff", fontSize:14, fontWeight:700, marginBottom:6 }}>{title}</h3>
      <p style={{ color:"#6b7280", fontSize:12, lineHeight:1.6 }}>{desc}</p>
      {selected && (
        <div style={{ marginTop:10, color:"#818cf8", fontSize:11,
          fontFamily:"monospace", fontWeight:600 }}>✦ SELECTED</div>
      )}
    </div>
  );
}

// ─── MAIN APP ─────────────────────────────────────────────────────────────────
export default function App() {
  const [scenario, setScenario]   = useState(null);   // "paste" | "notion"
  const [selected, setSelected]   = useState(null);   // selected Notion page
  const [search, setSearch]       = useState("");
  const [notes, setNotes]         = useState("");
  const [generating, setGenerating] = useState(false);
  const [result, setResult]       = useState(null);
  const [error, setError]         = useState("");
  const [tab, setTab]             = useState("stories");
  const [savingId, setSavingId]   = useState(null);
  const [toast, setToast]         = useState(null);

  const showToast = (msg, ok=true) => {
    setToast({msg,ok});
    setTimeout(()=>setToast(null), 3500);
  };

  // When a Notion page is selected, load its content
  const handleSelectPage = (page) => {
    setSelected(page);
    setNotes(PAGE_CONTENT[page.id] || `# ${page.title}\n\n(Content not available)`);
    setResult(null);
    setError("");
    showToast(`Loaded "${page.title}" ✓`);
  };

  const generate = async () => {
    if (!notes.trim()) return;
    setGenerating(true);
    setError("");
    setResult(null);
    try {
      const res = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: MODEL,
          max_tokens: MAX_TOKENS,       // ✅ 8000 — no more JSON cutoff
          system: SYSTEM_PROMPT,
          messages: [{
            role: "user",
            content: `Convert these meeting notes into production-quality user stories:\n\n${notes}`
          }]
        })
      });
      const data = await res.json();
      const raw  = (data.content || []).map(b => b.text || "").join("");
      const clean = raw.replace(/```json|```/g, "").trim();
      const parsed = JSON.parse(clean);
      setResult(parsed);
      setTab("stories");
      showToast(`✦ Generated ${parsed.stories.length} user stories!`);
    } catch(e) {
      setError(`Generation failed — ${e.message}. Please try again.`);
    }
    setGenerating(false);
  };

  const saveStory = async (story) => {
    setSavingId(story.id);
    try {
      const res = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: MODEL,
          max_tokens: 1000,
          system: "You create Notion pages using the MCP tool. After creating, respond with only 'saved'.",
          messages: [{ role:"user", content:
            `Create a Notion page under parent ID ${NOTION_HUB_ID}.\n` +
            `Title: "${story.id}: ${story.title}"\n\n` +
            `Content:\nAs a ${story.role}, I want ${story.goal} so that ${story.benefit}.\n\n` +
            `Priority: ${story.priority} | Story Points: ${story.storyPoints}\n\n` +
            `Acceptance Criteria:\n${(story.acceptanceCriteria||[]).map(c=>"- "+c).join("\n")}\n\n` +
            `Tags: ${(story.tags||[]).join(", ")}`
          }],
          mcp_servers: [{ type:"url", url:"https://mcp.notion.com/mcp", name:"notion" }]
        })
      });
      await res.json();
      showToast(`${story.id} saved to Notion ✓`);
    } catch {
      showToast("Notion save failed", false);
    }
    setSavingId(null);
  };

  const saveAll = async () => {
    if (!result) return;
    setSavingId("all");
    for (const s of result.stories) {
      try { await saveStory(s); } catch {}
    }
    setSavingId(null);
  };

  const exportJSON = () => {
    if (!result) return;
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([JSON.stringify(result,null,2)],{type:"application/json"}));
    a.download = `stories-${Date.now()}.json`;
    a.click();
  };

  const filteredPages = NOTION_PAGES.filter(p =>
    p.title.toLowerCase().includes(search.toLowerCase()) ||
    p.tag.toLowerCase().includes(search.toLowerCase())
  );

  const totalPts = result?.stories?.reduce((s,st)=>s+st.storyPoints,0)||0;
  const highN    = result?.stories?.filter(s=>s.priority==="High").length||0;
  const RISK_C   = { Low:"#22c55e", Medium:"#f59e0b", High:"#ef4444" };

  return (
    <div style={{ minHeight:"100vh", background:"linear-gradient(155deg,#0f0c29,#1a1040,#0c1b2e)",
      fontFamily:"'DM Sans',sans-serif", display:"flex", flexDirection:"column" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:ital,wght@0,400;0,500;0,600;0,700;1,400&display=swap');
        * { box-sizing:border-box; margin:0; padding:0; }
        ::-webkit-scrollbar{width:4px} ::-webkit-scrollbar-track{background:transparent}
        ::-webkit-scrollbar-thumb{background:#4338ca;border-radius:99px}
        @keyframes spin  { to { transform:rotate(360deg) } }
        @keyframes cardIn{ from{opacity:0;transform:translateY(10px)} to{opacity:1;transform:translateY(0)} }
        @keyframes fadeUp{ from{opacity:0;transform:translateY(6px)} to{opacity:1;transform:translateY(0)} }
        @keyframes pulse { 0%,100%{opacity:1} 50%{opacity:0.4} }
        textarea:focus, input:focus { outline:none; }
        button { font-family:inherit; }
      `}</style>

      {/* ── TOAST ── */}
      {toast && (
        <div style={{ position:"fixed", bottom:20, right:20, zIndex:9999,
          background: toast.ok ? "#0d1f0d":"#200d0d",
          border:`1px solid ${toast.ok?"#22c55e":"#ef4444"}`,
          color: toast.ok?"#4ade80":"#f87171",
          borderRadius:10, padding:"11px 17px", fontSize:13, fontWeight:600,
          animation:"fadeUp 0.25s ease", boxShadow:"0 8px 30px rgba(0,0,0,0.5)" }}>
          {toast.ok?"✓":"⚠"} {toast.msg}
        </div>
      )}

      {/* ── HEADER ── */}
      <div style={{ background:"linear-gradient(135deg,#1e1b4b,#312e81)",
        borderBottom:"1px solid rgba(99,102,241,0.3)", padding:"14px 28px",
        display:"flex", justifyContent:"space-between", alignItems:"center", flexShrink:0 }}>
        <div style={{ display:"flex", alignItems:"center", gap:12 }}>
          <div style={{ width:38,height:38,borderRadius:10,background:"linear-gradient(135deg,#6366f1,#8b5cf6)",
            display:"flex",alignItems:"center",justifyContent:"center",fontSize:20,
            boxShadow:"0 4px 14px rgba(99,102,241,0.5)" }}>◈</div>
          <div>
            <h1 style={{ fontSize:17, color:"#e0e7ff", fontWeight:800, letterSpacing:"-0.3px" }}>
              BA Story Generator
            </h1>
            <p style={{ fontSize:10, color:"#818cf8", fontFamily:"monospace", letterSpacing:"0.06em" }}>
              CLAUDE AI · NOTION SYNC
            </p>
          </div>
        </div>
        <a href={NOTION_HUB_URL} target="_blank" rel="noopener noreferrer"
          style={{ background:"rgba(255,255,255,0.05)", border:"1px solid rgba(99,102,241,0.4)",
            borderRadius:8, padding:"6px 14px", fontSize:11, color:"#a78bfa",
            fontFamily:"monospace", textDecoration:"none", display:"flex", gap:6, alignItems:"center" }}>
          <span style={{ width:6,height:6,borderRadius:"50%",background:"#4ade80",
            display:"inline-block", animation:"pulse 2s infinite" }}></span>
          View Notion Hub →
        </a>
      </div>

      <div style={{ flex:1, maxWidth:1100, width:"100%", margin:"0 auto", padding:"24px 18px 36px" }}>

        {/* ── STEP 1: CHOOSE SCENARIO ── */}
        <div style={{ marginBottom:24 }}>
          <p style={{ color:"#6b7280", fontSize:12, fontFamily:"monospace",
            textTransform:"uppercase", letterSpacing:"0.1em", marginBottom:14 }}>
            Step 1 — Choose how to provide raw notes
          </p>
          <div style={{ display:"flex", gap:14 }}>
            <ScenarioCard
              icon="📋"
              title="Scenario 1 — Paste Notes"
              desc="Type or paste your meeting notes, emails, or requirements directly into the editor."
              selected={scenario === "paste"}
              onClick={() => { setScenario("paste"); setSelected(null); setNotes(""); setResult(null); }}
            />
            <ScenarioCard
              icon="🗂️"
              title="Scenario 2 — Pick from Notion"
              desc="Browse all your Notion pages, select one, and auto-load its raw content for generation."
              selected={scenario === "notion"}
              onClick={() => { setScenario("notion"); setNotes(""); setResult(null); }}
            />
          </div>
        </div>

        {/* ── STEP 2: INPUT ── */}
        {scenario && (
          <div style={{ animation:"fadeUp 0.35s ease" }}>
            <p style={{ color:"#6b7280", fontSize:12, fontFamily:"monospace",
              textTransform:"uppercase", letterSpacing:"0.1em", marginBottom:14 }}>
              Step 2 — {scenario === "paste" ? "Paste your raw notes" : "Select a Notion page"}
            </p>

            <div style={{ display:"grid",
              gridTemplateColumns: scenario === "notion" ? "260px 1fr":"1fr",
              gap:16, marginBottom:20 }}>

              {/* Notion page list */}
              {scenario === "notion" && (
                <div style={{ background:"rgba(15,12,41,0.9)", border:"1px solid rgba(99,102,241,0.2)",
                  borderRadius:14, display:"flex", flexDirection:"column", maxHeight:460 }}>
                  <div style={{ padding:"14px 14px 10px",
                    borderBottom:"1px solid rgba(255,255,255,0.07)" }}>
                    <div style={{ display:"flex", justifyContent:"space-between",
                      alignItems:"center", marginBottom:9 }}>
                      <span style={{ color:"#e0e7ff", fontSize:13, fontWeight:700 }}>Notion Pages</span>
                      <span style={{ background:"#312e81", color:"#a5b4fc", borderRadius:99,
                        padding:"1px 8px", fontSize:10, fontFamily:"monospace" }}>
                        {NOTION_PAGES.length}
                      </span>
                    </div>
                    <input value={search} onChange={e=>setSearch(e.target.value)}
                      placeholder="Search pages…"
                      style={{ width:"100%", background:"rgba(255,255,255,0.05)",
                        border:"1px solid rgba(255,255,255,0.1)", borderRadius:7,
                        padding:"7px 10px", color:"#c7d2fe", fontSize:12,
                        fontFamily:"monospace" }}
                      onFocus={e=>e.target.style.border="1px solid #6366f1"}
                      onBlur={e=>e.target.style.border="1px solid rgba(255,255,255,0.1)"} />
                  </div>

                  <div style={{ flex:1, overflowY:"auto", padding:"8px 8px" }}>
                    {filteredPages.map(page => {
                      const isSel = selected?.id === page.id;
                      return (
                        <div key={page.id} onClick={()=>handleSelectPage(page)}
                          style={{
                            background: isSel
                              ? "linear-gradient(135deg,rgba(99,102,241,0.25),rgba(139,92,246,0.15))"
                              : "transparent",
                            border: isSel ? "1px solid rgba(99,102,241,0.6)":"1px solid transparent",
                            borderRadius:9, padding:"9px 11px", marginBottom:4,
                            cursor:"pointer", transition:"all 0.12s"
                          }}
                          onMouseEnter={e=>{ if(!isSel) e.currentTarget.style.background="rgba(255,255,255,0.05)"; }}
                          onMouseLeave={e=>{ if(!isSel) e.currentTarget.style.background="transparent"; }}>
                          <div style={{ display:"flex", justifyContent:"space-between",
                            alignItems:"flex-start", gap:5 }}>
                            <span style={{ color: isSel?"#c7d2fe":"#9ca3af",
                              fontSize:12.5, fontWeight: isSel?700:400,
                              lineHeight:1.4, flex:1 }}>
                              🗒️ {page.title}
                            </span>
                            {isSel && <span style={{color:"#818cf8",flexShrink:0}}>✦</span>}
                          </div>
                          <div style={{ display:"flex", justifyContent:"space-between", marginTop:5 }}>
                            <span style={{ background:"rgba(99,102,241,0.15)", color:"#818cf8",
                              borderRadius:4, padding:"1px 7px", fontSize:10, fontFamily:"monospace" }}>
                              {page.tag}
                            </span>
                            <span style={{ color:"#4b5563", fontSize:10, fontFamily:"monospace" }}>
                              {page.date}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Notes editor */}
              <div style={{ background:"rgba(255,255,255,0.03)",
                border:"1px solid rgba(255,255,255,0.08)", borderRadius:14, padding:18 }}>
                <div style={{ display:"flex", justifyContent:"space-between",
                  alignItems:"center", marginBottom:10 }}>
                  <span style={{ color:"#e0e7ff", fontSize:13, fontWeight:700 }}>
                    {scenario === "notion" && selected
                      ? `📄 ${selected.title}`
                      : scenario === "notion"
                      ? "← Select a page to load its notes"
                      : "📋 Your Notes"}
                  </span>
                  <span style={{ color:"#4b5563", fontSize:10, fontFamily:"monospace" }}>
                    {notes.length} chars
                  </span>
                </div>
                <textarea
                  value={notes}
                  onChange={e => setNotes(e.target.value)}
                  rows={scenario === "notion" ? 14 : 10}
                  placeholder={
                    scenario === "paste"
                      ? "Paste meeting notes, emails, requirements, or any raw text here…\n\nExample:\n- Users need Google login\n- Dashboard should show recent orders\n- Mobile experience is broken"
                      : "Select a page from the list to load its content here…"
                  }
                  style={{ width:"100%", background:"#0a0818",
                    border:"1px solid #312e81", borderRadius:10,
                    padding:"12px 14px", color:"#c7d2fe", fontSize:12.5,
                    fontFamily:"monospace", lineHeight:1.75,
                    resize:"vertical", transition:"border 0.2s" }}
                  onFocus={e=>e.target.style.border="1px solid #6366f1"}
                  onBlur={e=>e.target.style.border="1px solid #312e81"}
                />
              </div>
            </div>

            {/* Generate button */}
            <div style={{ display:"flex", justifyContent:"flex-end", marginBottom: error ? 14:0 }}>
              <button onClick={generate}
                disabled={generating || !notes.trim()}
                style={{
                  background: generating ? "#3730a3"
                    : !notes.trim() ? "rgba(255,255,255,0.06)"
                    : "linear-gradient(135deg,#6366f1,#8b5cf6)",
                  color: !notes.trim() ? "#4b5563":"#fff",
                  border: !notes.trim() ? "1px solid rgba(255,255,255,0.1)":"none",
                  borderRadius:12, padding:"13px 34px", fontSize:15,
                  fontWeight:800, cursor: generating||!notes.trim() ? "not-allowed":"pointer",
                  display:"flex", alignItems:"center", gap:10, letterSpacing:"-0.2px",
                  boxShadow: !notes.trim()||generating ? "none":"0 6px 22px rgba(99,102,241,0.45)",
                  transition:"all 0.2s" }}>
                {generating
                  ? <><span style={{animation:"spin 1s linear infinite",display:"inline-block",fontSize:17}}>⟳</span> Generating Stories…</>
                  : "✦ Generate User Stories"}
              </button>
            </div>
          </div>
        )}

        {/* ── ERROR ── */}
        {error && (
          <div style={{ background:"#1f0d0d", border:"1px solid #ef4444",
            borderRadius:10, padding:"12px 16px", color:"#f87171",
            fontSize:13, marginTop:14, animation:"fadeUp 0.3s ease" }}>
            ⚠ {error}
          </div>
        )}

        {/* ── STEP 3: RESULTS ── */}
        {result && (
          <div style={{ marginTop:26, animation:"fadeUp 0.4s ease" }}>
            <p style={{ color:"#6b7280", fontSize:12, fontFamily:"monospace",
              textTransform:"uppercase", letterSpacing:"0.1em", marginBottom:14 }}>
              Step 3 — Review &amp; Export User Stories
            </p>

            {/* Project banner */}
            <div style={{ background:"linear-gradient(135deg,rgba(99,102,241,0.15),rgba(139,92,246,0.08))",
              border:"1px solid rgba(99,102,241,0.25)", borderRadius:14,
              padding:"16px 20px", marginBottom:16, display:"flex",
              justifyContent:"space-between", alignItems:"flex-start" }}>
              <div>
                <h2 style={{ color:"#e0e7ff", fontSize:17, fontWeight:800, marginBottom:5 }}>
                  {result.projectTitle}
                </h2>
                <p style={{ color:"#9ca3af", fontSize:12.5, lineHeight:1.65, maxWidth:540 }}>
                  {result.summary}
                </p>
              </div>
              <div style={{ display:"flex", flexDirection:"column", alignItems:"flex-end",
                gap:6, flexShrink:0, marginLeft:16 }}>
                <span style={{
                  background:`${RISK_C[result.riskLevel]}18`,
                  color: RISK_C[result.riskLevel],
                  border:`1px solid ${RISK_C[result.riskLevel]}44`,
                  borderRadius:99, padding:"3px 12px", fontSize:11, fontWeight:700 }}>
                  {result.riskLevel} Risk
                </span>
                <span style={{ color:"#6b7280", fontSize:10, fontFamily:"monospace" }}>
                  {totalPts} total story pts
                </span>
              </div>
            </div>

            {/* Stats */}
            <div style={{ display:"grid", gridTemplateColumns:"repeat(4,1fr)",
              gap:10, marginBottom:16 }}>
              {[
                { label:"Stories",      value:result.stories.length,                              icon:"◈", c:"#6366f1" },
                { label:"Total Points", value:totalPts,                                           icon:"◎", c:"#8b5cf6" },
                { label:"High Priority",value:highN,                                              icon:"⬆", c:"#ef4444" },
                { label:"Quick Wins",   value:result.stories.filter(s=>s.storyPoints<=2).length,  icon:"✦", c:"#22c55e" },
              ].map(s => (
                <div key={s.label} style={{ background:"rgba(255,255,255,0.04)",
                  border:"1px solid rgba(255,255,255,0.07)", borderRadius:11,
                  padding:"12px 14px", display:"flex", alignItems:"center", gap:10 }}>
                  <span style={{fontSize:19,color:s.c}}>{s.icon}</span>
                  <div>
                    <div style={{fontSize:21,fontWeight:800,color:"#e0e7ff",lineHeight:1}}>{s.value}</div>
                    <div style={{fontSize:9,color:"#6b7280",fontFamily:"monospace",
                      textTransform:"uppercase",letterSpacing:"0.08em",marginTop:2}}>{s.label}</div>
                  </div>
                </div>
              ))}
            </div>

            {/* Tab bar */}
            <div style={{ display:"flex", gap:6, marginBottom:14, alignItems:"center" }}>
              {[
                { id:"stories", label:`◈ Stories (${result.stories.length})` },
                { id:"diagram", label:"◎ Flow Diagram" },
              ].map(t => (
                <button key={t.id} onClick={()=>setTab(t.id)} style={{
                  background: tab===t.id ? "linear-gradient(135deg,#6366f1,#8b5cf6)":"rgba(255,255,255,0.05)",
                  border: tab===t.id ? "none":"1px solid rgba(255,255,255,0.1)",
                  color: tab===t.id ? "#fff":"#9ca3af",
                  borderRadius:8, padding:"8px 18px", fontSize:12.5,
                  cursor:"pointer", fontWeight:700, transition:"all 0.2s" }}>
                  {t.label}
                </button>
              ))}
              <div style={{marginLeft:"auto",display:"flex",gap:7}}>
                <button onClick={exportJSON} style={{
                  background:"rgba(255,255,255,0.05)",
                  border:"1px solid rgba(255,255,255,0.12)",
                  color:"#9ca3af", borderRadius:8, padding:"8px 14px",
                  fontSize:12, cursor:"pointer", fontWeight:600 }}>
                  ↓ Export JSON
                </button>
                <button onClick={saveAll} disabled={!!savingId} style={{
                  background: savingId ? "rgba(255,255,255,0.04)":"rgba(34,197,94,0.1)",
                  border:`1px solid ${savingId ? "rgba(255,255,255,0.1)":"rgba(34,197,94,0.5)"}`,
                  color: savingId ? "#6b7280":"#4ade80",
                  borderRadius:8, padding:"8px 16px", fontSize:12,
                  cursor:savingId?"not-allowed":"pointer", fontWeight:700,
                  opacity:savingId?0.6:1 }}>
                  {savingId==="all" ? "⟳ Saving All…":"↑ All to Notion"}
                </button>
              </div>
            </div>

            {/* Story cards */}
            {tab === "stories" && (
              <div style={{ display:"grid",
                gridTemplateColumns:"repeat(auto-fill,minmax(290px,1fr))", gap:13 }}>
                {result.stories.map((s,i) => (
                  <StoryCard key={s.id} story={s} idx={i}
                    onSave={saveStory} saving={savingId===s.id} />
                ))}
              </div>
            )}

            {/* Flow diagram */}
            {tab === "diagram" && (
              <div style={{ background:"#060613", borderRadius:14, padding:22,
                border:"1px solid rgba(99,102,241,0.2)" }}>
                <p style={{ color:"#6366f1", fontFamily:"monospace", fontSize:10,
                  letterSpacing:"0.12em", textTransform:"uppercase", marginBottom:18 }}>
                  ◈ User Journey — {result.projectTitle}
                </p>
                {(()=>{
                  const raw = result.flowDiagram || "";
                  const lm  = {};
                  raw.split(/\\n|\n/).forEach(l => {
                    const m = l.match(/([A-Za-z0-9_]+)\[(.+?)\]/);  if(m) lm[m[1]]=m[2];
                    const m2= l.match(/([A-Za-z0-9_]+)\{(.+?)\}/);  if(m2) lm[m2[1]]=m2[2]+"?";
                    const m3= l.match(/([A-Za-z0-9_]+)\((.+?)\)/);  if(m3) lm[m3[1]]=m3[2];
                  });
                  const seen=new Set(), steps=[];
                  raw.split(/\\n|\n/).filter(l=>l.includes("-->")||l.includes("->")).forEach(l=>{
                    const m=l.match(/([A-Za-z0-9_]+)(?:\[.*?\]|\{.*?\}|\(.*?\))?\s*--?>(?:\|.*?\|)?\s*([A-Za-z0-9_]+)/);
                    if(m)[m[1],m[2]].forEach(n=>{if(!seen.has(n)){seen.add(n);steps.push(n);}});
                  });
                  const COLS=[["#4c1d95","#7c3aed"],["#1e3a8a","#3b82f6"],["#064e3b","#10b981"],
                    ["#7c2d12","#f97316"],["#4a1d96","#a855f7"],["#1e1b4b","#6366f1"]];
                  return(
                    <div style={{display:"flex",flexWrap:"wrap",gap:10,alignItems:"center",
                      justifyContent:"center",padding:"8px 0"}}>
                      {steps.map((n,i)=>{
                        const [c1,c2]=COLS[i%COLS.length];
                        return(
                          <div key={n} style={{display:"flex",alignItems:"center",gap:10}}>
                            <div style={{background:`linear-gradient(135deg,${c1},${c2})`,
                              border:`1px solid ${c2}55`,borderRadius:10,
                              padding:"10px 14px",color:"#f1f5f9",fontSize:12,
                              maxWidth:140,textAlign:"center",lineHeight:1.45,
                              boxShadow:`0 4px 12px ${c2}33`}}>
                              <div style={{color:c2,fontSize:9,fontFamily:"monospace",
                                textTransform:"uppercase",letterSpacing:"0.08em",marginBottom:4}}>
                                Step {i+1}
                              </div>
                              {lm[n]||n}
                            </div>
                            {i<steps.length-1&&(
                              <span style={{color:"#312e81",fontSize:18}}>→</span>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  );
                })()}
                <details style={{marginTop:18}}>
                  <summary style={{color:"#4b5563",fontSize:11,cursor:"pointer",fontFamily:"monospace"}}>
                    ▸ View Mermaid source
                  </summary>
                  <pre style={{background:"#03020d",borderRadius:8,padding:"12px 14px",marginTop:8,
                    color:"#818cf8",fontSize:11,fontFamily:"monospace",overflowX:"auto",
                    whiteSpace:"pre-wrap",lineHeight:1.7,border:"1px solid rgba(99,102,241,0.15)"}}>
                    {(result.flowDiagram||"").replace(/\\n/g,"\n")}
                  </pre>
                </details>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
