declare const React: any;
declare const ReactDOM: any;
declare const AdminCatalog: any;
declare const CircleSecurityPanel: any;
declare const PrivacySecurityCenter: any;
declare const AdminSecurityGovernance: any;
declare namespace JSX { interface IntrinsicElements { [elemName: string]: any } interface ElementChildrenAttribute { children: {} } }

const h: (...args: any[]) => any = (type: any, props: any, ...children: any[]) => {
  if (typeof type === 'string') {
    props = {...props};
    if (type === 'option' && props.value === undefined && typeof children[0] === 'string') props.value = children[0];
    for (const key of ['placeholder', 'title', 'aria-label']) if (typeof props[key] === 'string') props[key] = (window as any).carebridgeTranslate(props[key]);
    const translateChild = (child: any): any => Array.isArray(child) ? child.map(translateChild) : (window as any).carebridgeTranslate(child);
    children = children.map(translateChild);
  }
  return React.createElement(type, props, ...children);
};

interface ZxcvbnResult { score: number }
declare global { interface Window { zxcvbn?: (password: string, userInputs?: string[]) => ZxcvbnResult } }
function passwordStrengthScore(password: string, name: string, email: string): number | null {
  if (!password || typeof window.zxcvbn !== 'function') return null;
  const inputs = [name, email, email.split('@')[0]].map(value => value.trim()).filter(Boolean);
  try { return window.zxcvbn(password, inputs).score; } catch (_error) { return null; }
}
type View = 'agent' | 'overview' | 'resources' | 'navigator' | 'knowledge' | 'circles' | 'logs' | 'privacy' | 'admin';
type Role = 'caregiver' | 'admin';
interface User { id: number; name: string; email: string; role: Role }
interface AuthSession { user: User; token: string }
interface AuthProviders { google: {enabled: boolean} }
interface Resource { id: number; name: string; type: string; city: string; address: string; description: string; phone: string; stage: string; verified: boolean; demo: boolean; source: string }
interface Guide { id: number; title: string; topic: string; stage: string; body: string; source: string; reviewed: boolean; demo: boolean }
interface CareTask { id: number; title: string; due_date: string; assigned_to: number | null; done: boolean }
interface CareLog { id: number; date: string; mood: string; meals: string; vitals: string; behaviors: string; activities: string; notes: string; created_by_name: string }
interface Member { id: number; name: string; email: string; role: string }
interface Circle { patient?: {age:number|null; background:string; needs:string; synthetic:boolean}|null; id: number; name: string; recipient_name: string; stage: string; created_by: number; members: Member[]; tasks: CareTask[]; logs: CareLog[] }
interface LogDraft {id:string; circle_id:number; recipient_name:string; date:string; notes:string}
interface Answer { documents?: Guide[]; conversation_id?: string; clarification_step?: number; carried_tool_result?: boolean; response_language?: string; tool_result?: any; translated_previous?: boolean; log_draft?: LogDraft; memory_saved?: boolean | null; context?: {stage:string; recipient_name?:string; log_count:number; log_dates:string[]} | null; answer: string; citations: { id: number; title: string; source: string; reviewed: boolean; demo: boolean }[]; mode: string; disclaimer: string }
interface Navigation { stage: string; need: string; resources: Resource[]; guides: Guide[]; notice: string }
interface Toast { message: string; type: 'error' | 'success' }
interface ChatMessage { documents?: Guide[]; clarification_step?: number; tool_replayed?: boolean; tool_language?: string; tool_result?: any; translated_previous?: boolean; log_draft?: LogDraft; who: 'user' | 'assistant'; text: string; citations?: Answer['citations']; mode?: string; context?: Answer['context']; memory_saved?: boolean | null }
interface DemoProfile {id:string; name:string; age:number; stage:string; needs:string; background:string}
const READABLE_TOOLS=['records','summary','facilities','compare','extract','translate_record'];
function associatedReadableTool(messages:ChatMessage[], index:number):any {
  const current=messages[index];
  if(!current || current.who!=='assistant')return undefined;
  if(current.tool_result && READABLE_TOOLS.includes(current.tool_result.tool))return current.tool_result;
  if(!current.translated_previous && !current.tool_replayed)return undefined;
  for(let i=index-1;i>=0;i--){const prior=messages[i];if(prior.who!=='assistant')continue;
    if(prior.tool_result && READABLE_TOOLS.includes(prior.tool_result.tool))return prior.tool_result;
    if(!prior.translated_previous&&!prior.tool_replayed)return undefined;
  }
  return undefined;
}
const TOOL_FIELDS:Record<string,Record<string,string>>={
  zh:{'Translation':'译文','Original record':'原始记录','Record ID':'记录编号','Identified needs:':'识别到的需求：','Most recent recorded observations; not a clinical summary or diagnosis.':'以下为近期记录，不是临床摘要或诊断。','Keyword matches from your question and selected records; not a diagnosis.':'根据问题和所选记录匹配的关键词，不构成诊断。','Counts reflect keyword mentions in at most 30 records, not symptom frequency or a clinical trend.':'计数只表示最多 30 条记录中关键词出现的次数，不代表症状频率或临床趋势。','Fictional and unverified listings are not real referrals. Verify current information independently.':'虚构和未核实的机构不是真实转介，请独立核实最新信息。',mood:'情绪',meals:'饮食',behaviors:'行为',activities:'活动',notes:'备注',sleep:'睡眠',communication:'沟通',repetition:'重复提问',bathing:'洗澡',eating:'饮食',safety:'安全',wandering:'走失',agitation:'焦躁',toileting:'如厕',support:'照护支持'},
  ms:{'Translation':'Terjemahan','Original record':'Rekod asal','Record ID':'ID rekod','Identified needs:':'Keperluan dikenal pasti:','Most recent recorded observations; not a clinical summary or diagnosis.':'Pemerhatian terkini yang direkodkan; bukan ringkasan klinikal atau diagnosis.','Keyword matches from your question and selected records; not a diagnosis.':'Padanan kata kunci daripada soalan dan rekod; bukan diagnosis.','Counts reflect keyword mentions in at most 30 records, not symptom frequency or a clinical trend.':'Kiraan menunjukkan sebutan dalam sehingga 30 rekod, bukan kekerapan gejala atau trend klinikal.','Fictional and unverified listings are not real referrals. Verify current information independently.':'Senarai rekaan dan belum disahkan bukan rujukan sebenar. Sahkan maklumat secara bebas.',mood:'Emosi',meals:'Makanan',behaviors:'Tingkah laku',activities:'Aktiviti',notes:'Catatan',sleep:'tidur',communication:'komunikasi',repetition:'soalan berulang',bathing:'mandi',eating:'makan',safety:'keselamatan',wandering:'merayau',agitation:'gelisah',toileting:'tandas',support:'sokongan'}
};

interface State {
  profiles: DemoProfile[]; profileId: string; tutorialCircleId: number | null; useLlm: boolean; conversationMode: 'auto' | 'chat' | 'tutorial'; view: View; user: User | null; resources: Resource[]; knowledge: Guide[]; circles: Circle[];
  activeCircleId: number | null; options: { cities: string[]; types: string[] }; busy: boolean;
  loginOpen: boolean; authMode: 'login' | 'register' | 'forgot' | 'reset'; authName: string; authEmail: string; authPassword: string;
  authProviders: AuthProviders; authError: string; authInfo: string; showPassword: boolean; resetToken: string; confirmPassword: string;
  mfaRequired: boolean; mfaToken: string; mfaCode: string;
  sidebarCollapsed: boolean; sidebarOpen: boolean; isMobile: boolean;
  search: string; city: string; resourceType: string; stageFilter: string; resourceDetail: Resource | null;
  navStage: string; navNeed: string; navResult: Navigation | null;
  chatQuestion: string; chatMessages: ChatMessage[]; chatLoading: boolean; clearChatConfirm: boolean;
  newCircleName: string; recipientName: string; circleStage: string; inviteEmail: string;
  taskName: string; taskDate: string; logDate: string; logMood: string; logMeals: string; logVitals: string; logBehaviors: string; logActivities: string; logNotes: string;
  adminOverview: any; toast: Toast | null; language: string;
}

const NAV: { view: View; icon: string; title: string; subtitle?: string }[] = [
  {view:'agent', icon:'sparkles', title:'Care Agent', subtitle:'Find personalised support'},
  {view:'overview', icon:'grid', title:'Overview', subtitle:'See your care dashboard'},
  {view:'resources', icon:'map', title:'Find Support', subtitle:'Search care services'},
  {view:'navigator', icon:'compass', title:'Care Navigator', subtitle:'Explore support by care stage'},
  {view:'knowledge', icon:'book', title:'Knowledge Assistant', subtitle:'Ask about caregiving'},
  {view:'circles', icon:'users', title:'Care Circles', subtitle:'Coordinate with your care team'},
  {view:'logs', icon:'clipboard', title:'Daily Care Logs', subtitle:'Record daily observations'},
];
const STAGES = ['Mild', 'Moderate', 'Severe'];
const NEEDS = ['General support','Finding services','Daily care','Safety at home','Caregiver wellbeing'];
const TODAY = new Date().toISOString().slice(0,10);
const DEMO_QUESTIONS:Record<string,string>={sleep:'My family member wakes repeatedly at night. What care can I try?',bathing:'My family member refuses bathing. How can I help?',repetition:'My family member asks the same question repeatedly. How should I respond?'};

const ICON_PATHS: Record<string, string[]> = {
  grid:['M3 3h7v7H3z','M14 3h7v7h-7z','M14 14h7v7h-7z','M3 14h7v7H3z'],
  map:['M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3V6z','M9 3v15','M15 6v15'],
  compass:['M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20','m16 8-3 5-5 3 3-5 5-3z'],
  book:['M4 19.5a2.5 2.5 0 0 1 2.5-2.5H20','M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z'],
  users:['M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2','M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8','M22 21v-2a4 4 0 0 0-3-3.87','M16 3.13a4 4 0 0 1 0 7.75'],
  clipboard:['M9 4h6v4H9z','M6 6H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-1','M8 13h8','M8 17h6'],
  shield:['M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z','m9 12 2 2 4-4'],
  search:['m21 21-4.3-4.3','M19 11a8 8 0 1 1-16 0 8 8 0 0 1 16 0'],
  heart:['M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8z'],
  chevron:['m9 18 6-6-6-6'],
  down:['m6 9 6 6 6-6'],
  arrow:['M5 12h14','m12 5 7 7-7 7'],
  plus:['M12 5v14','M5 12h14'],
  chat:['M21 11.5a8.4 8.4 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.4 8.4 0 0 1-3.8-.9L3 21l1.9-5.7a8.4 8.4 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.4 8.4 0 0 1 3.8-.9h.5a8.5 8.5 0 0 1 8 8v.5z'],
  clock:['M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20','M12 6v6l4 2'],
  check:['m5 12 4 4L19 6'],
  pin:['M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0z','M12 10a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5'],
  sparkles:['m12 3 1.9 5.8L20 11l-6.1 2.2L12 19l-1.9-5.8L4 11l6.1-2.2L12 3z','M19 19l1 2 1-2-1-2-1 2z'],
  bell:['M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9','M10 21h4'],
  menu:['M3 6h18','M3 12h18','M3 18h18'],
  panel:['M3 3h18v18H3z','M9 3v18','m15 9-3 3 3 3'],
  moon:['M20.9 13A9 9 0 0 1 11 3.1 9 9 0 1 0 20.9 13z'],
  eye:['M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12','M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6'],
  logout:['M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4','m16 17 5-5-5-5','M21 12H9'],
  settings:['M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6','M19.4 15a2 2 0 0 0 .4 2.2l-2.6 2.6A2 2 0 0 0 15 19.4a2 2 0 0 0-6 0 2 2 0 0 0-2.2.4l-2.6-2.6A2 2 0 0 0 4.6 15a2 2 0 0 0 0-6 2 2 0 0 0-.4-2.2l2.6-2.6A2 2 0 0 0 9 4.6a2 2 0 0 0 6 0 2 2 0 0 0 2.2-.4l2.6 2.6A2 2 0 0 0 19.4 9a2 2 0 0 0 0 6'],
  file:['M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z','M14 2v6h6','M8 13h8','M8 17h8'],
  activity:['M3 12h4l3-8 4 16 3-8h4'],
  calendar:['M8 2v4','M16 2v4','M3 10h18','M5 4h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z'],
  info:['M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20','M12 11v5','M12 7h.01'],
  close:['M18 6 6 18','m6 6 12 12'],
  building:['M4 22V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v18','M17 9h3a2 2 0 0 1 2 2v11','M2 22h20','M8 6h5','M8 10h5','M8 14h5','M8 18h5'],
};
function Icon(p: { name: string; size?: number; className?: string }): any {
  return <svg className={p.className || ''} width={p.size || 19} height={p.size || 19} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{(ICON_PATHS[p.name] || ICON_PATHS.grid).map((d, i) => <path key={i} d={d} />)}</svg>;
}
function GoogleIcon(): any {return <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><path fill="#4285F4" d="M21.6 12.23c0-.71-.06-1.39-.18-2.05H12v3.88h5.38a4.6 4.6 0 0 1-2 3.02v2.51h3.24c1.9-1.75 2.98-4.33 2.98-7.36z"/><path fill="#34A853" d="M12 22c2.7 0 4.96-.9 6.62-2.41l-3.24-2.51c-.9.6-2.05.97-3.38.97-2.6 0-4.8-1.76-5.59-4.12H3.07v2.59A10 10 0 0 0 12 22z"/><path fill="#FBBC05" d="M6.41 13.93a6 6 0 0 1 0-3.86V7.48H3.07a10 10 0 0 0 0 9.04z"/><path fill="#EA4335" d="M12 5.95c1.47 0 2.79.5 3.83 1.51l2.87-2.87A9.6 9.6 0 0 0 12 2a10 10 0 0 0-8.93 5.48l3.34 2.59C7.2 7.71 9.4 5.95 12 5.95z"/></svg>;}

