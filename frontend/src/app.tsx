/// <reference path="./assistant.tsx" />
/** CareBridge demo UI — React 16 compatible, authored in TypeScript. */
declare const React: any;
declare const ReactDOM: any;
declare namespace JSX { interface IntrinsicElements { [elemName: string]: any } interface ElementChildrenAttribute { children: {} } }

const h: (...args: any[]) => any = (type: any, props: any, ...children: any[]) => {
  if (typeof type === 'string') {
    props = {...props};
    // Keep the original value for controlled select elements while translating the label.
    if (type === 'option' && props.value === undefined && typeof children[0] === 'string') props.value = children[0];
    for (const key of ['placeholder', 'title', 'aria-label']) if (typeof props[key] === 'string') props[key] = (window as any).carebridgeTranslate(props[key]);
    const translateChild = (child: any): any => Array.isArray(child) ? child.map(translateChild) : (window as any).carebridgeTranslate(child);
    children = children.map(translateChild);
  }
  return React.createElement(type, props, ...children);
};

type View = 'schedule' | 'memory' | 'overview' | 'resources' | 'facility-map' | 'patient-status' | 'navigator' | 'knowledge' | 'circles' | 'logs' | 'admin';
type Role = 'caregiver' | 'admin';
interface User { id: number; name: string; email: string; role: Role }
interface Resource { id: number; name: string; type: string; city: string; address: string; description: string; phone: string; stage: string; verified: boolean; demo: boolean; source: string }
interface Guide { id: number; title: string; topic: string; stage: string; body: string; source: string; reviewed: boolean; demo: boolean }
interface CareTask { id: number; title: string; due_date: string; assigned_to: number | null; done: boolean }
interface CareLog { id: number; date: string; mood: string; meals: string; vitals: string; behaviors: string; activities: string; notes: string; medications?: string; incidents?: string; created_by_name: string }
interface Member { id: number; name: string; email: string; role: string }
interface Circle { patient?: {age:number|null; background:string; needs:string; synthetic:boolean}|null; id: number; name: string; recipient_name: string; stage: string; created_by: number; members: Member[]; tasks: CareTask[]; logs: CareLog[] }
interface Answer {citations:{id:number;title:string;source:string;reviewed:boolean;demo:boolean}[]}
interface Navigation { stage: string; need: string; resources: Resource[]; guides: Guide[]; notice: string }
interface Toast { message: string; type: 'error' | 'success' }
const TOOL_FIELDS:Record<string,Record<string,string>>={
  zh:{'Translation':'译文','Original record':'原始记录','Record ID':'记录编号','Identified needs:':'识别到的需求：','Most recent recorded observations; not a clinical summary or diagnosis.':'以下为近期记录，不是临床摘要或诊断。','Keyword matches from your question and selected records; not a diagnosis.':'根据问题和所选记录匹配的关键词，不构成诊断。','Counts reflect keyword mentions in at most 30 records, not symptom frequency or a clinical trend.':'计数只表示最多 30 条记录中关键词出现的次数，不代表症状频率或临床趋势。','Fictional and unverified listings are not real referrals. Verify current information independently.':'虚构和未核实的机构不是真实转介，请独立核实最新信息。',mood:'情绪',meals:'饮食',behaviors:'行为',activities:'活动',notes:'备注',sleep:'睡眠',communication:'沟通',repetition:'重复提问',bathing:'洗澡',eating:'饮食',safety:'安全',wandering:'走失',agitation:'焦躁',toileting:'如厕',support:'照护支持'},
  ms:{'Translation':'Terjemahan','Original record':'Rekod asal','Record ID':'ID rekod','Identified needs:':'Keperluan dikenal pasti:','Most recent recorded observations; not a clinical summary or diagnosis.':'Pemerhatian terkini yang direkodkan; bukan ringkasan klinikal atau diagnosis.','Keyword matches from your question and selected records; not a diagnosis.':'Padanan kata kunci daripada soalan dan rekod; bukan diagnosis.','Counts reflect keyword mentions in at most 30 records, not symptom frequency or a clinical trend.':'Kiraan menunjukkan sebutan dalam sehingga 30 rekod, bukan kekerapan gejala atau trend klinikal.','Fictional and unverified listings are not real referrals. Verify current information independently.':'Senarai rekaan dan belum disahkan bukan rujukan sebenar. Sahkan maklumat secara bebas.',mood:'Emosi',meals:'Makanan',behaviors:'Tingkah laku',activities:'Aktiviti',notes:'Catatan',sleep:'tidur',communication:'komunikasi',repetition:'soalan berulang',bathing:'mandi',eating:'makan',safety:'keselamatan',wandering:'merayau',agitation:'gelisah',toileting:'tandas',support:'sokongan'}
};

interface State {
  view: View; user: User | null; resources: Resource[]; knowledge: Guide[]; circles: Circle[];
  activeCircleId: number | null; options: { cities: string[]; types: string[] }; busy: boolean;
  loginOpen: boolean; authMode: 'login' | 'register'; authName: string; authEmail: string; authPassword: string;
  search: string; city: string; resourceType: string; stageFilter: string; resourceDetail: Resource | null;
  navStage: string; navNeed: string; navResult: Navigation | null;
  assistantOpen:boolean;assistantPrompt:AssistantPrompt|null;assistantRevision:number;memoryCircleId:number|null;
  scheduleRange:ScheduleRange;scheduleContext?:ScheduleContext;schedulePreview?:SchedulePlan;scheduleHandover?:ScheduleHandover;scheduleRevision:number;
  knowledgeSelection:number|null;
  newCircleName: string; recipientName: string; circleStage: string; inviteEmail: string;
  taskName: string; taskDate: string; logDate: string; logMood: string; logMeals: string; logVitals: string; logBehaviors: string; logActivities: string; logNotes: string; logMedications: string; logIncidents: string;
  facilityFilters: FacilityFilters; statusCircleId: number|null;
  newResourceName: string; newResourceCity: string; newResourceType: string; newResourceDescription: string;
  newGuideTitle: string; newGuideTopic: string; newGuideBody: string;
  adminOverview: any; toast: Toast | null; language: string;
}

const NAV: { view: View; icon: string; title: string; subtitle?: string }[] = [
  {view:'overview', icon:'grid', title:'Overview', subtitle:'See your care dashboard'},
  {view:'resources', icon:'map', title:'Find Support', subtitle:'Search care services'},
  {view:'facility-map', icon:'pin', title:'Care Facility Map', subtitle:'Compare services and budgets'},
  {view:'navigator', icon:'compass', title:'Care Navigator', subtitle:'Explore support by care stage'},
  {view:'knowledge', icon:'book', title:'Knowledge Assistant', subtitle:'Ask about caregiving'},
  {view:'patient-status', icon:'activity', title:'Patient Status', subtitle:'Ask about recent care records'},
  {view:'circles', icon:'users', title:'Care Circles', subtitle:'Coordinate with your care team'},
  {view:'logs', icon:'clipboard', title:'Daily Care Logs', subtitle:'Record daily observations'},
  {view:'schedule', icon:'calendar', title:'Care Schedule', subtitle:'Coordinate caregiver shifts'},
  {view:'memory', icon:'file', title:'Memory', subtitle:'Manage assistant memory'},
];
const STAGES = ['Mild', 'Moderate', 'Severe'];
const NEEDS = ['General support','Finding services','Daily care','Safety at home','Caregiver wellbeing'];
const TODAY = new Date().toISOString().slice(0,10);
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
function Notice(p: { children: any; kind?: string }): any { return <div className={'notice '+(p.kind || '')}><Icon name="info" size={18}/><div>{p.children}</div></div> }
function Badge(p: { children: any; variant?: string }): any {return <span className={'badge '+(p.variant || '')}>{p.children}</span>}
function Heading(p: { eyebrow?: string; title: string; subtitle?: string; action?: any }): any {
  return <div className="page-heading"><div><div className="eyebrow">{p.eyebrow || 'CAREBRIDGE PLATFORM'}</div><h1>{p.title}</h1>{p.subtitle && <p>{p.subtitle}</p>}</div>{p.action}</div>
}
function Empty(p: { icon?: string; title: string; detail: string }): any {
  return <div className="empty"><div className="empty-icon"><Icon name={p.icon || 'search'} size={28}/></div><h3>{p.title}</h3><p>{p.detail}</p></div>
}
function Field(p: { label: string; children: any; key?:any }): any {return <label className="form-field"><span>{p.label}</span>{p.children}</label>}
function SectionTitle(p: {title:string; label?:string; action?:any}): any {return <div className="section-title"><div><h2>{p.title}</h2>{p.label && <p>{p.label}</p>}</div>{p.action}</div>}
function ResourceTile(p: { r: Resource; open: (r:Resource)=>void; key?: any }): any {
  const r=p.r;
  return <article className="resource-card"><div className="resource-top"><div className="resource-icon"><Icon name={r.type==='Clinic'?'activity':r.type==='Day Care'?'heart':r.type==='Home Care'?'shield':r.type==='Respite Care'?'clock':'users'} size={24}/></div><Badge variant={r.verified ? 'verified' : 'demo'}>{r.demo?'Sample listing':r.verified?'Verified':'Pending verification'}</Badge></div><div className="resource-type">{r.type}</div><h3>{r.name}</h3><p className="clamp-2">{r.description}</p><div className="resource-bottom"><span><Icon name="pin" size={15}/> {r.city}</span><button className="link-btn" onClick={()=>p.open(r)}>View details <Icon name="arrow" size={15}/></button></div></article>
}
async function api<T=any>(path: string, method: string='GET', body?: any): Promise<T> {
  const token = localStorage.getItem('carebridge_token');
  const res = await fetch('/api'+path,{method,headers:{'Content-Type':'application/json', ...(token?{'Authorization':'Bearer '+token}:{})},body:body===undefined?undefined:JSON.stringify(body)});
  const payload = await res.json().catch(()=>({}));
  if(!res.ok){
    const detail=payload.detail;
    if(detail&&typeof detail.message==='string'){
      const issues=Array.isArray(detail.issues)?detail.issues.map((issue:any)=>[issue.date,issue.start_time&&issue.end_time?issue.start_time+'–'+issue.end_time:'',issue.message].filter(Boolean).join(' · ')).join(' | '):'';
      throw Error([detail.message,issues].filter(Boolean).join(' '));
    }
    throw Error(typeof detail==='string'?detail:'Request failed ('+res.status+')');
  }
  return payload as T;
}


