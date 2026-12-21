import { useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { Activity, AlertCircle, BarChart3, Bell, Building2, CalendarDays, CheckCircle2, ChevronDown, ChevronLeft, ChevronRight, ClipboardList, Clock3, Database, Download, FilePlus2, Filter, LayoutDashboard, Menu, MoreHorizontal, Plus, RefreshCw, Search, Settings, ShieldCheck, SlidersHorizontal, Wrench, X } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { api } from './services/api';
import { APP_CONFIG, isApiConfigured } from './config';
import type { Complaint, DashboardData } from './types';

const COLORS = ['#3767d6','#13a58b','#e6a23c','#8b6bd6','#e16a72','#4c9db8','#9b8c73','#6d87a8'];
const fmt = (v: unknown) => v ? String(v) : '—';
const dateFmt = (v: string) => { if (!v) return '—'; const d = new Date(v); return Number.isNaN(d.getTime()) ? v : d.toLocaleDateString('en-GB',{day:'2-digit',month:'short',year:'numeric'}); };

export default function App() {
  const [page,setPage] = useState('Dashboard');
  const [mobileOpen,setMobileOpen] = useState(false);
  const [complaints,setComplaints] = useState<Complaint[]>([]);
  const [dashboard,setDashboard] = useState<DashboardData>({totalComplaints:0,byCategory:{},byCustomer:{},byStatus:{}});
  const [connected,setConnected] = useState(false);
  const [loading,setLoading] = useState(false);
  const [error,setError] = useState('');
  const [search,setSearch] = useState('');
  const [statusFilter,setStatusFilter] = useState('All Status');
  const [categoryFilter,setCategoryFilter] = useState('All Categories');
  const [dateFilter,setDateFilter] = useState('All Time');
  const [selected,setSelected] = useState<Complaint|null>(null);
  const [lastSync,setLastSync] = useState('Not synced');

  const loadData = async () => {
    if (!isApiConfigured()) { setConnected(false); setError('Tambahkan URL Web App Apps Script pada src/config.ts untuk menghubungkan database.'); return; }
    setLoading(true); setError('');
    try {
      const [p,d,c] = await Promise.all([api.ping(),api.dashboard(),api.complaints()]);
      if (!p.ok) throw new Error(p.error || 'Ping API gagal');
      if (!d.ok) throw new Error(d.error || 'Dashboard API gagal');
      if (!c.ok) throw new Error(c.error || 'Complaint API gagal');
      setDashboard(d.data || {totalComplaints:0,byCategory:{},byCustomer:{},byStatus:{}});
      setComplaints(c.data || []); setConnected(true); setLastSync(new Date().toLocaleTimeString('en-GB'));
    } catch(e) { setConnected(false); setError(e instanceof Error ? e.message : 'Tidak dapat terhubung ke server'); }
    finally { setLoading(false); }
  };
  useEffect(()=>{ loadData(); },[]);

  const filtered = useMemo(()=>complaints.filter(c=>{
    const q=search.toLowerCase();
    const matchesSearch=!q || [c.complaintNo,c.customerInstitution,c.customerName,c.serialNumber,c.productType,c.brand,c.complaintDetail].some(v=>String(v||'').toLowerCase().includes(q));
    const matchesStatus=statusFilter==='All Status'||String(c.status||c.finalResolution).toLowerCase()===statusFilter.toLowerCase();
    const matchesCategory=categoryFilter==='All Categories'||c.categoryCode===categoryFilter;
    const dt=new Date(c.date); const now=new Date();
    const matchesDate=dateFilter==='All Time'||(dateFilter==='This Month'&&dt.getMonth()===now.getMonth()&&dt.getFullYear()===now.getFullYear())||(dateFilter==='This Year'&&dt.getFullYear()===now.getFullYear());
    return matchesSearch&&matchesStatus&&matchesCategory&&matchesDate;
  }),[complaints,search,statusFilter,categoryFilter,dateFilter]);

  const categoryData=Object.entries(dashboard.byCategory||{}).map(([name,value])=>({name,value})).sort((a,b)=>b.value-a.value);
  const customerData=Object.entries(dashboard.byCustomer||{}).map(([name,complaints])=>({name:name.length>24?name.slice(0,22)+'…':name,complaints})).sort((a,b)=>b.complaints-a.complaints).slice(0,7);
  const status=dashboard.byStatus||{};
  const pending=Object.entries(status).filter(([k])=>!['done','resolved','closed'].includes(k.toLowerCase())).reduce((n,[,v])=>n+v,0);
  const resolved=Object.entries(status).filter(([k])=>['done','resolved','closed'].includes(k.toLowerCase())).reduce((n,[,v])=>n+v,0);

  const nav=[{group:'WORKSPACE',items:[{name:'Dashboard',icon:LayoutDashboard},{name:'Complaint List',icon:ClipboardList},{name:'Add Complaint',icon:FilePlus2,soon:true}]},{group:'MASTER DATA',items:[{name:'Instrument Master',icon:Wrench,soon:true},{name:'Customer Master',icon:Building2,soon:true},{name:'Category Master',icon:Database,soon:true}]},{group:'SYSTEM',items:[{name:'Reports',icon:BarChart3,soon:true},{name:'Settings',icon:Settings,soon:true}]}];
  const go=(name:string)=>{if(name==='Dashboard'||name==='Complaint List'){setPage(name);setMobileOpen(false);} };
  const exportCsv=()=>{const cols=['complaintNo','date','customerInstitution','customerName','brand','productType','serialNumber','categoryCode','complaintDetail','actionTaken','receivedBy','handoverTo','finalResolution','fsrDate','status'];const csv=[cols.join(','),...filtered.map(r=>cols.map(k=>'"'+String((r as any)[k]??'').replace(/"/g,'""')+'"').join(','))].join('\n');const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\ufeff'+csv],{type:'text/csv;charset=utf-8;'}));a.download='TCMS_Complaints.csv';a.click();URL.revokeObjectURL(a.href);};

  return <div className="app-shell">
    {mobileOpen&&<div className="mobile-scrim" onClick={()=>setMobileOpen(false)} />}
    <aside className={`sidebar ${mobileOpen?'sidebar-open':''}`}>
      <div className="brand"><div className="brand-mark">T</div><div><strong>TCMS</strong><span>TECHNICAL SUPPORT</span></div><button className="icon-btn close-nav" onClick={()=>setMobileOpen(false)}><X size={18}/></button></div>
      <div className="workspace-switch"><div className="workspace-icon">S</div><div><b>Sinergi Utama</b><small>Support Workspace</small></div><ChevronDown size={15}/></div>
      <nav>{nav.map(group=><div className="nav-group" key={group.group}><div className="nav-label">{group.group}</div>{group.items.map(item=><button key={item.name} className={`nav-item ${page===item.name?'active':''} ${item.soon?'muted':''}`} onClick={()=>go(item.name)}><item.icon size={17}/><span>{item.name}</span>{item.soon&&<small>SOON</small>}</button>)}</div>)}</nav>
      <div className="sidebar-bottom"><div className="help-card"><div className="help-icon"><ShieldCheck size={17}/></div><b>Technical Operations</b><p>Centralized complaint tracking for your team.</p></div><div className="user-mini"><div className="avatar">TS</div><div><b>Technical Support</b><small>Shared workspace</small></div><MoreHorizontal size={18}/></div></div>
    </aside>

    <main className="main-area">
      <header className="topbar"><div className="top-left"><button className="icon-btn mobile-menu" onClick={()=>setMobileOpen(true)}><Menu size={20}/></button><div className="breadcrumb">Workspace <span>/</span> <b>{page}</b></div></div><div className="top-actions"><div className={`connection ${connected?'online':'offline'}`}><i/>{connected?'Database connected':'Not connected'}</div><button className="icon-btn" title="Refresh data" onClick={loadData} disabled={loading}><RefreshCw size={17} className={loading?'spin':''}/></button><button className="icon-btn notification"><Bell size={17}/><i/></button><div className="top-avatar">TS</div></div></header>
      <div className="page-content">
        <div className="page-heading"><div><div className="eyebrow">TECHNICAL SUPPORT OPERATIONS</div><h1>{page==='Dashboard'?'Dashboard overview':'Complaint database'}</h1><p>{page==='Dashboard'?'Monitor complaint activity, resolution status, and customer trends.':'Search, review, and monitor all registered technical complaints.'}</p></div><div className="heading-actions"><span className="sync-label"><span className="sync-dot"/> Last sync: {lastSync}</span>{page==='Complaint List'&&<button className="btn-primary" onClick={()=>setError('Form input akan diaktifkan pada Milestone 3.')}><Plus size={17}/> New Complaint</button>}</div></div>
        {error&&<div className="alert"><AlertCircle size={18}/><span>{error}</span><button onClick={()=>setError('')}><X size={16}/></button></div>}
        {!isApiConfigured()&&<div className="setup-banner"><div className="setup-symbol"><Settings size={20}/></div><div><b>Connect your Google Sheets database</b><p>Set <code>apiBaseUrl</code> in <code>src/config.ts</code> to your deployed Apps Script Web App URL, then redeploy to Vercel.</p></div></div>}

        {page==='Dashboard'?<>
          <div className="stats-grid">
            <Stat icon={<ClipboardList size={19}/>} label="Total Complaints" value={dashboard.totalComplaints} note="All recorded complaints" color="blue"/>
            <Stat icon={<Clock3 size={19}/>} label="Pending / In Progress" value={pending} note="Requires follow-up" color="amber"/>
            <Stat icon={<CheckCircle2 size={19}/>} label="Resolved Complaints" value={resolved} note="Marked as completed" color="green"/>
            <Stat icon={<Building2 size={19}/>} label="Customer Institutions" value={Object.keys(dashboard.byCustomer||{}).length} note="Sites with complaints" color="purple"/>
          </div>
          <div className="charts-grid">
            <section className="panel chart-panel"><div className="panel-head"><div><h3>Complaints by Category</h3><p>Distribution across complaint classifications</p></div><span className="panel-tag">CATEGORY</span></div>{categoryData.length?<><div className="chart-body"><ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={categoryData} dataKey="value" nameKey="name" innerRadius={66} outerRadius={100} paddingAngle={3}>{categoryData.map((_,i)=><Cell key={i} fill={COLORS[i%COLORS.length]}/>)}</Pie><Tooltip/></PieChart></ResponsiveContainer><div className="donut-center"><b>{dashboard.totalComplaints}</b><span>Total cases</span></div></div><div className="legend-grid">{categoryData.map((d,i)=><div className="legend-item" key={d.name}><i style={{background:COLORS[i%COLORS.length]}}/><span>{d.name}</span><b>{d.value}</b></div>)}</div></>:<EmptyChart text="No category data available yet"/>}</section>
            <section className="panel chart-panel"><div className="panel-head"><div><h3>Top Customer Institutions</h3><p>Institutions with the most reported complaints</p></div><span className="panel-tag">CUSTOMERS</span></div>{customerData.length?<div className="customer-chart"><ResponsiveContainer width="100%" height="100%"><BarChart data={customerData} layout="vertical" margin={{top:4,right:18,left:4,bottom:4}}><CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#edf0f4"/><XAxis type="number" axisLine={false} tickLine={false} tick={{fill:'#8792a2',fontSize:11}} allowDecimals={false}/><YAxis type="category" dataKey="name" width={132} axisLine={false} tickLine={false} tick={{fill:'#657184',fontSize:11}}/><Tooltip cursor={{fill:'#f5f7fa'}}/><Bar dataKey="complaints" fill="#3767d6" radius={[0,5,5,0]} barSize={19}/></BarChart></ResponsiveContainer></div>:<EmptyChart text="No customer data available yet"/>}</section>
          </div>
          <section className="panel recent-panel"><div className="panel-head"><div><h3>Recent Complaints</h3><p>Latest records added to the complaint database</p></div><button className="text-btn" onClick={()=>setPage('Complaint List')}>View all complaints <ChevronRight size={15}/></button></div><ComplaintTable rows={[...complaints].sort((a,b)=>new Date(b.date).getTime()-new Date(a.date).getTime()).slice(0,5)} onSelect={setSelected}/></section>
        </>:<>
          <div className="list-toolbar"><div className="search-box"><Search size={17}/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search complaint no., institution, SN, instrument..."/><kbd>⌘ K</kbd></div><div className="filters"><label><CalendarDays size={15}/><select value={dateFilter} onChange={e=>setDateFilter(e.target.value)}><option>All Time</option><option>This Month</option><option>This Year</option></select></label><label><Filter size={15}/><select value={categoryFilter} onChange={e=>setCategoryFilter(e.target.value)}><option>All Categories</option>{['HE','EI','QUI','SE','UE','API','ACI','COI'].map(c=><option key={c} value={c}>{c}</option>)}</select></label><label><SlidersHorizontal size={15}/><select value={statusFilter} onChange={e=>setStatusFilter(e.target.value)}><option>All Status</option><option>Pending</option><option>On Progress</option><option>Done</option><option>Escalated</option></select></label><button className="btn-outline" onClick={exportCsv}><Download size={16}/> Export</button></div></div>
          <section className="panel table-panel"><div className="table-summary"><div><b>{filtered.length}</b> complaints found <span>·</span> Showing records from database</div><button className="icon-btn" onClick={loadData} title="Refresh"><RefreshCw size={16}/></button></div><ComplaintTable rows={filtered} onSelect={setSelected}/><div className="table-footer"><span>Showing {filtered.length} of {complaints.length} records</span><span>Source: Google Sheets database</span></div></section>
        </>}
        <footer className="footer"><span>© 2026 TCMS · Technical Support Operations</span><span>Version 1.0 · Milestone 2</span></footer>
      </div>
    </main>
    {selected&&<div className="modal-backdrop" onClick={()=>setSelected(null)}><div className="detail-modal" onClick={e=>e.stopPropagation()}><div className="modal-head"><div><span className="eyebrow">COMPLAINT DETAILS</span><h2>{selected.complaintNo||'Complaint record'}</h2></div><button className="icon-btn" onClick={()=>setSelected(null)}><X size={19}/></button></div><div className="detail-status"><Status value={selected.status||selected.finalResolution}/><span>{dateFmt(selected.date)}</span></div><div className="detail-grid">{[['Customer Institution',selected.customerInstitution],['Customer Name',selected.customerName],['Brand',selected.brand],['Product Type',selected.productType],['Serial Number',selected.serialNumber],['VLD2',selected.vld2],['Category',`${selected.categoryName||''} (${selected.categoryCode||'—'})`],['Received By',selected.receivedBy],['Handover To',selected.handoverTo],['FSR Date',dateFmt(selected.fsrDate)]].map(([k,v])=><div className="detail-field" key={k}><small>{k}</small><b>{fmt(v)}</b></div>)}</div><div className="detail-block"><small>Complaint Detail</small><p>{fmt(selected.complaintDetail)}</p></div><div className="detail-block"><small>Action Taken</small><p>{fmt(selected.actionTaken)}</p></div><div className="modal-foot"><span>Record ID: {selected.id}</span><button className="btn-outline" onClick={()=>setSelected(null)}>Close</button></div></div></div>}
  </div>;
}

function Stat({icon,label,value,note,color}:{icon:ReactNode;label:string;value:number;note:string;color:string}){return <div className="stat-card"><div className={`stat-icon ${color}`}>{icon}</div><div className="stat-label">{label}</div><div className="stat-value">{value.toLocaleString('en-US')}</div><div className="stat-note">{note}</div></div>}
function Status({value}:{value:string}){const v=(value||'Pending').toLowerCase();const cls=['done','resolved','closed'].includes(v)?'done':['on progress','in progress'].includes(v)?'progress':v==='escalated'?'escalated':'pending';return <span className={`status-pill ${cls}`}><i/>{value||'Pending'}</span>}
function ComplaintTable({rows,onSelect}:{rows:Complaint[];onSelect:(c:Complaint)=>void}){return <div className="table-scroll"><table><thead><tr><th>COMPLAINT NO.</th><th>DATE</th><th>CUSTOMER INSTITUTION</th><th>INSTRUMENT</th><th>SERIAL NUMBER</th><th>CATEGORY</th><th>STATUS</th><th></th></tr></thead><tbody>{rows.length?rows.map((r,i)=><tr key={r.id||i} onClick={()=>onSelect(r)}><td><b className="complaint-id">{fmt(r.complaintNo)}</b></td><td>{dateFmt(r.date)}</td><td><div className="customer-cell"><span className="customer-avatar">{(r.customerInstitution||'C').slice(0,1).toUpperCase()}</span><span>{fmt(r.customerInstitution)}</span></div></td><td>{[r.brand,r.productType].filter(Boolean).join(' ')||'—'}</td><td className="mono">{fmt(r.serialNumber)}</td><td><span className="category-pill">{r.categoryCode||'—'}</span></td><td><Status value={r.status||r.finalResolution}/></td><td><button className="row-more" onClick={e=>{e.stopPropagation();onSelect(r)}}><MoreHorizontal size={17}/></button></td></tr>):<tr><td colSpan={8}><div className="empty-state"><ClipboardList size={28}/><b>No complaint records found</b><span>Records will appear here after the database is populated.</span></div></td></tr>}</tbody></table></div>}
function EmptyChart({text}:{text:string}){return <div className="empty-chart"><BarChart3 size={27}/><span>{text}</span></div>}