function Notice(p: { children: any; kind?: string }): any { return <div className={'notice '+(p.kind || '')}><Icon name="info" size={18}/><div>{p.children}</div></div> }
function Badge(p: { children: any; variant?: string }): any {return <span className={'badge '+(p.variant || '')}>{p.children}</span>}
function Heading(p: { eyebrow?: string; title: string; subtitle?: string; action?: any }): any {
  return <div className="page-heading"><div><div className="eyebrow">{p.eyebrow || 'CAREBRIDGE PLATFORM'}</div><h1>{p.title}</h1>{p.subtitle && <p>{p.subtitle}</p>}</div>{p.action}</div>
}
class CollapsiblePanel extends React.Component {
  declare props: {id:string; title:string; className?:string; children?:any};
  state:{collapsed:boolean};
  constructor(props:any){super(props);this.state={collapsed:localStorage.getItem('carebridge_panel_'+props.id)==='true'}}
  toggle(){const collapsed=!this.state.collapsed;localStorage.setItem('carebridge_panel_'+this.props.id,String(collapsed));this.setState({collapsed})}
  render():any {return <section className={'panel collapsible-panel '+(this.props.className||'')+(this.state.collapsed?' is-collapsed':'')}><button type="button" className="panel-toggle" aria-expanded={!this.state.collapsed} aria-controls={this.props.id+'-content'} title={this.state.collapsed?'Expand panel':'Collapse panel'} onClick={()=>this.toggle()}><strong>{this.props.title}</strong><Icon name="down" size={18}/></button><div id={this.props.id+'-content'} className="panel-content" hidden={this.state.collapsed}>{this.props.children}</div></section>}
}
function Empty(p: { icon?: string; title: string; detail: string }): any {
  return <div className="empty"><div className="empty-icon"><Icon name={p.icon || 'search'} size={28}/></div><h3>{p.title}</h3><p>{p.detail}</p></div>
}
function Field(p: { label: string; children: any; key?:any }): any {return <label className="form-field"><span>{p.label}</span>{p.children}</label>}
function SectionTitle(p: {title:string; label?:string; action?:any}): any {return <div className="section-title"><div><h2>{p.title}</h2>{p.label && <p>{p.label}</p>}</div>{p.action}</div>}
function ResourceTile(p: { r: Resource; open: (r:Resource)=>void; key?: any }): any {
  const r=p.r;
  return <article className="resource-card"><div className="resource-top"><div className="resource-icon"><Icon name={r.type==='Clinic'?'activity':r.type==='Day Care'?'heart':r.type==='Home Care'?'shield':r.type==='Respite Care'?'clock':'users'} size={24}/></div><Badge variant={r.verified ? 'verified' : 'demo'}>{r.verified?'Verified':'Community listing'}</Badge></div><div className="resource-type">{r.type}</div><h3>{r.name}</h3><p className="clamp-2">{r.description}</p><div className="resource-bottom"><span><Icon name="pin" size={15}/> {r.city}</span><button className="link-btn" onClick={()=>p.open(r)}>View details <Icon name="arrow" size={15}/></button></div></article>
}
async function api<T=any>(path: string, method: string='GET', body?: any): Promise<T> {
  const token = localStorage.getItem('carebridge_token');
  const res = await fetch('/api'+path,{method,credentials:'same-origin',headers:{'Content-Type':'application/json', ...(token?{'Authorization':'Bearer '+token}:{})},body:body===undefined?undefined:JSON.stringify(body)});
  const payload = await res.json().catch(()=>({}));
  if(!res.ok) throw Error(typeof payload.detail==='string'?payload.detail:'Request failed ('+res.status+')');
  return payload as T;
}


class CareLogDraftCard extends React.Component {
  props:any;
  state:any; constructor(props:any){super(props);this.state={date:props.draft.date, notes:props.draft.notes, busy:false, saved:false, error:''};}
  async confirm(){
    this.setState({busy:true,error:''});
    try {await api('/agent/care-log-drafts/'+encodeURIComponent(this.props.draft.id)+'/confirm','POST',{date:this.state.date,notes:this.state.notes});
      this.setState({busy:false,saved:true});this.props.onRefresh();}
    catch(e:any){this.setState({busy:false,error:e.message})}
  }
  render():any {return <div className="agent-item"><strong>Care record draft</strong><p>{this.props.draft.recipient_name}</p><p>Check the date and edit the observation before saving.</p>
    <Field label="Observation date"><input type="date" value={this.state.date} onChange={(e:any)=>this.setState({date:e.target.value})} disabled={this.state.saved}/></Field>
    <Field label="Observation"><textarea rows={3} value={this.state.notes} onChange={(e:any)=>this.setState({notes:e.target.value})} disabled={this.state.saved}/></Field>
    {this.state.error&&<Notice kind="warning">{this.state.error}</Notice>}
    {this.state.saved?<p>Care record saved.</p>:<button className="btn btn-primary small" onClick={()=>this.confirm()} disabled={this.state.busy||!this.state.notes.trim()}>Confirm and save record</button>}
  </div>}
}