type FacilityFilters = Partial<Record<'q'|'city'|'service'|'max_budget'|'min_rating'|'language'|'availability'|'wheelchair'|'transport'|'sort', string|number|boolean>>;
interface FacilityMapRow {
  id: string; name: string; city: string; state: string; service: string;
  latitude: number; longitude: number; monthly_cost_myr: number; rating: number;
  reviews: {author:string; rating:number; comment:string}[];
  languages: string[]; availability: string; wheelchair: boolean; transport: boolean;
  staffing: string; description: string;
}
const FACILITY_CITIES = ['Kuala Lumpur','Petaling Jaya','Shah Alam','George Town','Ipoh','Johor Bahru','Seremban','Melaka','Kota Kinabalu','Kuching'];
const FACILITY_STATES = ['Selangor','Penang','Perak','Johor','Negeri Sembilan','Sabah','Sarawak'];
const FACILITY_SERVICES: Record<string,string> = {day_care:'Day care',residential:'Residential care',respite:'Respite care',home_care:'Home care',memory_care:'Memory care'};
const FACILITY_LANGUAGES: Record<string,string> = {en:'English',ms:'Bahasa Melayu',zh:'Mandarin',ta:'Tamil'};
const FACILITY_AVAILABILITY: Record<string,string> = {available:'Places available',waitlist:'Waiting list'};
const FACILITY_FILTER_KEYS: (keyof FacilityFilters)[] = ['q','city','service','max_budget','min_rating','language','availability','wheelchair','transport','sort'];
const STATUS_FIELDS: Record<string,string> = {medications:'Medications taken',incidents:'Episodes or symptoms',mood:'General mood',meals:'Meals & hydration',vitals:'Vitals',behaviors:'Behaviour observations',activities:'Daily activities',notes:'Additional notes'};

function translatedLabel(text: string): string {
  return (window as any).carebridgeTranslate(text);
}

function facilityPrice(value: number): string {
  return Intl.NumberFormat('en-MY',{style:'currency',currency:'MYR',maximumFractionDigits:0}).format(value);
}

class FacilityMap extends React.Component {
  props!: {rows: FacilityMapRow[]; selected: string|null; onSelect: (id:string)=>void};
  private node: HTMLElement | null = null;
  private map: any;
  private markerLayer: any;
  private markers: Record<string,any> = {};
  private active = false;
  private resize?: ResizeObserver;
  componentDidMount(){
    const leaflet = (window as any).L;
    if(!leaflet || !this.node) return;
    this.active = true;
    this.map = leaflet.map(this.node,{zoomControl:true,minZoom:4,maxZoom:15,maxBounds:[[ -12,89 ],[ 22,128 ]],maxBoundsViscosity:0.85,scrollWheelZoom:false,zoomAnimation:false})
      .setView([4.4,109.6],5);
    this.map.attributionControl.setPrefix(false);
    this.map.attributionControl.addAttribution('<a href="https://www.naturalearthdata.com/" target="_blank" rel="noopener noreferrer">Natural Earth</a>');
    this.markerLayer = leaflet.layerGroup().addTo(this.map);
    this.resize = new ResizeObserver(()=>this.map.invalidateSize({pan:false}));
    this.resize.observe(this.node);
    this.renderMarkers();
    fetch('/static/vendor/southeast-asia.geojson').then(result=>result.ok?result.json():null)
      .then(geo=>{if(geo && this.active)leaflet.geoJSON(geo,{interactive:false,style:(feature:any)=>({
        color:'#839da5',weight:0.8,fillColor:feature.properties.name==='Malaysia'?'#cbe2cd':'#e9eddc',fillOpacity:1
      })}).addTo(this.map)}).catch(()=>{});
  }
  componentDidUpdate(previous: FacilityMap['props']){
    if(previous.rows!==this.props.rows)this.renderMarkers();
    if(previous.selected!==this.props.selected)this.highlight();
  }
  componentWillUnmount(){
    this.active = false;
    this.resize?.disconnect();
    this.map?.remove();
  }
  fitMarkers(){
    if(!this.map)return;
    const positions = this.props.rows.map(row=>[row.latitude,row.longitude]);
    if(!positions.length){this.map.setView([4.4,109.6],5);return;}
    this.map.fitBounds(positions,{padding:[34,34],maxZoom:11,animate:false});
  }
  private renderMarkers(){
    if(!this.markerLayer)return;
    const leaflet = (window as any).L;
    this.markerLayer.clearLayers();
    this.markers = {};
    this.props.rows.forEach((row,index)=>{
      const icon = leaflet.divIcon({className:'facility-map-marker',html:String(index+1),iconSize:[27,27],iconAnchor:[13,13]});
      const marker = leaflet.marker([row.latitude,row.longitude],{icon,title:row.name,alt:row.name})
        .addTo(this.markerLayer);
      const label = document.createElement('span');
      label.textContent = row.name;
      marker.bindTooltip(label,{direction:'top',offset:[0,-14]});
      marker.on('click',()=>this.props.onSelect(row.id));
      this.markers[row.id] = marker;
    });
    this.fitMarkers();
    this.highlight();
  }
  private highlight(){
    const selected = this.props.selected;
    Object.entries(this.markers).forEach(([id,marker])=>{
      marker.getElement()?.classList.toggle('is-active',id===selected);
      marker.setZIndexOffset(id===selected?1000:0);
    });
    const marker = selected ? this.markers[selected] : null;
    if(marker){
      if(this.map.getZoom()<10)this.map.setView(marker.getLatLng(),10,{animate:false});
      else this.map.panInside(marker.getLatLng(),{padding:[35,35],animate:false});
      marker.openTooltip();
    }
  }
  render():any{
    return <div className="facility-map-frame">
      <div ref={(node:HTMLElement|null)=>{this.node=node}} className="facility-map-canvas" aria-label="Facility locations map"/>
      <div className="facility-map-toolbar"><button className="btn btn-outline micro" type="button" onClick={()=>this.fitMarkers()}><Icon name="compass" size={14}/> Fit results</button></div>
    </div>;
  }
}

const SERVICE_AGENT_EXAMPLES = [
  'I work during the day in Kuala Lumpur and need Mandarin-speaking care under RM 2000 with transport',
  'Looking for short-term respite care in Selangor with wheelchair access',
  'My parent tends to wander; recommend highly rated memory care in Penang',
];

