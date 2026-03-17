import { useState, useEffect } from "react";

const RESUME = `Kamran Malik — Real Estate Broker | Sales and Leasing Specialist
Email: kamranamu2@gmail.com | Phone: +971 54 512 5390 | Dubai, UAE
Motivated Real Estate Broker with hands-on UAE experience in property brokerage, residential leasing, sales negotiation, and transaction management across the Dubai market. 100+ lease transactions closed, AED 7M+ total deal value, 100% client retention rate. Skilled at sourcing/qualifying leads, advising buyers/tenants, managing the full brokerage cycle, and closing deals efficiently. Experienced with clients from 20+ nationalities. MA Human Rights, AMU.
Real Estate Agent — City Tower Real Estate (Apr 2024–Present, Dubai)
• Full brokerage cycle: lead sourcing, client qualification, property matching, viewings, price negotiation, documentation, deal closure
• 100+ residential lease transactions, AED 7M+ total brokerage value • 100% client retention rate, strong referral pipeline
• Managed tenancy contracts, Ejari registration, RERA compliance, property handover
Real Estate Consultant — Patriot Real Estate (Sep 2023–Feb 2024, Dubai)
Skills: Property Brokerage | Residential Sales | Leasing | Lead Generation | Client Advisory | Negotiation | Deal Closure | Pipeline Management | Ejari | RERA Compliance | Cross-Cultural Communication | Business Development
Languages: English (Professional) | Urdu (Native) | Hindi (Native) | Arabic (Elementary)`;
const RS = `Kamran Malik — Dubai RE Broker, 2+ yrs UAE exp, 100+ lease deals, AED 7M+ value, 100% retention, RERA/Ejari expert, 20+ nationalities, City Tower RE.`;
const SK = "dubai-hunt-v4";
const getApiKey=()=>localStorage.getItem("anthropic_key")||"";const setApiKey=k=>localStorage.setItem("anthropic_key",k);
const store = {async get(){try{const d=localStorage.getItem(SK);return d?JSON.parse(d):null}catch{return null}},async set(d){try{localStorage.setItem(SK,JSON.stringify(d))}catch{}}};

async function callClaude(sys,usr,useSearch=false,useMcp=null){
  try{
    const body={model:"claude-sonnet-4-20250514",max_tokens:4000,system:sys,messages:[{role:"user",content:usr}]};
    if(useSearch)body.tools=[{type:"web_search_20250305",name:"web_search"}];
    if(useMcp)body.mcp_servers=useMcp;
    const key=getApiKey();if(!key)return{text:"Error: Add API key in Settings",toolResults:[],raw:null};const res=await fetch("/api/claude",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({...body,apiKey:key})});
    const data=await res.json();
    const texts=(data?.content||[]).filter(b=>b.type==="text").map(b=>b.text);
    const toolResults=(data?.content||[]).filter(b=>b.type==="mcp_tool_result").map(b=>b.content?.[0]?.text||"");
    return{text:texts.join("\n")||"",toolResults,raw:data}
  }catch(e){return{text:"Error: "+e.message,toolResults:[],raw:null}}
}
async function callAI(sys,usr,useSearch=false){
  const r=await callClaude(sys,usr,useSearch);return r.text;
}
const safeJSON=t=>{try{const c=t.replace(/```json|```/g,"").trim();const s1=c.indexOf("["),e1=c.lastIndexOf("]");if(s1!==-1&&e1>s1)return JSON.parse(c.substring(s1,e1+1));const s2=c.indexOf("{"),e2=c.lastIndexOf("}");if(s2!==-1&&e2>s2)return JSON.parse(c.substring(s2,e2+1));return null}catch{return null}};

const GMAIL_MCP=[{type:"url",url:"https://gmail.mcp.claude.com/mcp",name:"gmail-mcp"}];

const AI={
  searchJobs:q=>callAI(`You search Dubai real estate jobs. Return ONLY valid JSON array. Each: {"title":"","company":"","location":"Dubai","salary":"","commission":"","experience":"","description":"2-3 sentences","source":"","hiringManager":"","contactEmail":"","posted":""}. Return 5-8 REAL current listings. "Not mentioned" for unknowns.`,`Find current job listings: ${q}`,true),
  batchScore:jobs=>callAI(`Score jobs for Kamran Malik: Dubai RE Broker, 2+yrs, 100+ leases, AED7M+, RERA/Ejari, 20+ nationalities. Return ONLY JSON array: [{"i":0,"match":0,"ghost":"Low|Medium|High","opp":0,"pros":[],"cons":[],"missing":[],"route":"go|review|skip"}]. match>80="go",60-80="review",<60="skip".`,`Score:\n${JSON.stringify(jobs)}`),
  draftEmail:(job,co)=>callAI(`Write a job inquiry email for Kamran Malik applying to a real estate position. Return ONLY valid JSON: {"subject":"","body":"","to":""}
Rules: Professional, under 150 words body, mention 100+ transactions AED 7M+ deal value, RERA/Ejari expertise, 20+ nationalities served. Ask about openings. Sign as Kamran Malik, +971 54 512 5390, kamranamu2@gmail.com.
For "to" field: use the company's HR email if known, otherwise use "hr@companyname.ae" or "careers@companyname.ae" as best guess. If company has a known domain, use that.`,`Company: ${co}\nJob: ${job}`),
  tailorResume:j=>callAI(`Rewrite resume for this job. ATS optimized, under 1 page, quantified achievements.`,`Resume:\n${RESUME}\n\nJob:\n${j}`),
  coverLetter:(j,co)=>callAI(`Cover letter. Under 120 words, confident, Dubai RE. Sign: Kamran Malik, +971 54 512 5390, kamranamu2@gmail.com.`,`Profile:\n${RS}\nCompany:${co}\nJob:\n${j}`),
  linkedinDM:(n,co)=>callAI(`LinkedIn message. Max 60 words, friendly, professional. Sign: Kamran.`,`To:${n}\nCompany:${co}\nBackground:${RS}`),
  inquiryEmail:co=>callAI(`Job inquiry email with subject. Under 150 words. Sign: Kamran Malik, +971 54 512 5390, kamranamu2@gmail.com.`,`Profile:\n${RS}\nCompany:${co}`),
  followUp:(co,t)=>callAI(`Follow-up. Under 80 words. Sign: Kamran Malik.`,`Company:${co}\nPosition:${t}`),
  sendEmail:(to,subject,body)=>callClaude(
    `You are an email sending assistant. Send this email using Gmail. Send it exactly as provided — do not modify the content. After sending, confirm it was sent.`,
    `Send this email:\nTo: ${to}\nSubject: ${subject}\nBody:\n${body}`,
    false, GMAIL_MCP
  ),
};

