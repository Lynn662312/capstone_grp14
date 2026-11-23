type AssistantLanguage = 'en'|'zh'|'ms';
interface ScheduleSlot {start_time:string;end_time:string}
interface ScheduleBlock extends ScheduleSlot {date:string}
interface ScheduleShift extends ScheduleBlock {member_id:number}
interface ScheduleRange {start:string;end:string}
interface ScheduleContext extends ScheduleRange {slots?:ScheduleSlot[]; base_plan_id?:number; replan_dates?:string[]}
interface SchedulePlan extends ScheduleRange {
  id?:number;
  slots:ScheduleSlot[];
  shifts:ScheduleShift[];
  issues?:{date:string;start_time:string;end_time:string;kind:string;message:string;member_id?:number}[];
  base_plan_id?:number|null;
  replan_dates?:string[];
  created_at?:string;
}
interface ScheduleHandover {date:string;summary:string;recipient_name?:string;observations?:any[]}
interface AvailabilityDraft extends ScheduleRange {
  circle_id:number;
  blocks:ScheduleBlock[];
  unparsed?:string[];
  workflow_id?:string;
  followup?:{plan:boolean;handover:boolean};
}
interface ScheduleSnapshot {
  timezone:string;
  viewer_id:number;
  can_publish:boolean;
  members:Member[];
  availability:{member_id:number;date:string;blocks:ScheduleBlock[]}[];
  plans:SchedulePlan[];
}
type LogDraftValues = {date:string;medications:string;incidents:string;mood:string;meals:string;vitals:string;behaviors:string;activities:string;notes:string};
interface StructuredLogDraft {id:string;circle_id:number;recipient_name?:string;date:string;notes?:string;values?:Partial<LogDraftValues>;organized_by_ai?:boolean}
interface PreferenceDraft {id:string;key:string;value:any}
interface AssistantResponse {
  thread_id:string;
  answer:string;
  response_language:AssistantLanguage;
  intent:string;
  log_draft?:StructuredLogDraft;
  status?:StatusResult;
  tool_result?:any;
  availability_draft?:AvailabilityDraft;
  schedule_preview?:SchedulePlan;
  handover?:ScheduleHandover;
  preference_draft?:PreferenceDraft;
  preference_drafts?:PreferenceDraft[];
  circle_id?:number;
  citations?:Answer['citations'];
  documents?:Guide[];
}
interface AssistantPrompt {sequence:number;text?:string;circleId?:number;knowledgeId?:number;send?:boolean}
interface AssistantTurn {role:'user'|'assistant';text:string;result?:AssistantResponse}
interface MemorySnapshot {recent:{role:'user'|'assistant';content:string}[];summary:string;preferences:Record<string,any>}