class FacilityDirectory extends React.Component {
  props!: {initialFilters:FacilityFilters; language?:string; onAsk:()=>void};
  state:{filters:FacilityFilters;rows:FacilityMapRow[];selected:string|null; loading:boolean;error:string;
    agentQuery:string;agentUseAi:boolean;agentBusy:boolean;agentError:string;agentResult:any} = {
    filters:{...this.props.initialFilters},rows:[],selected:null,loading:true,error:'',
    agentQuery:'',agentUseAi:false,agentBusy:false,agentError:'',agentResult:null
  };
  private request = 0;
  componentDidMount(){this.load(this.state.filters);}
  componentDidUpdate(previous:FacilityDirectory['props']){
    if(previous.initialFilters!==this.props.initialFilters){
      const filters={...this.props.initialFilters};
      this.setState({filters});
      this.load(filters);
    }
  }
  componentWillUnmount(){this.request++;}
  async load(filters:FacilityFilters){
    const request = ++this.request;
    this.setState({loading:true,error:''});
    const params = new URLSearchParams();
    FACILITY_FILTER_KEYS.forEach(key=>{
      const value=filters[key];
      if(value !== undefined && value !== null && value !== '' && value !== false)params.set(key,String(value));
    });
    try{
      const rows=await api<FacilityMapRow[]>('/facilities-map?'+params.toString());
      if(request===this.request)this.setState({rows,selected:null,loading:false});
    }catch(error:any){if(request===this.request)this.setState({error:error.message,loading:false,rows:[],selected:null});}
  }
  async recommend(customQuery?:string){
    const query=(customQuery!==undefined?customQuery:this.state.agentQuery).trim();
    if(!query||this.state.agentBusy)return;
    this.setState({agentQuery:query,agentBusy:true,agentError:''});
    try{
      const result=await api<any>('/care-services/recommend','POST',{
        query, language:this.props.language||'en', use_ai:this.state.agentUseAi, current_filters:{}
      });
      const nextFilters:FacilityFilters={...(result.tool_result?.facility_filters||{})};
      this.setState({agentResult:result,agentBusy:false,filters:nextFilters});
      this.load(nextFilters);
    }catch(error:any){
      this.setState({agentBusy:false,agentError:error.message});
    }
  }
  applyRelaxation(filters:FacilityFilters){
    const nextFilters={...filters};
    this.setState({filters:nextFilters});
    this.load(nextFilters);
  }
  setFilter(key:keyof FacilityFilters,value:string|boolean){
    this.setState((state:FacilityDirectory['state'])=>({filters:{...state.filters,[key]:value}}));
  }
  selectFacility(id:string,fromMap:boolean){
    this.setState({selected:id},()=>{
      if(!fromMap)return;
      document.getElementById('facility-card-'+id)?.scrollIntoView({behavior:'smooth',block:'nearest'});
    });
  }
  render():any{
    const {filters,rows,selected,loading,error,agentQuery,agentUseAi,agentBusy,agentError,agentResult} = this.state;
    const chosen = rows.find(row=>row.id===selected);
    const location = String(filters.city||'');
    const knownLocations = [...FACILITY_CITIES,...FACILITY_STATES];
    const selectedLocation = knownLocations.find(place=>place.toLowerCase()===location.toLowerCase())||location;
    const agentTool = agentResult?.tool_result;
    return <div className="page facility-page">
      <Heading eyebrow="RESOURCE DIRECTORY" title="Care Facility Map" subtitle="Compare example care options by location, service and monthly budget." action={<button className="btn btn-outline small" onClick={this.props.onAsk}><Icon name="chat" size={16}/> Ask the assistant</button>}/>
      <Notice>All facilities, coordinates, prices and reviews on this page are fictional examples.</Notice>
      <section className="panel service-agent-panel" aria-label="Natural language care service recommendation">
        <SectionTitle title="Natural language care service recommendation" label="Describe your caregiving situation, location, budget, or support needs."/>
        <div className="chat-quick">
          {SERVICE_AGENT_EXAMPLES.map(example=><button type="button" key={example} disabled={agentBusy} onClick={()=>this.recommend(translatedLabel(example))}>{example}</button>)}
        </div>
        <form className="service-agent-form" onSubmit={(event:any)=>{event.preventDefault();this.recommend()}}>
          <input value={agentQuery} onChange={(e:any)=>this.setState({agentQuery:e.target.value})} maxLength={1000}
            placeholder="Describe your care needs (e.g. weekday supervision in KL under RM 2000 with transport)..."/>
          <label className="assistant-toggle"><input type="checkbox" checked={agentUseAi} onChange={(e:any)=>this.setState({agentUseAi:e.target.checked})}/> Use external AI</label>
          <button className="btn btn-primary small" type="submit" disabled={agentBusy||!agentQuery.trim()}><Icon name="sparkles" size={15}/> {agentBusy?'Analyzing…':'Recommend services'}</button>
          {agentResult&&<button className="btn btn-outline small" type="button" onClick={()=>{this.setState({agentQuery:'',agentResult:null,agentError:'',filters:{}});this.load({})}}>Reset</button>}
        </form>
        {agentError&&<Notice kind="warning">{agentError}</Notice>}
        {agentResult&&<div className="service-agent-result" aria-live="polite">
          <div className="service-agent-meta">
            <Badge variant={agentResult.ai_used?'verified':'neutral'}>{agentResult.ai_used?'AI recommended':agentResult.ai_fallback?'Local rules (AI unavailable)':'Local rules'}</Badge>
            {agentTool?.extracted_needs?.map((need:{key:string;label:string})=><Badge key={need.key} variant="neutral">{need.label}</Badge>)}
          </div>
          <p className="preserve-lines">{agentResult.answer}</p>
          {agentTool?.used_preferences&&Object.keys(agentTool.used_preferences).length>0&&<p className="muted"><strong>Saved preferences applied</strong> · {Object.keys(agentTool.used_preferences).map(key=>translatedLabel(FACILITY_REASON_LABELS[key]||key)).join(' · ')}</p>}
          {agentTool?.relaxations?.length>0&&<div className="service-agent-relax"><strong>Try a broader search</strong><div className="draft-actions">
            {agentTool.relaxations.map((item:any,idx:number)=><button className="btn btn-outline micro" type="button" key={item.key+'-'+idx} onClick={()=>this.applyRelaxation(item.facility_filters)}>
              {FACILITY_REASON_LABELS[item.key]||item.key}{typeof item.value==='string'&&item.value.startsWith('RM ')?' → '+item.value:''} · {item.count} <span>results</span></button>)}
          </div></div>}
        </div>}
      </section>
      <form className="panel facility-filter-panel" onSubmit={(event:any)=>{event.preventDefault();this.load(filters)}}>
        <div className="facility-filters">
          <Field label="Facility name or keyword"><input value={filters.q||''} onChange={(e:any)=>this.setFilter('q',e.target.value)} maxLength={100}/></Field>
          <Field label="City or state"><select value={selectedLocation} onChange={(e:any)=>this.setFilter('city',e.target.value)}><option value="">All locations</option>{FACILITY_CITIES.map(city=><option key={city} value={city}>{city}</option>)}{FACILITY_STATES.map(state=><option key={state} value={state}>{state}</option>)}{selectedLocation&&!knownLocations.includes(selectedLocation)&&<option value={selectedLocation}>{selectedLocation}</option>}</select></Field>
          <Field label="Service type"><select value={filters.service||''} onChange={(e:any)=>this.setFilter('service',e.target.value)}><option value="">All types</option>{Object.entries(FACILITY_SERVICES).map(([value,label])=><option key={value} value={value}>{label}</option>)}</select></Field>
          <Field label="Monthly budget limit (RM)"><input type="number" min="0" step="1" value={filters.max_budget??''} onChange={(e:any)=>this.setFilter('max_budget',e.target.value)}/></Field>
          <Field label="Minimum rating"><select value={filters.min_rating??''} onChange={(e:any)=>this.setFilter('min_rating',e.target.value)}><option value="">Any rating</option>{[3,3.5,4,4.5,5].map(rating=><option key={rating} value={rating}>{rating}+</option>)}{typeof filters.min_rating==='number'&&![3,3.5,4,4.5,5].includes(filters.min_rating)&&<option value={filters.min_rating}>{filters.min_rating}+</option>}</select></Field>
          <Field label="Care language"><select value={filters.language||''} onChange={(e:any)=>this.setFilter('language',e.target.value)}><option value="">Any language</option>{Object.entries(FACILITY_LANGUAGES).map(([value,label])=><option key={value} value={value}>{label}</option>)}</select></Field>
          <Field label="Availability"><select value={filters.availability||''} onChange={(e:any)=>this.setFilter('availability',e.target.value)}><option value="">Any availability</option>{Object.entries(FACILITY_AVAILABILITY).map(([value,label])=><option key={value} value={value}>{label}</option>)}</select></Field>
          <Field label="Sort by"><select value={filters.sort||'recommended'} onChange={(e:any)=>this.setFilter('sort',e.target.value)}><option value="recommended">Recommended</option><option value="price_asc">Lowest monthly cost</option><option value="rating_desc">Highest rating</option></select></Field>
        </div>
        <div className="facility-filter-actions">
          <label><input type="checkbox" checked={filters.wheelchair===true||filters.wheelchair==='true'} onChange={(e:any)=>this.setFilter('wheelchair',e.target.checked)}/> Wheelchair access</label>
          <label><input type="checkbox" checked={filters.transport===true||filters.transport==='true'} onChange={(e:any)=>this.setFilter('transport',e.target.checked)}/> Transport offered</label>
          <button className="btn btn-outline small" type="button" onClick={()=>{this.setState({filters:{}});this.load({});}}>Clear filters</button>
          <button className="btn btn-primary small" type="submit" disabled={loading}><Icon name="search" size={16}/> Apply filters</button>
        </div>
      </form>
      <div className="facility-layout">
        <div className="panel facility-map-panel">
          <FacilityMap rows={rows} selected={selected} onSelect={(id:string)=>this.selectFacility(id,true)}/>
          <div className="facility-map-caption"><Icon name="pin" size={16}/> Select a pin or a listing to see its details.</div>
          {chosen&&<div className="facility-selected" aria-live="polite"><strong>{chosen.name}</strong><span>{chosen.city} · {FACILITY_SERVICES[chosen.service]||chosen.service} · {facilityPrice(chosen.monthly_cost_myr)} / <span>month</span></span></div>}
        </div>
        <section className="panel facility-list-panel" aria-label="Matching facilities">
          <div className="facility-list-heading"><SectionTitle title="Matching facilities"/><span aria-live="polite">{loading?'Loading facilities…':rows.length} {!loading&&<span>results</span>}</span></div>
          {error&&<Notice kind="warning">{error}</Notice>}
          {!loading&&!error&&!rows.length&&<Empty title="No matching facilities" detail="Try widening your area or budget."/>}
          <div className="facility-results">
            {rows.map((row,index)=><article id={'facility-card-'+row.id} className={'facility-result '+(row.id===selected?'selected':'')} key={row.id}>
              <button className="facility-result-title" type="button" aria-pressed={row.id===selected} onClick={()=>this.selectFacility(row.id,false)}>
                <span className="facility-result-pin">{index+1}</span>
                <span><strong>{row.name}</strong><small>{row.city}, {row.state} · {FACILITY_SERVICES[row.service]||row.service}</small></span>
                <Icon name="pin" size={16}/>
              </button>
              <div className="facility-result-meta">
                <span><strong>{facilityPrice(row.monthly_cost_myr)}</strong> / <span>month</span></span>
                <span className="facility-rating">★ {row.rating.toFixed(1)} <span>({row.reviews.length})</span></span>
              </div>
              <div className="facility-chips"><Badge variant="neutral">{FACILITY_AVAILABILITY[row.availability]||row.availability}</Badge>{row.wheelchair&&<Badge variant="neutral">Wheelchair access</Badge>}{row.transport&&<Badge variant="neutral">Transport offered</Badge>}</div>
              <details>
                <summary>Details and demo reviews</summary>
                <p>{row.description}</p>
                <p><strong>Care language</strong> · {row.languages.map(lang=>translatedLabel(FACILITY_LANGUAGES[lang]||lang)).join(', ')}</p>
                <p><strong>Staffing</strong> · {row.staffing}</p>
                {row.reviews.map((review,i)=><div key={i} className="facility-review"><strong>{review.author} · ★ {review.rating}</strong><p>{review.comment}</p></div>)}
              </details>
            </article>)}
          </div>
        </section>
      </div>
    </div>;
  }
}

interface StatusResult {
  answer: string; response_language: string; intent: 'medications'|'incidents'|'overview'|'other';
  sources: {id:number;date:string;fields:Record<string,string>}[]; ai_used: boolean;
  ai_error?: 'context_too_large'|'unavailable'|null;
}

function CareRecordSources({sources}:{sources:StatusResult['sources']}):any{
  return sources.length>0?<details className="knowledge-documents status-sources"><summary>View original care records</summary>
    {sources.map(source=><div className="knowledge-document" key={source.id}><strong>{source.date}</strong> <small>#{source.id}</small>
      {Object.entries(source.fields).map(([key,value])=><p key={key}><strong>{STATUS_FIELDS[key]||key}</strong> · {value}</p>)}
    </div>)}
  </details>:null;
}