class ChatToolResult extends React.Component {
  props:any;
  state:any={busy:false,notice:'',error:'',appointment:null};
  async confirmTask(){const draft=this.props.result.draft;if(!draft)return;this.setState({busy:true,error:''});
    try{const result=await api('/agent/drafts/'+encodeURIComponent(draft.id)+'/confirm','POST',{});this.setState({busy:false,notice:result.already_confirmed?'Task was already added.':'Task added to your care circle.'});this.props.onRefresh()}
    catch(e:any){this.setState({busy:false,error:e.message})}}
  async save(id:string,rating?:string){try{await api(rating?'/agent/feedback':'/agent/favorites','POST',rating?{kind:'resource',item_id:String(id),rating}:{kind:'resource',item_id:String(id)});this.setState({notice:rating?'Feedback saved.':'Saved to favorites.'})}catch(e:any){this.setState({error:e.message})}}
  async prepare(id:number){this.setState({busy:true,error:''});try{const result=await api('/agent/run','POST',{question:'Prepare appointment questions',action:'appointment',resource_id:id});this.setState({busy:false,appointment:result})}catch(e:any){this.setState({busy:false,error:e.message})}}
  render():any{const r=this.props.result;const labels=TOOL_FIELDS[this.props.language]||{};return <div className="agent-tool-result">
    {r.notice&&<p>{labels[r.notice]||r.notice}</p>}{this.state.notice&&<Notice>{this.state.notice}</Notice>}{this.state.error&&<Notice kind="warning">{this.state.error}</Notice>}
    {r.detected_needs?.length>0&&!r.selected_fields?.length&&<p><strong>{labels['Identified needs:']||'Identified needs:'} </strong>{r.detected_needs.map((need:string)=>labels[need]||need).join(', ')}</p>}
    {r.needs_location&&<p>Choose a city to narrow the results.</p>}
    {r.comparison&&<div className="agent-item"><strong>Recorded mentions, not a diagnosis</strong><p>{r.comparison.previous_start} → {r.comparison.current_start}: {r.comparison.previous_logs} logs</p><p>{r.comparison.current_start} → {r.comparison.current_end}: {r.comparison.current_logs} logs</p><p>Previous: {JSON.stringify(r.comparison.previous_mentions)}</p><p>Current: {JSON.stringify(r.comparison.current_mentions)}</p></div>}
    {r.draft&&<div className="agent-item"><strong>Task draft: {r.draft.title}</strong><p>{r.draft.due_date||'No due date'}</p><button className="btn btn-primary small" disabled={this.state.busy} onClick={()=>this.confirmTask()}>Confirm and add task</button></div>}
    {r.items?.map((item:any,i:number)=><div className="agent-item" key={item.id||item.date||i}><strong>{item.title||item.name||item.date}</strong>
      {item.type&&<p>{item.city} · {item.type} · {item.stage}</p>}{item.demo!==undefined&&<p><Badge variant={item.verified?'verified':'demo'}>{item.verified?'Verified partner':'Directory listing'}</Badge></p>}
      {item.reason&&<p>{item.reason}</p>}{item.description&&<p>{item.description}</p>}{item.date&&item.id&&<small>{labels['Record ID']||'Record ID'}: #{item.id}</small>}
      {item.date&&!item.translated&&<div>{['mood','meals','behaviors','activities','notes'].filter(k=>item[k]).map(k=><p key={k}><strong>{labels[k]||k}: </strong>{item[k]}</p>)}</div>}
      {item.translated&&<div><strong>{labels['Translation']||'Translation'}</strong>{Object.keys(item.translated).map(k=><p key={k}><strong>{labels[k]||k}: </strong>{item.translated[k]}</p>)}<details><summary>{labels['Original record']||'Original record'}</summary>{Object.keys(item.original).map(k=><p key={k}><strong>{labels[k]||k}: </strong>{item.original[k]}</p>)}</details></div>}
      {item.phone&&<p>{item.phone}</p>}{item.address&&<p>{item.address}</p>}{item.source&&(/^https:\/\//.test(item.source)?<a href={item.source} target="_blank" rel="noopener noreferrer">Read original source ↗</a>:<p>{item.source}</p>)}
      {r.tool==='facilities'&&<div className="agent-item-actions"><button className="btn btn-outline micro" onClick={()=>this.save(item.id)}>Save</button><button className="btn btn-outline micro" onClick={()=>this.save(item.id,'helpful')}>Helpful</button><button className="btn btn-outline micro" onClick={()=>this.save(item.id,'not_helpful')}>Not helpful</button><button className="btn btn-outline micro" onClick={()=>this.prepare(item.id)}>Prepare appointment questions</button></div>}
    </div>)}
    {r.items?.length===0&&!r.draft&&!r.comparison&&r.tool!=='extract'&&!r.selected_fields?.length&&<p>No matching items found.</p>}
    {this.state.appointment&&<div className="agent-item"><p>{this.state.appointment.notice}</p>{this.state.appointment.items?.map((item:any)=><div key={item.id}><strong>{item.name}</strong>{item.phone&&<p>{item.phone}</p>}{item.address&&<p>{item.address}</p>}{item.questions?.map((q:string,i:number)=><p key={i}>• {q}</p>)}</div>)}</div>}
  </div>}
}

class LogHistoryEntry extends React.Component {
  props:any;
  state:any; constructor(props:any){super(props);this.state={editing:false,busy:false,error:'',date:props.log.date,mood:props.log.mood,meals:props.log.meals,vitals:props.log.vitals,behaviors:props.log.behaviors,activities:props.log.activities,notes:props.log.notes};}
  async save(){const {date,mood,meals,vitals,behaviors,activities,notes}=this.state;this.setState({busy:true,error:''});
    try{await api('/care-logs/'+this.props.log.id,'PATCH',{date,mood,meals,vitals,behaviors,activities,notes});this.setState({editing:false,busy:false});this.props.onRefresh()}
    catch(e:any){this.setState({busy:false,error:e.message})}}
  render():any{const l=this.props.log;if(this.state.editing)return <div className="log-entry"><strong>Edit care record</strong>
    <Field label="Date"><input type="date" value={this.state.date} onChange={(e:any)=>this.setState({date:e.target.value})}/></Field>
    {([['mood','General mood'],['meals','Meals & hydration'],['vitals','Vitals'],['behaviors','Behaviour observations'],['activities','Daily activities'],['notes','Additional notes']] as [string,string][]).map(([key,label])=><Field label={label} key={key}><textarea rows={2} value={this.state[key]} onChange={(e:any)=>this.setState({[key]:e.target.value})}/></Field>)}
    {this.state.error&&<Notice kind="warning">{this.state.error}</Notice>}<button className="btn btn-primary small" disabled={this.state.busy} onClick={()=>this.save()}>Save changes</button> <button className="btn btn-outline small" onClick={()=>this.setState({editing:false,date:l.date,mood:l.mood,meals:l.meals,vitals:l.vitals,behaviors:l.behaviors,activities:l.activities,notes:l.notes})}>Cancel</button></div>;
   return <div className="log-entry"><div className="log-entry-head"><div className="log-date-icon"><Icon name="calendar" size={18}/></div><div><strong>{l.date}</strong><small>By {l.created_by_name}</small></div><Badge variant="neutral">{l.mood||'No mood'}</Badge></div>
   {l.meals&&<p><strong>Meals:</strong> {l.meals}</p>}{l.vitals&&<p><strong>Vitals:</strong> {l.vitals}</p>}{l.behaviors&&<p><strong>Behaviours:</strong> {l.behaviors}</p>}{l.activities&&<p><strong>Activities:</strong> {l.activities}</p>}{l.notes&&<p><strong>Notes:</strong> {l.notes}</p>}
   <button className="btn btn-outline small" onClick={()=>this.setState({editing:true,date:l.date,mood:l.mood,meals:l.meals,vitals:l.vitals,behaviors:l.behaviors,activities:l.activities,notes:l.notes})}>Edit record</button></div>}
}

class AgentPanel extends React.Component {
  props:any;
  state:any = {question:'', action:'auto', circleId:'', city:'', service:'', dueDate:'', result:null, busy:false, error:'', notice:''};
  async run(resourceId?:number) {
    if(!this.props.user){this.props.onLogin();return}
    const question=this.state.question.trim() || (resourceId?'Appointment preparation':'');
    if(!question){this.setState({error:'Enter a question or request first.'});return}
    this.setState({busy:true,error:'',notice:''});
    try {
      const result=await api('/agent/run','POST',{question,action:resourceId?'appointment':this.state.action,
        circle_id:this.state.circleId?Number(this.state.circleId):null,city:this.state.city,service_type:this.state.service,
        due_date:this.state.dueDate,resource_id:resourceId||null,language:localStorage.getItem('carebridge_language')||'en'});
      this.setState({result,busy:false});
    } catch(e:any){this.setState({busy:false,error:e.message})}
  }
  async favorites(){this.setState({busy:true,error:'',notice:''});try{const items=await api('/agent/favorites');this.setState({busy:false,result:{tool:'favorites',items,notice:'Saved items are private to your account.'}})}catch(e:any){this.setState({busy:false,error:e.message})}}
  async confirm(){const draft=this.state.result?.draft;if(!draft)return;this.setState({busy:true,error:''});try{const r=await api('/agent/drafts/'+encodeURIComponent(draft.id)+'/confirm','POST',{});this.setState({busy:false,notice:r.already_confirmed?'Task was already added.':'Task added to your care circle.'});this.props.onRefresh()}catch(e:any){this.setState({busy:false,error:e.message})}}
  async save(kind:string,id:string,rating?:string){try{await api(rating?'/agent/feedback':'/agent/favorites','POST',rating?{kind,item_id:String(id),rating}:{kind,item_id:String(id)});this.setState({notice:rating?'Feedback saved.':'Saved to favorites.'})}catch(e:any){this.setState({error:e.message})}}
  render():any {const {user,circles}=this.props;const {question,action,circleId,city,service,dueDate,result,busy,error,notice}=this.state;
   if(!user)return <div className="page"><Heading eyebrow="PERSONALISED SUPPORT" title="Care Agent" subtitle="Find care guidance and coordinate support."/><div className="panel lock-panel"><h2>Sign in to use Care Agent</h2><p>Your selected care circle is accessed only with membership.</p><button className="btn btn-primary" onClick={this.props.onLogin}>Sign in</button></div></div>;
   return <div className="page agent-page"><Heading eyebrow="PERSONALISED SUPPORT" title="Care Agent" subtitle="Ask about care, explore services and organise tasks."/>
    <Notice kind="warning">Demo only: resources may be fictional or unverified. This assistant does not diagnose or arrange appointments.</Notice>
    <div className="agent-grid"><div className="panel agent-form"><SectionTitle title="What would you like help with?" label="Choose a tool or let the assistant select one."/>
     <Field label="Care circle (optional)"><select value={circleId} onChange={(e:any)=>this.setState({circleId:e.target.value,result:null})}><option value="">No care records</option>{circles.map((c:Circle)=><option key={c.id} value={c.id}>{c.name}</option>)}</select></Field>
     <Field label="Assistant tool"><select value={action} onChange={(e:any)=>this.setState({action:e.target.value,result:null})}><option value="auto">Automatic</option><option value="extract">Identify needs</option><option value="records">Recent care records</option><option value="summary">Summarise records</option><option value="compare">Compare recent records</option><option value="tutorials">Find care tutorials</option><option value="facilities">Find care services</option><option value="task">Prepare a care task</option><option value="appointment">Prepare appointment questions</option></select></Field>
     <Field label={action==='task'?'Task title':'Question or request'}><textarea rows={3} value={question} onChange={(e:any)=>this.setState({question:e.target.value})} placeholder="For example: find day care in Kuala Lumpur"/></Field>
     <div className="form-grid-two"><Field label="City (optional)"><input value={city} onChange={(e:any)=>this.setState({city:e.target.value})} placeholder="e.g. Kuala Lumpur"/></Field><Field label="Service type (optional)"><select value={service} onChange={(e:any)=>this.setState({service:e.target.value})}><option value="">All types</option>{['Clinic','Day Care','Community Support','Home Care','Respite Care'].map(v=><option value={v} key={v}>{v}</option>)}</select></Field></div>
     {action==='task'&&<Field label="Due date (optional)"><input type="date" value={dueDate} onChange={(e:any)=>this.setState({dueDate:e.target.value})}/></Field>}
     <button className="btn btn-primary wide" disabled={busy} onClick={()=>this.run()}>{busy?'Please wait...':'Find support'} <Icon name="arrow" size={16}/></button>
     <button className="btn btn-outline wide" disabled={busy} onClick={()=>this.favorites()}>View saved items</button><p className="agent-footnote">Selected care records stay on this server. Keywords are not a diagnosis.</p></div>
    <div className="panel agent-results"><SectionTitle title="Assistant results" label="Sources and matching details are shown below."/>{error&&<Notice kind="warning">{error}</Notice>}{notice&&<Notice>{notice}</Notice>}
     {!result&&<Empty icon="sparkles" title="Start with a question" detail="Ask about care needs, resources or your care circle."/>}
     {result&&<div><div className="agent-tags"><Badge variant="neutral">{result.tool}</Badge>{result.context&&<Badge variant="neutral">Care stage: {result.context.stage} · {result.context.log_count} logs</Badge>}</div><p className="agent-notice">{result.notice}</p>
      {result.detected_needs?.length>0&&<p><strong>Identified needs: </strong>{result.detected_needs.join(', ')}</p>}
      {result.needs_location&&<p>Choose a city to narrow the results.</p>}{result.service_inferred&&<p>Suggested service filter: {result.service_type} · based on keywords, not a diagnosis.</p>}
      {result.comparison&&<div className="agent-item"><strong>Recorded mentions, not a diagnosis</strong><p>{result.comparison.previous_start} → {result.comparison.current_start}: {result.comparison.previous_logs} logs</p><p>{result.comparison.current_start} → {result.comparison.current_end}: {result.comparison.current_logs} logs</p><p>Previous: {JSON.stringify(result.comparison.previous_mentions)}</p><p>Current: {JSON.stringify(result.comparison.current_mentions)}</p></div>}
      {result.draft&&<div className="agent-item"><strong>Task draft: {result.draft.title}</strong><p>{result.draft.due_date||'No due date'}</p><button className="btn btn-primary small" disabled={busy} onClick={()=>this.confirm()}>Confirm and add task</button></div>}
      {result.items?.map((item:any,i:number)=><div className="agent-item" key={item.id||item.date||i}>
       <strong>{item.title||item.name||item.date}</strong>{item.type&&<p>{item.city} · {item.type} · {item.stage}</p>}
       {item.demo!==undefined&&item.kind!=='tutorial'&&<p><Badge variant={item.verified?'verified':'demo'}>{item.verified?'Verified partner':'Directory listing'}</Badge></p>}
       {item.reason&&<p>{item.reason}</p>}{item.description&&<p>{item.description}</p>}{item.steps?.map((step:string,n:number)=><p key={n}>{step}</p>)}{item.seek_help&&<p><strong>When to seek help:</strong> {item.seek_help}</p>}
       {item.date&&<div>{['mood','meals','behaviors','activities','notes'].filter(k=>item[k]).map(k=><p key={k}><strong>{k}: </strong>{item[k]}</p>)}</div>}
       {item.phone&&<p>{item.phone}</p>}{item.address&&<p>{item.address}</p>}{item.questions?.map((q:string,n:number)=><p key={n}>• {q}</p>)}
       {item.source&&(/^https:\/\//.test(item.source)?<a href={item.source} target="_blank" rel="noopener noreferrer">Read original source ↗</a>:<p>{item.source}</p>)}
       {(result.tool==='facilities'||result.tool==='tutorials')&&<div className="agent-item-actions"><button className="btn btn-outline micro" onClick={()=>this.save(result.tool==='facilities'?'resource':'tutorial',item.id)}>Save</button><button className="btn btn-outline micro" onClick={()=>this.save(result.tool==='facilities'?'resource':'tutorial',item.id,'helpful')}>Helpful</button><button className="btn btn-outline micro" onClick={()=>this.save(result.tool==='facilities'?'resource':'tutorial',item.id,'not_helpful')}>Not helpful</button>{result.tool==='facilities'&&<button className="btn btn-outline micro" onClick={()=>this.run(item.id)}>Prepare appointment questions</button>}</div>}
      </div>)}
      {result.tool!=='conversation'&&result.items?.length===0&&!result.draft&&!result.comparison&&result.tool!=='extract'&&<p className="muted">No matching items found.</p>}
     </div>}
    </div></div></div>
  }
}

class App extends React.Component {
  state: State = {
    profiles:[], profileId:'', tutorialCircleId:null, useLlm:true, conversationMode:'auto', view:'overview', user:null, resources:[], knowledge:[], circles:[], activeCircleId:null,
    options:{cities:[],types:[]}, busy:false, loginOpen:false, authMode:'login', authName:'', authEmail:'', authPassword:'',
    authProviders:{google:{enabled:false}}, authError:'', authInfo:'', showPassword:false, resetToken:'', confirmPassword:'',
    mfaRequired:false, mfaToken:'', mfaCode:'',
    sidebarCollapsed:localStorage.getItem('carebridge_sidebar_collapsed')==='true', sidebarOpen:false, isMobile:window.matchMedia('(max-width:650px)').matches,
    search:'',city:'',resourceType:'',stageFilter:'',resourceDetail:null,
    navStage:'Mild',navNeed:'General support',navResult:null,
    chatQuestion:'',chatMessages:[{who:'assistant',text:'Hello! I can help you find relevant information from the caregiving knowledge base. Ask about daily routines, home safety, communication or caregiver support.'}],chatLoading:false,clearChatConfirm:false,
    newCircleName:'',recipientName:'',circleStage:'Mild',inviteEmail:'',
    taskName:'',taskDate:'',logDate:TODAY,logMood:'Calm',logMeals:'',logVitals:'',logBehaviors:'',logActivities:'',logNotes:'',
    adminOverview:null,toast:null,language:localStorage.getItem('carebridge_language') || 'en'
  };
  historyKey(user:User|null, circleId:number|null, profileId:string):string { return 'carebridge_history_'+(user?user.id:'guest')+'_'+(circleId?'circle_'+circleId:profileId?'demo_'+profileId:'general') }
  private chatSessions:Record<string,string>={};
  conversationId():string {
    const key=this.historyKey(this.state.user,this.state.tutorialCircleId,this.state.profileId)+':conversation';
    if(this.chatSessions[key])return this.chatSessions[key];
    try{const existing=sessionStorage.getItem(key);if(existing&&/^[a-f0-9]{32}$/.test(existing)){this.chatSessions[key]=existing;return existing}}catch(_e){}
    const bytes=new Uint8Array(16);window.crypto.getRandomValues(bytes);const id=Array.from(bytes).map(n=>n.toString(16).padStart(2,'0')).join('');
    this.chatSessions[key]=id;try{sessionStorage.setItem(key,id)}catch(_e){}return id;
  }
  async clearChat(){
    if(this.state.chatLoading)return;
    const historyKey=this.historyKey(this.state.user,this.state.tutorialCircleId,this.state.profileId);
    const key=historyKey+':conversation';const id=this.conversationId();
    this.setState({chatLoading:true});
    try{
      await api('/knowledge/conversations/'+encodeURIComponent(id),'DELETE');
      delete this.chatSessions[key];
      try{sessionStorage.removeItem(historyKey);sessionStorage.removeItem(key)}catch(_e){}
      this.setState({chatMessages:[],chatQuestion:'',chatLoading:false,clearChatConfirm:false});
    }catch(e:any){this.setState({chatLoading:false});this.showToast(e.message,'error')}
  }
  loadHistory(user:User|null,circleId:number|null,profileId:string):ChatMessage[] { try {const raw=sessionStorage.getItem(this.historyKey(user,circleId,profileId));const data=raw?JSON.parse(raw):[];return Array.isArray(data)?data.filter((m:any)=>m && (m.who==='user'||m.who==='assistant') && typeof m.text==='string').slice(-30):[]} catch(_e){return []} }
  private authFocusReturn: HTMLElement | null = null;
  private consumeResetFragment = () => {
    const resetToken=new URLSearchParams(window.location.hash.slice(1)).get('reset-password');
    if(resetToken){
      window.history.replaceState({},'',window.location.pathname+window.location.search);
      const valid=/^[A-Za-z0-9_-]{43}$/.test(resetToken);
      this.setState({loginOpen:true,authMode:'reset',authPassword:'',confirmPassword:'',authInfo:'',resetToken:valid?resetToken:'',authError:valid?'':'This reset link is invalid or has expired. Request a new link.'});
    }
  };
  private viewportChange = () => this.setState({isMobile:window.matchMedia('(max-width:650px)').matches,sidebarOpen:false});
  private restoreFromProvider = (e:PageTransitionEvent) => {if(e.persisted)this.setState({busy:false})};
  private keyboardNavigation = (e:KeyboardEvent) => {
    if(e.key==='Escape'){if(this.state.loginOpen)this.closeAuth();else if(this.state.sidebarOpen){this.setState({sidebarOpen:false});document.getElementById('sidebar-toggle')?.focus();}}
    const dialog=document.querySelector(this.state.loginOpen?'.auth-modal':'.sidebar-open .sidebar');
    if(e.key==='Tab' && dialog){const controls=Array.from(dialog.querySelectorAll<HTMLElement>('button:not(:disabled),input,select,a[href],summary')).filter(el=>el.getClientRects().length>0);const first=controls[0],last=controls[controls.length-1];if(e.shiftKey&&document.activeElement===first){e.preventDefault();last?.focus()}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first?.focus()}}
  };
  componentDidUpdate(_previousProps:any, previous:State) {
    if(previous.user?.id===this.state.user?.id && previous.tutorialCircleId===this.state.tutorialCircleId && previous.profileId===this.state.profileId && previous.chatMessages!==this.state.chatMessages){try{sessionStorage.setItem(this.historyKey(this.state.user,this.state.tutorialCircleId,this.state.profileId),JSON.stringify(this.state.chatMessages.slice(-30)))}catch(_e){}}
    if(!previous.loginOpen&&this.state.loginOpen){this.authFocusReturn=document.activeElement as HTMLElement;requestAnimationFrame(()=>(document.getElementById('auth-email')||document.getElementById('auth-password'))?.focus())}
    if((previous.authMode!==this.state.authMode||previous.mfaRequired!==this.state.mfaRequired)&&this.state.loginOpen)requestAnimationFrame(()=>(document.getElementById('auth-mfa-code')||document.getElementById('auth-email')||document.getElementById('auth-password'))?.focus());
    if(previous.loginOpen&&!this.state.loginOpen){this.authFocusReturn?.focus()}
    if(!previous.sidebarOpen&&this.state.sidebarOpen){requestAnimationFrame(()=>document.getElementById('sidebar-toggle')?.focus())}
    document.body.style.overflow=this.state.loginOpen||this.state.sidebarOpen?'hidden':'';
  }
  componentWillUnmount(){window.removeEventListener('resize',this.viewportChange);window.removeEventListener('keydown',this.keyboardNavigation);window.removeEventListener('pageshow',this.restoreFromProvider);window.removeEventListener('hashchange',this.consumeResetFragment);document.body.style.overflow=''}
  async componentDidMount() {
    this.consumeResetFragment();
    window.addEventListener('resize',this.viewportChange);window.addEventListener('keydown',this.keyboardNavigation);window.addEventListener('pageshow',this.restoreFromProvider);window.addEventListener('hashchange',this.consumeResetFragment);
    await this.refreshPublic();
    try {const authProviders=await api<AuthProviders>('/auth/providers');this.setState({authProviders})}catch(_e){}
    const params=new URLSearchParams(window.location.search);
    const authResult=params.get('auth'),authError=params.get('auth_error');
    if(authResult||authError){params.delete('auth');params.delete('auth_error');const query=params.toString();window.history.replaceState({},'',window.location.pathname+(query?'?'+query:'')+window.location.hash)}
    if(authResult==='success'){
      try{await this.acceptSession(await api<AuthSession>('/auth/social/session','POST',{}))}
      catch(_e){this.setState({loginOpen:true,authError:'Sign-in has expired. Please try again.'})}
    }else if(authError){const messages:Record<string,string>={unavailable:'Social sign-in is currently unavailable. Please use email.',account_exists:'This email already has an account. Please sign in with your existing method.',unverified_email:'Please verify your email with your sign-in provider first.',provider_failed:'Sign-in was cancelled or could not be completed. Please try again.'};this.setState({loginOpen:true,authError:messages[authError]||messages.provider_failed})}
    try {const profiles=await api<DemoProfile[]>('/mock-profiles'); this.setState({profiles});} catch(_e) {}
    if (localStorage.getItem('carebridge_token')) {
      try { const user=await api<User>('/auth/me'); this.setState({user,chatMessages:this.loadHistory(user,null,'')}); await this.refreshPrivate(user); }
      catch(_e) {localStorage.removeItem('carebridge_token');this.setState({chatMessages:this.loadHistory(null,null,'')})}
    } else { this.setState({chatMessages:this.loadHistory(null,null,'')}); }
  }
  showToast(message: string, type: Toast['type']='success'){this.setState({toast:{message,type}})}
  async refreshPublic() {
    try {const [resources,knowledge,options]=await Promise.all([api<Resource[]>('/resources'),api<Guide[]>('/knowledge'),api<State['options']>('/resources/options')]);this.setState({resources,knowledge,options})}
    catch(err:any){this.showToast(err.message,'error')}
  }
  async refreshPrivate(user?:User) {
    const who=user || this.state.user;
    if(!who)return;
    try {
      const circles=await api<Circle[]>('/circles');
      const activeCircleId=circles.find(c=>c.id===this.state.activeCircleId)?.id || circles[0]?.id || null;
      this.setState({circles,activeCircleId});
      if(who.role==='admin'){const adminOverview=await api('/admin/overview');this.setState({adminOverview});}
    }catch(err:any){this.showToast(err.message,'error')}
  }
  changeView(view:View){const closeDrawer=this.state.sidebarOpen;this.setState({view,resourceDetail:null,sidebarOpen:false},()=>{if(closeDrawer)document.getElementById('sidebar-toggle')?.focus()});window.scrollTo({top:0,behavior:'smooth'}); if(view==='navigator'&&!this.state.navResult)this.runNavigation();}
  toggleSidebar(){if(this.state.isMobile){this.setState({sidebarOpen:!this.state.sidebarOpen});return}const sidebarCollapsed=!this.state.sidebarCollapsed;localStorage.setItem('carebridge_sidebar_collapsed',String(sidebarCollapsed));this.setState({sidebarCollapsed})}
  async acceptSession(result:AuthSession){
    localStorage.setItem('carebridge_token',result.token);
    this.setState({user:result.user,loginOpen:false,authPassword:'',authEmail:'',authError:'',authInfo:'',mfaRequired:false,mfaToken:'',mfaCode:'',busy:false,view:'overview',tutorialCircleId:null,profileId:'',chatMessages:this.loadHistory(result.user,null,'')});
    await this.refreshPrivate(result.user);this.showToast('Welcome, '+result.user.name+'!');
  }
  socialSignIn(provider:'google'){
    if(this.state.busy)return;
    if(!this.state.authProviders[provider].enabled){this.setState({authError:'Social sign-in is currently unavailable. Please use email.'});return}
    this.setState({busy:true,authError:''});window.location.assign('/api/auth/'+provider+'/start');
  }
  closeAuth(){this.setState({loginOpen:false,authMode:'login',authPassword:'',confirmPassword:'',resetToken:'',mfaRequired:false,mfaToken:'',mfaCode:'',authError:'',authInfo:''})}
  async recoverPassword(){
    if(this.state.busy)return;
    const resetting=this.state.authMode==='reset';
    if(resetting&&this.state.authPassword!==this.state.confirmPassword){this.setState({authError:'Passwords do not match.'});return}
    this.setState({busy:true,authError:'',authInfo:''});
    try{
      const result=await api<{message:string}>(resetting?'/auth/reset-password':'/auth/forgot-password','POST',resetting?{token:this.state.resetToken,password:this.state.authPassword}:{email:this.state.authEmail.trim()});
      if(resetting){localStorage.removeItem('carebridge_token');this.setState({user:null,circles:[],activeCircleId:null,tutorialCircleId:null,profileId:'',chatMessages:[],chatQuestion:'',authMode:'login',resetToken:'',authPassword:'',confirmPassword:'',busy:false,authInfo:result.message})}
      else this.setState({busy:false,authInfo:result.message});
    }catch(err:any){this.setState({busy:false,authError:err.message})}
  }
  async auth(email?:string, password?:string) {
    const isRegister=this.state.authMode==='register' && !email;
    const address=(email || this.state.authEmail).trim();const secret=password || this.state.authPassword;
    if(!address || !secret){this.showToast('Enter your email and password.','error');return}
    if(isRegister && secret !== this.state.confirmPassword){
      this.setState({authError:'Passwords do not match.'});
      return;
    }
    if(this.state.busy)return;
    this.setState({busy:true,authError:''});
    try {
      const result=await api<any>(isRegister?'/auth/register':'/auth/login','POST',isRegister?{name:this.state.authName,email:address,password:secret}:{email:address,password:secret});
      if(!isRegister && result.mfa_required && result.mfa_token){
        this.setState({busy:false,mfaRequired:true,mfaToken:result.mfa_token,mfaCode:'',authPassword:'',authError:'',authInfo:'Enter the 6-digit code from your authenticator app or an 8-character backup code.'});
        return;
      }
      await this.acceptSession(result);
    }catch(err:any){this.setState({busy:false,authError:err.message})}
  }
  async submitMfa(){
    const code=(this.state.mfaCode||'').trim();
    if(!code||!this.state.mfaToken){this.setState({authError:'Enter your authenticator or backup code.'});return}
    if(this.state.busy)return;
    this.setState({busy:true,authError:''});
    try{const result=await api<AuthSession>('/auth/2fa/login','POST',{mfa_token:this.state.mfaToken,code});await this.acceptSession(result)}
    catch(err:any){this.setState({busy:false,authError:err.message})}
  }
  logout(){api('/auth/logout','POST',{}).catch(()=>{});localStorage.removeItem('carebridge_token');this.setState({user:null,circles:[],activeCircleId:null,tutorialCircleId:null,profileId:'',chatQuestion:'',chatMessages:this.loadHistory(null,null,''),chatLoading:false,clearChatConfirm:false,view:'overview'});this.showToast('Signed out.')}
  async runNavigation() {
    this.setState({busy:true});
    try {const query='?stage='+encodeURIComponent(this.state.navStage)+'&need='+encodeURIComponent(this.state.navNeed);const navResult=await api<Navigation>('/navigation'+query);this.setState({navResult});}
    catch(err:any){this.showToast(err.message,'error')}
    finally{this.setState({busy:false})}
  }
  async ask(question?: string, modeOverride?: 'tutorial', knowledgeId?:number) {
    const text=(question || this.state.chatQuestion).trim();if(!text || this.state.chatLoading)return;
    const query=text;
    const messages=this.state.chatMessages;
    let previousIndex=messages.length-1;while(previousIndex>=0&&(messages[previousIndex].who!=='assistant'||!messages[previousIndex].text.trim()))previousIndex--;
    const previousAssistant=messages[previousIndex];
    const previousTool=associatedReadableTool(messages,previousIndex);
    const history=messages.map((m,index)=>({message:m,index})).filter(x=>x.message.text.trim()).slice(-6).map(({message:m,index})=>{
      const tool=associatedReadableTool(messages,index);
      const circle=tool?.circle_id || (this.state.circles.length===1?this.state.circles[0].id:null);
      return {role:m.who==='user'?'user':'assistant',content:m.text.slice(0,8000),...(m.who==='assistant'&&m.mode==='clarification'?{clarification_turn:true}:{}),...(tool?{tool_name:tool.tool,...(circle?{tool_circle_id:circle}:{})}:{})};
    });
    const conversationId=this.conversationId();
    const requestToken=localStorage.getItem('carebridge_token');
    const requestCircle=this.state.tutorialCircleId; const requestProfile=this.state.profileId;
    this.setState((s:State)=>({chatQuestion:'',chatLoading:true,chatMessages:[...s.chatMessages,{who:'user',text}]}));
    try {const result=await api<Answer>('/knowledge/ask','POST',{question:query,profile_id:requestProfile||null,knowledge_id:knowledgeId||null,circle_id:null,use_llm:true,response_language:this.state.language,conversation_mode:'auto',history,remember:!!this.state.user,auto_personalize:true,conversation_id:conversationId});if(localStorage.getItem('carebridge_token')!==requestToken || this.state.tutorialCircleId!==requestCircle || this.state.profileId!==requestProfile)return;this.setState((s:State)=>({chatLoading:false,chatMessages:[...s.chatMessages,{who:'assistant',text:result.answer,citations:result.translated_previous?(previousAssistant?.citations||[]):result.citations,mode:result.mode,context:result.translated_previous?previousAssistant?.context:result.context,translated_previous:result.translated_previous&&!result.carried_tool_result,tool_replayed:!!result.carried_tool_result,tool_language:result.response_language,tool_result:result.carried_tool_result?previousTool:result.tool_result,clarification_step:result.clarification_step,documents:result.translated_previous?previousAssistant?.documents:result.documents,memory_saved:result.memory_saved,log_draft:result.log_draft}]}))}
    catch(err:any){if(localStorage.getItem('carebridge_token')===requestToken){this.setState({chatLoading:false});this.showToast(err.message,'error')}}
  }
  async draftFromMessage(text:string){
    if(!this.state.user){this.setState({loginOpen:true});return}
    try{const draft=await api<LogDraft>('/agent/care-log-drafts','POST',{text});this.setState((state:State)=>({chatMessages:[...state.chatMessages,{who:'assistant',text:'Please review the draft before saving.',log_draft:draft}]}))}
    catch(e:any){this.showToast(e.message,'error')}
  }

  async createCircle() {
    if(!this.state.user){this.setState({loginOpen:true});return}
    try {const circle=await api<Circle>('/circles','POST',{name:this.state.newCircleName,recipient_name:this.state.recipientName,stage:this.state.circleStage});this.setState({activeCircleId:circle.id,newCircleName:'',recipientName:''});await this.refreshPrivate();this.showToast('Care Circle created.')}
    catch(err:any){this.showToast(err.message,'error')}
  }
  async addMember(){const id=this.state.activeCircleId;if(!id)return;
    try {await api('/circles/'+id+'/members','POST',{email:this.state.inviteEmail});this.setState({inviteEmail:''});await this.refreshPrivate();this.showToast('Registered member added.')}
    catch(err:any){this.showToast(err.message,'error')}
  }
  async addTask(){const id=this.state.activeCircleId;if(!id)return;
    try {await api('/circles/'+id+'/tasks','POST',{title:this.state.taskName,due_date:this.state.taskDate});this.setState({taskName:'',taskDate:''});await this.refreshPrivate();this.showToast('Task added.')}
    catch(err:any){this.showToast(err.message,'error')}
  }
  async toggleTask(task:CareTask){try {await api('/tasks/'+task.id,'PATCH',{done:!task.done});await this.refreshPrivate()}
    catch(err:any){this.showToast(err.message,'error')}
  }
  async addLog(){const id=this.state.activeCircleId;if(!id)return;
    try {await api('/circles/'+id+'/logs','POST',{date:this.state.logDate,mood:this.state.logMood,meals:this.state.logMeals,vitals:this.state.logVitals,behaviors:this.state.logBehaviors,activities:this.state.logActivities,notes:this.state.logNotes});this.setState({logMeals:'',logVitals:'',logBehaviors:'',logActivities:'',logNotes:''});await this.refreshPrivate();this.showToast('Care log saved.')}
    catch(err:any){this.showToast(err.message,'error')}
  }
  renderSidebar():any {const {view,user,isMobile,sidebarOpen,sidebarCollapsed,loginOpen}=this.state;const expanded=isMobile?sidebarOpen:!sidebarCollapsed;return <aside id="main-sidebar" className="sidebar" aria-label="Workspace navigation" aria-hidden={loginOpen?true:undefined}>
    <div className="sidebar-header"><div className="sidebar-controls"><span className="sidebar-control-label">Navigation</span><button type="button" id="sidebar-toggle" className="icon-btn sidebar-toggle" aria-controls="main-sidebar" aria-expanded={expanded} aria-label={expanded?'Collapse sidebar':'Expand sidebar'} title={expanded?'Collapse sidebar':'Expand sidebar'} onClick={()=>this.toggleSidebar()}><Icon name="panel" size={20}/></button></div>
    <div className="brand"><div className="brand-logo"><Icon name="heart" size={23}/></div><div className="brand-name"><strong>CareBridge</strong><small>DEMENTIA CARE SUPPORT</small></div></div>
    </div><div className="sidebar-scroll" role="region" aria-label="Sidebar links" tabIndex={0}><div className="sidebar-label">WORKSPACE</div><nav className="nav-list" aria-label="Main navigation">{NAV.map(item=><div className="sidebar-nav-entry" key={item.view}>{item.view==='circles'&&<div className="sidebar-label sidebar-section-label">YOUR CARE</div>}<button className={'nav-item '+(view===item.view?'selected':'')} title={item.title} aria-label={item.title} aria-current={view===item.view?'page':undefined} onClick={()=>this.changeView(item.view)}><Icon name={item.icon} size={19}/><span className="nav-copy"><strong>{item.title}</strong><small>{item.subtitle}</small></span>{view===item.view && <span className="nav-selection-dot"><Icon name="check" size={12}/></span>}</button></div>)}
      {user?.role==='admin'&&<div className="sidebar-nav-entry"><div className="sidebar-label sidebar-section-label">MANAGE</div><button className={'nav-item '+(view==='admin'?'selected':'')} title="Admin Console" aria-label="Admin Console" aria-current={view==='admin'?'page':undefined} onClick={()=>this.changeView('admin')}><Icon name="settings" size={19}/><span className="nav-copy"><strong>Admin Console</strong><small>Manage resources and guides</small></span></button></div>}
    </nav></div><div className="sidebar-utilities"><button type="button" className="theme-toggle" aria-label="Dark mode" title="Toggle dark mode" aria-pressed={document.documentElement.dataset.theme==='dark'} onClick={()=>(window as any).carebridgeTheme.toggle()}><Icon name="moon" size={19}/><span className="theme-label">Dark mode</span><span className="theme-switch" aria-hidden="true"/></button><div className="sidebar-bottom"><button className="sidebar-support" onClick={()=>this.changeView('knowledge')}><Icon name="book" size={18}/><span>Help & guidance</span><Icon name="chevron" size={14}/></button><div className="side-footer">CAPSTONE MVP <span>v0.1</span></div></div></div>
  </aside>}
  renderTopbar():any {const {user,language}=this.state;return <header className="topbar"><div className="breadcrumbs">CareBridge <Icon name="chevron" size={13}/><b>{NAV.find(i=>i.view===this.state.view)?.title || 'Admin Console'}</b></div><div className="top-actions"><label className="language-picker"><span className="sr-only">Language / Bahasa / 语言</span><select aria-label="Language / Bahasa / 语言" value={language} onChange={(e:any)=>{const language=e.target.value;localStorage.setItem('carebridge_language',language);document.documentElement.lang=language==='zh'?'zh-Hans':language;this.setState({language})}}><option value="en">English</option><option value="ms">Bahasa Melayu</option><option value="zh">中文</option></select></label>{user?<div className="profile"><div className="avatar">{user.name.charAt(0)}</div><span><strong>{user.name}</strong><small>{user.role==='admin'?'Administrator':'Caregiver'}</small></span><button className="icon-btn" title="Sign out" onClick={()=>this.logout()}><Icon name="logout"/></button></div>:<button className="btn btn-primary small" onClick={()=>this.setState({loginOpen:true})}>Sign in <Icon name="arrow" size={15}/></button>}</div></header>}
  renderOverview():any {const {resources,knowledge,user,circles}=this.state; const done=circles.reduce((n,c)=>n+c.tasks.filter(t=>t.done).length,0);return <div className="page">
    <Heading eyebrow="YOUR CARE COMPANION" title={user?'Welcome back, '+user.name.split(' ')[0]:'Better care begins with better support.'} subtitle="One place for reliable navigation, caregiving knowledge, and shared daily care." />
    <div className="hero"><div className="hero-text"><span className="hero-kicker"><Icon name="sparkles" size={15}/> CARE WITH CONFIDENCE</span><h2>Every small act of care<br/>makes a difference.</h2><p>Explore support services, find practical information, and stay connected with your care team — all in one place.</p><div className="hero-ctas"><button className="btn btn-white" onClick={()=>this.changeView('resources')}>Explore resources <Icon name="arrow" size={17}/></button><button className="hero-link" onClick={()=>this.changeView('navigator')}>Find guided support <Icon name="chevron" size={16}/></button></div></div><div className="hero-art" aria-hidden="true"><div className="halo halo-one"/><div className="halo halo-two"/><div className="hero-heart"><Icon name="heart" size={94}/></div><span className="art-bubble a">✦</span><span className="art-bubble b">♡</span><span className="art-bubble c">+</span></div></div>
    <div className="stats-grid"><div className="stat-card"><div className="stat-icon blue"><Icon name="building"/></div><div><div className="stat-number">{resources.length}</div><span>Support resources</span></div></div><div className="stat-card"><div className="stat-icon green"><Icon name="book"/></div><div><div className="stat-number">{knowledge.length}</div><span>Knowledge guides</span></div></div><div className="stat-card"><div className="stat-icon amber"><Icon name="users"/></div><div><div className="stat-number">{circles.length}</div><span>Your care circles</span></div></div><div className="stat-card"><div className="stat-icon rose"><Icon name="check"/></div><div><div className="stat-number">{done}</div><span>Tasks completed</span></div></div></div>
    <div className="dashboard-layout"><section><SectionTitle title="How can we help today?" label="Choose a starting point for your next step."/><div className="quick-grid"><button className="quick-card" onClick={()=>this.changeView('resources')}><div className="quick-icon sky"><Icon name="search" size={24}/></div><h3>Find nearby support</h3><p>Browse care services and community resources by location and needs.</p><span>Explore directory <Icon name="arrow" size={15}/></span></button><button className="quick-card" onClick={()=>this.changeView('navigator')}><div className="quick-icon mint"><Icon name="compass" size={24}/></div><h3>Navigate care needs</h3><p>Explore resources by care stage and the kind of help you need.</p><span>Get started <Icon name="arrow" size={15}/></span></button><button className="quick-card" onClick={()=>this.changeView('knowledge')}><div className="quick-icon violet"><Icon name="chat" size={24}/></div><h3>Ask the knowledge base</h3><p>Find document-based information on common caregiving questions.</p><span>Ask a question <Icon name="arrow" size={15}/></span></button></div><div className="overview-resource"><SectionTitle title="Featured support resources" action={<button className="text-link" onClick={()=>this.changeView('resources')}>View all <Icon name="arrow" size={14}/></button>}/><div className="featured-grid">{resources.slice(0,2).map(r=><ResourceTile key={r.id} r={r} open={(a)=>this.setState({resourceDetail:a})}/>)}</div></div></section><aside className="right-stack"><div className="right-panel"><div className="right-panel-header"><div className="tiny-icon"><Icon name="calendar" size={19}/></div><h3>Care plan at a glance</h3></div>{circles.length?circles.slice(0,1).map(c=><div key={c.id}><div className="secondary-label">{c.name}</div>{c.tasks.slice(0,3).map(t=><div className="mini-task" key={t.id}><span className={'mini-circle '+(t.done?'completed':'')}><Icon name="check" size={12}/></span><div><span>{t.title}</span><small>{t.due_date || 'Flexible'}</small></div></div>)}<button className="text-link" onClick={()=>this.changeView('circles')}>Open Care Circles <Icon name="arrow" size={14}/></button></div>):<div className="support-empty">Create a Care Circle to start coordinating tasks with family members.<button className="text-link" onClick={()=>this.changeView('circles')}>Set up a circle <Icon name="arrow" size={14}/></button></div>}</div><div className="tip-panel"><div className="tip-icon"><Icon name="heart" size={23}/></div><div className="eyebrow">GENTLE REMINDER</div><h3>Care for yourself, too.</h3><p>Rest, regular breaks, and sharing responsibilities can make caregiving more sustainable.</p><button onClick={()=>this.changeView('knowledge')}>Read care guides <Icon name="arrow" size={15}/></button></div></aside></div>
    <Notice kind="warning"><b>Academic demonstration:</b> The listed facilities and starter documents are fictional examples. This platform does not provide diagnosis, prescriptions, emergency response or verified care referrals.</Notice>
  </div>}
  renderResources():any {const {resources,options,search,city,resourceType,stageFilter}=this.state;
    const filtered=resources.filter(r=>(!search || (r.name+' '+r.description+' '+r.type+' '+r.city).toLowerCase().includes(search.toLowerCase()))&&(!city||r.city===city)&&(!resourceType||r.type===resourceType)&&(!stageFilter||r.stage===stageFilter||r.stage==='All stages'));
    return <div className="page"><Heading eyebrow="RESOURCE DIRECTORY" title="Find the right support" subtitle="Explore facilities, community services, and support options by need and location." action={<Badge variant="demo">{filtered.length} sample resources</Badge>}/>
      <CollapsiblePanel id="resource-filters" title="Search and filters" className="filter-panel"><div className="search-large"><Icon name="search" size={20}/><input placeholder="Search services, locations, care types..." value={search} onChange={(e:any)=>this.setState({search:e.target.value})}/></div><div className="filters"><label><span>LOCATION</span><select value={city} onChange={(e:any)=>this.setState({city:e.target.value})}><option value="">All locations</option>{options.cities.map(v=><option key={v}>{v}</option>)}</select></label><label><span>SUPPORT TYPE</span><select value={resourceType} onChange={(e:any)=>this.setState({resourceType:e.target.value})}><option value="">All types</option>{options.types.map(v=><option key={v}>{v}</option>)}</select></label><label><span>CARE STAGE</span><select value={stageFilter} onChange={(e:any)=>this.setState({stageFilter:e.target.value})}><option value="">All stages</option>{STAGES.map(v=><option key={v}>{v}</option>)}</select></label><button className="reset-btn" onClick={()=>this.setState({search:'',city:'',resourceType:'',stageFilter:''})}>Clear filters</button></div></CollapsiblePanel>
      <div className="result-heading"><div><h2>Available resources</h2><p>{filtered.length} matching sample listings</p></div><Badge variant="neutral">Malaysia</Badge></div>
      <div className="resource-grid">{filtered.map(r=><ResourceTile key={r.id} r={r} open={(a)=>this.setState({resourceDetail:a})}/>)}</div>{!filtered.length&&<Empty title="No matching resources" detail="Try changing the city, support type, or search terms."/>}
      <Notice kind="warning">All preloaded facilities are fictional placeholders, not real clinics or providers. Replace with independently checked sources and contact information before public use.</Notice>
    </div>
  }
  renderNavigator():any {const {navStage,navNeed,navResult,busy}=this.state;return <div className="page"><Heading eyebrow="PERSONALIZED DISCOVERY" title="Care needs navigator" subtitle="Choose a care stage and support need to explore relevant resources and guides."/>
      <div className="navigator-layout"><div className="panel navigator-form"><div className="step-label">STEP 01 <span>Care stage</span></div><h3>What stage has a clinician identified?</h3><p className="muted">Use an existing clinical assessment. The website cannot determine a dementia stage.</p><div className="stage-options">{STAGES.map((v,i)=><button key={v} className={'stage-option '+(navStage===v?'active':'')} onClick={()=>this.setState({navStage:v})}><span className="stage-dot">0{i+1}</span><strong>{v}</strong><small>{['Early-stage support','Increasing daily assistance','High-support care needs'][i]}</small></button>)}</div><div className="soft-divider"/><div className="step-label">STEP 02 <span>Your priorities</span></div><h3>What kind of support would help?</h3><div className="need-options">{NEEDS.map(v=><button key={v} className={'need-chip '+(navNeed===v?'selected':'')} onClick={()=>this.setState({navNeed:v})}>{navNeed===v&&<Icon name="check" size={15}/>} {v}</button>)}</div><button className="btn btn-primary wide" onClick={()=>this.runNavigation()} disabled={busy}>{busy?'Finding support...':'Find recommended resources'} <Icon name="arrow" size={17}/></button></div>
      <div className="panel navigator-results"><div className="navigator-heading"><div className="quick-icon mint"><Icon name="compass" size={22}/></div><div><h3>Your support pathway</h3><p>Suggested reading and sample listings</p></div></div>{navResult?<div><div className="selection-summary"><Badge variant="verified">{navResult.stage} stage</Badge><Badge variant="neutral">{navResult.need}</Badge></div><h4>Relevant care guides</h4>{navResult.guides.length?navResult.guides.map(g=><div className="guide-row" key={g.id}><div className="guide-mini-icon"><Icon name="file" size={17}/></div><div><strong>{g.title}</strong><p>{g.body.slice(0,118)}...</p></div></div>):<p className="muted">No documents for this selection.</p>}<h4>Possible resources</h4>{navResult.resources.length?navResult.resources.map(r=><div className="resource-line" key={r.id}><span>{r.name}<small>{r.city} · {r.type}</small></span><button className="icon-btn" onClick={()=>this.setState({resourceDetail:r})}><Icon name="chevron" size={17}/></button></div>):<p className="muted">No sample listings matched these filters.</p>}</div>:<Empty icon="compass" title="Your path starts here" detail="Choose your needs on the left and select Find recommended resources."/>}</div></div>
      <Notice>This is guided browsing, not diagnosis, clinical staging or emergency triage. Care stages are based on professional evaluation.</Notice>
    </div>}
  renderKnowledge():any {
    const {knowledge,chatMessages,chatQuestion,chatLoading}=this.state;
    const publishedGuides = knowledge.filter(guide => !guide.demo).sort((a, b) => b.id - a.id);
    const starterGuides = knowledge.filter(guide => guide.demo);
    return <div className="page"><Heading eyebrow="CAREGIVING KNOWLEDGE" title="Knowledge assistant" subtitle="Ask a question and explore source-linked information from the caregiving document library."/>
      {publishedGuides.length > 0 && <section className="panel published-guides" aria-labelledby="published-guides-title">
        <h2 id="published-guides-title">Published care methods</h2>
        {publishedGuides.map(guide => <details className="published-guide" key={guide.id}>
          <summary>{guide.title}</summary>
          <small>{guide.topic} · {guide.stage}</small>
          {!guide.reviewed && <p className="muted">Clinical review pending.</p>}
          <p className="published-guide-body">{guide.body}</p>
          {guide.source && <p className="published-guide-source"><span>Source</span> · {/^https:\/\//i.test(guide.source)
            ? <a href={guide.source} target="_blank" rel="noopener noreferrer">Read original source</a>
            : guide.source}</p>}
          <button type="button" className="btn btn-outline small" onClick={() => this.ask('Tell me about ' + guide.title.toLowerCase(), 'tutorial', guide.id)}>Ask about this method</button>
        </details>)}
      </section>}
      <div className="panel mock-profile"><p>The assistant automatically uses your authorized care profile and recent records when relevant. Conversation history and saved summaries provide context.</p><p>If your account has multiple care recipients, include the person's name when asking about their care. Your question, recent messages, saved summary and retrieved tutorial excerpts may be sent to the AI provider. When you explicitly request translation of a dated care record, its displayed fields are sent to the configured AI for translation.</p></div>
      <div className="knowledge-layout"><CollapsiblePanel id="knowledge-library" title="Knowledge library" className="library-panel">
        <div className="library-head"><div className="quick-icon violet"><Icon name="book" size={24}/></div><p>Start with practical caregiving topics.</p></div>
        <div className="topic-list">{starterGuides.map(guide => <button className="topic-item" key={guide.id} onClick={() => this.ask('Tell me about ' + guide.title.toLowerCase(), 'tutorial', guide.id)}>
          <div className="topic-icon"><Icon name="file" size={17}/></div><span><strong>{guide.title}</strong><small>{guide.topic} · {guide.stage}</small></span><Icon name="chevron" size={15}/>
        </button>)}</div>
        <div className="tutorial-sources"><strong>Research tutorials · original papers</strong>{starterGuides.filter(guide => /^https:\/\//.test(guide.source)).map(guide => <div key={guide.id}>
          <p>{guide.title}</p><a href={guide.source} target="_blank" rel="noopener noreferrer">Read original paper ↗</a>
        </div>)}</div>
        <div className="library-note"><Icon name="shield" size={17}/><span>Starter library contains demonstration documents that have not received clinical review.</span></div>
      </CollapsiblePanel>
      <div className="panel chat-panel"><div className="chat-top"><div className="chat-avatar"><Icon name="sparkles" size={23}/></div><div><strong>CareBridge Knowledge Assistant</strong><span><i/> Care guidance and conversation</span></div><Badge variant="neutral">AI assistant</Badge><button className="btn btn-outline micro" disabled={chatLoading} onClick={()=>this.setState({clearChatConfirm:!this.state.clearChatConfirm})}>Clear chat</button></div>{this.state.clearChatConfirm&&<div className="chat-clear-confirm"><span>Clear this chat? Your saved long-term summary will remain.</span><button className="btn btn-primary micro" disabled={chatLoading} onClick={()=>this.clearChat()}>Confirm clear</button><button className="btn btn-outline micro" onClick={()=>this.setState({clearChatConfirm:false})}>Cancel</button></div>}<div className="chat-history">{chatMessages.map((m,i)=><div key={i} className={'chat-row '+m.who}><div className="chat-speaker">{m.who==='assistant'?<Icon name="sparkles" size={16}/>:this.state.user?.name.charAt(0)||'U'}</div><div className="chat-bubble"><div className="chat-text">{m.text}</div>{m.who==='user'&&this.state.user&&<button className="btn btn-outline micro" onClick={()=>this.draftFromMessage(m.text)}>Prepare care record</button>}{m.log_draft&&<CareLogDraftCard draft={m.log_draft} onRefresh={()=>this.refreshPrivate()}/> }{m.tool_result&&<ChatToolResult result={m.tool_result} language={m.tool_language||this.state.language} onRefresh={()=>this.refreshPrivate()}/ >}{m.documents&&m.documents.length>0&&<details className="knowledge-documents"><summary>View knowledge document text</summary>{m.documents.map(d=><div key={d.id} className="knowledge-document"><strong>{d.title}</strong>{d.demo&&<p>Demonstration document, not clinically reviewed.</p>}<p>{d.body}</p></div>)}</details>}{m.mode==='clarification'&&m.clarification_step&&<div className="retrieval-note"><span>Follow-up</span> {m.clarification_step}/3</div>}{m.translated_previous&&<div className="retrieval-note">Translated from the previous answer; sources shown are carried over.</div>}{m.memory_saved===true&&<div className="retrieval-note">Long-term summary saved</div>}{m.memory_saved===false&&<div className="retrieval-note">Could not save long-term summary</div>}{m.context&&<div className="retrieval-note">{m.context.recipient_name&&<span>{m.context.recipient_name} · </span>}Care stage: {m.context.stage} · <span>Recent logs used:</span> {m.context.log_count} {m.context.log_dates.join(', ')}</div>}{m.citations && m.citations.length>0 && <div className="citation-list"><div className="citation-title">RETRIEVED SOURCES</div>{m.citations.map(c=><span className="citation-chip" key={c.id}><Icon name="book" size={12}/> [{c.id}] {c.title} {/^https:\/\//.test(c.source)&&<a href={c.source} target="_blank" rel="noopener noreferrer"> Read original source</a>}</span>)}<span className="retrieval-note">{m.mode==='translation_llm'?'Sources from the previous answer':m.mode==='knowledge_search_llm'?'LLM generated from knowledge database documents':m.mode==='knowledge_search'?'Knowledge database document text':m.mode==='rag_llm'?'LLM generated with retrieved context':m.mode==='embedding_retrieval'?'Local BGE-M3 semantic retrieval':'Offline retrieval excerpts (LLM not configured)'}</span></div>}</div></div>)}{chatLoading&&<div className="chat-row assistant"><div className="chat-speaker"><Icon name="sparkles" size={16}/></div><div className="chat-bubble thinking">Thinking <span className="dots">● ● ●</span></div></div>}</div><div className="chat-quick">{this.activeCircle()?.patient?.synthetic&&DEMO_QUESTIONS[this.activeCircle()?.patient?.needs||'']&&<button onClick={()=>this.ask(DEMO_QUESTIONS[this.activeCircle()?.patient?.needs||''])} disabled={chatLoading}>Try the family care question</button>}{['How can I improve home safety?','Tips for repeated questions','How can caregivers avoid burnout?'].map(q=><button key={q} onClick={()=>this.ask(q,'tutorial')} disabled={chatLoading}>{q}</button>)}</div><form className="chat-compose" onSubmit={(e:any)=>{e.preventDefault();this.ask()}}><input placeholder="Ask a caregiving question..." value={chatQuestion} onChange={(e:any)=>this.setState({chatQuestion:e.target.value})} /><button type="submit" disabled={chatLoading||!chatQuestion.trim()} aria-label="Send"><Icon name="arrow" size={19}/></button></form><div className="chat-disclaimer">Information only · No diagnosis or prescriptions · Seek professional help for urgent concerns</div></div></div>
    </div>}
  activeCircle():Circle|null {return this.state.circles.find(c=>c.id===this.state.activeCircleId) || null}
  renderLock(title:string):any{return <div className="panel lock-panel"><div className="lock-icon"><Icon name="shield" size={30}/></div><h2>{title}</h2><p>Create a free account or sign in to manage your shared care information. Your data is private to circle members.</p><button className="btn btn-primary" onClick={()=>this.setState({loginOpen:true})}>Sign in to continue <Icon name="arrow" size={16}/></button></div>}
  renderCirclePicker():any {return <div className="circle-picker">{this.state.circles.map(c=><button className={'circle-pill '+(c.id===this.state.activeCircleId?'selected':'')} key={c.id} onClick={()=>this.setState({activeCircleId:c.id})}>{c.name}</button>)}</div>}
  renderCircles():any {const {user,newCircleName,recipientName,circleStage,inviteEmail,taskName,taskDate}=this.state;const circle=this.activeCircle();return <div className="page"><Heading eyebrow="SHARED CARE" title="Care Circles" subtitle="Coordinate care, divide responsibilities and stay connected with people you trust."/>
    {!user?this.renderLock('Your care circle, your team'):<div><div className="circles-top"><div><SectionTitle title="Your care teams" label="Only invited registered members can access a circle."/>{this.renderCirclePicker()}</div></div>
      <div className="care-grid"><div className="panel care-main">{circle?<div><div className="circle-heading"><div className="quick-icon mint"><Icon name="users" size={23}/></div><div><h2>{circle.name}</h2><p>{circle.recipient_name || 'Care recipient not specified'} · {circle.stage}</p></div></div><div className="member-avatars">{circle.members.map(m=><div className="member-tag" key={m.id}><span>{m.name.slice(0,1)}</span>{m.name} <small>· {m.role}</small></div>)}</div><div className="soft-divider"/><SectionTitle title="Shared tasks" label="Keep track of the next care activities."/><form className="inline-task-form" onSubmit={(e:any)=>{e.preventDefault();this.addTask()}}><input placeholder="New task (e.g. prepare appointment notes)" value={taskName} onChange={(e:any)=>this.setState({taskName:e.target.value})} required/><input type="date" value={taskDate} onChange={(e:any)=>this.setState({taskDate:e.target.value})}/><button className="btn btn-primary" type="submit"><Icon name="plus" size={15}/> Add</button></form><div className="task-list">{circle.tasks.map(t=><button className={'task-row '+(t.done?'done':'')} key={t.id} onClick={()=>this.toggleTask(t)}><span className="check-box">{t.done&&<Icon name="check" size={14}/>}</span><span>{t.title}</span><small>{t.due_date || 'No due date'}</small></button>)}</div>{circle.tasks.length===0&&<Empty icon="clipboard" title="No tasks yet" detail="Create your first shared care task above."/>}</div>:<Empty icon="users" title="Create a care circle" detail="Start by creating a private space for your care team."/>}</div>
      <div className="care-side"><div className="panel small-panel"><SectionTitle title="Create a circle"/><Field label="Circle name"><input placeholder="e.g. My Family Care Team" value={newCircleName} onChange={(e:any)=>this.setState({newCircleName:e.target.value})}/></Field><Field label="Care recipient (nickname only)"><input placeholder="Optional nickname" value={recipientName} onChange={(e:any)=>this.setState({recipientName:e.target.value})}/></Field><Field label="Clinician-assessed stage"><select value={circleStage} onChange={(e:any)=>this.setState({circleStage:e.target.value})}>{STAGES.map(v=><option key={v}>{v}</option>)}<option>Not specified</option></select></Field><button className="btn btn-primary wide" onClick={()=>this.createCircle()} disabled={!newCircleName.trim()}><Icon name="plus" size={16}/> Create Care Circle</button></div></div></div>{circle&&typeof CircleSecurityPanel!=='undefined'&&<CircleSecurityPanel app={this} circle={circle}/>}</div>}
      <Notice kind="warning">This is a prototype, not a clinical record system. Do not enter real patient names, diagnoses, or sensitive medical data in the demo.</Notice>
    </div>}
  renderLogs():any {const {user,logDate,logMood,logMeals,logVitals,logBehaviors,logActivities,logNotes}=this.state;const circle=this.activeCircle();return <div className="page"><Heading eyebrow="DAILY CARE TRACKING" title="Daily care logs" subtitle="Record day-to-day observations and share a clear, organized update with your care circle."/>
    {!user?this.renderLock('Keep daily care notes together'):<div>{this.renderCirclePicker()}{circle?<div className="logs-layout"><div className="panel log-form"><SectionTitle title="New daily entry" label={'For '+circle.name}/><div className="form-grid-two"><Field label="Date"><input type="date" value={logDate} onChange={(e:any)=>this.setState({logDate:e.target.value})}/></Field><Field label="General mood"><select value={logMood} onChange={(e:any)=>this.setState({logMood:e.target.value})}>{['Calm','Content','Restless','Tired','Uncertain','Other'].map(v=><option key={v} value={v}>{v==='Content'?'Content (mood)':v}</option>)}</select></Field></div><Field label="Meals & hydration"><textarea rows={2} placeholder="Non-sensitive daily observations" value={logMeals} onChange={(e:any)=>this.setState({logMeals:e.target.value})}/></Field><Field label="Vitals (optional)"><textarea rows={2} placeholder="e.g. BP 120/78 mmHg, Temp 36.6°C" value={logVitals} onChange={(e:any)=>this.setState({logVitals:e.target.value})}/></Field><Field label="Behaviour observations"><textarea rows={2} placeholder="Non-diagnostic observations or triggers" value={logBehaviors} onChange={(e:any)=>this.setState({logBehaviors:e.target.value})}/></Field><Field label="Daily activities"><textarea rows={2} placeholder="Walk, games, conversation, rest..." value={logActivities} onChange={(e:any)=>this.setState({logActivities:e.target.value})}/></Field><Field label="Additional notes"><textarea rows={3} placeholder="Anything your care team should know for the next shift..." value={logNotes} onChange={(e:any)=>this.setState({logNotes:e.target.value})}/></Field><button className="btn btn-primary wide" onClick={()=>this.addLog()}><Icon name="check" size={17}/> Save care log</button></div><div className="panel log-history"><SectionTitle title="Previous entries" label={circle.logs.length+' notes in this circle'}/>{circle.patient&&<div className="agent-item"><strong>Care recipient profile</strong><p>{circle.recipient_name} · {circle.patient.age} · {circle.stage}</p><p>{circle.patient.background}</p><p>{circle.patient.needs}</p></div>}{circle.logs.map(l=><LogHistoryEntry key={l.id} log={l} onRefresh={()=>this.refreshPrivate()}/>)}{!circle.logs.length&&<Empty icon="file" title="No entries yet" detail="Add your first daily care log to see it here."/>}</div></div>:<Empty icon="users" title="No care circle selected" detail="Create one from Care Circles before writing a care log."/>}</div>}
    <Notice kind="warning">Not a medical chart. Store only demonstration or non-sensitive information here until proper privacy, consent, access auditing and data protection measures are implemented.</Notice>
    </div>}
  renderAdmin(): any {
    const { user, resources, knowledge, adminOverview } = this.state;
    return <div className="page">
      <Heading eyebrow="PLATFORM MANAGEMENT" title="Admin console" subtitle="Manage service institutions and care guides."/>
      {user?.role !== 'admin' ? this.renderLock('Administrator access required') : <div>
        <div className="admin-stats">{[
          ['Users', adminOverview?.users || 0, 'users'],
          ['Resources', adminOverview?.resources || 0, 'building'],
          ['Verified', adminOverview?.verified_resources || 0, 'check'],
          ['Knowledge docs', adminOverview?.knowledge_documents || 0, 'book'],
          ['Open alerts', adminOverview?.open_security_alerts || 0, 'bell'],
        ].map(([label, value, icon]) => <div className="admin-stat" key={label}>
          <Icon name={icon} size={22}/><strong>{value}</strong><span>{label}</span>
        </div>)}</div>
        <AdminCatalog resources={resources} guides={knowledge}
          refresh={async () => { await this.refreshPublic(); await this.refreshPrivate(); }}
          notify={(message: string, type?: Toast['type']) => this.showToast(message, type)}/>
        {typeof AdminSecurityGovernance !== 'undefined' && <AdminSecurityGovernance notify={(message: string, type?: Toast['type']) => this.showToast(message, type)}/>}
      </div>}
    </div>;
  }
  renderLogin():any {
    const {authMode,authName,authEmail,authPassword,authError,authInfo,showPassword,confirmPassword,resetToken,mfaRequired,mfaCode,busy}=this.state;
    const recovery=authMode==='forgot'||authMode==='reset';
    const titles={login:'Welcome back',register:'A little more support starts here',forgot:'Forgot your password?',reset:'Choose a new password'};
    const descriptions={login:'Sign in to your space for shared care.',register:'Create an account and bring your care team together.',forgot:'Enter your email and we will send you a reset link.',reset:'Choose a strong password to keep your care space secure.'};
    if(mfaRequired){
      return <div className="modal-backdrop auth-backdrop" onClick={()=>this.closeAuth()}><section className="auth-modal" role="dialog" aria-modal="true" aria-labelledby="auth-title" onClick={(e:any)=>e.stopPropagation()}><button className="modal-x" aria-label="Close sign-in" onClick={()=>this.closeAuth()}><Icon name="close"/></button><div className="auth-content"><span className="auth-welcome eyebrow">TWO-FACTOR SECURITY</span><h2 id="auth-title">Two-factor verification</h2><p>Enter the 6-digit code from your authenticator app or an 8-character backup code.</p>{authError&&<div className="auth-error" role="alert"><Icon name="info" size={17}/><span>{authError}</span></div>}{authInfo&&<div className="auth-info" role="status"><Icon name="check" size={17}/><span>{authInfo}</span></div>}<form onSubmit={(e:any)=>{e.preventDefault();this.submitMfa()}} aria-busy={busy}><Field label="Authenticator or backup code"><input id="auth-mfa-code" required autoComplete="one-time-code" maxLength={16} value={mfaCode} onChange={(e:any)=>this.setState({mfaCode:e.target.value})} placeholder="123456 or ABCD-EFGH"/></Field><button className="btn btn-primary wide auth-submit" type="submit" disabled={busy||mfaCode.trim().length<6}>{busy?'Verifying...':'Verify and sign in'}<Icon name="arrow" size={17}/></button></form><button type="button" className="auth-back-link" disabled={busy} onClick={()=>this.setState({mfaRequired:false,mfaToken:'',mfaCode:'',authError:'',authInfo:''})}>Back to sign in</button></div></section></div>;
    }
    return <div className="modal-backdrop auth-backdrop" onClick={()=>this.closeAuth()}>
      <section className="auth-modal" role="dialog" aria-modal="true" aria-labelledby="auth-title" aria-describedby="auth-description" onClick={(e:any)=>e.stopPropagation()}>
        <button className="modal-x" aria-label="Close sign-in" onClick={()=>this.closeAuth()}><Icon name="close"/></button>
        <aside className="auth-story" aria-label="Welcome to CareBridge">
          <div className="auth-story-brand"><div className="brand-logo"><Icon name="heart" size={24}/></div><strong>CareBridge</strong></div>
          <div className="auth-story-art" aria-hidden="true"><div className="auth-orbit orbit-one"/><div className="auth-orbit orbit-two"/><div className="auth-glass-heart"><Icon name="heart" size={70}/></div><span className="auth-art-spark"><Icon name="sparkles" size={22}/></span></div>
          <div className="eyebrow">A LITTLE SUPPORT, EVERY DAY</div><h2>Care feels better,<br/>together.</h2>
          <p>A calmer space to find guidance, share the little things, and care as a team.</p>
          <div className="auth-story-note"><Icon name="users" size={20}/><span>Your care circle.<br/><strong>One place to feel supported.</strong></span></div>
        </aside>
        <div className="auth-content">
          <span className="auth-welcome eyebrow">YOUR CARE COMPANION</span>
          <h2 id="auth-title">{titles[authMode]}</h2><p id="auth-description">{descriptions[authMode]}</p>
          {!recovery&&<div className="auth-tabs" role="group" aria-label="Account access"><button type="button" disabled={busy} aria-pressed={authMode==='login'} className={authMode==='login'?'active':''} onClick={()=>this.setState({authMode:'login',authError:'',authInfo:''})}>Sign in</button><button type="button" disabled={busy} aria-pressed={authMode==='register'} className={authMode==='register'?'active':''} onClick={()=>this.setState({authMode:'register',authError:'',authInfo:''})}>Register</button></div>}
          {authError&&<div className="auth-error" role="alert"><Icon name="info" size={17}/><span>{authError}</span></div>}
          {authInfo&&<div className="auth-info" role="status"><Icon name="check" size={17}/><span>{authInfo}</span></div>}
          <form onSubmit={(e:any)=>{e.preventDefault();recovery?this.recoverPassword():this.auth()}} aria-busy={busy}>
            {authMode==='register'&&<Field label="Full name"><input required autoComplete="name" maxLength={100} minLength={2} value={authName} onChange={(e:any)=>this.setState({authName:e.target.value})} placeholder="Your name"/></Field>}
            {authMode!=='reset'&&<Field label="Email address"><input id="auth-email" required type="email" autoComplete="email" maxLength={200} value={authEmail} onChange={(e:any)=>this.setState({authEmail:e.target.value})} placeholder="you@example.com"/></Field>}
            {authMode!=='forgot'&&<Field label={authMode==='reset'?'New password':'Password'}><div className="password-input"><input id="auth-password" required type={showPassword?'text':'password'} autoComplete={authMode==='register'||authMode==='reset'?'new-password':'current-password'} value={authPassword} onChange={(e:any)=>this.setState({authPassword:e.target.value,authError:''})} placeholder={authMode==='login'?'Enter password':'Use a passphrase of at least 15 characters'} minLength={authMode==='login'?1:15} maxLength={128}/><button type="button" className="icon-btn" aria-label={showPassword?'Hide password':'Show password'} aria-pressed={showPassword} onClick={()=>this.setState({showPassword:!showPassword})}><Icon name="eye" size={18}/></button></div></Field>}
            {(authMode==='register'||authMode==='reset')&&<div className="password-guidance" aria-live="polite"><strong>{(window as any).carebridgeTranslate('Password guidance')}</strong><ul><li className={Array.from(authPassword).length>=15?'is-valid':''}>{Array.from(authPassword).length>=15?'✓':'○'} {(window as any).carebridgeTranslate('At least 15 characters')} ({Array.from(authPassword).length}/15)</li><li>✓ {(window as any).carebridgeTranslate('Spaces and long passphrases are allowed')}</li><li>✓ {(window as any).carebridgeTranslate('No uppercase, number or symbol combinations are required')}</li><li>{(window as any).carebridgeTranslate('Common and compromised passwords are checked against local and breach-derived blocklists when available')}</li>{authPassword.length>0&&<li className="password-strength">{(window as any).carebridgeTranslate('Guessability estimate')}: {passwordStrengthScore(authPassword,authName,authEmail)===null?(window as any).carebridgeTranslate('Strength checker unavailable'):(window as any).carebridgeTranslate(['Very weak','Weak','Fair','Strong','Very strong'][passwordStrengthScore(authPassword,authName,authEmail)!])+' ('+passwordStrengthScore(authPassword,authName,authEmail)+'/4)'}</li>}{authPassword.length>0&&passwordStrengthScore(authPassword,authName,authEmail)!==null&&passwordStrengthScore(authPassword,authName,authEmail)!<3&&<li>{(window as any).carebridgeTranslate('Try a longer, less predictable passphrase')}</li>}</ul></div>}
            {(authMode==='register'||authMode==='reset')&&<Field label={authMode==='register'?'Confirm password':'Confirm new password'}><input required id="auth-confirm-password" type={showPassword?'text':'password'} autoComplete="new-password" minLength={15} maxLength={128} value={confirmPassword} onChange={(e:any)=>this.setState({confirmPassword:e.target.value,authError:''})} placeholder="Enter your password again"/></Field>}
            {authMode==='login'&&<button type="button" className="forgot-password-link" disabled={busy} onClick={()=>this.setState({authMode:'forgot',authPassword:'',authError:'',authInfo:''})}>Forgot password?</button>}
            <button className="btn btn-primary wide auth-submit" type="submit" disabled={busy||(authMode==='reset'&&!resetToken)}>{busy?'Please wait...':authMode==='forgot'?'Send reset link':authMode==='reset'?'Reset password':authMode==='login'?'Sign in':'Create account'}<Icon name="arrow" size={17}/></button>
          </form>
          {!recovery&&<div className="google-login-section"><div className="auth-divider"><span>or continue with Google</span></div><button type="button" className="social-btn google-btn" disabled={busy} onClick={()=>this.socialSignIn('google')}><GoogleIcon/>Continue with Google</button></div>}
          {recovery&&<button type="button" className="auth-back-link" disabled={busy} onClick={()=>this.setState({authMode:authMode==='reset'?'forgot':'login',authPassword:'',confirmPassword:'',authError:'',authInfo:'',resetToken:''})}>{authMode==='reset'?'Request a new link':'Back to sign in'}</button>}
          
          <div className="modal-fineprint"><Icon name="shield" size={13}/><span>Protected with AES-256-GCM encrypted care records and PDPA privacy safeguards.</span></div>
        </div>
      </section>
    </div>
  }

  renderDetail():any {const r=this.state.resourceDetail;if(!r)return null;return <div className="modal-backdrop" onClick={()=>this.setState({resourceDetail:null})}><div className="detail-modal" onClick={(e:any)=>e.stopPropagation()}><button className="modal-x" onClick={()=>this.setState({resourceDetail:null})}><Icon name="close"/></button><div className="resource-icon large"><Icon name="building" size={28}/></div><Badge variant={r.verified?'verified':'demo'}>{r.verified?'Verified partner':'Directory listing'}</Badge><h2>{r.name}</h2><p>{r.description}</p><div className="detail-lines"><div><Icon name="pin" size={17}/><span>{r.city} · {r.address||'Address not provided'}</span></div><div><Icon name="heart" size={17}/><span>{r.type} · {r.stage}</span></div><div><Icon name="file" size={17}/><span>{r.source||'Source not supplied'}</span></div></div><Notice kind="warning">Demo information is not a real referral. Verify official contact details independently before contacting a service.</Notice><button className="btn btn-primary wide" onClick={()=>this.setState({resourceDetail:null})}>Close details</button></div></div>}
  render():any {return <div className={'app-shell '+(this.state.sidebarCollapsed?'sidebar-collapsed ':'')+(this.state.sidebarOpen?'sidebar-open':'')}>{this.state.sidebarOpen&&<button className="sidebar-scrim" aria-label="Close navigation" onClick={()=>{this.setState({sidebarOpen:false});document.getElementById('sidebar-toggle')?.focus()}}/>}{this.renderSidebar()}<div className="main-area" aria-hidden={this.state.loginOpen||this.state.sidebarOpen?true:undefined}>{this.renderTopbar()}{this.state.view==='agent'&&<AgentPanel user={this.state.user} circles={this.state.circles} onLogin={()=>this.setState({loginOpen:true})} onRefresh={()=>this.refreshPrivate()}/>} {this.state.view==='overview'&&this.renderOverview()}{this.state.view==='resources'&&this.renderResources()}{this.state.view==='navigator'&&this.renderNavigator()}{this.state.view==='knowledge'&&this.renderKnowledge()}{this.state.view==='circles'&&this.renderCircles()}{this.state.view==='logs'&&this.renderLogs()}{this.state.view==='admin'&&this.renderAdmin()}<div className="language-note">Language changes the interface. Resource descriptions, knowledge documents, user entries and assistant answers remain in their original language.</div><footer className="footer">© 2026 CareBridge <span>Designed for dementia care support · Not a medical device</span></footer></div>{this.state.loginOpen&&this.renderLogin()}{this.renderDetail()}{this.state.toast&&<div className={'toast '+this.state.toast.type} role="alert">{this.state.toast.type==='error'?<Icon name="info" size={18}/>:<Icon name="check" size={18}/>}<span>{this.state.toast.message}</span><button onClick={()=>this.setState({toast:null})}><Icon name="close" size={15}/></button></div>}</div>}
}

ReactDOM.render(<App />,document.getElementById('root'));