const STATUS_PROMPTS=['What medication has the patient taken recently?','What incidents or symptoms were recorded recently?','How has the patient been recently?'];
const CORE_PROMPTS=['Find care facilities in Kuala Lumpur under RM 3000 per month','How has the patient been recently?','Help me record a care observation'];
const SCHEDULE_PROMPTS=['I am unavailable on Tuesday 09:00–12:00','Preview the care schedule','Prepare a care handover'];
const LOG_LABELS: Record<keyof LogDraftValues,string> = {
  date:'Observation date', medications:'Medications taken',incidents:'Episodes or symptoms',
  mood:'General mood',meals:'Meals & hydration',vitals:'Vitals',behaviors:'Behaviour observations',
  activities:'Daily activities',notes:'Additional notes'
};
const PREF_LABELS: Record<string,string> = {
  language:'Answer language',city:'City or state',max_budget:'Monthly budget limit (RM)',service:'Service type',
  facility_language:'Care language',min_rating:'Minimum rating',availability:'Availability',wheelchair:'Wheelchair access',transport:'Transport offered'
};
const FACILITY_REASON_LABELS:Record<string,string>={...PREF_LABELS,language:'Care language',q:'Facility name or keyword'};
function dayString(offset=0):string {
  const parts=Object.fromEntries(new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Kuala_Lumpur',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date()).map(part=>[part.type,part.value]));
  const today=new Date(parts.year+'-'+parts.month+'-'+parts.day+'T00:00:00Z');
  today.setUTCDate(today.getUTCDate()+offset);
  return today.toISOString().slice(0,10);
}
function usualSchedule():ScheduleRange {return {start:dayString(),end:dayString(6)};}
function schedulePrefix(circleId:number):string {return '/circles/'+circleId+'/schedule';}
function threadKey(user:User|null,circleId:number|null):string {return 'carebridge_assistant_thread_'+(user?.id??'guest')+'_'+(circleId??'general');}
function readThread(user:User|null,circleId:number|null):string {
  try{return sessionStorage.getItem(threadKey(user,circleId))||'';}catch(_){return '';}
}
function writeThread(user:User|null,circleId:number|null,id:string){
  try{if(id)sessionStorage.setItem(threadKey(user,circleId),id);else sessionStorage.removeItem(threadKey(user,circleId));}catch(_){}
}
function memoryQuery(circleId:number|null,threadId?:string):string {
  const params = new URLSearchParams();
  if(circleId)params.set('circle_id',String(circleId));
  if(threadId)params.set('thread_id',threadId);
  return '?'+params.toString();
}
function startThreadId():string {
  const bytes=new Uint8Array(16);
  window.crypto.getRandomValues(bytes);
  return Array.from(bytes,byte=>byte.toString(16).padStart(2,'0')).join('');
}

class StructuredLogCard extends React.Component {
  props!: {draft:StructuredLogDraft;onSaved:()=>void};
  state={values:{date:this.props.draft.date,medications:'',incidents:'',mood:'',meals:'',vitals:'',behaviors:'',activities:'',notes:this.props.draft.notes||'',...this.props.draft.values} as LogDraftValues,busy:false,saved:false,error:''};
  async confirm(){
    if(this.state.busy||this.state.saved)return;
    this.setState({busy:true,error:''});
    try{
      await api('/agent/care-log-drafts/'+encodeURIComponent(this.props.draft.id)+'/confirm','POST',this.state.values);
      this.setState({busy:false,saved:true});
      this.props.onSaved();
    }catch(error:any){this.setState({busy:false,error:error.message});}
  }
  render():any{
    const {draft}=this.props;
    const {values,busy,saved,error}=this.state;
    return <form className="assistant-draft" onSubmit={(e:any)=>{e.preventDefault();this.confirm()}}>
      <strong>Care record draft</strong>{draft.recipient_name&&<p>{draft.recipient_name}</p>}
      <p>Review the fields before saving them to the care log.</p>
      {draft.organized_by_ai===false&&<p>The original description is in the notes. You can fill in the other fields.</p>}
      <table className="draft-table"><tbody>{(Object.keys(LOG_LABELS) as (keyof LogDraftValues)[]).map(key=><tr key={key}>
        <th scope="row"><label htmlFor={draft.id+'-'+key}>{LOG_LABELS[key]}</label></th>
        <td>{key==='date'?<input id={draft.id+'-'+key} type="date" required disabled={saved||busy} value={values[key]}
          onChange={(e:any)=>this.setState({values:{...values,[key]:e.target.value}})}/>
          :<textarea id={draft.id+'-'+key} rows={2} maxLength={key==='medications'||key==='incidents'?2000:5000} disabled={saved||busy} value={values[key]}
            onChange={(e:any)=>this.setState({values:{...values,[key]:e.target.value}})}/>}</td>
      </tr>)}</tbody></table>
      {error&&<Notice kind="warning">{error}</Notice>}
      {saved?<p role="status">Care record saved.</p>:<button className="btn btn-primary small" type="submit" disabled={busy||!values.date}>Confirm and save record</button>}
    </form>;
  }
}

function scheduleDates({start,end}:ScheduleRange):string[]{
  const current=new Date(start+'T00:00:00Z');
  if(!Number.isFinite(current.getTime()))return [];
  const dates:string[]=[];
  for(let i=0;i<31 && current.toISOString().slice(0,10)<=end;i++){
    dates.push(current.toISOString().slice(0,10));
    current.setUTCDate(current.getUTCDate()+1);
  }
  return dates;
}

function timeAt(minutes:number):string{
  return String(Math.floor(minutes/60)).padStart(2,'0')+':'+String(minutes%60).padStart(2,'0');
}

const HALF_HOURS:ScheduleSlot[]=Array.from({length:48},(_,i)=>({start_time:timeAt(i*30),end_time:timeAt((i+1)*30)}));
const SCHEDULE_TIME=/^(?:(?:[01]\d|2[0-3]):[0-5]\d|24:00)$/;

function isScheduleInterval(block:ScheduleSlot):boolean{
  return SCHEDULE_TIME.test(block.start_time)&&SCHEDULE_TIME.test(block.end_time)&&block.start_time<block.end_time;
}

function mergedIntervals(blocks:ScheduleBlock[]):ScheduleBlock[]{
  const merged:ScheduleBlock[]=[];
  for(const block of [...blocks].sort((a,b)=>a.start_time.localeCompare(b.start_time))){
    const last=merged[merged.length-1];
    if(!last||last.end_time<block.start_time)merged.push({...block});
    else if(last.end_time<block.end_time)last.end_time=block.end_time;
  }
  return merged;
}

function editTimeWindow(blocks:ScheduleBlock[],day:string,start:string,end:string,unavailable:boolean):ScheduleBlock[]{
  const edited=blocks.filter(block=>block.date===day&&isScheduleInterval(block));
  const untouched=blocks.filter(block=>block.date!==day||!isScheduleInterval(block));
  if(unavailable)return [...untouched,...mergedIntervals([...edited,{date:day,start_time:start,end_time:end}])];
  const remaining:ScheduleBlock[]=[];
  for(const block of edited){
    if(block.end_time<=start||block.start_time>=end){
      remaining.push(block);
    }else{
      if(block.start_time<start)remaining.push({...block,end_time:start});
      if(block.end_time>end)remaining.push({...block,start_time:end});
    }
  }
  return [...untouched,...mergedIntervals(remaining)];
}

interface SheetRow {key:string;label:string;detail?:any}
interface SheetCell {content:any;status?:string}

function ScheduleSheet(p:{label:string;columnLabel:string;rows:SheetRow[];dates:string[];
  renderCell:(day:string,row:SheetRow,dateIndex:number,rowIndex:number)=>SheetCell;variant?:string;scrollRef?:(node:HTMLDivElement|null)=>void}):any{
  const weekday=new Intl.DateTimeFormat(document.documentElement.lang||'en',{weekday:'short',timeZone:'UTC'});
  return <div className={['schedule-sheet-scroll',p.variant].filter(Boolean).join(' ')} ref={p.scrollRef}>
    <table className="schedule-sheet" aria-label={translatedLabel(p.label)}>
      <thead><tr><th scope="col">{p.columnLabel}</th>
        {p.dates.map(day=><th scope="col" key={day}>
          <span className="schedule-sheet-date">{day}</span>
          <span className="schedule-sheet-weekday">{weekday.format(new Date(day+'T00:00:00Z'))}</span>
        </th>)}
      </tr></thead>
      <tbody>{p.rows.map((row,rowIndex)=><tr key={row.key} data-time={row.key}>
        <th scope="row">{row.label}{row.detail&&<span className="schedule-sheet-label-detail">{row.detail}</span>}</th>
        {p.dates.map((day,dateIndex)=>{
          const cell=p.renderCell(day,row,dateIndex,rowIndex);
          return <td key={day} className={['schedule-sheet-cell',cell.status].filter(Boolean).join(' ')}>{cell.content}</td>;
        })}
      </tr>)}</tbody>
    </table>
  </div>;
}

function SheetLegend(p:{items:{status:string;label:string}[]}):any{
  return <div className="schedule-sheet-legend">{p.items.map(item=><span key={item.status} className={'schedule-sheet-key '+item.status}>{item.label}</span>)}</div>;
}

class AvailabilitySheet extends React.Component {
  props!:{blocks:ScheduleBlock[];onChange:(blocks:ScheduleBlock[])=>void;range:ScheduleRange;disabled?:boolean};
  state={activeDay:0,activeSlot:16};
  scrollNode:HTMLDivElement|null=null;
  anchor:{day:number;slot:number;unavailable:boolean}|null=null;

  componentDidMount(){this.scrollToRelevantTime();}
  componentDidUpdate(previous:AvailabilitySheet['props']){
    if(previous.range.start===this.props.range.start&&previous.range.end===this.props.range.end)return;
    this.anchor=null;
    this.setState({activeDay:0,activeSlot:16});
    this.scrollToRelevantTime();
  }
  scrollToRelevantTime(){
    const first=this.props.blocks.filter(isScheduleInterval).sort((a,b)=>a.start_time.localeCompare(b.start_time))[0];
    const minutes=first?Number(first.start_time.slice(0,2))*60+Number(first.start_time.slice(3)):8*60;
    const slot=Math.floor(minutes/30);
    const target=this.scrollNode?.querySelector<HTMLElement>('tr[data-time="'+HALF_HOURS[slot].start_time+'"]');
    if(target&&this.scrollNode){
      const header=this.scrollNode.querySelector('thead');
      this.scrollNode.scrollTop=target.getBoundingClientRect().top-this.scrollNode.getBoundingClientRect().top
        +this.scrollNode.scrollTop-(header?.getBoundingClientRect().height||0);
      this.setState({activeDay:Math.max(0,scheduleDates(this.props.range).indexOf(first?.date||'')),activeSlot:slot});
    }
  }
  onArrow(event:any,col:number,row:number,dayCount:number){
    const offsets:Record<string,[number,number]>={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]};
    const step=offsets[event.key];
    if(!step)return;
    event.preventDefault();
    const day=Math.max(0,Math.min(dayCount-1,col+step[0]));
    const slot=Math.max(0,Math.min(HALF_HOURS.length-1,row+step[1]));
    this.scrollNode?.querySelector<HTMLButtonElement>('button[data-cell="'+day+':'+slot+'"]')?.focus();
  }
  toggle(dates:string[],day:number,slot:number,isUnavailable:boolean,extend:boolean){
    let unavailable=!isUnavailable;
    let days=[day,day],slots=[slot,slot];
    if(extend&&this.anchor){
      days=[Math.min(day,this.anchor.day),Math.max(day,this.anchor.day)];
      slots=[Math.min(slot,this.anchor.slot),Math.max(slot,this.anchor.slot)];
      unavailable=this.anchor.unavailable;
    }else{
      this.anchor={day,slot,unavailable};
    }
    let next=this.props.blocks;
    for(let col=days[0];col<=days[1];col++){
      next=editTimeWindow(next,dates[col],HALF_HOURS[slots[0]].start_time,HALF_HOURS[slots[1]].end_time,unavailable);
    }
    this.props.onChange(next);
  }
  render():any{
    const {blocks,range,disabled,onChange}=this.props;
    const dates=scheduleDates(range);
    const grouped=new Map(dates.map(day=>[day,mergedIntervals(blocks.filter(block=>block.date===day&&isScheduleInterval(block)))]));
    return <div className="schedule-block-fields">
      <SheetLegend items={[{status:'is-unavailable',label:'Unavailable'},{status:'is-partial',label:'Partially unavailable'},
        {status:'is-free',label:'Available in this draft'}]}/>
      {!disabled&&<p className="muted"><span>Click a cell to mark or clear 30 minutes.</span> <span>Hold Shift and click to fill or clear a range.</span></p>}
      <ScheduleSheet label="Availability spreadsheet" columnLabel="Time slot" variant="schedule-sheet-availability"
        dates={dates} rows={HALF_HOURS.map(slot=>({key:slot.start_time,label:slot.start_time+'–'+slot.end_time}))}
        scrollRef={(node:HTMLDivElement|null)=>{this.scrollNode=node}}
        renderCell={(day:string,row:SheetRow,col:number,index:number)=>{
          const {start_time:start,end_time:end}=HALF_HOURS[index];
          const spans=grouped.get(day)||[];
          const occupied=spans.some(block=>block.start_time<end&&start<block.end_time);
          const full=spans.some(block=>block.start_time<=start&&block.end_time>=end);
          const label=translatedLabel(full?'Unavailable':occupied?'Partially unavailable':'Available in this draft');
          const status=full?'is-unavailable':occupied?'is-partial':'is-free';
          return {status,content:<button className="schedule-sheet-cell-button" type="button" data-cell={col+':'+index}
            aria-label={day+' '+row.label+' · '+label} aria-pressed={full?true:occupied?'mixed':false}
            tabIndex={this.state.activeDay===col&&this.state.activeSlot===index?0:-1}
            disabled={disabled} onFocus={()=>this.setState({activeDay:col,activeSlot:index})}
            onKeyDown={(event:any)=>this.onArrow(event,col,index,dates.length)}
            onClick={(event:any)=>this.toggle(dates,col,index,full,event.shiftKey)}>
            <span aria-hidden="true">{full?'×':occupied?'◑':''}</span>
          </button>};
        }}/>
      <details className="schedule-sheet-precise">
        <summary>Precise start and end times</summary>
        <SlotsTable blocks={blocks} range={range} disabled={disabled} onChange={onChange}/>
      </details>
    </div>;
  }
}