class ChatToolResult extends React.Component {
  props:any;
  state:any={busy:false,notice:'',error:'',appointment:null};
  async confirmTask(){const draft=this.props.result.draft;if(!draft)return;this.setState({busy:true,error:''});
    try{const result=await api('/agent/drafts/'+encodeURIComponent(draft.id)+'/confirm','POST',{});this.setState({busy:false,notice:result.already_confirmed?'Task was already added.':'Task added to your care circle.'});this.props.onRefresh()}
    catch(e:any){this.setState({busy:false,error:e.message})}}
  async save(id:string,rating?:string){try{await api(rating?'/agent/feedback':'/agent/favorites','POST',rating?{kind:'resource',item_id:String(id),rating}:{kind:'resource',item_id:String(id)});this.setState({notice:rating?'Feedback saved.':'Saved to favorites.'})}catch(e:any){this.setState({error:e.message})}}
  async prepare(id:number){this.setState({busy:true,error:''});try{const result=await api('/agent/run','POST',{question:'Prepare appointment questions',action:'appointment',resource_id:id});this.setState({busy:false,appointment:result})}catch(e:any){this.setState({busy:false,error:e.message})}}
  render():any{
    const r=this.props.result;
    const labels=TOOL_FIELDS[this.props.language]||{};
    if(r.tool==='patient_status')return <div className="agent-tool-result">
      <CareRecordSources sources={r.sources||[]}/>
      <button className="btn btn-outline micro" type="button" onClick={()=>this.props.onPatientStatus(r.circle_id)}><Icon name="activity" size={15}/> Open patient status</button>
    </div>;
    if(r.tool==='facilities'&&r.facility_filters!==undefined)return <div className="agent-tool-result">
      {r.extracted_needs?.length>0&&<div className="facility-chips">{r.extracted_needs.map((need:{key:string;label:string})=><Badge key={need.key} variant="neutral">{need.label}</Badge>)}</div>}
      {(r.items||[]).map((row:FacilityMapRow&{match_reasons?:{key:string;value:any}[]})=><div className="agent-item" key={row.id}>
        <strong>{row.name}</strong><p>{row.city} · {FACILITY_SERVICES[row.service]||row.service} · {facilityPrice(row.monthly_cost_myr)} / <span>month</span> · ★ {row.rating}</p>
        <div className="facility-chips"><Badge variant="neutral">{FACILITY_AVAILABILITY[row.availability]||row.availability}</Badge>{row.wheelchair&&<Badge variant="neutral">Wheelchair access</Badge>}{row.transport&&<Badge variant="neutral">Transport offered</Badge>}</div>
        {row.match_reasons?.length?<p><strong>Why it matches</strong> · {row.match_reasons.map(reason=>translatedLabel(FACILITY_REASON_LABELS[reason.key]||reason.key)+': '+String(reason.value)).join(' · ')}</p>:null}
      </div>)}
      {r.used_preferences&&Object.keys(r.used_preferences).length>0&&<p><strong>Saved preferences applied</strong> · {Object.keys(r.used_preferences).map(key=>translatedLabel(FACILITY_REASON_LABELS[key]||key)).join(' · ')}</p>}
      {r.relaxations?.length>0&&<div><strong>Try a broader search</strong><div className="draft-actions">{r.relaxations.map((item:any,idx:number)=><button className="btn btn-outline micro" type="button" key={item.key+'-'+idx} onClick={()=>this.props.onMap(item.facility_filters)}>
        {FACILITY_REASON_LABELS[item.key]||item.key}{typeof item.value==='string'&&item.value.startsWith('RM ')?' → '+item.value:''} · {item.count} <span>results</span></button>)}</div></div>}
      <button className="btn btn-outline micro" type="button" onClick={()=>this.props.onMap(r.facility_filters||{})}><Icon name="pin" size={15}/> Open facility map</button>
    </div>;
    return <div className="agent-tool-result">
    {r.notice&&<p>{labels[r.notice]||r.notice}</p>}{this.state.notice&&<Notice>{this.state.notice}</Notice>}{this.state.error&&<Notice kind="warning">{this.state.error}</Notice>}
    {r.detected_needs?.length>0&&!r.selected_fields?.length&&<p><strong>{labels['Identified needs:']||'Identified needs:'} </strong>{r.detected_needs.map((need:string)=>labels[need]||need).join(', ')}</p>}
    {r.needs_location&&<p>Choose a city to narrow the results.</p>}
    {r.comparison&&<div className="agent-item"><strong>Recorded mentions, not a diagnosis</strong><p>{r.comparison.previous_start} → {r.comparison.current_start}: {r.comparison.previous_logs} logs</p><p>{r.comparison.current_start} → {r.comparison.current_end}: {r.comparison.current_logs} logs</p><p>Previous: {JSON.stringify(r.comparison.previous_mentions)}</p><p>Current: {JSON.stringify(r.comparison.current_mentions)}</p></div>}
    {r.draft&&<div className="agent-item"><strong>Task draft: {r.draft.title}</strong><p>{r.draft.due_date||'No due date'}</p><button className="btn btn-primary small" disabled={this.state.busy} onClick={()=>this.confirmTask()}>Confirm and add task</button></div>}
    {r.items?.map((item:any,i:number)=><div className="agent-item" key={item.id||item.date||i}><strong>{item.title||item.name||item.date}</strong>
      {item.type&&<p>{item.city} · {item.type} · {item.stage}</p>}{item.demo!==undefined&&<p><Badge variant={item.verified?'verified':'demo'}>{item.demo?'Fictional sample listing':item.verified?'Admin verified':'Verification pending'}</Badge></p>}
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
  state:any; constructor(props:any){super(props);this.state={editing:false,busy:false,error:'',...this.values(props.log)};}
  values(log:CareLog){return {date:log.date,mood:log.mood,meals:log.meals,vitals:log.vitals,behaviors:log.behaviors,activities:log.activities,notes:log.notes,medications:log.medications||'',incidents:log.incidents||''};}
  async save(){const {date,mood,meals,vitals,behaviors,activities,notes,medications,incidents}=this.state;this.setState({busy:true,error:''});
    try{await api('/care-logs/'+this.props.log.id,'PATCH',{date,mood,meals,vitals,behaviors,activities,notes,medications,incidents});this.setState({editing:false,busy:false});this.props.onRefresh()}
    catch(e:any){this.setState({busy:false,error:e.message})}}
  render():any{const l=this.props.log;if(this.state.editing)return <div className="log-entry"><strong>Edit care record</strong>
    <Field label="Date"><input type="date" value={this.state.date} onChange={(e:any)=>this.setState({date:e.target.value})}/></Field>
    {([['mood','General mood'],['meals','Meals & hydration'],['vitals','Vitals'],['behaviors','Behaviour observations'],['medications','Medications taken'],['incidents','Episodes or symptoms'],['activities','Daily activities'],['notes','Additional notes']] as [string,string][]).map(([key,label])=><Field label={label} key={key}><textarea rows={2} value={this.state[key]} onChange={(e:any)=>this.setState({[key]:e.target.value})}/></Field>)}
    {this.state.error&&<Notice kind="warning">{this.state.error}</Notice>}<button className="btn btn-primary small" disabled={this.state.busy} onClick={()=>this.save()}>Save changes</button> <button className="btn btn-outline small" onClick={()=>this.setState({editing:false,...this.values(l)})}>Cancel</button></div>;
   return <div className="log-entry"><div className="log-entry-head"><div className="log-date-icon"><Icon name="calendar" size={18}/></div><div><strong>{l.date}</strong><small>By {l.created_by_name}</small></div><Badge variant="neutral">{l.mood||'No mood'}</Badge></div>
   {l.meals&&<p><strong>Meals:</strong> {l.meals}</p>}{l.vitals&&<p><strong>Vitals:</strong> {l.vitals}</p>}{l.behaviors&&<p><strong>Behaviours:</strong> {l.behaviors}</p>}{l.medications&&<p><strong>Medications taken</strong> · {l.medications}</p>}{l.incidents&&<p><strong>Episodes or symptoms</strong> · {l.incidents}</p>}{l.activities&&<p><strong>Activities:</strong> {l.activities}</p>}{l.notes&&<p><strong>Notes:</strong> {l.notes}</p>}
   <button className="btn btn-outline small" onClick={()=>this.setState({editing:true,...this.values(l)})}>Edit record</button></div>}
}

class App extends React.Component {
  state: State = {
    view:'overview', user:null, resources:[], knowledge:[], circles:[], activeCircleId:null,
    options:{cities:[],types:[]}, busy:false, loginOpen:false, authMode:'login', authName:'', authEmail:'', authPassword:'',
    search:'',city:'',resourceType:'',stageFilter:'',resourceDetail:null,
    navStage:'Mild',navNeed:'General support',navResult:null,
    assistantOpen:false,assistantPrompt:null,assistantRevision:0,memoryCircleId:null,scheduleRange:usualSchedule(),scheduleRevision:0,knowledgeSelection:null,
    newCircleName:'',recipientName:'',circleStage:'Mild',inviteEmail:'',
    taskName:'',taskDate:'',logDate:TODAY,logMood:'Calm',logMeals:'',logVitals:'',logBehaviors:'',logActivities:'',logNotes:'',logMedications:'',logIncidents:'',
    facilityFilters:{},statusCircleId:null,
    newResourceName:'',newResourceCity:'',newResourceType:'Clinic',newResourceDescription:'',newGuideTitle:'',newGuideTopic:'General',newGuideBody:'',
    adminOverview:null,toast:null,language:localStorage.getItem('carebridge_language') || 'en'
  };
  async componentDidMount() {
    await this.refreshPublic();
    if(localStorage.getItem('carebridge_token')){
      try{
        const user=await api<User>('/auth/me');
        this.setState({user});
        await this.refreshPrivate(user);
      }catch(_){localStorage.removeItem('carebridge_token');}
    }
  }
  private assistantSequence=0;
  openAssistant(text?:string,circleId?:number,knowledgeId?:number){
    const prompt=text===undefined&&circleId===undefined?null:{text:text===undefined?undefined:translatedLabel(text),circleId,knowledgeId,sequence:++this.assistantSequence};
    this.setState({assistantOpen:true,assistantPrompt:prompt});
  }
  openSchedule(circleId:number|null,preview?:SchedulePlan,handover?:ScheduleHandover){
    this.setState((state:State)=>({activeCircleId:circleId??state.activeCircleId,assistantOpen:false,schedulePreview:preview,
      scheduleHandover:handover,scheduleRevision:state.scheduleRevision+1,scheduleRange:preview?{start:preview.start,end:preview.end}:state.scheduleRange}));
    this.changeView('schedule');
  }
  openMemory(circleId:number|null){
    this.setState({memoryCircleId:circleId,assistantOpen:false});
    this.changeView('memory');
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
  openFacilityMap(filters:FacilityFilters={}){this.setState({facilityFilters:filters,assistantOpen:false});this.changeView('facility-map');}
  openPatientStatus(circleId:number|null){this.setState({statusCircleId:circleId,assistantOpen:false});this.changeView('patient-status');}
  changeView(view:View){this.setState({view,resourceDetail:null});window.scrollTo({top:0,behavior:'smooth'}); if(view==='navigator'&&!this.state.navResult)this.runNavigation();}
  async auth(email?:string, password?:string) {
    const isRegister=this.state.authMode==='register' && !email;
    const address=(email || this.state.authEmail).trim();const secret=password || this.state.authPassword;
    if(!address || !secret){this.showToast('Enter your email and password.','error');return}
    this.setState({busy:true});
    try {
      const result=await api<{user:User;token:string}>(isRegister?'/auth/register':'/auth/login','POST',isRegister?{name:this.state.authName,email:address,password:secret}:{email:address,password:secret});
      localStorage.setItem('carebridge_token',result.token);
      this.setState({user:result.user,loginOpen:false,authPassword:'',authEmail:'',busy:false,view:'overview',assistantPrompt:null,assistantOpen:false});
      await this.refreshPrivate(result.user);
      this.showToast('Welcome, '+result.user.name+'!');
    }catch(err:any){this.setState({busy:false});this.showToast(err.message,'error')}
  }
  logout(){localStorage.removeItem('carebridge_token');this.setState({user:null,circles:[],activeCircleId:null,statusCircleId:null,assistantOpen:false,assistantPrompt:null,view:'overview'});this.showToast('Signed out.')}
  async runNavigation() {
    this.setState({busy:true});
    try {const query='?stage='+encodeURIComponent(this.state.navStage)+'&need='+encodeURIComponent(this.state.navNeed);const navResult=await api<Navigation>('/navigation'+query);this.setState({navResult});}
    catch(err:any){this.showToast(err.message,'error')}
    finally{this.setState({busy:false})}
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
    try {await api('/circles/'+id+'/logs','POST',{date:this.state.logDate,mood:this.state.logMood,meals:this.state.logMeals,vitals:this.state.logVitals,behaviors:this.state.logBehaviors,activities:this.state.logActivities,notes:this.state.logNotes,medications:this.state.logMedications,incidents:this.state.logIncidents});this.setState({logMeals:'',logVitals:'',logBehaviors:'',logActivities:'',logNotes:'',logMedications:'',logIncidents:''});await this.refreshPrivate();this.showToast('Care log saved.')}
    catch(err:any){this.showToast(err.message,'error')}
  }
  async createResource(){try {await api('/admin/resources','POST',{name:this.state.newResourceName,type:this.state.newResourceType,city:this.state.newResourceCity,description:this.state.newResourceDescription});this.setState({newResourceName:'',newResourceCity:'',newResourceDescription:''});await this.refreshPublic();await this.refreshPrivate();this.showToast('Resource added — pending verification.')}
    catch(err:any){this.showToast(err.message,'error')}
  }
  async verifyResource(r:Resource){try {await api('/admin/resources/'+r.id+'/verified','PATCH',{verified:!r.verified});await this.refreshPublic();await this.refreshPrivate();this.showToast('Verification status updated.')}
    catch(err:any){this.showToast(err.message,'error')}
  }
  async createGuide(){try {await api('/admin/knowledge','POST',{title:this.state.newGuideTitle,topic:this.state.newGuideTopic,body:this.state.newGuideBody});this.setState({newGuideTitle:'',newGuideBody:''});await this.refreshPublic();await this.refreshPrivate();this.showToast('Knowledge document added. Source review is still required.')}
    catch(err:any){this.showToast(err.message,'error')}
  }
  renderSidebar():any {const {view,user}=this.state;return <aside className="sidebar">
    <div className="brand"><div className="brand-logo"><Icon name="heart" size={23}/></div><div><strong>CareBridge</strong><small>DEMENTIA CARE SUPPORT</small></div></div>
    <div className="sidebar-label">WORKSPACE</div><nav className="nav-list" aria-label="Main navigation">{NAV.map(item=><button key={item.view} className={'nav-item '+(view===item.view?'selected':'')} onClick={()=>this.changeView(item.view)}><Icon name={item.icon} size={19}/><span className="nav-copy"><strong>{item.title}</strong><small>{item.subtitle}</small></span>{view===item.view && <span className="nav-selection-dot"/>}</button>)}
      {user?.role==='admin'&&<button className={'nav-item '+(view==='admin'?'selected':'')} onClick={()=>this.changeView('admin')}><Icon name="settings" size={19}/><span className="nav-copy"><strong>Admin Console</strong><small>Manage resources and guides</small></span></button>}
    </nav><div className="sidebar-bottom"><div className="side-help"><div className="help-spark"><Icon name="sparkles" size={21}/></div><strong>You're not alone.</strong><p>Find resources, share care responsibilities, and feel supported.</p><button onClick={()=>this.changeView('knowledge')}>Explore knowledge <Icon name="arrow" size={14}/></button></div><div className="side-footer">CAPSTONE MVP <span>v0.1</span></div></div>
  </aside>}
  renderTopbar():any {const {user,language}=this.state;return <header className="topbar"><div className="breadcrumbs">CareBridge <Icon name="chevron" size={13}/><b>{NAV.find(i=>i.view===this.state.view)?.title || 'Admin Console'}</b></div><div className="top-actions"><button className="btn btn-outline small assistant-launcher" type="button" aria-expanded={this.state.assistantOpen} onClick={()=>this.state.assistantOpen?this.setState({assistantOpen:false}):this.openAssistant()}><Icon name="sparkles" size={17}/> <span>Assistant</span></button><label className="language-picker"><span className="sr-only">Language / Bahasa / 语言</span><select aria-label="Language / Bahasa / 语言" value={language} onChange={(e:any)=>{const language=e.target.value;localStorage.setItem('carebridge_language',language);document.documentElement.lang=language==='zh'?'zh-Hans':language;this.setState({language})}}><option value="en">English</option><option value="ms">Bahasa Melayu</option><option value="zh">中文</option></select></label><span className="demo-pill"><span/> DEMO ENVIRONMENT</span>{user?<div className="profile"><div className="avatar">{user.name.charAt(0)}</div><span><strong>{user.name}</strong><small>{user.role==='admin'?'Administrator':'Caregiver'}</small></span><button className="icon-btn" title="Sign out" onClick={()=>this.logout()}><Icon name="logout"/></button></div>:<button className="btn btn-primary small" onClick={()=>this.setState({loginOpen:true})}>Sign in <Icon name="arrow" size={15}/></button>}</div></header>}
  renderOverview():any {const {resources,knowledge,user,circles}=this.state; const done=circles.reduce((n,c)=>n+c.tasks.filter(t=>t.done).length,0);return <div className="page">
    <Heading eyebrow="YOUR CARE COMPANION" title={user?'Welcome back, '+user.name.split(' ')[0]:'Better care begins with better support.'} subtitle="One place for reliable navigation, caregiving knowledge, and shared daily care." />
    <div className="hero"><div className="hero-text"><span className="hero-kicker"><Icon name="sparkles" size={15}/> CARE WITH CONFIDENCE</span><h2>Every small act of care<br/>makes a difference.</h2><p>Explore support services, find practical information, and stay connected with your care team — all in one place.</p><div className="hero-ctas"><button className="btn btn-white" onClick={()=>this.changeView('resources')}>Explore resources <Icon name="arrow" size={17}/></button><button className="hero-link" onClick={()=>this.changeView('navigator')}>Find guided support <Icon name="chevron" size={16}/></button></div></div><div className="hero-art" aria-hidden="true"><div className="halo halo-one"/><div className="halo halo-two"/><div className="hero-heart"><Icon name="heart" size={94}/></div><span className="art-bubble a">✦</span><span className="art-bubble b">♡</span><span className="art-bubble c">+</span></div></div>
    <div className="stats-grid"><div className="stat-card"><div className="stat-icon blue"><Icon name="building"/></div><div><div className="stat-number">{resources.length}</div><span>Support resources</span></div></div><div className="stat-card"><div className="stat-icon green"><Icon name="book"/></div><div><div className="stat-number">{knowledge.length}</div><span>Knowledge guides</span></div></div><div className="stat-card"><div className="stat-icon amber"><Icon name="users"/></div><div><div className="stat-number">{circles.length}</div><span>Your care circles</span></div></div><div className="stat-card"><div className="stat-icon rose"><Icon name="check"/></div><div><div className="stat-number">{done}</div><span>Tasks completed</span></div></div></div>
    <div className="dashboard-layout"><section><SectionTitle title="How can we help today?" label="Choose a starting point for your next step."/><div className="quick-grid"><button className="quick-card" onClick={()=>this.changeView('resources')}><div className="quick-icon sky"><Icon name="search" size={24}/></div><h3>Find nearby support</h3><p>Browse care services and community resources by location and needs.</p><span>Explore directory <Icon name="arrow" size={15}/></span></button><button className="quick-card" onClick={()=>this.changeView('navigator')}><div className="quick-icon mint"><Icon name="compass" size={24}/></div><h3>Navigate care needs</h3><p>Explore resources by care stage and the kind of help you need.</p><span>Get started <Icon name="arrow" size={15}/></span></button><button className="quick-card" onClick={()=>this.changeView('knowledge')}><div className="quick-icon violet"><Icon name="chat" size={24}/></div><h3>Ask the knowledge base</h3><p>Find document-based information on common caregiving questions.</p><span>Ask a question <Icon name="arrow" size={15}/></span></button></div><div className="overview-resource"><SectionTitle title="Featured support resources" action={<button className="text-link" onClick={()=>this.changeView('resources')}>View all <Icon name="arrow" size={14}/></button>}/><div className="featured-grid">{resources.slice(0,2).map(r=><ResourceTile key={r.id} r={r} open={(a)=>this.setState({resourceDetail:a})}/>)}</div></div></section><aside className="right-stack"><div className="right-panel"><div className="right-panel-header"><div className="tiny-icon"><Icon name="calendar" size={19}/></div><h3>Care plan at a glance</h3></div>{circles.length?circles.slice(0,1).map(c=><div key={c.id}><div className="secondary-label">{c.name}</div>{c.tasks.slice(0,3).map(t=><div className="mini-task" key={t.id}><span className={'mini-circle '+(t.done?'completed':'')}><Icon name="check" size={12}/></span><div><span>{t.title}</span><small>{t.due_date || 'Flexible'}</small></div></div>)}<button className="text-link" onClick={()=>this.changeView('circles')}>Open Care Circles <Icon name="arrow" size={14}/></button></div>):<div className="support-empty">Create a Care Circle to start coordinating tasks with family members.<button className="text-link" onClick={()=>this.changeView('circles')}>Set up a circle <Icon name="arrow" size={14}/></button></div>}</div><div className="tip-panel"><div className="tip-icon"><Icon name="heart" size={23}/></div><div className="eyebrow">GENTLE REMINDER</div><h3>Care for yourself, too.</h3><p>Rest, regular breaks, and sharing responsibilities can make caregiving more sustainable.</p><button onClick={()=>this.changeView('knowledge')}>Read care guides <Icon name="arrow" size={15}/></button></div></aside></div>
    <Notice kind="warning"><b>Academic demonstration:</b> The listed facilities and starter documents are fictional examples. This platform does not provide diagnosis, prescriptions, emergency response or verified care referrals.</Notice>
  </div>}
  renderResources():any {const {resources,options,search,city,resourceType,stageFilter}=this.state;
    const filtered=resources.filter(r=>(!search || (r.name+' '+r.description+' '+r.type+' '+r.city).toLowerCase().includes(search.toLowerCase()))&&(!city||r.city===city)&&(!resourceType||r.type===resourceType)&&(!stageFilter||r.stage===stageFilter||r.stage==='All stages'));
    return <div className="page"><Heading eyebrow="RESOURCE DIRECTORY" title="Find the right support" subtitle="Explore facilities, community services, and support options by need and location." action={<button className="btn btn-outline small" onClick={()=>this.openFacilityMap()}><Icon name="pin" size={15}/> Open facility map</button>}/>
      <div className="filter-panel"><div className="search-large"><Icon name="search" size={20}/><input placeholder="Search services, locations, care types..." value={search} onChange={(e:any)=>this.setState({search:e.target.value})}/></div><div className="filters"><label><span>LOCATION</span><select value={city} onChange={(e:any)=>this.setState({city:e.target.value})}><option value="">All locations</option>{options.cities.map(v=><option key={v}>{v}</option>)}</select></label><label><span>SUPPORT TYPE</span><select value={resourceType} onChange={(e:any)=>this.setState({resourceType:e.target.value})}><option value="">All types</option>{options.types.map(v=><option key={v}>{v}</option>)}</select></label><label><span>CARE STAGE</span><select value={stageFilter} onChange={(e:any)=>this.setState({stageFilter:e.target.value})}><option value="">All stages</option>{STAGES.map(v=><option key={v}>{v}</option>)}</select></label><button className="reset-btn" onClick={()=>this.setState({search:'',city:'',resourceType:'',stageFilter:''})}>Clear filters</button></div></div>
      <div className="result-heading"><div><h2>Available resources</h2><p>{filtered.length} matching sample listings</p></div><Badge variant="neutral">Malaysia · Demo</Badge></div>
      <div className="resource-grid">{filtered.map(r=><ResourceTile key={r.id} r={r} open={(a)=>this.setState({resourceDetail:a})}/>)}</div>{!filtered.length&&<Empty title="No matching resources" detail="Try changing the city, support type, or search terms."/>}
      <Notice kind="warning">All preloaded facilities are fictional placeholders, not real clinics or providers. Replace with independently checked sources and contact information before public use.</Notice>
    </div>
  }
  renderPatientStatus():any {
    const {user,circles,statusCircleId}=this.state;
    const circle=circles.find(item=>item.id===statusCircleId)??(circles.length===1?circles[0]:null);
    return <div className="page">
      <Heading eyebrow="DAILY CARE TRACKING" title="Patient Status" subtitle="Review recent observations and ask about care records."/>
      {!user?this.renderLock('Sign in to view patient status'):!circles.length?<Empty icon="users" title="No care circle selected" detail="Create one from Care Circles before writing a care log."/>:
      <section className="panel schedule-panel">
        <SectionTitle title="Ask about care records" label="Ask about medications taken, recent symptoms, or daily observations."
          action={<button className="btn btn-outline small" onClick={()=>this.openAssistant(undefined,circle?.id)}><Icon name="sparkles" size={16}/> Use the assistant</button>}/>
        {circles.length>1&&<Field label="Care recipient"><select value={circle?.id||''} onChange={(e:any)=>this.setState({statusCircleId:e.target.value?Number(e.target.value):null})}>
          <option value="">Choose a care recipient</option>{circles.map(item=><option key={item.id} value={item.id}>{item.recipient_name||item.name}</option>)}
        </select></Field>}
        {circle&&<div>
          <p className="patient-recipient"><Icon name="users" size={16}/> {circle.recipient_name||circle.name}{circle.patient?.synthetic&&<Badge variant="demo">Fictional demo profile</Badge>}</p>
          <div className="chat-quick">{STATUS_PROMPTS.map(prompt=><button type="button" key={prompt} onClick={()=>this.openAssistant(prompt,circle.id)}>{prompt}</button>)}</div>
          <div className="patient-overview-logs">
            <SectionTitle title="Recent care records" action={<button className="btn btn-outline micro" onClick={()=>{this.setState({activeCircleId:circle.id});this.changeView('logs')}}>Open care logs</button>}/>
            {circle.logs.length?<CareRecordSources sources={circle.logs.slice(0,5).map(log=>({id:log.id,date:log.date,
              fields:Object.fromEntries(Object.keys(STATUS_FIELDS).filter(key=>Boolean((log as any)[key])).map(key=>[key,(log as any)[key]]))}))}/>:<p>No entries yet</p>}
          </div>
        </div>}
      </section>}
    </div>;
  }
  renderSchedule():any{
    const {user,scheduleRange,schedulePreview,scheduleHandover,scheduleRevision}=this.state;
    const circle=this.activeCircle();
    return <div className="page"><Heading eyebrow="SHARED CARE" title="Care Schedule" subtitle="Confirm unavailable times, plan shifts and prepare care handovers."/>
      {user?this.renderCirclePicker():null}
      {!user?this.renderLock('Sign in to use the care schedule'):circle?<SchedulePage key={circle.id+':'+scheduleRevision}
        circleId={circle.id} language={this.state.language as AssistantLanguage} range={scheduleRange} preview={schedulePreview} handover={scheduleHandover}
        onRange={(range:ScheduleRange)=>this.setState({scheduleRange:range})} onContext={(scheduleContext:ScheduleContext)=>this.setState({scheduleContext})}
        onAsk={(text:string,id:number)=>this.openAssistant(text,id)}/>:<Empty icon="users" title="No care circle selected" detail="Create one from Care Circles before writing a care log."/>}
    </div>;
  }
  renderMemory():any{
    const {user,circles,memoryCircleId}=this.state;
    return <div className="page"><Heading eyebrow="CAREBRIDGE PLATFORM" title="Assistant Memory" subtitle="Review your conversation, saved summary and confirmed preferences."/>
      {user?<MemoryPage key={user.id} user={user} circles={circles} initialCircleId={memoryCircleId}
        onAsk={()=>this.openAssistant('Remember this preference: ')} onCleared={()=>this.setState((state:State)=>({assistantRevision:state.assistantRevision+1}))}/>:this.renderLock('Sign in to manage assistant memory')}
    </div>;
  }
  renderNavigator():any {const {navStage,navNeed,navResult,busy}=this.state;return <div className="page"><Heading eyebrow="PERSONALIZED DISCOVERY" title="Care needs navigator" subtitle="Choose a care stage and support need to explore relevant resources and guides."/>
      <div className="navigator-layout"><div className="panel navigator-form"><div className="step-label">STEP 01 <span>Care stage</span></div><h3>What stage has a clinician identified?</h3><p className="muted">Use an existing clinical assessment. The website cannot determine a dementia stage.</p><div className="stage-options">{STAGES.map((v,i)=><button key={v} className={'stage-option '+(navStage===v?'active':'')} onClick={()=>this.setState({navStage:v})}><span className="stage-dot">0{i+1}</span><strong>{v}</strong><small>{['Early-stage support','Increasing daily assistance','High-support care needs'][i]}</small></button>)}</div><div className="soft-divider"/><div className="step-label">STEP 02 <span>Your priorities</span></div><h3>What kind of support would help?</h3><div className="need-options">{NEEDS.map(v=><button key={v} className={'need-chip '+(navNeed===v?'selected':'')} onClick={()=>this.setState({navNeed:v})}>{navNeed===v&&<Icon name="check" size={15}/>} {v}</button>)}</div><button className="btn btn-primary wide" onClick={()=>this.runNavigation()} disabled={busy}>{busy?'Finding support...':'Find recommended resources'} <Icon name="arrow" size={17}/></button></div>
      <div className="panel navigator-results"><div className="navigator-heading"><div className="quick-icon mint"><Icon name="compass" size={22}/></div><div><h3>Your support pathway</h3><p>Suggested reading and sample listings</p></div></div>{navResult?<div><div className="selection-summary"><Badge variant="verified">{navResult.stage} stage</Badge><Badge variant="neutral">{navResult.need}</Badge></div><h4>Relevant care guides</h4>{navResult.guides.length?navResult.guides.map(g=><div className="guide-row" key={g.id}><div className="guide-mini-icon"><Icon name="file" size={17}/></div><div><strong>{g.title}</strong><p>{g.body.slice(0,118)}...</p></div></div>):<p className="muted">No documents for this selection.</p>}<h4>Possible resources</h4>{navResult.resources.length?navResult.resources.map(r=><div className="resource-line" key={r.id}><span>{r.name}<small>{r.city} · {r.type}</small></span><button className="icon-btn" onClick={()=>this.setState({resourceDetail:r})}><Icon name="chevron" size={17}/></button></div>):<p className="muted">No sample listings matched these filters.</p>}</div>:<Empty icon="compass" title="Your path starts here" detail="Choose your needs on the left and select Find recommended resources."/>}</div></div>
      <Notice>This is guided browsing, not diagnosis, clinical staging or emergency triage. Care stages are based on professional evaluation.</Notice>
    </div>}
  renderKnowledge():any {
    const {knowledge,knowledgeSelection}=this.state;
    const selected=knowledge.find(guide=>guide.id===knowledgeSelection);
    return <div className="page">
      <Heading eyebrow="CAREGIVING KNOWLEDGE" title="Knowledge library" subtitle="Explore source-linked information from the caregiving document library."
        action={<button className="btn btn-outline small" onClick={()=>this.openAssistant()}><Icon name="sparkles" size={16}/> Use the assistant</button>}/>
      <div className="knowledge-layout">
        <div className="panel library-panel">
          <SectionTitle title="Care guides"/>
          <div className="topic-list">{knowledge.map(guide=><button className="topic-item" aria-pressed={guide.id===knowledgeSelection} key={guide.id} onClick={()=>this.setState({knowledgeSelection:guide.id})}>
            <div className="topic-icon"><Icon name="file" size={17}/></div><span><strong>{guide.title}</strong><small>{guide.topic} · {guide.stage}</small></span><Icon name="chevron" size={15}/>
          </button>)}</div>
        </div>
        <div className="panel schedule-panel">
          {selected?<div>
            <SectionTitle title={selected.title} label={selected.topic+' · '+selected.stage}/>
            {selected.demo&&<Notice>Demonstration document, not clinically reviewed.</Notice>}
            <p className="preserve-lines">{selected.body}</p>
            <div className="draft-actions">
              {/^https:\/\//.test(selected.source)&&<a className="text-link" href={selected.source} target="_blank" rel="noopener noreferrer">Read original source ↗</a>}
              <button className="btn btn-primary small" onClick={()=>this.openAssistant(translatedLabel('Tell me about this guide')+' '+selected.title,undefined,selected.id)}>Ask about this guide</button>
            </div>
          </div>:<Empty icon="book" title="Choose a guide" detail="Select a guide to read it or ask the assistant a question."/>}
        </div>
      </div>
    </div>;
  }
  activeCircle():Circle|null {return this.state.circles.find(c=>c.id===this.state.activeCircleId) || null}
  renderLock(title:string):any{return <div className="panel lock-panel"><div className="lock-icon"><Icon name="shield" size={30}/></div><h2>{title}</h2><p>Create a free account or sign in to manage your shared care information. Your data is private to circle members.</p><button className="btn btn-primary" onClick={()=>this.setState({loginOpen:true})}>Sign in to continue <Icon name="arrow" size={16}/></button></div>}
  renderCirclePicker():any {return <div className="circle-picker">{this.state.circles.map(c=><button className={'circle-pill '+(c.id===this.state.activeCircleId?'selected':'')} key={c.id} onClick={()=>this.setState({activeCircleId:c.id,schedulePreview:undefined,scheduleHandover:undefined})}>{c.name}</button>)}</div>}
  renderCircles():any {const {user,newCircleName,recipientName,circleStage,inviteEmail,taskName,taskDate}=this.state;const circle=this.activeCircle();return <div className="page"><Heading eyebrow="SHARED CARE" title="Care Circles" subtitle="Coordinate care, divide responsibilities and stay connected with people you trust."/>
    {!user?this.renderLock('Your care circle, your team'):<div><div className="circles-top"><div><SectionTitle title="Your care teams" label="Only invited registered members can access a circle."/>{this.renderCirclePicker()}</div></div>
      <div className="care-grid"><div className="panel care-main">{circle?<div><div className="circle-heading"><div className="quick-icon mint"><Icon name="users" size={23}/></div><div><h2>{circle.name}</h2><p>{circle.recipient_name || 'Care recipient not specified'} · {circle.stage}</p></div></div><div className="member-avatars">{circle.members.map(m=><div className="member-tag" key={m.id}><span>{m.name.slice(0,1)}</span>{m.name} <small>· {m.role}</small></div>)}</div><div className="soft-divider"/><SectionTitle title="Shared tasks" label="Keep track of the next care activities."/><form className="inline-task-form" onSubmit={(e:any)=>{e.preventDefault();this.addTask()}}><input placeholder="New task (e.g. prepare appointment notes)" value={taskName} onChange={(e:any)=>this.setState({taskName:e.target.value})} required/><input type="date" value={taskDate} onChange={(e:any)=>this.setState({taskDate:e.target.value})}/><button className="btn btn-primary" type="submit"><Icon name="plus" size={15}/> Add</button></form><div className="task-list">{circle.tasks.map(t=><button className={'task-row '+(t.done?'done':'')} key={t.id} onClick={()=>this.toggleTask(t)}><span className="check-box">{t.done&&<Icon name="check" size={14}/>}</span><span>{t.title}</span><small>{t.due_date || 'No due date'}</small></button>)}</div>{circle.tasks.length===0&&<Empty icon="clipboard" title="No tasks yet" detail="Create your first shared care task above."/>}</div>:<Empty icon="users" title="Create a care circle" detail="Start by creating a private space for your care team."/>}</div>
      <div className="care-side"><div className="panel small-panel"><SectionTitle title="Create a circle"/><Field label="Circle name"><input placeholder="e.g. My Family Care Team" value={newCircleName} onChange={(e:any)=>this.setState({newCircleName:e.target.value})}/></Field><Field label="Care recipient (nickname only)"><input placeholder="Optional nickname" value={recipientName} onChange={(e:any)=>this.setState({recipientName:e.target.value})}/></Field><Field label="Clinician-assessed stage"><select value={circleStage} onChange={(e:any)=>this.setState({circleStage:e.target.value})}>{STAGES.map(v=><option key={v}>{v}</option>)}<option>Not specified</option></select></Field><button className="btn btn-primary wide" onClick={()=>this.createCircle()} disabled={!newCircleName.trim()}><Icon name="plus" size={16}/> Create Care Circle</button></div>{circle&&<div className="panel small-panel"><SectionTitle title="Invite registered member" label="Add an existing account by email."/><Field label="Member email"><input placeholder="person@example.com" value={inviteEmail} onChange={(e:any)=>this.setState({inviteEmail:e.target.value})}/></Field><button className="btn btn-outline wide" onClick={()=>this.addMember()} disabled={!inviteEmail.trim()}><Icon name="users" size={16}/> Add member</button></div>}</div></div></div>}
      <Notice kind="warning">This is a prototype, not a clinical record system. Do not enter real patient names, diagnoses, or sensitive medical data in the demo.</Notice>
    </div>}
  renderLogs():any {const {user,logDate,logMood,logMeals,logVitals,logBehaviors,logActivities,logNotes,logMedications,logIncidents}=this.state;const circle=this.activeCircle();return <div className="page"><Heading eyebrow="DAILY CARE TRACKING" title="Daily care logs" subtitle="Record day-to-day observations and share a clear, organized update with your care circle." action={circle&&<button className="btn btn-outline small" onClick={()=>this.openAssistant("Record that ",circle.id)}><Icon name="sparkles" size={16}/> Draft from a description</button>}/>
    {!user?this.renderLock('Keep daily care notes together'):<div>{this.renderCirclePicker()}{circle?<div className="logs-layout"><div className="panel log-form"><SectionTitle title="New daily entry" label={'For '+circle.name}/><div className="form-grid-two"><Field label="Date"><input type="date" value={logDate} onChange={(e:any)=>this.setState({logDate:e.target.value})}/></Field><Field label="General mood"><select value={logMood} onChange={(e:any)=>this.setState({logMood:e.target.value})}>{['Calm','Content','Restless','Tired','Uncertain','Other'].map(v=><option key={v} value={v}>{v==='Content'?'Content (mood)':v}</option>)}</select></Field></div><Field label="Meals & hydration"><textarea rows={2} placeholder="Non-sensitive daily observations" value={logMeals} onChange={(e:any)=>this.setState({logMeals:e.target.value})}/></Field><Field label="Vitals (optional, non-sensitive demo values)"><textarea rows={2} placeholder="Optional demo readings; avoid real patient data" value={logVitals} onChange={(e:any)=>this.setState({logVitals:e.target.value})}/></Field><Field label="Behaviour observations"><textarea rows={2} placeholder="Non-diagnostic observations or triggers" value={logBehaviors} onChange={(e:any)=>this.setState({logBehaviors:e.target.value})}/></Field><Field label="Medications taken"><textarea rows={2} maxLength={2000} value={logMedications} onChange={(e:any)=>this.setState({logMedications:e.target.value})}/></Field><Field label="Episodes or symptoms"><textarea rows={2} maxLength={2000} value={logIncidents} onChange={(e:any)=>this.setState({logIncidents:e.target.value})}/></Field><Field label="Daily activities"><textarea rows={2} placeholder="Walk, games, conversation, rest..." value={logActivities} onChange={(e:any)=>this.setState({logActivities:e.target.value})}/></Field><Field label="Additional notes"><textarea rows={3} placeholder="Anything the care team should know (avoid sensitive clinical details in demo)" value={logNotes} onChange={(e:any)=>this.setState({logNotes:e.target.value})}/></Field><button className="btn btn-primary wide" onClick={()=>this.addLog()}><Icon name="check" size={17}/> Save care log</button></div><div className="panel log-history"><SectionTitle title="Previous entries" label={circle.logs.length+' notes in this circle'}/>{circle.patient&&<div className="agent-item"><strong>Care recipient profile</strong><p>{circle.recipient_name} · {circle.patient.age} · {circle.stage}</p><p>{circle.patient.background}</p><p>{circle.patient.needs}</p>{circle.patient.synthetic&&<Badge variant="demo">Fictional demo profile</Badge>}</div>}{circle.logs.map(l=><LogHistoryEntry key={l.id} log={l} onRefresh={()=>this.refreshPrivate()}/>)}{!circle.logs.length&&<Empty icon="file" title="No entries yet" detail="Add your first daily care log to see it here."/>}</div></div>:<Empty icon="users" title="No care circle selected" detail="Create one from Care Circles before writing a care log."/>}</div>}
    <Notice kind="warning">Not a medical chart. Store only demonstration or non-sensitive information here until proper privacy, consent, access auditing and data protection measures are implemented.</Notice>
    </div>}
  renderAdmin():any {const {user,resources,adminOverview,newResourceName,newResourceCity,newResourceType,newResourceDescription,newGuideTitle,newGuideTopic,newGuideBody}=this.state;return <div className="page"><Heading eyebrow="PLATFORM MANAGEMENT" title="Admin console" subtitle="Maintain the support directory, review pending listings and add knowledge documents."/>
    {user?.role!=='admin'?this.renderLock('Administrator access required'):<div><div className="admin-stats">{[['Users',adminOverview?.users||0,'users'],['Resources',adminOverview?.resources||0,'building'],['Verified',adminOverview?.verified_resources||0,'check'],['Knowledge docs',adminOverview?.knowledge_documents||0,'book']].map(([label,value,icon]:any)=><div className="admin-stat" key={label}><Icon name={icon} size={22}/><strong>{value}</strong><span>{label}</span></div>)}</div>
    <div className="admin-layout"><div className="panel admin-form"><SectionTitle title="Add support resource" label="New entries start as unverified."/><Field label="Resource name"><input value={newResourceName} onChange={(e:any)=>this.setState({newResourceName:e.target.value})} placeholder="Official facility name"/></Field><div className="form-grid-two"><Field label="City"><input value={newResourceCity} onChange={(e:any)=>this.setState({newResourceCity:e.target.value})} placeholder="City"/></Field><Field label="Resource type"><select value={newResourceType} onChange={(e:any)=>this.setState({newResourceType:e.target.value})}>{['Clinic','Day Care','Community Support','Home Care','Respite Care'].map(v=><option key={v}>{v}</option>)}</select></Field></div><Field label="Description"><textarea rows={3} value={newResourceDescription} onChange={(e:any)=>this.setState({newResourceDescription:e.target.value})} placeholder="Brief description and services"/></Field><button className="btn btn-primary wide" disabled={!newResourceName.trim()||!newResourceCity.trim()} onClick={()=>this.createResource()}><Icon name="plus" size={16}/> Add resource</button></div><div className="panel admin-list"><SectionTitle title="Review resources" label="Only independently checked, non-demo entries should be marked verified."/>{resources.map(r=><div className="admin-resource" key={r.id}><div><strong>{r.name}</strong><small>{r.city} · {r.type}</small></div><Badge variant={r.verified?'verified':'demo'}>{r.demo?'Sample':r.verified?'Verified':'Pending'}</Badge>{!r.demo&&<button className="btn btn-outline micro" onClick={()=>this.verifyResource(r)}>{r.verified?'Unverify':'Mark verified'}</button>}</div>)}</div></div>
    <div className="panel knowledge-admin"><SectionTitle title="Add a knowledge document" label="Documents remain unreviewed until a separate clinical/source review process is completed."/><div className="form-grid-two"><Field label="Document title"><input value={newGuideTitle} onChange={(e:any)=>this.setState({newGuideTitle:e.target.value})} placeholder="Caregiving guide title"/></Field><Field label="Topic"><select value={newGuideTopic} onChange={(e:any)=>this.setState({newGuideTopic:e.target.value})}>{['General','Communication','Safety','Sleep','Support','Planning'].map(v=><option key={v}>{v}</option>)}</select></Field></div><Field label="Content"><textarea rows={3} value={newGuideBody} onChange={(e:any)=>this.setState({newGuideBody:e.target.value})} placeholder="Paste reviewed source material; include bibliographic details in your final system."/></Field><button className="btn btn-primary" onClick={()=>this.createGuide()} disabled={!newGuideTitle.trim()||newGuideBody.length<20}><Icon name="plus" size={16}/> Add document</button></div>
    </div>}
    </div>}
  renderLogin():any {const {authMode,authName,authEmail,authPassword,busy}=this.state;return <div className="modal-backdrop" onClick={()=>this.setState({loginOpen:false})}><div className="auth-modal" onClick={(e:any)=>e.stopPropagation()}><button className="modal-x" onClick={()=>this.setState({loginOpen:false})}><Icon name="close"/></button><div className="auth-icon"><Icon name="heart" size={30}/></div><h2>{authMode==='login'?'Welcome to CareBridge':'Create your account'}</h2><p>Keep your care team organized and supported.</p><div className="auth-tabs"><button className={authMode==='login'?'active':''} onClick={()=>this.setState({authMode:'login'})}>Sign in</button><button className={authMode==='register'?'active':''} onClick={()=>this.setState({authMode:'register'})}>Register</button></div><form onSubmit={(e:any)=>{e.preventDefault();this.auth()}}>{authMode==='register'&&<Field label="Full name"><input required value={authName} onChange={(e:any)=>this.setState({authName:e.target.value})} placeholder="Your name"/></Field>}<Field label="Email address"><input required type="email" value={authEmail} onChange={(e:any)=>this.setState({authEmail:e.target.value})} placeholder="you@example.com"/></Field><Field label="Password"><input required type="password" value={authPassword} onChange={(e:any)=>this.setState({authPassword:e.target.value})} placeholder={authMode==='register'?'At least 8 characters':'Enter password'} minLength={authMode==='register'?8:1}/></Field><button className="btn btn-primary wide" type="submit" disabled={busy}>{busy?'Please wait...':authMode==='login'?'Sign in':'Create account'} <Icon name="arrow" size={17}/></button></form><div className="demo-login"><div className="divider-text">OR EXPLORE AS DEMO</div><button onClick={()=>this.auth('caregiver@demo.local','Demo12345!')}>Caregiver demo <Icon name="arrow" size={14}/></button><button onClick={()=>this.auth('admin@demo.local','Demo12345!')}>Admin demo <Icon name="arrow" size={14}/></button><button onClick={()=>this.auth('family.sleep@demo.local','Demo12345!')}>Sleep care family demo <Icon name="arrow" size={14}/></button><button onClick={()=>this.auth('family.bathing@demo.local','Demo12345!')}>Bathing care family demo <Icon name="arrow" size={14}/></button><button onClick={()=>this.auth('family.repetition@demo.local','Demo12345!')}>Repetition care family demo <Icon name="arrow" size={14}/></button></div><div className="modal-fineprint">For Capstone demonstration only. Do not upload real patient data.</div></div></div>}
  renderDetail():any {const r=this.state.resourceDetail;if(!r)return null;return <div className="modal-backdrop" onClick={()=>this.setState({resourceDetail:null})}><div className="detail-modal" onClick={(e:any)=>e.stopPropagation()}><button className="modal-x" onClick={()=>this.setState({resourceDetail:null})}><Icon name="close"/></button><div className="resource-icon large"><Icon name="building" size={28}/></div><Badge variant={r.verified?'verified':'demo'}>{r.demo?'Fictional sample listing':r.verified?'Admin verified':'Verification pending'}</Badge><h2>{r.name}</h2><p>{r.description}</p><div className="detail-lines"><div><Icon name="pin" size={17}/><span>{r.city} · {r.address||'Address not provided'}</span></div><div><Icon name="heart" size={17}/><span>{r.type} · {r.stage}</span></div><div><Icon name="file" size={17}/><span>{r.source||'Source not supplied'}</span></div></div><Notice kind="warning">Demo information is not a real referral. Verify official contact details independently before contacting a service.</Notice><button className="btn btn-primary wide" onClick={()=>this.setState({resourceDetail:null})}>Close details</button></div></div>}
  render():any {return <div className="app-shell">{this.renderSidebar()}<div className="main-area">{this.renderTopbar()}{this.state.view==='overview'&&this.renderOverview()}{this.state.view==='resources'&&this.renderResources()}{this.state.view==='facility-map'&&<FacilityDirectory initialFilters={this.state.facilityFilters} language={this.state.language} onAsk={()=>this.openAssistant('Find care facilities in Kuala Lumpur under RM 3000 per month')}/>} {this.state.view==='patient-status'&&this.renderPatientStatus()}{this.state.view==='navigator'&&this.renderNavigator()}{this.state.view==='knowledge'&&this.renderKnowledge()}{this.state.view==='circles'&&this.renderCircles()}{this.state.view==='logs'&&this.renderLogs()}{this.state.view==='admin'&&this.renderAdmin()}{this.state.view==='schedule'&&this.renderSchedule()}{this.state.view==='memory'&&this.renderMemory()}<div className="language-note">The website language changes menus and labels. You can ask the assistant to reply in your preferred language.</div><footer className="footer">© 2026 CareBridge Academic Prototype <span>Designed for dementia care support · Not a medical device</span></footer></div><AssistantDrawer key={(this.state.user?.id??'guest')+':'+this.state.assistantRevision}
      open={this.state.assistantOpen} user={this.state.user} circles={this.state.circles} page={this.state.view} language={this.state.language as AssistantLanguage}
      prompt={this.state.assistantPrompt} schedule={this.state.scheduleContext||this.state.scheduleRange} onClose={()=>this.setState({assistantOpen:false})}
      onMemory={(circleId:number|null)=>this.openMemory(circleId)} onMap={(filters:FacilityFilters)=>this.openFacilityMap(filters)}
      onStatus={(circleId:number|null)=>this.openPatientStatus(circleId)} onSchedule={(circleId:number|null,plan?:SchedulePlan,handover?:ScheduleHandover)=>this.openSchedule(circleId,plan,handover)}
      onSaved={()=>this.refreshPrivate()}/>{this.state.loginOpen&&this.renderLogin()}{this.renderDetail()}{this.state.toast&&<div className={'toast '+this.state.toast.type} role="alert">{this.state.toast.type==='error'?<Icon name="info" size={18}/>:<Icon name="check" size={18}/>}<span>{this.state.toast.message}</span><button onClick={()=>this.setState({toast:null})}><Icon name="close" size={15}/></button></div>}</div>}
}

ReactDOM.render(<App />,document.getElementById('root'));