const STATUSES=["new","researching","contacted","replied","interviewing","offer","rejected","ghosted"];
const APP_STATUSES=["researching","message sent","followed up","replied","interview scheduled","interviewed","offer","rejected","no response"];
const PLATFORMS=["LinkedIn","Email","WhatsApp"];
const SC={new:"#64748b",researching:"#8b5cf6",contacted:"#3b82f6",replied:"#06b6d4",interviewing:"#f59e0b",offer:"#10b981",rejected:"#ef4444",ghosted:"#94a3b8","message sent":"#3b82f6","followed up":"#8b5cf6","interview scheduled":"#f59e0b",interviewed:"#eab308","no response":"#94a3b8"};
const PRESETS=["Real Estate Agent Dubai","Property Consultant Dubai","Property Advisor Dubai","Real Estate Broker Dubai","Sales Agent Real Estate Dubai","Property Specialist Dubai","Real Estate Consultant Dubai","Property Sales Consultant Dubai","Property Sales Advisor Dubai","Property Manager Dubai","Leasing Consultant Dubai","Off-plan Specialist Dubai","RE Investment Analyst Dubai"];
const TIPS=[{t:"LinkedIn",i:"🔗",tips:["Max 20-25 requests/day","Personalize EVERY message","Space across the day"]},{t:"Email",i:"📧",tips:["Send individually","Follow up once after 5-7 days","Specific subject lines"]},{t:"WhatsApp",i:"💬",tips:["Only company numbers","Business hours 9-5 GST","1 follow-up max"]},{t:"Safety",i:"🛡️",tips:["5 great > 50 generic","Research company first","Track to avoid doubles"]}];
const BLANK={contacts:[],applications:[],analyzedJobs:[],outbox:[]};
const L=({children})=><label style={{fontFamily:"'DM Sans',sans-serif",fontSize:11,color:"#7a7568",textTransform:"uppercase",letterSpacing:1.5,display:"block",marginBottom:5}}>{children}</label>;

function Modal({title,onClose,children}){return(<div style={{position:"fixed",inset:0,background:"#000000aa",backdropFilter:"blur(10px)",zIndex:200,display:"flex",alignItems:"center",justifyContent:"center",animation:"fi .2s ease"}} onClick={onClose}><div style={{background:"linear-gradient(160deg,#1e2336,#161a28)",border:"1px solid #ffffff12",borderRadius:18,padding:"28px 32px",maxWidth:620,width:"93%",maxHeight:"85vh",overflowY:"auto"}} onClick={e=>e.stopPropagation()}><h3 style={{fontSize:20,fontWeight:400,color:"#d4a853",marginBottom:20}}>{title}</h3>{children}</div></div>)}

function ContactForm({item,onSave,onClose}){const[f,setF]=useState(item||{name:"",company:"",role:"",platform:"LinkedIn",email:"",phone:"",notes:"",status:"new",jobType:"Sales / Brokerage",lastContact:"",followUp:""});const u=(k,v)=>setF(o=>({...o,[k]:v}));return(<Modal title={item?"Edit Contact":"New Contact"} onClose={onClose}><div style={{display:"grid",gap:12}}><div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10}}><div><L>Name *</L><input className="inp" value={f.name} onChange={e=>u("name",e.target.value)}/></div><div><L>Company *</L><input className="inp" value={f.company} onChange={e=>u("company",e.target.value)}/></div></div><div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10}}><div><L>Role</L><input className="inp" value={f.role} onChange={e=>u("role",e.target.value)}/></div><div><L>Platform</L><select className="inp" value={f.platform} onChange={e=>u("platform",e.target.value)}>{PLATFORMS.map(p=><option key={p}>{p}</option>)}</select></div></div><div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10}}><div><L>Email</L><input className="inp" value={f.email} onChange={e=>u("email",e.target.value)}/></div><div><L>Phone</L><input className="inp" value={f.phone} onChange={e=>u("phone",e.target.value)}/></div></div><div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10}}><div><L>Status</L><select className="inp" value={f.status} onChange={e=>u("status",e.target.value)}>{STATUSES.map(s=><option key={s} value={s}>{s}</option>)}</select></div><div><L>Job Type</L><select className="inp" value={f.jobType} onChange={e=>u("jobType",e.target.value)}>{["Sales / Brokerage","Property Management","Finance / Investment"].map(j=><option key={j}>{j}</option>)}</select></div></div><div><L>Notes</L><textarea className="inp" rows={2} value={f.notes} onChange={e=>u("notes",e.target.value)}/></div></div><div style={{display:"flex",gap:10,marginTop:20,justifyContent:"flex-end"}}><button className="btn" onClick={onClose}>Cancel</button><button className="btn bf" onClick={()=>{if(f.name&&f.company)onSave(f)}}>Save</button></div></Modal>)}

function AppForm({item,contacts,onSave,onClose}){const[f,setF]=useState(item||{contactId:0,position:"",company:"",dateApplied:new Date().toISOString().split("T")[0],status:"researching",platform:"LinkedIn",notes:""});const u=(k,v)=>setF(o=>({...o,[k]:v}));return(<Modal title={item?"Edit Application":"New Application"} onClose={onClose}><div style={{display:"grid",gap:12}}><div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10}}><div><L>Position *</L><input className="inp" value={f.position} onChange={e=>u("position",e.target.value)}/></div><div><L>Company *</L><input className="inp" value={f.company} onChange={e=>u("company",e.target.value)}/></div></div><div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10}}><div><L>Date</L><input className="inp" type="date" value={f.dateApplied} onChange={e=>u("dateApplied",e.target.value)}/></div><div><L>Platform</L><select className="inp" value={f.platform} onChange={e=>u("platform",e.target.value)}>{PLATFORMS.map(p=><option key={p}>{p}</option>)}</select></div></div><div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10}}><div><L>Status</L><select className="inp" value={f.status} onChange={e=>u("status",e.target.value)}>{APP_STATUSES.map(s=><option key={s} value={s}>{s}</option>)}</select></div><div><L>Contact</L><select className="inp" value={f.contactId} onChange={e=>u("contactId",+e.target.value)}><option value={0}>— None —</option>{contacts.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></div></div><div><L>Notes</L><textarea className="inp" rows={2} value={f.notes} onChange={e=>u("notes",e.target.value)}/></div></div><div style={{display:"flex",gap:10,marginTop:20,justifyContent:"flex-end"}}><button className="btn" onClick={onClose}>Cancel</button><button className="btn bf" onClick={()=>{if(f.position&&f.company)onSave(f)}}>Save</button></div></Modal>)}