function SlotsTable(p:{blocks:ScheduleBlock[];onChange:(blocks:ScheduleBlock[])=>void;range:ScheduleRange;disabled?:boolean}):any{
  const {blocks,onChange,range,disabled}=p;
  function edit(index:number,field:keyof ScheduleBlock,value:string){
    onChange(blocks.map((row,i)=>i===index?{...row,[field]:value}:row));
  }
  return <div className="schedule-block-fields">
    {blocks.length>0&&<div className="schedule-table-scroll"><table className="schedule-table"><thead><tr><th>Date</th><th>Start time</th><th>End time</th><th><span className="sr-only">Actions</span></th></tr></thead><tbody>
      {blocks.map((block,i)=><tr key={i}>
        <td><input type="date" aria-label="Date" required min={range.start} max={range.end} disabled={disabled} value={block.date} onChange={(event:any)=>edit(i,'date',event.target.value)}/></td>
        <td><input type="time" aria-label="Start time" required disabled={disabled} value={block.start_time} onChange={(event:any)=>edit(i,'start_time',event.target.value)}/></td>
        <td><input type="text" aria-label="End time" placeholder="HH:MM" required pattern="([01][0-9]|2[0-3]):[0-5][0-9]|24:00" maxLength={5} disabled={disabled} value={block.end_time} onChange={(event:any)=>edit(i,'end_time',event.target.value)}/></td>
        <td><button className="btn btn-outline micro" type="button" disabled={disabled} onClick={()=>onChange(blocks.filter((_,j)=>i!==j))}>Remove</button></td>
      </tr>)}</tbody></table></div>}
    {!blocks.length&&<p className="muted">No unavailable periods entered for this range.</p>}
    {!disabled&&<button className="btn btn-outline micro" type="button" onClick={()=>onChange([...blocks,{date:range.start,start_time:'09:00',end_time:'12:00'}])}><Icon name="plus" size={15}/> Add unavailable time</button>}
  </div>;
}
class AvailabilityCard extends React.Component {
  props!: {draft:AvailabilityDraft;onPlan:(preview?:SchedulePlan,handover?:ScheduleHandover)=>void};
  state={blocks:[...this.props.draft.blocks],saving:false,saved:false,error:'',notice:''};
  async confirm(){
    const {draft}=this.props;
    const {blocks}=this.state;
    this.setState({saving:true,error:''});
    try{
      const payload={start:draft.start,end:draft.end,blocks,confirm:true};
      const response=draft.workflow_id
        ? await api('/assistant/availability/'+encodeURIComponent(draft.workflow_id)+'/confirm','POST',payload)
        : await api(schedulePrefix(draft.circle_id)+'/availability','PUT',payload);
      this.setState({saving:false,saved:true,notice:response?.schedule_error||response?.schedule_notice||''});
      if(response?.schedule_preview||response?.handover)this.props.onPlan(response.schedule_preview,response.handover);
    }catch(error:any){this.setState({saving:false,error:error.message});}
  }
  render():any{
    const {draft}=this.props;
    const {blocks,saving,saved,error,notice}=this.state;
    return <form className="assistant-draft" onSubmit={(e:any)=>{e.preventDefault();this.confirm()}}>
      <strong>Unavailable time draft</strong><p>{draft.start} – {draft.end} · Asia/Kuala_Lumpur</p>
      {!!draft.unparsed?.length&&<Notice kind="warning"><strong>Check these entries manually</strong><p>{draft.unparsed.join(' · ')}</p></Notice>}
      <AvailabilitySheet blocks={blocks} range={draft} disabled={saving||saved} onChange={(blocks:ScheduleBlock[])=>this.setState({blocks})}/>
      {error&&<Notice kind="warning">{error}</Notice>}
      {notice&&<Notice>{notice}</Notice>}
      <div className="draft-actions">
        {saved?<strong role="status">Unavailable times saved.</strong>:<button className="btn btn-primary small" type="submit" disabled={saving}>Confirm unavailable times</button>}
        {saved&&<button className="btn btn-outline small" type="button" onClick={()=>this.props.onPlan()}>Open care schedule</button>}
      </div>
    </form>;
  }
}
class PreferenceCard extends React.Component {
  props!:{draft:PreferenceDraft};
  state={saved:false,busy:false,error:''};
  async confirm(){
    this.setState({busy:true,error:''});
    try{await api('/assistant/memory/preferences/drafts/'+encodeURIComponent(this.props.draft.id)+'/confirm','POST',{});this.setState({saved:true,busy:false});}
    catch(error:any){this.setState({error:error.message,busy:false});}
  }
  render():any{
    const {draft}=this.props;
    return <div className="assistant-draft"><strong>Preference to remember</strong><p>{PREF_LABELS[draft.key]||draft.key} · {String(draft.value)}</p>
      {this.state.error&&<Notice kind="warning">{this.state.error}</Notice>}
      {this.state.saved?<p role="status">Preference saved.</p>:<button className="btn btn-primary small" disabled={this.state.busy} onClick={()=>this.confirm()}>Remember this preference</button>}
    </div>;
  }
}
function HandoverCard(p:{handover:ScheduleHandover}):any{
  return <section className="assistant-draft"><strong>Care handover</strong><p>{p.handover.date}</p><p className="preserve-lines">{p.handover.summary}</p></section>;
}

class AssistantDrawer extends React.Component {
  props!: {open:boolean;user:User|null;circles:Circle[];page:View;language:AssistantLanguage;prompt:AssistantPrompt|null;
    schedule:ScheduleContext;onClose:()=>void;onMemory:(circleId:number|null)=>void;onMap:(filters:FacilityFilters)=>void;
    onStatus:(circleId:number|null)=>void;onSchedule:(circleId:number|null,plan?:SchedulePlan,handover?:ScheduleHandover)=>void;onSaved:()=>void};
  state:{circleId:number|null;turns:AssistantTurn[];question:string;knowledgeId?:number;useAi:boolean;loading:boolean;error:string}={
    circleId:null,turns:[],question:'',useAi:false,loading:false,error:''
  };
  private request=0;
  private restored=false;
  private displayArea:HTMLDivElement|null=null;
  private input:HTMLInputElement|null=null;
  componentDidMount(){if(this.props.open)this.activate()}
  componentDidUpdate(previous:AssistantDrawer['props'],before:AssistantDrawer['state']){
    if(this.props.open&&!previous.open)this.activate();
    if(this.props.open&&!this.restored&&this.props.circles.length!==previous.circles.length)this.restore();
    if(this.props.open&&this.props.prompt?.sequence!==previous.prompt?.sequence)this.applyPrompt();
    if(this.state.turns!==before.turns&&this.displayArea)this.displayArea.scrollTop=this.displayArea.scrollHeight;
  }
  componentWillUnmount(){this.request++;}
  selectedCircle(){return this.state.circleId??(this.props.circles.length===1?this.props.circles[0].id:null);}
  activate(){
    if(this.input){this.input.focus();this.input.setSelectionRange(this.input.value.length,this.input.value.length);}
    this.restore();
  }
  async restore(){
    if(this.restored||!this.props.user||this.state.turns.length)return;
    this.restored=true;
    const circleId=this.selectedCircle();
    const threadId=readThread(this.props.user,circleId);
    if(!threadId)return;
    const request=this.request;
    try{
      const memory=await api<MemorySnapshot>('/assistant/memory'+memoryQuery(circleId,threadId));
      if(request===this.request&&!this.state.turns.length)this.setState({turns:(memory.recent||[]).map(item=>({role:item.role,text:item.content}))});
    }catch(_){}
  }
  switchCircle(circleId:number|null,next?:()=>void){
    if(circleId===this.selectedCircle()){next?.();return;}
    this.request++;
    this.restored=false;
    this.setState({circleId,turns:[],question:'',knowledgeId:undefined,loading:false,error:''},()=>{this.restore();next?.();});
  }
  applyPrompt(){
    const prompt=this.props.prompt;
    if(!prompt)return;
    const update=()=>{this.setState({question:prompt.text??this.state.question,knowledgeId:prompt.knowledgeId},()=>{
      if(prompt.send)this.send();
      else if(this.input){this.input.focus();this.input.setSelectionRange(this.input.value.length,this.input.value.length);}
    });};
    if(prompt.circleId!==undefined&&prompt.circleId!==this.selectedCircle())this.switchCircle(prompt.circleId,update);
    else update();
  }
  async send(){
    const {question,loading,knowledgeId,useAi,turns}=this.state;
    if(loading||!question.trim())return;
    const request=++this.request;
    const circleId=this.selectedCircle();
    const threadId=readThread(this.props.user,circleId)||startThreadId();
    writeThread(this.props.user,circleId,threadId);
    this.setState({turns:[...turns.slice(-39),{role:'user',text:question.trim()}],question:'',knowledgeId:undefined,loading:true,error:''});
    try{
      const result=await api<AssistantResponse>('/assistant/chat','POST',{question:question.trim(),thread_id:threadId,circle_id:circleId,
        language:this.props.language,page:this.props.page,use_ai:useAi,knowledge_id:knowledgeId,schedule:this.props.page==='schedule'?this.props.schedule:undefined,
        history:this.props.user?undefined:turns.filter(turn=>!turn.result||(!turn.result.status&&!turn.result.log_draft&&!turn.result.availability_draft)).slice(-6).map(turn=>({role:turn.role,content:turn.text.slice(0,1000)}))});
      if(request!==this.request)return;
      if(result.thread_id)writeThread(this.props.user,circleId,result.thread_id);
      this.setState((state:AssistantDrawer['state'])=>({turns:[...state.turns,{role:'assistant',text:result.answer,result}],loading:false}));
    }catch(error:any){
      if(request===this.request)this.setState({question,knowledgeId,error:error.message,turns,loading:false});
    }
  }
  async clear(){
    const circleId=this.selectedCircle();
    const threadId=readThread(this.props.user,circleId);
    if(this.state.loading||!window.confirm(translatedLabel('Clear recent turns in this thread?')))return;
    try{
      if(threadId&&this.props.user)await api('/assistant/memory/thread/'+encodeURIComponent(threadId)+memoryQuery(circleId),'DELETE');
      writeThread(this.props.user,circleId,'');
      this.setState({turns:[],question:'',knowledgeId:undefined,error:''});
    }catch(error:any){this.setState({error:error.message});}
  }
  renderAnswer(turn:AssistantTurn):any{
    const result=turn.result;
    const {citations,documents,log_draft:logDraft,status,availability_draft:availability,preference_draft:preference,schedule_preview:plan,handover}=result||{};
    const tool=result?.tool_result;
    return <div>
      <div className="chat-text" lang={result?.response_language==='zh'?'zh-Hans':result?.response_language}>{turn.text}</div>
      {logDraft&&<StructuredLogCard key={logDraft.id} draft={logDraft} onSaved={this.props.onSaved}/>}
      {availability&&<AvailabilityCard draft={availability} onPlan={(preview?:SchedulePlan,followupHandover?:ScheduleHandover)=>this.props.onSchedule(availability.circle_id,preview,followupHandover)}/>}
      {(result?.preference_drafts||(preference?[preference]:[])).map(draft=><PreferenceCard key={draft.id} draft={draft}/>)}
      {status?.sources&&<CareRecordSources sources={status.sources}/>}
      {status?.ai_error&&<Notice kind="warning">{status.ai_error==='context_too_large'?'Too many details to translate together. Ask about a shorter period.':'AI translation is unavailable. Showing original record text.'}</Notice>}
      {tool&&<ChatToolResult language={result?.response_language||this.props.language} result={tool} onRefresh={this.props.onSaved}
        onMap={this.props.onMap} onPatientStatus={this.props.onStatus}/>}
      {plan&&<div className="assistant-draft"><p>{plan.start} – {plan.end} · {plan.shifts.length} <span>assigned shifts</span></p>
        <button className="btn btn-outline small" onClick={()=>this.props.onSchedule(result?.circle_id||this.selectedCircle(),plan,handover)}>Review schedule draft</button></div>}
      {handover&&<HandoverCard handover={handover}/>}
      {documents?.length&&<details className="knowledge-documents"><summary>View knowledge document text</summary>{documents.map(doc=><div className="knowledge-document" key={doc.id}><strong>{doc.title}</strong><p>{doc.body}</p></div>)}</details>}
      {citations?.length&&<ul className="assistant-sources">{citations.map(source=><li key={source.id}>{/^https:\/\//.test(source.source)?<a href={source.source} target="_blank" rel="noopener noreferrer">{source.title}</a>:source.title}</li>)}</ul>}
    </div>;
  }
  render():any{
    const {open,circles,user,page,onClose,onMemory}=this.props;
    const {question,turns,loading,useAi,error}=this.state;
    const initialPrompts=page==='schedule'?SCHEDULE_PROMPTS:page==='patient-status'?STATUS_PROMPTS:CORE_PROMPTS;
    return <aside className="shared-assistant" hidden={!open} aria-label="CareBridge Assistant" onKeyDown={(e:any)=>{if(e.key==='Escape')onClose()}}>
      <header className="assistant-head"><Icon name="sparkles" size={22}/><h2>CareBridge Assistant</h2>
        {user&&<button type="button" className="btn btn-outline micro" onClick={()=>onMemory(this.selectedCircle())}>Memory</button>}
        <button className="icon-btn" type="button" title="Close assistant" aria-label="Close assistant" onClick={onClose}><Icon name="close" size={21}/></button>
      </header>
      <div className="assistant-controls">
       {circles.length>1&&<Field label="Care recipient"><select aria-label="Care recipient" value={this.selectedCircle()||''} disabled={loading} onChange={(e:any)=>this.switchCircle(e.target.value?Number(e.target.value):null)}>
         <option value="">Choose a care recipient</option>{circles.map(circle=><option key={circle.id} value={circle.id}>{circle.recipient_name||circle.name}</option>)}
       </select></Field>}
       <label className="assistant-toggle" title="AI may process the question and relevant care record fields."><input type="checkbox" checked={useAi} onChange={(e:any)=>this.setState({useAi:e.target.checked})}/> Use external AI</label>
       {turns.length>0&&<button className="text-link" type="button" disabled={loading} onClick={()=>this.clear()}>Clear thread</button>}
      </div>
      <div className="assistant-history" ref={(node:HTMLDivElement|null)=>{this.displayArea=node;}} aria-live="polite" aria-busy={loading}>
        {!turns.length&&<div className="assistant-welcome"><h3>How can I help?</h3><p>Ask about care records, find facilities or coordinate care.</p>
          <div className="chat-quick">{initialPrompts.map(prompt=><button type="button" key={prompt} onClick={()=>{this.setState({question:translatedLabel(prompt),knowledgeId:undefined});this.input?.focus()}}>{prompt}</button>)}</div></div>}
        {turns.map((turn,index)=><div className={'assistant-turn '+turn.role} key={index}>{turn.role==='assistant'?this.renderAnswer(turn):<div className="chat-text">{turn.text}</div>}</div>)}
        {loading&&<p className="muted">Thinking</p>}
      </div>
      {error&&<Notice kind="warning">{error}</Notice>}
      <form className="chat-compose assistant-compose" onSubmit={(event:any)=>{event.preventDefault();this.send()}}>
        <input ref={(node:HTMLInputElement|null)=>{this.input=node;}} aria-label="Ask the assistant" placeholder="Ask the assistant" value={question} maxLength={1000}
          onChange={(e:any)=>this.setState({question:e.target.value})}/>
        <button type="submit" aria-label="Send" disabled={loading||!question.trim()}><Icon name="arrow" size={19}/></button>
      </form>
    </aside>;
  }
}

function scheduleCellKey(block:ScheduleBlock):string{
  return block.date+'|'+block.start_time+'|'+block.end_time;
}

function RosterSheet(p:{plan:SchedulePlan;members:Member[];shifts:ScheduleShift[];
  availability?:ScheduleSnapshot['availability'];onAssign?:(block:ScheduleBlock,memberId:number)=>void;disabled?:boolean}):any{
  const {plan,members,shifts,availability,onAssign,disabled}=p;
  const bySlot=new Map(shifts.map(shift=>[scheduleCellKey(shift),shift]));
  const byMember=new Map(members.map(member=>[member.id,member]));
  const byDay=availability?new Map(availability.map(row=>[row.member_id+'|'+row.date,row.blocks])):null;
  const byIssue=new Map((plan.issues||[]).filter(issue=>issue.kind!=='gap').map(issue=>[scheduleCellKey(issue),issue]));
  return <div>
    <SheetLegend items={[{status:'is-assigned',label:'Assigned'},{status:'is-gap',label:'Unassigned'},
      {status:'is-conflict',label:'Shift conflict'},...(plan.base_plan_id?[{status:'is-locked',label:'Locked shift'}]:[])]}/>
    <ScheduleSheet label={onAssign?'Schedule spreadsheet':'Confirmed schedule'} columnLabel="Time slot"
      dates={scheduleDates(plan)} rows={plan.slots.map(slot=>({key:slot.start_time,label:slot.start_time+'–'+slot.end_time}))}
      renderCell={(day:string,row:SheetRow,_col:number,index:number)=>{
        const block={date:day,...plan.slots[index]};
        const key=scheduleCellKey(block);
        const shift=bySlot.get(key);
        const member=shift&&byMember.get(shift.member_id);
        const oldIssue=byIssue.get(key);
        const confirmed=shift&&byDay?.get(shift.member_id+'|'+day);
        const conflict=!!shift&&(byDay
          ? !member||!confirmed||confirmed.some(unavailable=>unavailable.start_time<block.end_time&&block.start_time<unavailable.end_time)
          : !!oldIssue);
        const locked=!!plan.base_plan_id&&!plan.replan_dates?.includes(day);
        const status=(conflict?'is-conflict':shift?'is-assigned':'is-gap')+(locked?' is-locked':'');
        const label=translatedLabel('Shift assignment')+' · '+day+' '+row.label;
        return {status,content:<div title={conflict?(oldIssue?.message||translatedLabel('Shift conflict')):undefined}>
          {onAssign?<select aria-label={label} value={shift?.member_id||''} disabled={disabled||locked}
            onChange={(event:any)=>onAssign(block,Number(event.target.value))}>
            <option value="">Unassigned</option>
            {shift&&!member&&<option value={shift.member_id}>Former member</option>}
            {members.map(item=><option key={item.id} value={item.id}>{item.name}</option>)}
          </select>:shift?<span>{member?.name||translatedLabel('Former member')}</span>:<span>Unassigned</span>}
          {conflict&&<span className="schedule-sheet-label-detail">Shift conflict</span>}
          {locked&&<span className="schedule-sheet-label-detail">Locked shift</span>}
        </div>};
      }}/>
  </div>;
}

class SchedulePlanCard extends React.Component {
  props!:{plan:SchedulePlan;members:Member[];availability:ScheduleSnapshot['availability'];canPublish:boolean;onPublish:(plan:SchedulePlan)=>Promise<void>};
  state={shifts:[...this.props.plan.shifts],saving:false,error:'',published:false};
  async publish(){
    this.setState({saving:true,error:''});
    try{
      await this.props.onPublish({...this.props.plan,shifts:this.state.shifts});
      this.setState({saving:false,published:true});
    }catch(error:any){this.setState({saving:false,error:error.message});}
  }
  render():any{
    const {plan,members,availability,canPublish}=this.props;
    const {shifts,saving,error,published}=this.state;
    const update=(row:ScheduleBlock,member_id:number)=>{
      const next=shifts.filter(shift=>shift.date!==row.date||shift.start_time!==row.start_time||shift.end_time!==row.end_time);
      if(member_id)next.push({date:row.date,start_time:row.start_time,end_time:row.end_time,member_id});
      this.setState({shifts:next});
    };
    return <div className="panel schedule-panel">
      <SectionTitle title="Review schedule draft" label={plan.start+' – '+plan.end}/>
      <RosterSheet plan={plan} members={members} shifts={shifts} availability={availability}
        onAssign={canPublish?update:undefined} disabled={published||saving}/>
      {error&&<Notice kind="warning">{error}</Notice>}
      {published?<p role="status">Schedule published.</p>:canPublish?<button type="button" className="btn btn-primary small" disabled={saving} onClick={()=>this.publish()}>Confirm and publish schedule</button>:<p>Only the care circle owner can publish a schedule.</p>}
    </div>;
  }
}

class SchedulePage extends React.Component {
  props!:{circleId:number;language:AssistantLanguage;range:ScheduleRange;preview?:SchedulePlan;handover?:ScheduleHandover;onRange:(range:ScheduleRange)=>void;onContext:(context:ScheduleContext)=>void;onAsk:(text:string,circleId:number)=>void};
  state:{draftRange:ScheduleRange;snapshot:ScheduleSnapshot|null;blocks:ScheduleBlock[];slots:ScheduleSlot[];plan?:SchedulePlan;handover?:ScheduleHandover;date:string;
    baseId:number|null;replanDates:string[];busy:boolean;message:string;error:string;previewVersion:number}={
    draftRange:this.props.range,snapshot:null,blocks:[],slots:[{start_time:'09:00',end_time:'12:00'},{start_time:'12:00',end_time:'17:00'}],
    plan:this.props.preview,handover:this.props.handover,date:this.props.handover?.date||this.props.range.start,baseId:null,replanDates:[],
    busy:false,message:'',error:'',previewVersion:0
  };
  private request=0;
  componentDidMount(){this.load(this.props.range);this.updateContext();}
  componentDidUpdate(previous:SchedulePage['props'],state:SchedulePage['state']){
    if(this.props.range!==previous.range||state.slots!==this.state.slots||state.baseId!==this.state.baseId||state.replanDates!==this.state.replanDates)this.updateContext();
  }
  updateContext(){
    const base=this.state.snapshot?.plans.find(plan=>plan.id===this.state.baseId);
    this.props.onContext({...this.props.range,slots:base?.slots||this.state.slots,base_plan_id:this.state.replanDates.length?base?.id:undefined,replan_dates:this.state.replanDates});
  }
  componentWillUnmount(){this.request++;}
  async load(range:ScheduleRange,keepPlan=false){
    const request=++this.request;
    this.setState({busy:true,error:'',message:''});
    try{
      const snapshot=await api<ScheduleSnapshot>(schedulePrefix(this.props.circleId)+'?'+new URLSearchParams(range as any));
      if(request!==this.request)return;
      this.props.onRange(range);
      const blocks=snapshot.availability.filter(entry=>entry.member_id===snapshot.viewer_id).flatMap(entry=>entry.blocks);
      this.setState({snapshot,blocks,busy:false,draftRange:range,baseId:null,replanDates:[],
        plan:keepPlan?this.state.plan:(this.state.plan?.start===range.start&&this.state.plan.end===range.end?this.state.plan:undefined)});
    }catch(error:any){if(request===this.request)this.setState({busy:false,error:error.message});}
  }
  async saveAvailability(){
    this.setState({busy:true,error:'',message:''});
    try{
      const {start,end}=this.props.range;
      await api(schedulePrefix(this.props.circleId)+'/availability','PUT',{start,end,blocks:this.state.blocks,confirm:true});
      await this.load(this.props.range,true);
      this.setState({message:'Unavailable times saved.'});
    }catch(error:any){this.setState({busy:false,error:error.message});}
  }
  async preview(){
    this.setState({busy:true,error:'',message:''});
    let slots=this.state.slots;
    if(this.state.baseId)slots=this.state.snapshot?.plans.find(plan=>plan.id===this.state.baseId)?.slots||slots;
    try{
      const plan=await api<SchedulePlan>(schedulePrefix(this.props.circleId)+'/plan/preview','POST',{
        ...this.props.range,slots,base_plan_id:this.state.baseId||undefined,replan_dates:this.state.replanDates,
      });
      this.setState((state:SchedulePage['state'])=>({busy:false,plan,previewVersion:state.previewVersion+1}));
    }catch(error:any){this.setState({busy:false,error:error.message});}
  }
  async publish(plan:SchedulePlan){
    const {start,end,slots,shifts,base_plan_id,replan_dates}=plan;
    await api(schedulePrefix(this.props.circleId)+'/plans','POST',{start,end,slots,shifts,base_plan_id,replan_dates,confirm:true});
    await this.load(this.props.range,true);
  }
  async handover(){
    this.setState({busy:true,error:'',message:''});
    try{
      const handover=await api<ScheduleHandover>(schedulePrefix(this.props.circleId)+'/handover?'+new URLSearchParams({date:this.state.date,language:this.props.language}));
      this.setState({busy:false,handover});
    }catch(error:any){this.setState({busy:false,error:error.message});}
  }
  render():any{
    const {circleId,range,onAsk}=this.props;
    const {draftRange,snapshot,blocks,slots,plan,handover,date,baseId,replanDates,busy,message,error,previewVersion}=this.state;
    const matchingPlans=snapshot?.plans.filter(item=>item.start===range.start&&item.end===range.end)||[];
    const validDates=scheduleDates(range);
    const availabilityByDay=new Map(snapshot?.availability.map(row=>[row.member_id+'|'+row.date,row.blocks])||[]);
    return <div className="schedule-content">
      <form className="panel schedule-panel schedule-range" onSubmit={(e:any)=>{e.preventDefault();this.load(draftRange)}}>
        <Field label="Start date"><input type="date" required value={draftRange.start} onChange={(e:any)=>this.setState({draftRange:{...draftRange,start:e.target.value}})}/></Field>
        <Field label="End date"><input type="date" required min={draftRange.start} value={draftRange.end} onChange={(e:any)=>this.setState({draftRange:{...draftRange,end:e.target.value}})}/></Field>
        <button className="btn btn-outline small" type="submit" disabled={busy}>Load dates</button>
        <small>{snapshot?.timezone||'Asia/Kuala_Lumpur'}</small>
      </form>
      {message&&<Notice>{message}</Notice>}{error&&<Notice kind="warning">{error}</Notice>}
      <form className="panel schedule-panel" onSubmit={(e:any)=>{e.preventDefault();this.saveAvailability()}}>
        <SectionTitle title="My unavailable times" label="Add periods when you cannot cover a shift. Confirm the whole date range when it is ready."
           action={<button type="button" className="btn btn-outline small" onClick={()=>onAsk('I am unavailable on ',circleId)}><Icon name="chat" size={16}/> Use the assistant</button>}/>
        <p className="muted">{range.start} – {range.end}</p><AvailabilitySheet blocks={blocks} range={range} disabled={busy} onChange={(blocks:ScheduleBlock[])=>this.setState({blocks})}/>
        <button className="btn btn-primary small" type="submit" disabled={busy||!snapshot}>Confirm unavailable times</button>
      </form>
      {snapshot&&<section className="panel schedule-panel">
        <SectionTitle title="Caregiver availability" label="Days each caregiver has reviewed in the selected range."/>
        <ScheduleSheet label="Caregiver availability" columnLabel="Caregiver" variant="schedule-sheet-overview"
          dates={validDates} rows={snapshot.members.map(member=>({key:String(member.id),label:member.name,
            detail:<span>{validDates.filter(day=>availabilityByDay.has(member.id+'|'+day)).length} / {validDates.length} <span>Confirmed days</span></span>}))}
          renderCell={(day:string,row:SheetRow)=>{
            const spans=availabilityByDay.get(row.key+'|'+day);
            if(!spans)return {status:'is-pending',content:<span>Not submitted</span>};
            if(!spans.length)return {status:'is-free',content:<span>No unavailable blocks</span>};
            return {status:'is-unavailable',content:spans.map((span,index)=><div key={index}>{span.start_time}–{span.end_time}</div>)};
          }}/>
      </section>}
      <form className="panel schedule-panel" onSubmit={(e:any)=>{e.preventDefault();this.preview()}}>
        <SectionTitle title="Plan care shifts" label="Preview assignments and gaps before the owner publishes a schedule."/>
        {matchingPlans.length>0&&<Field label="Replan part of a published schedule"><select value={baseId||''} onChange={(e:any)=>this.setState({baseId:e.target.value?Number(e.target.value):null,replanDates:[]})}>
          <option value="">Create a new schedule</option>{matchingPlans.map(item=><option key={item.id} value={item.id}>#{item.id} · {item.created_at?.slice(0,10)}</option>)}</select></Field>}
        {baseId?<div className="schedule-date-choices">{validDates.map(day=><label key={day}><input type="checkbox" checked={replanDates.includes(day)}
          onChange={(e:any)=>this.setState({replanDates:e.target.checked?[...replanDates,day]:replanDates.filter(item=>item!==day)})}/> {day}</label>)}</div>:
          <div className="schedule-slot-fields">{slots.map((slot,i)=><div className="schedule-slot-row" key={i}>
            <Field label="Start time"><input type="time" required value={slot.start_time} onChange={(e:any)=>this.setState({slots:slots.map((item,index)=>index===i?{...item,start_time:e.target.value}:item)})}/></Field>
            <Field label="End time"><input type="text" required placeholder="HH:MM" pattern="([01][0-9]|2[0-3]):[0-5][0-9]|24:00" maxLength={5} value={slot.end_time} onChange={(e:any)=>this.setState({slots:slots.map((item,index)=>index===i?{...item,end_time:e.target.value}:item)})}/></Field>
            <button className="btn btn-outline micro" type="button" disabled={slots.length===1} onClick={()=>this.setState({slots:slots.filter((_,index)=>index!==i)})}>Remove</button>
          </div>)}
          <button className="btn btn-outline micro" type="button" onClick={()=>this.setState({slots:[...slots,{start_time:'17:00',end_time:'20:00'}]})}>Add shift slot</button></div>}
        <button className="btn btn-primary small" type="submit" disabled={busy||!snapshot||(!!baseId&&!replanDates.length)}>Preview care schedule</button>
      </form>
      {plan&&snapshot&&<SchedulePlanCard key={previewVersion} plan={plan} members={snapshot.members} availability={snapshot.availability} canPublish={snapshot.can_publish} onPublish={(item:SchedulePlan)=>this.publish(item)}/>}
      {!!snapshot?.plans.length&&<section className="panel schedule-panel"><SectionTitle title="Published schedules"/>
        {snapshot.plans.map(item=><details className="published-plan" key={item.id}><summary>#{item.id} · {item.start} – {item.end} · {item.shifts.length} <span>assigned shifts</span></summary>
          <RosterSheet plan={item} members={snapshot.members} shifts={item.shifts}/>
        </details>)}
      </section>}
      <form className="panel schedule-panel" onSubmit={(e:any)=>{e.preventDefault();this.handover()}}>
        <SectionTitle title="Care handover" label="Prepare a brief from recorded observations for a selected date."/>
        <div className="schedule-handover-fields"><Field label="Handover date"><input type="date" required value={date} onChange={(e:any)=>this.setState({date:e.target.value})}/></Field>
          <button className="btn btn-outline small" type="submit" disabled={busy}>Prepare care handover</button></div>
        {handover&&<HandoverCard handover={handover}/>}
      </form>
    </div>;
  }
}

class MemoryPage extends React.Component {
  props!:{user:User;circles:Circle[];initialCircleId:number|null;onAsk:()=>void;onCleared:(circleId:number|null)=>void};
  state:{circleId:number|null;memory:MemorySnapshot|null;values:Record<string,string>;busy:boolean;error:string;notice:string}={
    circleId:this.props.initialCircleId??(this.props.circles.length===1?this.props.circles[0].id:null),memory:null,values:{},busy:false,error:'',notice:''
  };
  private request=0;
  componentDidMount(){this.load(this.state.circleId);}
  componentWillUnmount(){this.request++;}
  async load(circleId:number|null,notice=''){
    const request=++this.request;
    this.setState({circleId,busy:true,notice,error:'',memory:null});
    try{
      const memory=await api<MemorySnapshot>('/assistant/memory'+memoryQuery(circleId,readThread(this.props.user,circleId)));
      if(request!==this.request)return;
      this.setState({busy:false,memory,values:Object.fromEntries(Object.entries(memory.preferences).map(([key,value])=>[key,String(value)]))});
    }catch(error:any){if(request===this.request)this.setState({busy:false,error:error.message});}
  }
  async update(key:string,remove:boolean){
    const path='/assistant/memory/preferences/'+encodeURIComponent(key);
    this.setState({busy:true,error:'',notice:''});
    try{
      if(remove)await api(path,'DELETE');
      else {
        const original=this.state.memory?.preferences[key];
        const raw=this.state.values[key].trim();
        const value=typeof original==='number'?Number(raw):typeof original==='boolean'?raw==='true':raw;
        await api(path,'PATCH',{value});
      }
      await this.load(this.state.circleId,remove?'Preference removed.':'Preference saved.');
    }catch(error:any){this.setState({busy:false,error:error.message});}
  }
  async clear(part:'thread'|'summary'){
    const {circleId}=this.state;
    const threadId=readThread(this.props.user,circleId);
    if(part==='thread'&&!threadId)return;
    if(!window.confirm(translatedLabel(part==='thread'?'Clear recent turns in this thread?':'Clear this saved summary?')))return;
    this.setState({busy:true,error:'',notice:''});
    try{
      const target=part==='thread'?'thread/'+encodeURIComponent(threadId):'summary';
      await api('/assistant/memory/'+target+memoryQuery(circleId),'DELETE');
      if(part==='thread'){writeThread(this.props.user,circleId,'');this.props.onCleared(circleId);}
      await this.load(circleId,part==='thread'?'Thread cleared.':'Summary cleared.');
    }catch(error:any){this.setState({busy:false,error:error.message});}
  }
  render():any{
    const {circleId,memory,values,busy,error,notice}=this.state;
    return <div className="memory-content">
      <div className="panel schedule-panel">
        {this.props.circles.length>0&&<Field label="Memory scope"><select disabled={busy} value={circleId||''} onChange={(e:any)=>this.load(e.target.value?Number(e.target.value):null)}>
           <option value="">General assistant memory</option>{this.props.circles.map(item=><option key={item.id} value={item.id}>{item.recipient_name||item.name}</option>)}
        </select></Field>}
        {error&&<Notice kind="warning">{error}</Notice>}{notice&&<Notice>{notice}</Notice>}
      </div>
      {memory&&<div className="memory-grid">
        <section className="panel schedule-panel"><SectionTitle title="Thread memory" label="Recent turns from the selected conversation."/>
          <div className="memory-turns">{memory.recent.length?memory.recent.map((item,index)=><p key={index}><strong>{item.role==='user'?'You':'Assistant'}</strong><br/>{item.content}</p>):<p>No recent turns saved.</p>}</div>
          <button className="btn btn-outline small" disabled={busy||!memory.recent.length} onClick={()=>this.clear('thread')}>Clear thread</button>
        </section>
        <section className="panel schedule-panel"><SectionTitle title="Mid-term memory" label="A compact summary for this care circle or general chat."/>
          <p className="preserve-lines">{memory.summary||'No summary saved.'}</p>
          <button className="btn btn-outline small" disabled={busy||!memory.summary} onClick={()=>this.clear('summary')}>Clear summary</button>
        </section>
        <section className="panel schedule-panel memory-long"><SectionTitle title="Long-term preferences" label="Review, edit or remove the preferences you confirmed."/>
          {!Object.keys(values).length&&<p>No preferences saved.</p>}
          {Object.entries(values).map(([key,value])=>{
            const original=memory.preferences[key];
            const set=(next:string)=>this.setState({values:{...values,[key]:next}});
            return <form className="memory-pref" key={key} onSubmit={(e:any)=>{e.preventDefault();this.update(key,false)}}>
              <Field label={PREF_LABELS[key]||key}>{typeof original==='boolean'?<select value={value} onChange={(e:any)=>set(e.target.value)}><option value="true">Yes</option><option value="false">No</option></select>:
                <input required value={value} type={typeof original==='number'?'number':'text'} min={typeof original==='number'?0:undefined} step={key==='min_rating'?'0.1':undefined} onChange={(e:any)=>set(e.target.value)}/>}</Field>
              <button className="btn btn-primary small" type="submit" disabled={busy}>Save</button>
              <button className="btn btn-outline small" type="button" disabled={busy} onClick={()=>this.update(key,true)}>Remove</button>
            </form>;
          })}
          <button className="btn btn-outline small" onClick={this.props.onAsk}><Icon name="chat" size={15}/> Remember a preference</button>
        </section>
      </div>}
    </div>;
  }
}