export default function App(){
  const[data,setData]=useState(BLANK);const[tab,setTab]=useState("hunt");const[loaded,setLoaded]=useState(false);
  const[showCF,setShowCF]=useState(false);const[editC,setEditC]=useState(null);const[showAF,setShowAF]=useState(false);const[editA,setEditA]=useState(null);const[fSt,setFSt]=useState("all");const[search,setSearch]=useState("");
  const[searchQuery,setSearchQuery]=useState("");const[hunting,setHunting]=useState(false);const[huntStep,setHuntStep]=useState("");const[huntResults,setHuntResults]=useState([]);const[expandedJob,setExpandedJob]=useState(null);
  const[selected,setSelected]=useState({});const[applying,setApplying]=useState(false);const[applyStep,setApplyStep]=useState("");
  const[jobText,setJobText]=useState("");const[analyzing,setAnalyzing]=useState(false);const[analysisStep,setAnalysisStep]=useState("");const[analysisResult,setAnalysisResult]=useState(null);
  const[writerMode,setWriterMode]=useState("resume");const[writerJob,setWriterJob]=useState("");const[writerCo,setWriterCo]=useState("");const[writerName,setWriterName]=useState("");const[writerTitle,setWriterTitle]=useState("");const[writerOut,setWriterOut]=useState("");const[genning,setGenning]=useState(false);const[copied,setCopied]=useState("");
  const[editDraft,setEditDraft]=useState(null);const[sending,setSending]=useState(null);

  useEffect(()=>{store.get().then(d=>{if(d)setData(d);setLoaded(true)})},[]);
  useEffect(()=>{if(loaded)store.set(data)},[data,loaded]);

  const nid=a=>Math.max(0,...a.map(x=>x.id))+1;
  const saveC=c=>{setData(d=>c.id?{...d,contacts:d.contacts.map(x=>x.id===c.id?c:x)}:{...d,contacts:[...d.contacts,{...c,id:nid(d.contacts)}]});setShowCF(false);setEditC(null)};
  const delC=id=>setData(d=>({...d,contacts:d.contacts.filter(c=>c.id!==id)}));
  const saveA=a=>{setData(d=>a.id?{...d,applications:d.applications.map(x=>x.id===a.id?a:x)}:{...d,applications:[...d.applications,{...a,id:nid(d.applications)}]});setShowAF(false);setEditA(null)};
  const delA=id=>setData(d=>({...d,applications:d.applications.filter(a=>a.id!==id)}));
  const fc=data.contacts.filter(c=>{if(fSt!=="all"&&c.status!==fSt)return false;if(search&&!`${c.name} ${c.company} ${c.role}`.toLowerCase().includes(search.toLowerCase()))return false;return true});
  const stats={total:data.contacts.length,contacted:data.contacts.filter(c=>!["new","researching"].includes(c.status)).length,replied:data.contacts.filter(c=>["replied","interviewing","offer"].includes(c.status)).length,apps:data.applications.length,interviews:data.applications.filter(a=>["interview scheduled","interviewed"].includes(a.status)).length,offers:data.applications.filter(a=>a.status==="offer").length,analyzed:data.analyzedJobs.length,goJobs:data.analyzedJobs.filter(j=>j.route==="go").length,drafts:data.outbox.filter(e=>e.status==="draft").length,sent:data.outbox.filter(e=>e.status==="sent").length};

  // ===== AUTO HUNT + DRAFT EMAILS =====
  const hunt=async q=>{if(!q?.trim())return;setHunting(true);setExpandedJob(null);setSelected({});
    setHuntStep("🔍 Searching: "+q+"...");const raw=await AI.searchJobs(q);let jobs=safeJSON(raw);
    if(!jobs||!Array.isArray(jobs)||!jobs.length){const sj=safeJSON(raw);if(sj&&!Array.isArray(sj))jobs=[sj];else return[]}
    setHuntStep(`Scoring ${jobs.length} jobs...`);const sr=await AI.batchScore(jobs);let scores=safeJSON(sr);if(!scores||!Array.isArray(scores))scores=[];
    return jobs.map((j,i)=>{const s=scores.find(sc=>sc.i===i)||scores[i]||{};const m=s.match||50;return{...j,id:Date.now()+i+Math.random()*999|0,date:new Date().toISOString().split("T")[0],matchScore:m,ghostRisk:s.ghost||"Medium",oppScore:s.opp||50,pros:s.pros||[],cons:s.cons||[],missing:s.missing||[],route:m>80?"go":m>60?"review":"skip"}});
  };

  // HUNT SINGLE CATEGORY
  const huntSingle=async q=>{setHunting(true);setHuntResults([]);
    const results=await hunt(q);
    if(!results||!results.length){setHuntStep("No jobs found.");setHunting(false);return}
    results.sort((a,b)=>b.matchScore-a.matchScore);setHuntResults(results);
    setData(d=>({...d,analyzedJobs:[...results,...d.analyzedJobs].slice(0,200)}));
    // Auto-select GO jobs
    const sel={};results.forEach((j,i)=>{if(j.route==="go")sel[i]=true});setSelected(sel);
    setHuntStep(`✅ Found ${results.length} jobs. ${results.filter(j=>j.route==="go").length} 🟢 GO (auto-selected), ${results.filter(j=>j.route==="review").length} 🟡, ${results.filter(j=>j.route==="skip").length} 🔴`);
    setHunting(false);
  };

  // HUNT ALL 13 CATEGORIES
  const huntAll=async()=>{setHunting(true);setHuntResults([]);setSelected({});
    let allResults=[];
    for(let i=0;i<PRESETS.length;i++){
      setHuntStep(`🔍 Searching ${i+1}/${PRESETS.length}: ${PRESETS[i]}...`);
      const results=await hunt(PRESETS[i]);
      if(results&&results.length)allResults=[...allResults,...results];
    }
    // Deduplicate by company+title
    const seen=new Set();const unique=[];
    for(const j of allResults){const key=`${(j.company||"").toLowerCase()}-${(j.title||"").toLowerCase()}`;if(!seen.has(key)){seen.add(key);unique.push(j)}}
    unique.sort((a,b)=>b.matchScore-a.matchScore);setHuntResults(unique);
    setData(d=>({...d,analyzedJobs:[...unique,...d.analyzedJobs].slice(0,200)}));
    // Auto-select GO jobs
    const sel={};unique.forEach((j,i)=>{if(j.route==="go")sel[i]=true});setSelected(sel);
    setHuntStep(`✅ HUNT ALL COMPLETE! ${unique.length} unique jobs found. ${unique.filter(j=>j.route==="go").length} 🟢 GO (auto-selected), ${unique.filter(j=>j.route==="review").length} 🟡 REVIEW, ${unique.filter(j=>j.route==="skip").length} 🔴 SKIP`);
    setHunting(false);
  };

  // APPLY TO SELECTED — draft emails for all checked jobs
  const applySelected=async()=>{
    const selJobs=huntResults.filter((_,i)=>selected[i]);
    if(!selJobs.length)return;
    setApplying(true);const newDrafts=[];
    for(let i=0;i<selJobs.length;i++){
      const gj=selJobs[i];
      setApplyStep(`Drafting email ${i+1}/${selJobs.length}: ${gj.company||""}...`);
      const emailRaw=await AI.draftEmail(gj.description||gj.title,gj.company);
      const emailData=safeJSON(emailRaw);
      if(emailData){
        newDrafts.push({id:Date.now()+i+Math.random()*999|0,company:gj.company||"",position:gj.title||"",to:emailData.to||gj.contactEmail||"",subject:emailData.subject||"",body:emailData.body||"",status:"draft",matchScore:gj.matchScore,date:new Date().toISOString().split("T")[0]});
      }
    }
    if(newDrafts.length)setData(d=>({...d,outbox:[...newDrafts,...d.outbox]}));
    setApplyStep(`✅ ${newDrafts.length} emails drafted! Check 📬 Outbox to review & send.`);
    setApplying(false);
  };

  const toggleSelect=(i)=>setSelected(s=>({...s,[i]:!s[i]}));
  const selectAllGo=()=>{const sel={};huntResults.forEach((j,i)=>{if(j.route==="go")sel[i]=true});setSelected(sel)};
  const selectAllGoReview=()=>{const sel={};huntResults.forEach((j,i)=>{if(j.route!=="skip")sel[i]=true});setSelected(sel)};
  const selectNone=()=>setSelected({});
  const selectedCount=Object.values(selected).filter(Boolean).length;

  // ===== SEND EMAIL VIA GMAIL =====
  const sendDraft=async(draft)=>{
    if(!draft.to||!draft.subject||!draft.body)return;
    setSending(draft.id);
    const result=await AI.sendEmail(draft.to,draft.subject,draft.body);
    const success=result.text.toLowerCase().includes("sent")||result.toolResults.some(t=>t.toLowerCase().includes("sent"));
    setData(d=>({...d,
      outbox:d.outbox.map(e=>e.id===draft.id?{...e,status:success?"sent":"failed",sentDate:new Date().toISOString().split("T")[0]}:e),
      applications:[...d.applications,{id:nid(d.applications),position:draft.position,company:draft.company,dateApplied:new Date().toISOString().split("T")[0],status:"message sent",platform:"Email",contactId:0,notes:`Match:${draft.matchScore}/100 | Email sent to ${draft.to}`}]
    }));
    setSending(null);
  };

  const updateDraft=(id,field,val)=>setData(d=>({...d,outbox:d.outbox.map(e=>e.id===id?{...e,[field]:val}:e)}));
  const deleteDraft=id=>setData(d=>({...d,outbox:d.outbox.filter(e=>e.id!==id)}));

  // ===== MANUAL ANALYZE =====
  const analyzeManual=async()=>{if(!jobText.trim())return;setAnalyzing(true);setAnalysisResult(null);setAnalysisStep("Scoring...");const mr=await AI.matchScore(jobText);const match=safeJSON(mr)||{score:50,reasons:[],missingSkills:[]};setAnalysisStep("Ghost check...");const gr=await AI.ghostCheck(jobText);const ghost=safeJSON(gr)||{risk:"Medium",reasons:[]};const score=match.score||50;const route=score>80?"go":score>60?"review":"skip";setAnalysisResult({match,ghost,route,id:Date.now()});setData(d=>({...d,analyzedJobs:[{title:"Manual",company:"—",matchScore:score,ghostRisk:ghost.risk,route,id:Date.now(),date:new Date().toISOString().split("T")[0]},...d.analyzedJobs].slice(0,100)}));setAnalyzing(false);setAnalysisStep("")};

  // ===== WRITER =====
  const generate=async()=>{setGenning(true);setWriterOut("");let o="";switch(writerMode){case"resume":o=await AI.tailorResume(writerJob);break;case"cover":o=await AI.coverLetter(writerJob,writerCo);break;case"linkedin":o=await AI.linkedinDM(writerName,writerCo);break;case"email":o=await AI.inquiryEmail(writerCo);break;case"followup":o=await AI.followUp(writerCo,writerTitle);break}setWriterOut(o);setGenning(false)};
  const copyText=(t,l)=>{navigator.clipboard.writeText(t);setCopied(l);setTimeout(()=>setCopied(""),2000)};
  const exportCSV=()=>{const h=["Name","Company","Role","Platform","Email","Phone","Status","Type","Last","Notes"];const rows=data.contacts.map(c=>[c.name,c.company,c.role,c.platform,c.email,c.phone,c.status,c.jobType,c.lastContact,c.notes].map(v=>`"${(v||"").replace(/"/g,'""')}"`));Object.assign(document.createElement("a"),{href:URL.createObjectURL(new Blob([[h.join(","),...rows.map(r=>r.join(","))].join("\n")],{type:"text/csv"})),download:"kamran_crm.csv"}).click()};
  const resetAll=async()=>{if(confirm("Reset ALL data?")){setData(BLANK);try{localStorage.removeItem(SK)}catch{}}};
  const rc=r=>r==="go"?"#10b981":r==="review"?"#f59e0b":"#ef4444";const rl=r=>r==="go"?"🟢 GO":r==="review"?"🟡 REVIEW":"🔴 SKIP";const gc=r=>r==="Low"?"#10b981":r==="Medium"?"#f59e0b":"#ef4444";
  const tabs=[["hunt","🎯 Auto Hunt"],["outbox",`📬 Outbox${stats.drafts?` (${stats.drafts})`:""}`],["analyzer","⚡ Analyze"],["writer","✍️ Writer"],["dashboard","Dashboard"],["contacts","Contacts"],["applications","Applications"],["guide","Guide"],["settings","⚙️ Settings"]];

  return(<div style={{fontFamily:"'Playfair Display',Georgia,serif",background:"linear-gradient(165deg,#0b1022 0%,#111a30 35%,#0f1525 70%,#0d1320 100%)",minHeight:"100vh",color:"#e4e1d8"}}><link href="https://fonts.googleapis.com/css2?family=Playfair+Display:wght@300;400;500;600;700&family=DM+Sans:ital,wght@0,300;0,400;0,500;0,600;1,400&display=swap" rel="stylesheet"/><style>{`*{box-sizing:border-box;margin:0;padding:0}::-webkit-scrollbar{width:5px}::-webkit-scrollbar-thumb{background:#d4a85330;border-radius:3px}input,select,textarea{font-family:'DM Sans',sans-serif}@keyframes fi{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:translateY(0)}}@keyframes pulse{0%,100%{opacity:1}50%{opacity:.5}}@keyframes spin{to{transform:rotate(360deg)}}.anim{animation:fi .35s ease}.gl{height:1px;background:linear-gradient(90deg,transparent,#d4a85340,transparent);margin:18px 0}.tb{cursor:pointer;padding:9px 14px;border:none;background:transparent;color:#8a8578;font-family:'DM Sans',sans-serif;font-size:11px;font-weight:500;letter-spacing:1.2px;text-transform:uppercase;transition:all .3s;border-bottom:2px solid transparent;white-space:nowrap}.tb:hover{color:#d4a853}.tb.ac{color:#d4a853;border-bottom-color:#d4a853}.btn{cursor:pointer;padding:9px 20px;border:1px solid #d4a85340;background:transparent;color:#d4a853;font-family:'DM Sans',sans-serif;font-size:11.5px;letter-spacing:.8px;text-transform:uppercase;transition:all .3s;border-radius:6px;white-space:nowrap}.btn:hover{background:#d4a85318}.btn:disabled{opacity:.4;cursor:not-allowed}.bf{background:linear-gradient(135deg,#d4a853,#b08a3a);color:#0b1022;border:none;font-weight:600}.bf:hover{background:linear-gradient(135deg,#e0b85f,#c09a4a)}.bs{padding:5px 13px;font-size:11px}.bd{border-color:#ef444440;color:#ef4444}.bd:hover{background:#ef444418}.bsend{background:linear-gradient(135deg,#10b981,#059669);color:white;border:none;font-weight:600}.bsend:hover{background:linear-gradient(135deg,#34d399,#10b981)}.inp{width:100%;padding:9px 13px;background:#ffffff08;border:1px solid #ffffff14;border-radius:7px;color:#e4e1d8;font-size:13.5px;outline:none;transition:border-color .3s}.inp:focus{border-color:#d4a85350}.inp::placeholder{color:#8a857860}textarea.inp{resize:vertical;line-height:1.6}select.inp{appearance:none;cursor:pointer}select.inp option{background:#161a28;color:#e4e1d8}.bg{display:inline-block;padding:3px 10px;border-radius:20px;font-size:10.5px;font-weight:500;letter-spacing:.5px;text-transform:uppercase;font-family:'DM Sans',sans-serif}.card{background:#ffffff06;border:1px solid #ffffff0a;border-radius:14px;padding:22px;transition:border-color .3s}.card:hover{border-color:#ffffff14}table{width:100%;border-collapse:collapse;font-family:'DM Sans',sans-serif;font-size:12.5px}th{text-align:left;padding:10px 14px;color:#8a8578;font-size:10.5px;letter-spacing:1.4px;text-transform:uppercase;border-bottom:1px solid #ffffff10;font-weight:500}td{padding:12px 14px;border-bottom:1px solid #ffffff08}tr:hover td{background:#ffffff04}.loader{width:16px;height:16px;border:2px solid #d4a85340;border-top-color:#d4a853;border-radius:50%;animation:spin .6s linear infinite;display:inline-block}.outbox{background:#ffffff06;border:1px solid #ffffff10;border-radius:12px;padding:20px;font-family:'DM Sans',sans-serif;font-size:13px;line-height:1.7;white-space:pre-wrap;color:#ccc8be;max-height:420px;overflow-y:auto;margin-top:14px}.sr{width:64px;height:64px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-family:'DM Sans',sans-serif;font-size:20px;font-weight:600;flex-shrink:0}.preset{cursor:pointer;padding:7px 16px;border:1px solid #ffffff18;background:#ffffff06;color:#b0aa9e;font-family:'DM Sans',sans-serif;font-size:12px;border-radius:20px;transition:all .2s;white-space:nowrap}.preset:hover{border-color:#d4a85350;color:#d4a853;background:#d4a85310}`}</style>

  <div style={{padding:"28px 36px 0",maxWidth:1240,margin:"0 auto"}}><div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-end",flexWrap:"wrap",gap:14}}><div><div style={{fontSize:10.5,letterSpacing:4.5,textTransform:"uppercase",color:"#d4a853",fontFamily:"'DM Sans',sans-serif",fontWeight:500,marginBottom:5}}>Kamran Malik</div><h1 style={{fontSize:32,fontWeight:400,letterSpacing:.5,color:"#f2efe6"}}>Dubai RE Job Hunter</h1><p style={{fontFamily:"'DM Sans',sans-serif",fontSize:12.5,color:"#7a7568",marginTop:3}}>Hunt → Score → Draft → Review → Send via Gmail</p></div><div style={{display:"flex",gap:8}}><button className="btn bs" onClick={exportCSV}>↓ CSV</button><button className="btn bs bd" onClick={resetAll}>Reset</button></div></div><div className="gl"/><div style={{display:"flex",gap:0,borderBottom:"1px solid #ffffff0e",marginBottom:24,overflowX:"auto"}}>{tabs.map(([k,l])=><button key={k} className={`tb ${tab===k?"ac":""}`} onClick={()=>setTab(k)}>{l}</button>)}</div></div>

  <div style={{padding:"0 36px 50px",maxWidth:1240,margin:"0 auto"}}>

  {/* AUTO HUNT */}
  {tab==="hunt"&&(<div className="anim"><h2 style={{fontSize:22,fontWeight:400,marginBottom:4}}>🎯 Auto Job Hunt</h2><p style={{fontFamily:"'DM Sans'",fontSize:12.5,color:"#7a7568",marginBottom:18}}>Hunt All searches every category → check jobs you approve → Apply to Selected drafts emails → review in 📬 Outbox → Send.</p>

  <div style={{display:"flex",gap:10,marginBottom:14,flexWrap:"wrap"}}><button className="btn bsend" onClick={huntAll} disabled={hunting||applying} style={{fontSize:13,padding:"11px 28px"}}>🎯 HUNT ALL 13 CATEGORIES</button><span style={{fontFamily:"'DM Sans'",fontSize:11.5,color:"#7a7568",alignSelf:"center"}}>or pick one:</span></div>

  <div style={{display:"flex",gap:8,flexWrap:"wrap",marginBottom:14}}>{PRESETS.map(p=><button key={p} className="preset" onClick={()=>{setSearchQuery(p);huntSingle(p)}} disabled={hunting||applying}>{p}</button>)}</div>
  <div style={{display:"flex",gap:10,marginBottom:18}}><input className="inp" placeholder="Or custom search..." value={searchQuery} onChange={e=>setSearchQuery(e.target.value)} style={{flex:1}} onKeyDown={e=>{if(e.key==="Enter")huntSingle(searchQuery)}}/><button className="btn bf" onClick={()=>huntSingle(searchQuery)} disabled={hunting||applying||!searchQuery.trim()} style={{minWidth:120}}>{hunting?<><span className="loader" style={{marginRight:8}}/>Hunting...</>:"🎯 Hunt"}</button></div>

  {huntStep&&<div style={{fontFamily:"'DM Sans'",fontSize:13,color:hunting?"#d4a853":"#10b981",marginBottom:14,animation:hunting?"pulse 1.5s infinite":"none"}}>{huntStep}</div>}
  {applyStep&&<div style={{fontFamily:"'DM Sans'",fontSize:13,color:applying?"#3b82f6":"#10b981",marginBottom:14,animation:applying?"pulse 1.5s infinite":"none"}}>{applyStep}</div>}

  {huntResults.length>0&&!hunting&&(<div>
    <div style={{display:"flex",gap:10,alignItems:"center",marginBottom:14,flexWrap:"wrap",padding:"12px 18px",background:"#ffffff06",borderRadius:10,border:"1px solid #ffffff0a"}}>
      <button className="btn bsend" onClick={applySelected} disabled={applying||!selectedCount} style={{fontSize:12}}>{applying?<><span className="loader" style={{marginRight:8}}/>Drafting...</>:`🚀 Apply to Selected (${selectedCount})`}</button>
      <div style={{height:20,width:1,background:"#ffffff15"}}/>
      <button className="btn bs" onClick={selectAllGo}>Select 🟢 GO only</button>
      <button className="btn bs" onClick={selectAllGoReview}>Select 🟢 + 🟡</button>
      <button className="btn bs" onClick={selectNone}>Deselect all</button>
      <span style={{fontFamily:"'DM Sans'",fontSize:12,color:"#7a7568",marginLeft:"auto"}}>{selectedCount} of {huntResults.length} selected</span>
    </div>

    <div style={{display:"grid",gap:10}}>{huntResults.map((j,i)=>(<div key={j.id} className="card" style={{borderLeft:`4px solid ${rc(j.route)}`,padding:"14px 20px",background:selected[i]?"#d4a85308":"#ffffff06"}}><div style={{display:"flex",alignItems:"center",gap:14}}>
      <div style={{cursor:"pointer",width:28,height:28,borderRadius:6,border:`2px solid ${selected[i]?"#10b981":"#ffffff30"}`,background:selected[i]?"#10b98120":"transparent",display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0,transition:"all .2s"}} onClick={()=>toggleSelect(i)}>{selected[i]&&<span style={{color:"#10b981",fontSize:16,fontWeight:700}}>✓</span>}</div>
      <div className="sr" style={{background:`${rc(j.route)}18`,color:rc(j.route),border:`2px solid ${rc(j.route)}40`}}>{j.matchScore}</div>
      <div style={{flex:1,minWidth:0}}><div style={{display:"flex",alignItems:"center",gap:8,flexWrap:"wrap"}}><span className="bg" style={{background:`${rc(j.route)}20`,color:rc(j.route)}}>{rl(j.route)}</span><span className="bg" style={{background:`${gc(j.ghostRisk)}20`,color:gc(j.ghostRisk)}}>Ghost:{j.ghostRisk}</span><span style={{fontFamily:"'DM Sans'",fontSize:11,color:"#7a7568"}}>{j.source||""}</span></div>
      <div style={{fontFamily:"'DM Sans'",fontSize:14,fontWeight:500,color:"#f2efe6",marginTop:5}}>{j.title||"—"}</div>
      <div style={{fontFamily:"'DM Sans'",fontSize:12.5,color:"#b0aa9e",marginTop:2}}>{j.company||"—"} • {j.location||"Dubai"}{j.salary&&j.salary!=="Not mentioned"?` • ${j.salary}`:""}</div>
      {j.description&&<div style={{fontFamily:"'DM Sans'",fontSize:11.5,color:"#8a8578",marginTop:3}}>{j.description}</div>}</div>
      <button className="btn bs" onClick={()=>setExpandedJob(expandedJob===i?null:i)}>{expandedJob===i?"▲":"▼"}</button>
    </div>{expandedJob===i&&(<div style={{marginTop:14,paddingTop:12,borderTop:"1px solid #ffffff0e"}}><div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10,marginBottom:12}}><div>{j.pros?.map((p,k)=><div key={k} style={{fontFamily:"'DM Sans'",fontSize:12,color:"#10b981",marginBottom:3}}>✓ {p}</div>)}</div><div>{j.cons?.map((c,k)=><div key={k} style={{fontFamily:"'DM Sans'",fontSize:12,color:"#ef4444",marginBottom:3}}>✗ {c}</div>)}{j.missing?.length>0&&<div style={{fontFamily:"'DM Sans'",fontSize:11,color:"#f59e0b",marginTop:4}}>Missing: {j.missing.join(", ")}</div>}</div></div><div style={{display:"flex",gap:8,flexWrap:"wrap"}}><button className="btn bf bs" onClick={()=>{setTab("writer");setWriterMode("resume");setWriterJob(j.description||j.title);setWriterCo(j.company||"")}}>✍️ Resume</button><button className="btn bf bs" onClick={()=>{setTab("writer");setWriterMode("cover");setWriterJob(j.description||j.title);setWriterCo(j.company||"")}}>📝 Cover</button><button className="btn bf bs" onClick={()=>{setTab("writer");setWriterMode("linkedin");setWriterCo(j.company||"");setWriterName(j.hiringManager||"")}}>🔗 DM</button></div></div>)}</div>))}</div>
  </div>)}</div>)}

  {/* ===== 📬 OUTBOX ===== */}
  {tab==="outbox"&&(<div className="anim"><h2 style={{fontSize:22,fontWeight:400,marginBottom:4}}>📬 Email Outbox</h2><p style={{fontFamily:"'DM Sans'",fontSize:12.5,color:"#7a7568",marginBottom:22}}>AI-drafted emails ready for your review. Edit anything, then hit Send → goes from your Gmail (kamranamu2@gmail.com).</p>
    {data.outbox.length===0&&<div className="card" style={{textAlign:"center",padding:40}}><p style={{fontFamily:"'DM Sans'",fontSize:14,color:"#7a7568"}}>No drafts yet. Run 🎯 Auto Hunt — emails auto-draft for every 🟢 GO job.</p></div>}
    <div style={{display:"grid",gap:14}}>
      {data.outbox.map(draft=>(<div key={draft.id} className="card" style={{borderLeft:`4px solid ${draft.status==="sent"?"#10b981":draft.status==="failed"?"#ef4444":"#3b82f6"}`}}>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:12}}>
          <div>
            <div style={{display:"flex",gap:8,alignItems:"center",marginBottom:6}}>
              <span className="bg" style={{background:draft.status==="sent"?"#10b98120":draft.status==="failed"?"#ef444420":"#3b82f620",color:draft.status==="sent"?"#10b981":draft.status==="failed"?"#ef4444":"#3b82f6"}}>{draft.status==="sent"?"✓ Sent":draft.status==="failed"?"✗ Failed":"Draft"}</span>
              <span className="bg" style={{background:"#10b98120",color:"#10b981"}}>Match: {draft.matchScore}</span>
              <span style={{fontFamily:"'DM Sans'",fontSize:11,color:"#7a7568"}}>{draft.date}</span>
            </div>
            <div style={{fontFamily:"'DM Sans'",fontSize:15,fontWeight:500,color:"#f2efe6"}}>{draft.position} — {draft.company}</div>
          </div>
          {draft.status==="draft"&&<button className="btn bs bd" onClick={()=>deleteDraft(draft.id)}>×</button>}
        </div>

        <div style={{display:"grid",gap:10}}>
          <div style={{display:"grid",gridTemplateColumns:"80px 1fr",gap:8,alignItems:"center"}}>
            <L>To</L>{editDraft===draft.id?<input className="inp" value={draft.to} onChange={e=>updateDraft(draft.id,"to",e.target.value)}/>:<div style={{fontFamily:"'DM Sans'",fontSize:13,color:"#b0aa9e"}}>{draft.to||"—"}</div>}
          </div>
          <div style={{display:"grid",gridTemplateColumns:"80px 1fr",gap:8,alignItems:"center"}}>
            <L>Subject</L>{editDraft===draft.id?<input className="inp" value={draft.subject} onChange={e=>updateDraft(draft.id,"subject",e.target.value)}/>:<div style={{fontFamily:"'DM Sans'",fontSize:13,color:"#e4e1d8",fontWeight:500}}>{draft.subject}</div>}
          </div>
          <div>
            <L>Body</L>
            {editDraft===draft.id?<textarea className="inp" rows={6} value={draft.body} onChange={e=>updateDraft(draft.id,"body",e.target.value)}/>:<div style={{fontFamily:"'DM Sans'",fontSize:13,color:"#ccc8be",lineHeight:1.7,whiteSpace:"pre-wrap",background:"#ffffff04",borderRadius:8,padding:14,marginTop:4,maxHeight:200,overflowY:"auto"}}>{draft.body}</div>}
          </div>
        </div>

        {draft.status==="draft"&&(<div style={{display:"flex",gap:8,marginTop:14}}>
          <button className="btn bs" onClick={()=>setEditDraft(editDraft===draft.id?null:draft.id)}>{editDraft===draft.id?"Done Editing":"✏️ Edit"}</button>
          <button className="btn bsend" onClick={()=>sendDraft(draft)} disabled={sending===draft.id||!draft.to}>
            {sending===draft.id?<><span className="loader" style={{marginRight:8}}/>Sending...</>:"📧 Send via Gmail"}
          </button>
          <button className="btn bs" onClick={()=>{navigator.clipboard.writeText(`To: ${draft.to}\nSubject: ${draft.subject}\n\n${draft.body}`);setCopied(draft.id);setTimeout(()=>setCopied(""),2000)}}>{copied===draft.id?"✓ Copied":"Copy"}</button>
        </div>)}
        {draft.status==="sent"&&<div style={{fontFamily:"'DM Sans'",fontSize:12,color:"#10b981",marginTop:10}}>✓ Sent on {draft.sentDate} via Gmail • Added to Applications tracker</div>}
      </div>))}
    </div>
  </div>)}

  {/* ANALYZER */}
  {tab==="analyzer"&&(<div className="anim"><h2 style={{fontSize:22,fontWeight:400,marginBottom:4}}>⚡ Paste & Analyze</h2><p style={{fontFamily:"'DM Sans'",fontSize:12.5,color:"#7a7568",marginBottom:20}}>Paste a specific job post for deep analysis.</p><textarea className="inp" rows={7} placeholder="Paste job description..." value={jobText} onChange={e=>setJobText(e.target.value)} style={{marginBottom:14}}/><button className="btn bf" onClick={analyzeManual} disabled={analyzing||!jobText.trim()}>{analyzing?<><span className="loader" style={{marginRight:8}}/>{analysisStep}</>:"Analyze"}</button>{analysisResult&&(<div style={{marginTop:24}} className="anim"><div style={{background:`${rc(analysisResult.route)}12`,border:`1px solid ${rc(analysisResult.route)}30`,borderRadius:12,padding:"16px 22px",display:"flex",alignItems:"center",gap:18,marginBottom:16}}><div className="sr" style={{background:`${rc(analysisResult.route)}18`,color:rc(analysisResult.route),border:`2px solid ${rc(analysisResult.route)}50`,fontSize:24}}>{analysisResult.match?.score||"?"}</div><div><div style={{fontFamily:"'DM Sans'",fontSize:16,fontWeight:600,color:rc(analysisResult.route)}}>{rl(analysisResult.route)}</div><div style={{fontFamily:"'DM Sans'",fontSize:12.5,color:"#b0aa9e",marginTop:3}}>Ghost: <span style={{color:gc(analysisResult.ghost?.risk)}}>{analysisResult.ghost?.risk}</span></div></div></div><div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:14}}><div className="card">{analysisResult.match?.reasons?.map((r,i)=><div key={i} style={{fontFamily:"'DM Sans'",fontSize:12,color:"#10b981",marginBottom:5}}>✓ {r}</div>)}{analysisResult.match?.missingSkills?.map((s,i)=><div key={i} style={{fontFamily:"'DM Sans'",fontSize:12,color:"#ef4444",marginBottom:3}}>✗ {s}</div>)}</div><div className="card">{analysisResult.ghost?.reasons?.map((r,i)=><div key={i} style={{fontFamily:"'DM Sans'",fontSize:12,color:"#b0aa9e",marginBottom:5}}>• {r}</div>)}</div></div><div style={{marginTop:14,display:"flex",gap:8,flexWrap:"wrap"}}><button className="btn bf bs" onClick={()=>{setTab("writer");setWriterMode("resume");setWriterJob(jobText)}}>✍️ Resume</button><button className="btn bf bs" onClick={()=>{setTab("writer");setWriterMode("cover");setWriterJob(jobText)}}>📝 Cover</button><button className="btn bf bs" onClick={()=>{setTab("writer");setWriterMode("email")}}>📧 Email</button></div></div>)}</div>)}

  {/* WRITER */}
  {tab==="writer"&&(<div className="anim"><h2 style={{fontSize:22,fontWeight:400,marginBottom:18}}>✍️ AI Writer</h2><div style={{display:"flex",gap:8,marginBottom:18,flexWrap:"wrap"}}>{[["resume","📄 Resume"],["cover","📝 Cover"],["linkedin","🔗 DM"],["email","📧 Email"],["followup","🔄 Follow-Up"]].map(([k,l])=><button key={k} className={`btn bs ${writerMode===k?"bf":""}`} onClick={()=>{setWriterMode(k);setWriterOut("")}}>{l}</button>)}</div><div style={{display:"grid",gap:12,marginBottom:14}}>{(writerMode==="resume"||writerMode==="cover")&&<div><L>Job Description</L><textarea className="inp" rows={4} value={writerJob} onChange={e=>setWriterJob(e.target.value)}/></div>}{writerMode!=="resume"&&<div style={{display:"grid",gridTemplateColumns:writerMode==="linkedin"?"1fr 1fr":"1fr",gap:10}}><div><L>Company</L><input className="inp" value={writerCo} onChange={e=>setWriterCo(e.target.value)}/></div>{writerMode==="linkedin"&&<div><L>Name</L><input className="inp" value={writerName} onChange={e=>setWriterName(e.target.value)}/></div>}</div>}{writerMode==="followup"&&<div><L>Position</L><input className="inp" value={writerTitle} onChange={e=>setWriterTitle(e.target.value)}/></div>}</div><button className="btn bf" onClick={generate} disabled={genning}>{genning?<><span className="loader" style={{marginRight:8}}/>Generating...</>:"Generate"}</button>{writerOut&&<div className="anim"><div className="outbox">{writerOut}</div><div style={{display:"flex",gap:10,marginTop:12}}><button className="btn bf bs" onClick={()=>copyText(writerOut,"w")}>{copied==="w"?"✓ Copied":"Copy"}</button><button className="btn bs" onClick={generate}>↻ Redo</button></div></div>}</div>)}

  {/* DASHBOARD */}
  {tab==="dashboard"&&(<div className="anim"><div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(120px,1fr))",gap:12,marginBottom:24}}>{[["Contacts",stats.total,"#64748b"],["Contacted",stats.contacted,"#3b82f6"],["Replied",stats.replied,"#06b6d4"],["Apps",stats.apps,"#8b5cf6"],["Interviews",stats.interviews,"#f59e0b"],["Offers",stats.offers,"#10b981"],["Analyzed",stats.analyzed,"#a78bfa"],["🟢 Go",stats.goJobs,"#10b981"],["📬 Drafts",stats.drafts,"#3b82f6"],["✉️ Sent",stats.sent,"#10b981"]].map(([l,v,c])=><div key={l} className="card" style={{textAlign:"center",padding:"18px 12px"}}><div style={{fontSize:26,fontWeight:300,color:c,lineHeight:1}}>{v}</div><div style={{fontFamily:"'DM Sans'",fontSize:10,color:"#7a7568",textTransform:"uppercase",letterSpacing:1.2,marginTop:6}}>{l}</div></div>)}</div><div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:16}}><div className="card"><h3 style={{fontSize:17,fontWeight:400,color:"#d4a853",marginBottom:14}}>Pipeline</h3>{STATUSES.map(st=>{const n=data.contacts.filter(c=>c.status===st).length;if(!n)return null;return(<div key={st} style={{display:"flex",alignItems:"center",gap:10,marginBottom:8}}><div style={{width:8,height:8,borderRadius:"50%",background:SC[st]}}/><div style={{fontFamily:"'DM Sans'",fontSize:12,color:"#b0aa9e",textTransform:"capitalize",flex:1}}>{st}</div><div style={{fontFamily:"'DM Sans'",fontSize:12,color:"#e4e1d8",fontWeight:500}}>{n}</div></div>)})}{!data.contacts.length&&<p style={{fontFamily:"'DM Sans'",fontSize:12,color:"#7a7568"}}>Run Auto Hunt to start!</p>}</div><div className="card"><h3 style={{fontSize:17,fontWeight:400,color:"#d4a853",marginBottom:14}}>Recent</h3>{data.analyzedJobs.slice(0,8).map(j=><div key={j.id} style={{display:"flex",alignItems:"center",gap:8,marginBottom:8}}><span className="bg" style={{background:`${rc(j.route)}20`,color:rc(j.route),minWidth:44,textAlign:"center"}}>{j.matchScore||"?"}</span><div style={{fontFamily:"'DM Sans'",fontSize:12,color:"#b0aa9e",flex:1,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{j.title||"—"} — {j.company||"—"}</div></div>)}</div></div></div>)}

  {/* CONTACTS */}
  {tab==="contacts"&&(<div className="anim"><div style={{display:"flex",justifyContent:"space-between",marginBottom:18,flexWrap:"wrap",gap:10}}><div style={{display:"flex",gap:8}}><input className="inp" placeholder="Search..." value={search} onChange={e=>setSearch(e.target.value)} style={{width:200}}/><select className="inp" value={fSt} onChange={e=>setFSt(e.target.value)} style={{width:140}}><option value="all">All</option>{STATUSES.map(s=><option key={s} value={s}>{s}</option>)}</select></div><button className="btn bf" onClick={()=>{setEditC(null);setShowCF(true)}}>+ Add</button></div><div style={{overflowX:"auto"}}><table><thead><tr><th>Name</th><th>Company</th><th>Role</th><th>Platform</th><th>Status</th><th>Actions</th></tr></thead><tbody>{fc.map(c=><tr key={c.id}><td style={{fontWeight:500,color:"#f2efe6"}}>{c.name}</td><td>{c.company}</td><td style={{color:"#b0aa9e"}}>{c.role}</td><td><span className="bg" style={{background:"#ffffff10"}}>{c.platform}</span></td><td><span className="bg" style={{background:`${SC[c.status]||"#666"}20`,color:SC[c.status]||"#999"}}>{c.status}</span></td><td><div style={{display:"flex",gap:5}}><button className="btn bs" onClick={()=>{setEditC(c);setShowCF(true)}}>Edit</button><button className="btn bs" onClick={()=>{setTab("writer");setWriterMode("linkedin");setWriterCo(c.company);setWriterName(c.name)}}>DM</button><button className="btn bs bd" onClick={()=>delC(c.id)}>×</button></div></td></tr>)}{!fc.length&&<tr><td colSpan={6} style={{textAlign:"center",padding:36,color:"#7a7568"}}>No contacts</td></tr>}</tbody></table></div></div>)}

  {/* APPLICATIONS */}
  {tab==="applications"&&(<div className="anim"><div style={{display:"flex",justifyContent:"space-between",marginBottom:18}}><h2 style={{fontSize:22,fontWeight:400}}>Applications</h2><button className="btn bf" onClick={()=>{setEditA(null);setShowAF(true)}}>+ Add</button></div><div style={{overflowX:"auto"}}><table><thead><tr><th>Position</th><th>Company</th><th>Date</th><th>Status</th><th>Notes</th><th>Actions</th></tr></thead><tbody>{data.applications.map(a=><tr key={a.id}><td style={{fontWeight:500,color:"#f2efe6"}}>{a.position}</td><td>{a.company}</td><td style={{color:"#7a7568",fontSize:11.5}}>{a.dateApplied}</td><td><span className="bg" style={{background:`${SC[a.status]||"#666"}20`,color:SC[a.status]||"#999"}}>{a.status}</span></td><td style={{color:"#7a7568",fontSize:11.5,maxWidth:200,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{a.notes||"—"}</td><td><div style={{display:"flex",gap:5}}><button className="btn bs" onClick={()=>{setEditA(a);setShowAF(true)}}>Edit</button><button className="btn bs" onClick={()=>{setTab("writer");setWriterMode("followup");setWriterCo(a.company);setWriterTitle(a.position)}}>Follow Up</button><button className="btn bs bd" onClick={()=>delA(a.id)}>×</button></div></td></tr>)}{!data.applications.length&&<tr><td colSpan={6} style={{textAlign:"center",padding:36,color:"#7a7568"}}>No apps yet</td></tr>}</tbody></table></div></div>)}

  {/* GUIDE */}
  {tab==="guide"&&(<div className="anim"><h2 style={{fontSize:22,fontWeight:400,marginBottom:20}}>Safe Outreach Guide</h2><div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:14}}>{TIPS.map(g=><div key={g.t} className="card"><h4 style={{fontSize:16,fontWeight:400,color:"#d4a853",marginBottom:10}}>{g.i} {g.t}</h4>{g.tips.map((t,i)=><div key={i} style={{fontFamily:"'DM Sans'",fontSize:12,color:"#b0aa9e",marginBottom:6}}>→ {t}</div>)}</div>)}</div></div>)}

  {tab==="settings"&&(<div className="anim"><h2 style={{fontSize:22,fontWeight:400,marginBottom:4}}>Settings</h2><p style={{fontFamily:"'DM Sans'",fontSize:12.5,color:"#7a7568",marginBottom:22}}>Add your API key to power AI features.</p><div className="card" style={{maxWidth:500}}><h4 style={{fontSize:15,fontWeight:500,color:"#d4a853",marginBottom:12}}>Anthropic API Key</h4><p style={{fontFamily:"'DM Sans'",fontSize:12.5,color:"#b0aa9e",marginBottom:12}}>Get from console.anthropic.com → API Keys → Create</p><input className="inp" type="password" placeholder="sk-ant-api03-..." defaultValue={getApiKey()} onChange={e=>setApiKey(e.target.value)} style={{marginBottom:12}}/><p style={{fontFamily:"'DM Sans'",fontSize:11,color:"#7a7568"}}>Stored locally only.</p></div><div className="card" style={{maxWidth:500,marginTop:16}}><h4 style={{fontSize:15,fontWeight:500,color:"#d4a853",marginBottom:12}}>Your Profile</h4><div style={{fontFamily:"'DM Sans'",fontSize:13,color:"#b0aa9e",lineHeight:1.8}}>Name: Kamran Malik<br/>Phone: +971 54 512 5390<br/>Email: kamranamu2@gmail.com<br/>Current: City Tower Real Estate</div></div></div>)}

  </div>
  {showCF&&<ContactForm item={editC} onSave={saveC} onClose={()=>{setShowCF(false);setEditC(null)}}/>}
  {showAF&&<AppForm item={editA} contacts={data.contacts} onSave={saveA} onClose={()=>{setShowAF(false);setEditA(null)}}/>}
  </div>);
}