import { useState, useEffect, useMemo, useCallback } from 'react'
import { supabase } from './supabaseClient'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, LineChart, Line, Legend, Area, AreaChart } from 'recharts'

const ST = {
  new: { label: 'New Lead', color: '#7c3aed', bg: '#f3f0ff' },
  called: { label: 'Called', color: '#f59e0b', bg: '#fffbeb' },
  closed: { label: 'Closed', color: '#10b981', bg: '#ecfdf5' },
  lost: { label: 'Lost', color: '#ef4444', bg: '#fef2f2' },
}
const AS = {
  booked: { label: 'Booked', color: '#7c3aed', bg: '#f3f0ff' },
  completed: { label: 'Completed', color: '#10b981', bg: '#ecfdf5' },
  cancelled: { label: 'Cancelled', color: '#ef4444', bg: '#fef2f2' },
  no_show: { label: 'No Show', color: '#f59e0b', bg: '#fffbeb' },
}
const DEFAULT_SVCS = ['Full Body PPF', 'Full Front PPF', 'Partial PPF', 'Hood & Fenders', 'Ceramic Coating', 'PPF + Ceramic', 'Other']
const SLOTS = [8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18]
const f$ = (n) => '$' + Number(n || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const ld = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
const fT = (h) => `${h === 12 ? 12 : h > 12 ? h - 12 : h}:00 ${h >= 12 ? 'PM' : 'AM'}`
const t24 = (h) => `${String(h).padStart(2, '0')}:00:00`
const fD = (d) => d ? new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '\u2014'
const ab = (c, bg, bd) => ({ padding: '6px 12px', borderRadius: 6, fontSize: 12, fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit', color: '#' + c, background: '#' + bg, border: '1px solid #' + bd })

function gP(p) {
  const n = new Date(), e = new Date(n), s = new Date(n)
  e.setHours(23, 59, 59, 999)
  if (p === 'today') s.setHours(0, 0, 0, 0)
  else if (p === 'week') { s.setDate(n.getDate() - 7); s.setHours(0, 0, 0, 0) }
  else if (p === 'month') { s.setDate(n.getDate() - 30); s.setHours(0, 0, 0, 0) }
  else { s.setDate(n.getDate() - 90); s.setHours(0, 0, 0, 0) }
  return { start: s, end: e }
}

const I = {
  home: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>,
  grid: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></svg>,
  users: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><circle cx="12" cy="7" r="4"/><path d="M5.5 21c0-3.5 2.5-6.5 6.5-6.5s6.5 3 6.5 6.5"/></svg>,
  cal: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/></svg>,
  chart: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M18 20V10M12 20V4M6 20v-6"/></svg>,
  pipe: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><rect x="2" y="3" width="6" height="18" rx="1"/><rect x="9" y="3" width="6" height="18" rx="1"/><rect x="16" y="3" width="6" height="18" rx="1"/></svg>,
  link: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M10 13a5 5 0 007.54.54l3-3a5 5 0 00-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 00-7.54-.54l-3 3a5 5 0 007.07 7.07l1.71-1.71"/></svg>,
  gear: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 01-2.83 2.83l-.06-.06a1.65 1.65 0 00-2.82 1.18V21a2 2 0 01-4 0v-.09a1.65 1.65 0 00-1.08-1.51 1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 01-2.83-2.83l.06-.06A1.65 1.65 0 004.68 15a1.65 1.65 0 00-1.51-1H3a2 2 0 010-4h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 012.83-2.83l.06.06A1.65 1.65 0 009 4.68V3a2 2 0 014 0v.09c.09.54.44 1 .94 1.24a1.65 1.65 0 001.82-.33l.06-.06a2 2 0 012.83 2.83l-.06.06A1.65 1.65 0 0019.32 9c.24.5.7.85 1.24.94H21a2 2 0 010 4h-.09c-.54.09-1 .44-1.24.94z"/></svg>,
  team: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75"/></svg>,
  help: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 015.83 1c0 2-3 3-3 3"/><circle cx="12" cy="17" r=".5"/></svg>,
  bell: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M18 8A6 6 0 006 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 01-3.46 0"/></svg>,
  chev: <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M6 9l6 6 6-6"/></svg>,
  chevR: <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M9 18l6-6-6-6"/></svg>,
  chevL: <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M15 18l-6-6 6-6"/></svg>,
  copy: <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1"/></svg>,
  refresh: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><polyline points="23 4 23 10 17 10"/><polyline points="1 20 1 14 7 14"/><path d="M3.51 9a9 9 0 0114.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0020.49 15"/></svg>,
  search: <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="11" cy="11" r="8"/><path d="M21 21l-4.35-4.35"/></svg>,
  plus: <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><path d="M12 8v8M8 12h8"/></svg>,
  trash: <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2"/></svg>,
}

export default function Dashboard({ session }) {
  const [leads, setLeads] = useState([])
  const [appts, setAppts] = useState([])
  const [loading, setLoading] = useState(true)
  const [pg, setPg] = useState('dashboard')
  const [modal, setModal] = useState(null)
  const [apptM, setApptM] = useState(null)
  const [sF, setSF] = useState('all')
  const [search, setSearch] = useState('')
  const [preset, setPreset] = useState('week')
  const ir = gP('week')
  const [sD, setSD] = useState(ld(ir.start))
  const [eD, setED] = useState(ld(ir.end))
  const [showDP, setShowDP] = useState(false)
  const [prof, setProf] = useState(null)
  const [calW, setCalW] = useState(() => { const d = new Date(); d.setDate(d.getDate() - d.getDay() + 1); d.setHours(0, 0, 0, 0); return d })
  const [allClients, setAllClients] = useState([])
  const [viewClient, setViewClient] = useState(null)
  const [adminSearch, setAdminSearch] = useState('')
  const [accMenu, setAccMenu] = useState(false)
  const [accForm, setAccForm] = useState({ fullName: '', phone: '', jobTitle: '', companyName: '', bio: '', country: '', city: '' })

  const user = session.user
  const isAdmin = prof?.role === 'super_admin'
  const company = viewClient ? viewClient.company_name : (prof?.company_name || 'My Business')
  const eUID = viewClient ? viewClient.id : user.id
  const firstName = (prof?.full_name || user.email).split(' ')[0].split('@')[0]
  const SVCS = useMemo(() => {
    const list = viewClient?.services || prof?.services
    if (Array.isArray(list) && list.length > 0) return list
    return DEFAULT_SVCS
  }, [prof, viewClient])

  useEffect(() => {
    supabase.from('profiles').select('*').eq('id', user.id).single().then(({ data }) => {
      // Fallback to localStorage for services if the column doesn't exist yet
      let merged = data
      if (data && !data.services) {
        try {
          const ls = localStorage.getItem(`svcs_${user.id}`)
          if (ls) merged = { ...data, services: JSON.parse(ls) }
        } catch {}
      }
      setProf(merged)
      setAccForm({ fullName: data?.full_name || '', phone: '', jobTitle: '', companyName: data?.company_name || '', bio: '', country: '', city: '' })
      if (data?.role === 'super_admin') supabase.from('profiles').select('*').neq('role', 'super_admin').order('created_at', { ascending: false }).then(({ data: c }) => setAllClients(c || []))
    })
  }, [user.id])

  const fetchL = useCallback(async () => { const { data } = await supabase.from('leads').select('*').eq('user_id', eUID).order('created_at', { ascending: false }); setLeads(data || []) }, [eUID])
  const fetchA = useCallback(async () => { const { data } = await supabase.from('appointments').select('*').eq('user_id', eUID).order('date', { ascending: true }); setAppts(data || []) }, [eUID])
  useEffect(() => { Promise.all([fetchL(), fetchA()]).then(() => setLoading(false)) }, [fetchL, fetchA])
  useEffect(() => { const ch = supabase.channel('ch').on('postgres_changes', { event: '*', schema: 'public', table: 'leads', filter: `user_id=eq.${eUID}` }, () => fetchL()).on('postgres_changes', { event: '*', schema: 'public', table: 'appointments', filter: `user_id=eq.${eUID}` }, () => fetchA()).subscribe(); return () => supabase.removeChannel(ch) }, [eUID, fetchL, fetchA])

  const addL = async (d) => { await supabase.from('leads').insert({ ...d, user_id: eUID }); fetchL() }
  const updL = async (id, d) => { await supabase.from('leads').update(d).eq('id', id); fetchL() }
  const delL = async (id) => { await supabase.from('leads').delete().eq('id', id); fetchL() }
  const addA = async (d) => { await supabase.from('appointments').insert({ ...d, user_id: eUID }); fetchA() }
  const updA = async (id, d) => { await supabase.from('appointments').update(d).eq('id', id); fetchA() }
  const delA = async (id) => { await supabase.from('appointments').delete().eq('id', id); fetchA() }
  const refreshC = async () => { const { data } = await supabase.from('profiles').select('*').neq('role', 'super_admin').order('created_at', { ascending: false }); setAllClients(data || []) }
  const delClient = async (cid) => { if (!window.confirm('Delete this client and ALL their data?')) return; await supabase.from('appointments').delete().eq('user_id', cid); await supabase.from('leads').delete().eq('user_id', cid); await supabase.from('profiles').delete().eq('id', cid); refreshC(); if (viewClient?.id === cid) setViewClient(null) }
  const updateServices = async (newList) => {
    const targetId = viewClient ? viewClient.id : user.id
    const { error } = await supabase.from('profiles').update({ services: newList }).eq('id', targetId)
    if (error) {
      // Column may not exist yet — fall back to localStorage so the app keeps working
      try { localStorage.setItem(`svcs_${targetId}`, JSON.stringify(newList)) } catch {}
    }
    if (viewClient) {
      setViewClient((p) => ({ ...p, services: newList }))
    } else {
      setProf((p) => ({ ...(p || {}), services: newList }))
    }
  }
  const applyP = (p) => { setPreset(p); const r = gP(p); setSD(ld(r.start)); setED(ld(r.end)); setShowDP(false) }

  const dL = useMemo(() => { const s = new Date(sD); s.setHours(0, 0, 0, 0); const e = new Date(eD); e.setHours(23, 59, 59, 999); return leads.filter((l) => { const d = new Date(l.created_at); return d >= s && d <= e }) }, [leads, sD, eD])
  const dC = useMemo(() => dL.filter((l) => l.status === 'closed'), [dL])
  const totR = dC.reduce((s, l) => s + Number(l.revenue || 0), 0)
  const totCo = dL.reduce((s, l) => s + Number(l.cost || 0), 0)
  const cr = dL.length > 0 ? ((dC.length / dL.length) * 100).toFixed(1) : '0'
  const roi = totCo > 0 ? (((totR - totCo) / totCo) * 100).toFixed(0) : '0'
  const dLabel = preset === 'today' ? 'Today' : preset === 'week' ? 'Last 7 Days' : preset === 'month' ? 'Last 30 Days' : 'Last 90 Days'
  const bySrc = useMemo(() => { const s = {}; dL.forEach((l) => { s[l.source] = (s[l.source] || 0) + 1 }); return Object.entries(s).map(([k, v]) => ({ source: k, count: v })) }, [dL])
  const comp = useMemo(() => Object.entries(ST).map(([k, v]) => ({ status: v.label, count: dL.filter((l) => l.status === k).length, color: v.color })), [dL])
  const fL = leads.filter((l) => sF === 'all' || l.status === sF).filter((l) => !search || [l.name, l.vehicle, l.email, l.phone].some((f) => (f || '').toLowerCase().includes(search.toLowerCase())))

  // Daily revenue vs cost series for the dashboard chart
  const revCostSeries = useMemo(() => {
    const s = new Date(sD); s.setHours(0, 0, 0, 0)
    const e = new Date(eD); e.setHours(23, 59, 59, 999)
    const days = Math.max(1, Math.ceil((e - s) / 86400000))
    const out = []
    for (let i = 0; i < days; i++) {
      const d = new Date(s); d.setDate(s.getDate() + i)
      const key = ld(d)
      const dayLeads = leads.filter((l) => ld(new Date(l.created_at)) === key)
      const rev = dayLeads.filter((l) => l.status === 'closed').reduce((sum, l) => sum + Number(l.revenue || 0), 0)
      const cost = dayLeads.reduce((sum, l) => sum + Number(l.cost || 0), 0)
      out.push({ date: d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }), revenue: rev, cost })
    }
    return out
  }, [leads, sD, eD])

  const calDays = useMemo(() => Array.from({ length: 7 }, (_, i) => { const d = new Date(calW); d.setDate(calW.getDate() + i); return d }), [calW])
  const todayS = ld(new Date())
  const upA = appts.filter((a) => a.date >= todayS && a.status === 'booked').sort((a, b) => a.date.localeCompare(b.date)).slice(0, 5)
  const calLabel = calDays.length === 7 ? `${calDays[0].toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} \u2013 ${calDays[6].toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}` : ''
  const getStart = (date, hour) => { const dStr = ld(date); return appts.filter((a) => a.date === dStr && a.status !== 'cancelled' && parseInt(a.start_time.split(':')[0]) === hour) }

  const navItems = [
    { id: 'dashboard', l: 'Dashboard', icon: I.grid },
    { id: 'leads', l: 'Leads', icon: I.users },
    { id: 'calendar', l: 'Booked Calls', icon: I.cal },
    { id: 'analytics', l: 'Analytics', icon: I.chart },
    { id: 'pipeline', l: 'Pipeline', icon: I.pipe },
    { id: 'setup', l: 'Integrations', icon: I.link },
  ]

  if (loading) return <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh' }}><div style={{ width: 28, height: 28, border: '3px solid #eee', borderTop: '3px solid #7c3aed', borderRadius: '50%', animation: 'spin .7s linear infinite' }} /><style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style></div>

  return (
    <div style={{ display: 'flex', height: '100vh', fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif", background: '#fff', color: '#111', overflow: 'hidden' }}>

      {/* SIDEBAR */}
      <aside style={{ width: 200, background: '#fafafa', borderRight: '1px solid #ebebeb', display: 'flex', flexDirection: 'column', flexShrink: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '18px 16px 14px' }}>
          <span style={{ color: '#555', display: 'flex' }}>{I.home}</span>
          <div style={{ flex: 1 }}><div style={{ fontSize: 14, fontWeight: 600 }}>{company.split(' ')[0]}</div><div style={{ fontSize: 11, color: '#999' }}>Owner</div></div>
          <span style={{ color: '#ccc', display: 'flex' }}>{I.chev}</span>
        </div>

        <div style={{ fontSize: 11, fontWeight: 500, color: '#999', padding: '16px 16px 6px', letterSpacing: 0.3 }}>Features</div>
        <nav style={{ display: 'flex', flexDirection: 'column', gap: 1, padding: '0 8px' }}>
          {navItems.map((it) => (
            <button key={it.id} onClick={() => setPg(it.id)} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '8px 10px', border: 'none', background: pg === it.id ? '#f3f0ff' : 'none', borderRadius: 6, fontSize: 13.5, fontWeight: pg === it.id ? 600 : 400, color: pg === it.id ? '#7c3aed' : '#444', cursor: 'pointer', textAlign: 'left', fontFamily: 'inherit', position: 'relative' }}>
              <span style={{ display: 'flex', color: pg === it.id ? '#7c3aed' : '#888' }}>{it.icon}</span>
              {it.l}
              {it.id === 'leads' && leads.filter((l) => l.status === 'new').length > 0 && <span style={{ position: 'absolute', right: 8, background: '#7c3aed', color: '#fff', fontSize: 9, fontWeight: 700, padding: '1px 6px', borderRadius: 8 }}>{leads.filter((l) => l.status === 'new').length}</span>}
            </button>
          ))}
        </nav>

        <div style={{ fontSize: 11, fontWeight: 500, color: '#999', padding: '20px 16px 6px', letterSpacing: 0.3 }}>Management</div>
        <nav style={{ display: 'flex', flexDirection: 'column', gap: 1, padding: '0 8px' }}>
          {isAdmin && <button onClick={() => setPg('admin')} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '8px 10px', border: 'none', background: pg === 'admin' ? '#f3f0ff' : 'none', borderRadius: 6, fontSize: 13.5, fontWeight: pg === 'admin' ? 600 : 400, color: pg === 'admin' ? '#7c3aed' : '#444', cursor: 'pointer', fontFamily: 'inherit' }}><span style={{ display: 'flex', color: pg === 'admin' ? '#7c3aed' : '#888' }}>{I.team}</span>Team</button>}
          <button onClick={() => setPg('settings')} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '8px 10px', border: 'none', background: pg === 'settings' ? '#f3f0ff' : 'none', borderRadius: 6, fontSize: 13.5, fontWeight: pg === 'settings' ? 600 : 400, color: pg === 'settings' ? '#7c3aed' : '#444', cursor: 'pointer', fontFamily: 'inherit', textAlign: 'left' }}><span style={{ display: 'flex', color: pg === 'settings' ? '#7c3aed' : '#888' }}>{I.gear}</span>Settings</button>
        </nav>

        {viewClient && <div style={{ margin: '10px 8px', padding: '8px 12px', background: '#fffbeb', borderRadius: 8, border: '1px solid #fde68a', fontSize: 12 }}><div style={{ color: '#f59e0b', fontWeight: 600, fontSize: 11 }}>Viewing as:</div><div style={{ fontWeight: 600, fontSize: 12, color: '#111' }}>{viewClient.company_name || viewClient.email}</div><button onClick={() => { setViewClient(null); setPg('admin') }} style={{ marginTop: 6, padding: '4px 10px', background: '#fff', border: '1px solid #ddd', borderRadius: 6, fontSize: 11, cursor: 'pointer', fontFamily: 'inherit', color: '#888', display: 'block' }}>Exit view</button></div>}

        <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '14px 16px', marginTop: 'auto', borderTop: '1px solid #ebebeb', cursor: 'pointer' }}>
          <span style={{ display: 'flex', color: '#999' }}>{I.help}</span>
          <span style={{ fontSize: 13, color: '#666' }}>Help & Documentation</span>
        </div>

        {/* Account footer with popup */}
        <div style={{ position: 'relative' }}>
          {accMenu && (
            <div style={{ position: 'absolute', bottom: '100%', left: 8, right: 8, background: '#fff', border: '1px solid #e8e8e8', borderRadius: 10, boxShadow: '0 -8px 30px rgba(0,0,0,0.08)', zIndex: 100, overflow: 'hidden', marginBottom: 4 }}>
              <div style={{ padding: '12px 14px', borderBottom: '1px solid #f0f0f0' }}><div style={{ fontSize: 13, fontWeight: 600 }}>{prof?.full_name || 'Account'}</div><div style={{ fontSize: 11, color: '#999' }}>{user.email}</div></div>
              <button onClick={() => { setPg('settings'); setAccMenu(false) }} style={{ display: 'flex', alignItems: 'center', gap: 8, width: '100%', padding: '10px 14px', border: 'none', background: 'none', fontSize: 13, color: '#444', cursor: 'pointer', fontFamily: 'inherit', textAlign: 'left' }}>Account</button>
              <button onClick={() => { setAccMenu(false); supabase.auth.signOut() }} style={{ display: 'flex', alignItems: 'center', gap: 8, width: '100%', padding: '10px 14px', border: 'none', background: 'none', fontSize: 13, color: '#ef4444', cursor: 'pointer', fontFamily: 'inherit', textAlign: 'left', borderTop: '1px solid #f0f0f0' }}>Log out</button>
            </div>
          )}
          <div onClick={() => setAccMenu(!accMenu)} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '12px 16px', borderTop: '1px solid #ebebeb', cursor: 'pointer' }}>
            <div style={{ width: 28, height: 28, borderRadius: '50%', background: '#7c3aed', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, fontWeight: 600, flexShrink: 0 }}>{firstName[0]}</div>
            <div style={{ flex: 1, minWidth: 0 }}><div style={{ fontSize: 13, fontWeight: 600 }}>{firstName}</div><div style={{ fontSize: 11, color: '#999', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{user.email}</div></div>
            <span style={{ display: 'flex', color: '#ccc' }}>{I.chevR}</span>
          </div>
        </div>
      </aside>

      {/* MAIN */}
      <main style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
        <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 24px', borderBottom: '1px solid #ebebeb', minHeight: 44 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}><span style={{ display: 'flex', color: '#ccc' }}>{I.grid}</span><span style={{ fontSize: 13, color: '#999' }}>{pg === 'dashboard' ? 'Dashboard' : pg === 'leads' ? 'Leads' : pg === 'calendar' ? 'Booked Calls' : pg === 'analytics' ? 'Analytics' : pg === 'pipeline' ? 'Pipeline' : pg === 'admin' ? 'Team' : pg === 'setup' ? 'Integrations' : 'Settings'}</span></div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            {pg === 'calendar' && <button onClick={() => setApptM('add')} style={S.pri}>+ Book Appointment</button>}
            {(pg === 'dashboard' || pg === 'leads' || pg === 'pipeline') && <button onClick={() => setModal('add')} style={S.pri}>+ New Lead</button>}
            <span style={{ display: 'flex', color: '#ccc', cursor: 'pointer' }}>{I.bell}</span>
          </div>
        </header>

        <div style={{ flex: 1, overflow: 'auto', padding: '24px 28px' }}>

          {/* DASHBOARD */}
          {pg === 'dashboard' && (
            <>
              <h1 style={{ fontSize: 26, fontWeight: 700, marginBottom: 4 }}>Welcome back, {firstName}</h1>
              <p style={{ fontSize: 14, color: '#888', marginBottom: 28 }}>{"Here\u2019s what\u2019s happening across your leads and bookings."}</p>
              <div style={{ fontSize: 13, fontWeight: 500, color: '#555', marginBottom: 12 }}>Quick Actions</div>
              <div style={{ display: 'flex', gap: 16, marginBottom: 32 }}>
                <button onClick={() => setModal('add')} style={{ ...S.qa, display: 'flex', alignItems: 'center', gap: 14 }}>
                  <span style={{ width: 38, height: 38, borderRadius: '50%', background: '#f3f0ff', color: '#7c3aed', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>{I.users}</span>
                  <span><div style={{ fontSize: 14, fontWeight: 600 }}>Add New Lead</div><div style={{ fontSize: 12, color: '#999', marginTop: 2 }}>Add a walk-in or manual lead</div></span>
                </button>
                <button onClick={() => { setPg('calendar'); setApptM('add') }} style={{ ...S.qa, display: 'flex', alignItems: 'center', gap: 14 }}>
                  <span style={{ width: 38, height: 38, borderRadius: '50%', background: '#ecfdf5', color: '#10b981', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>{I.cal}</span>
                  <span><div style={{ fontSize: 14, fontWeight: 600 }}>Book Appointment</div><div style={{ fontSize: 12, color: '#999', marginTop: 2 }}>Schedule a new service appointment</div></span>
                </button>
                <button onClick={() => setPg('calendar')} style={{ ...S.qa, display: 'flex', alignItems: 'center', gap: 14 }}>
                  <span style={{ width: 38, height: 38, borderRadius: '50%', background: '#fffbeb', color: '#f59e0b', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>{I.cal}</span>
                  <span><div style={{ fontSize: 14, fontWeight: 600 }}>View Booked Calls</div><div style={{ fontSize: 12, color: '#999', marginTop: 2 }}>See booked appointments over time</div></span>
                </button>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
                <div style={{ fontSize: 13, fontWeight: 500, color: '#555' }}>Overview</div>
                <div style={{ position: 'relative' }}>
                  <button style={S.dateBtn} onClick={() => setShowDP(!showDP)}>{dLabel} {'\u25BE'}</button>
                  {showDP && <div style={S.dp}>{['today', 'week', 'month', '90days'].map((v) => (<button key={v} onClick={() => applyP(v)} style={{ ...S.preBtn, ...(preset === v ? { background: '#7c3aed', color: '#fff' } : {}) }}>{v === 'today' ? 'Today' : v === 'week' ? '7 Days' : v === 'month' ? '30 Days' : '90 Days'}</button>))}</div>}
                </div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 14, marginBottom: 28 }}>
                {[{ l: 'Leads Today', v: leads.filter((l) => ld(new Date(l.created_at)) === todayS).length, sub: '\u2014' }, { l: 'Closed This Period', v: dC.length, sub: dLabel.toLowerCase() }, { l: 'Revenue', v: f$(totR), sub: 'total closed' }].map((k, i) => (
                  <div key={i} style={S.card}><div style={{ fontSize: 13, color: '#666', marginBottom: 10 }}>{k.l}</div><div style={{ fontSize: 32, fontWeight: 700 }}>{k.v}</div><div style={{ fontSize: 11, color: '#bbb', marginTop: 8 }}>{k.sub}</div></div>
                ))}
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 14 }}>
                <div style={S.card}>
                  <div style={{ fontSize: 15, fontWeight: 600, marginBottom: 2 }}>Revenue vs Cost</div>
                  <div style={{ fontSize: 12, color: '#999', marginBottom: 14 }}>Activity over selected period</div>
                  <ResponsiveContainer width="100%" height={240}>
                    <AreaChart data={revCostSeries} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                      <defs>
                        <linearGradient id="gRev" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#10b981" stopOpacity={0.25} /><stop offset="100%" stopColor="#10b981" stopOpacity={0} /></linearGradient>
                        <linearGradient id="gCost" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#ef4444" stopOpacity={0.18} /><stop offset="100%" stopColor="#ef4444" stopOpacity={0} /></linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="#f3f3f3" vertical={false} />
                      <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#aaa' }} axisLine={false} tickLine={false} />
                      <YAxis tick={{ fontSize: 11, fill: '#aaa' }} axisLine={false} tickLine={false} />
                      <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8, border: '1px solid #eee' }} formatter={(v) => f$(v)} />
                      <Area type="monotone" dataKey="revenue" stroke="#10b981" strokeWidth={2} fill="url(#gRev)" />
                      <Area type="monotone" dataKey="cost" stroke="#ef4444" strokeWidth={2} fill="url(#gCost)" />
                    </AreaChart>
                  </ResponsiveContainer>
                  <div style={{ display: 'flex', gap: 16, marginTop: 4 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}><span style={{ width: 10, height: 10, borderRadius: '50%', background: '#10b981' }} /><span style={{ fontSize: 12, color: '#666' }}>Revenue</span></div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}><span style={{ width: 10, height: 10, borderRadius: '50%', background: '#ef4444' }} /><span style={{ fontSize: 12, color: '#666' }}>Cost</span></div>
                  </div>
                </div>
                <div style={S.card}>
                  <div style={{ fontSize: 15, fontWeight: 600, marginBottom: 2 }}>Upcoming Calls Today</div>
                  <div style={{ fontSize: 12, color: '#999', marginBottom: 12 }}>Scheduled appointments</div>
                  {upA.length > 0 ? upA.map((a) => (<div key={a.id} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 0', borderBottom: '1px solid #f5f5f5', cursor: 'pointer' }} onClick={() => { setPg('calendar'); setApptM(a) }}><div style={{ flex: 1, minWidth: 0 }}><div style={{ fontSize: 13, fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{a.customer_name}</div><div style={{ fontSize: 11, color: '#999', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{a.vehicle}</div></div><div style={{ fontSize: 11, color: '#aaa' }}>{a.start_time?.slice(0, 5)}</div></div>)) : <div style={{ color: '#ccc', textAlign: 'center', padding: 24, fontSize: 13 }}>No upcoming calls.</div>}
                </div>
              </div>
            </>
          )}

          {/* LEADS */}
          {pg === 'leads' && (
            <>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 18, flexWrap: 'wrap', gap: 12 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, flex: 1, minWidth: 280 }}>
                  <div style={{ position: 'relative', flex: 1, maxWidth: 320 }}>
                    <span style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: '#bbb', display: 'flex' }}>{I.search}</span>
                    <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search leads..." style={{ width: '100%', padding: '10px 14px 10px 34px', border: '1px solid #e5e5e5', borderRadius: 10, fontSize: 13, outline: 'none', fontFamily: 'inherit', background: '#fff', boxSizing: 'border-box' }} />
                  </div>
                  <button onClick={fetchL} title="Refresh" style={{ width: 36, height: 36, display: 'flex', alignItems: 'center', justifyContent: 'center', border: '1px solid #e5e5e5', background: '#fff', borderRadius: 8, cursor: 'pointer', color: '#888' }}>{I.refresh}</button>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                  <select value={sF} onChange={(e) => setSF(e.target.value)} style={{ ...S.sel, padding: '7px 12px' }}><option value="all">All statuses</option>{Object.entries(ST).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}</select>
                  <button style={{ display: 'flex', alignItems: 'center', gap: 6, border: 'none', background: 'none', color: '#666', cursor: 'pointer', fontSize: 13, fontFamily: 'inherit' }}>{I.plus}<span>Joined Date</span></button>
                  <button style={{ display: 'flex', alignItems: 'center', gap: 6, border: 'none', background: 'none', color: '#666', cursor: 'pointer', fontSize: 13, fontFamily: 'inherit' }}>{I.plus}<span>Revenue</span></button>
                  <span style={{ fontSize: 13, color: '#444', fontWeight: 500 }}>Total: {fL.length}</span>
                </div>
              </div>
              <div style={{ background: '#fff', borderRadius: 12, border: '1px solid #ececec', overflow: 'hidden' }}>
                <div style={{ display: 'grid', gridTemplateColumns: '44px 1.4fr 1.6fr 1.1fr 1fr 1fr 0.9fr 100px', padding: '14px 18px', borderBottom: '1px solid #ececec', alignItems: 'center' }}>
                  <input type="checkbox" style={{ cursor: 'pointer' }} onChange={(e) => { /* select all (visual only) */ }} />
                  <div style={S.lTh}>Name</div>
                  <div style={S.lTh}>Email</div>
                  <div style={S.lTh}>Phone</div>
                  <div style={S.lTh}>Source</div>
                  <div style={S.lTh}>Status</div>
                  <div style={{ ...S.lTh, textAlign: 'right' }}>Revenue</div>
                  <div style={{ ...S.lTh, textAlign: 'right' }}>Added</div>
                </div>
                {fL.map((l) => (
                  <div key={l.id} style={{ display: 'grid', gridTemplateColumns: '44px 1.4fr 1.6fr 1.1fr 1fr 1fr 0.9fr 100px', padding: '14px 18px', borderBottom: '1px solid #f3f3f3', alignItems: 'center', cursor: 'pointer', transition: 'background 0.1s' }}
                    onMouseEnter={(e) => e.currentTarget.style.background = '#fafafa'}
                    onMouseLeave={(e) => e.currentTarget.style.background = '#fff'}
                    onClick={() => setModal(l)}>
                    <input type="checkbox" style={{ cursor: 'pointer' }} onClick={(e) => e.stopPropagation()} />
                    <div style={{ fontSize: 14, fontWeight: 500, color: '#222', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{l.name || '\u2014'}</div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, color: '#555', minWidth: 0 }}>
                      <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{l.email || '\u2014'}</span>
                      {l.email && <button onClick={(e) => { e.stopPropagation(); navigator.clipboard?.writeText(l.email) }} style={{ border: 'none', background: 'none', color: '#bbb', cursor: 'pointer', display: 'flex', padding: 0, flexShrink: 0 }} title="Copy email">{I.copy}</button>}
                    </div>
                    <div style={{ fontSize: 13, color: '#555' }}>{l.phone || '\u2014'}</div>
                    <div><span style={{ display: 'inline-block', fontSize: 11.5, padding: '4px 10px', borderRadius: 14, background: '#f3f0ff', color: '#7c3aed', fontWeight: 500 }}>{l.source}</span></div>
                    <div><span style={{ fontSize: 11, fontWeight: 600, padding: '3px 10px', borderRadius: 20, color: ST[l.status]?.color, background: ST[l.status]?.bg }}>{ST[l.status]?.label}</span></div>
                    <div style={{ fontSize: 14, fontWeight: 600, color: l.revenue > 0 ? '#10b981' : '#bbb', textAlign: 'right' }}>{l.revenue > 0 ? f$(l.revenue) : '$0.00'}</div>
                    <div style={{ fontSize: 11, color: '#aaa', textAlign: 'right' }}>{fD(l.created_at)}</div>
                  </div>
                ))}
                {fL.length === 0 && <div style={{ padding: 60, textAlign: 'center', color: '#bbb', fontSize: 13 }}>No leads found</div>}
              </div>
            </>
          )}

          {/* BOOKED CALLS */}
          {pg === 'calendar' && (
            <>
              <h1 style={{ fontSize: 22, fontWeight: 700, marginBottom: 2 }}>Booked Calls</h1>
              <p style={{ fontSize: 13, color: '#999', marginBottom: 16 }}>See booked calls from your leads</p>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <button onClick={() => { const d = new Date(calW); d.setDate(d.getDate() - 7); setCalW(d) }} style={S.calN}>{'\u2039'}</button>
                  <button onClick={() => { const d = new Date(calW); d.setDate(d.getDate() + 7); setCalW(d) }} style={S.calN}>{'\u203A'}</button>
                  <span style={{ fontSize: 14, fontWeight: 600, marginLeft: 8 }}>{calLabel}</span>
                </div>
                <div style={{ display: 'flex', gap: 8 }}>
                  <button onClick={() => { const d = new Date(); d.setDate(d.getDate() - d.getDay() + 1); d.setHours(0, 0, 0, 0); setCalW(d) }} style={{ ...S.calN, fontSize: 12, padding: '6px 14px' }}>Today</button>
                  <span style={{ background: '#111', color: '#fff', padding: '6px 14px', borderRadius: 6, fontSize: 12, fontWeight: 600 }}>Calendar</span>
                </div>
              </div>
              <div style={{ ...S.card, padding: 0, overflow: 'hidden' }}>
                <div style={{ display: 'grid', gridTemplateColumns: '60px repeat(7,1fr)', borderBottom: '1px solid #ebebeb' }}>
                  <div style={{ borderRight: '1px solid #ebebeb' }} />
                  {calDays.map((d) => { const dStr = ld(d); const isT = dStr === todayS; return <div key={dStr} style={{ textAlign: 'center', padding: '10px 0', fontSize: 12, color: isT ? '#7c3aed' : '#999', fontWeight: isT ? 700 : 400, borderRight: '1px solid #f5f5f5' }}>{d.toLocaleDateString('en-US', { weekday: 'short' })}<div style={{ fontSize: 12 }}>{d.getDate()}</div></div> })}
                </div>
                {SLOTS.map((hour) => (
                  <div key={hour} style={{ display: 'grid', gridTemplateColumns: '60px repeat(7,1fr)', minHeight: 44, borderBottom: '1px solid #f8f8f8' }}>
                    <div style={{ fontSize: 10, color: '#ccc', padding: '4px 8px 0 0', textAlign: 'right', borderRight: '1px solid #ebebeb' }}>{fT(hour)}</div>
                    {calDays.map((d) => { const dStr = ld(d); const sa = getStart(d, hour); return (
                      <div key={dStr + hour} style={{ position: 'relative', borderRight: '1px solid #f8f8f8', minHeight: 44, cursor: 'pointer' }} onClick={() => setApptM({ prefillDate: dStr, prefillHour: hour })}>
                        {sa.map((a) => { const sh = parseInt(a.start_time.split(':')[0]); const eh = parseInt(a.end_time.split(':')[0]); const span = eh - sh; const si = AS[a.status] || AS.booked; return (
                          <div key={a.id} onClick={(e) => { e.stopPropagation(); setApptM(a) }} style={{ position: 'absolute', top: 0, left: 2, right: 2, height: `${span * 44 - 2}px`, background: si.bg, border: `1px solid ${si.color}`, borderLeft: `3px solid ${si.color}`, borderRadius: 4, padding: '3px 6px', cursor: 'pointer', overflow: 'hidden', zIndex: 2 }}>
                            <div style={{ fontSize: 11, fontWeight: 600, color: si.color }}>{a.customer_name}</div>
                            <div style={{ fontSize: 10, color: '#999' }}>{a.vehicle}</div>
                            {a.notes && <div style={{ fontSize: 9, color: '#bbb', marginTop: 2 }}>Notes: {a.notes}</div>}
                          </div>
                        ) })}
                      </div>
                    ) })}
                  </div>
                ))}
              </div>
            </>
          )}

          {/* ANALYTICS */}
          {pg === 'analytics' && (
            <>
              <h1 style={{ fontSize: 22, fontWeight: 700, marginBottom: 20 }}>Analytics</h1>
              <div style={{ ...S.card, marginBottom: 16 }}>
                <div style={{ fontSize: 15, fontWeight: 600, marginBottom: 4 }}>ROI Overview</div>
                <div style={{ fontSize: 12, color: '#999', marginBottom: 20 }}>Revenue, cost, and profit breakdown</div>
                <div style={{ display: 'flex', alignItems: 'flex-end', gap: 24, marginBottom: 20 }}>
                  {[{ l: 'Revenue', v: f$(totR), c: '#10b981', h: '100%' }, { l: 'Cost', v: f$(totCo), c: '#ef4444', h: `${Math.max(totR > 0 ? (totCo / totR) * 100 : 0, 8)}%` }, { l: 'Profit', v: f$(totR - totCo), c: '#7c3aed', h: `${Math.max(totR > 0 ? ((totR - totCo) / totR) * 100 : 0, 8)}%` }].map((b, i) => (
                    <div key={i} style={{ flex: 1, textAlign: 'center' }}>
                      <div style={{ fontSize: 12, color: '#888', marginBottom: 4 }}>{b.l}</div>
                      <div style={{ fontSize: 18, fontWeight: 800, color: b.c, marginBottom: 8 }}>{b.v}</div>
                      <div style={{ height: 140, display: 'flex', alignItems: 'flex-end', justifyContent: 'center' }}>
                        <div style={{ width: '60%', height: b.h, background: b.c, borderRadius: '6px 6px 0 0', minHeight: 20, opacity: 0.85 }} />
                      </div>
                    </div>
                  ))}
                </div>
                <div style={{ display: 'flex', gap: 16, padding: '16px 0 0', borderTop: '1px solid #f0f0f0' }}>
                  <div style={{ flex: 1, textAlign: 'center' }}><div style={{ fontSize: 11, color: '#999', marginBottom: 4 }}>ROI</div><div style={{ fontSize: 28, fontWeight: 800, color: Number(roi) > 0 ? '#10b981' : '#ef4444' }}>{roi}%</div></div>
                  <div style={{ width: 1, background: '#f0f0f0' }} />
                  <div style={{ flex: 1, textAlign: 'center' }}><div style={{ fontSize: 11, color: '#999', marginBottom: 4 }}>Close Rate</div><div style={{ fontSize: 28, fontWeight: 800 }}>{cr}%</div></div>
                  <div style={{ width: 1, background: '#f0f0f0' }} />
                  <div style={{ flex: 1, textAlign: 'center' }}><div style={{ fontSize: 11, color: '#999', marginBottom: 4 }}>Avg Deal</div><div style={{ fontSize: 28, fontWeight: 800 }}>{f$(dC.length > 0 ? totR / dC.length : 0)}</div></div>
                </div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                <div style={S.card}><div style={{ fontSize: 15, fontWeight: 600, marginBottom: 16 }}>Leads by Source</div>
                  <ResponsiveContainer width="100%" height={180}><BarChart data={bySrc} barSize={32}><CartesianGrid strokeDasharray="3 3" stroke="#f5f5f5" vertical={false} /><XAxis dataKey="source" tick={{ fontSize: 11, fill: '#999' }} axisLine={false} tickLine={false} /><YAxis tick={{ fontSize: 11, fill: '#999' }} axisLine={false} tickLine={false} allowDecimals={false} /><Bar dataKey="count" fill="#7c3aed" radius={[4, 4, 0, 0]} /></BarChart></ResponsiveContainer>
                </div>
                <div style={S.card}><div style={{ fontSize: 15, fontWeight: 600, marginBottom: 16 }}>Sales Composition</div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
                    <ResponsiveContainer width="45%" height={160}><PieChart><Pie data={comp} dataKey="count" nameKey="status" cx="50%" cy="50%" innerRadius={30} outerRadius={55} paddingAngle={2}>{comp.map((e, i) => <Cell key={i} fill={e.color} />)}</Pie></PieChart></ResponsiveContainer>
                    <div>{comp.map((s, i) => (<div key={i} style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}><span style={{ width: 10, height: 10, borderRadius: '50%', background: s.color }} /><span style={{ fontSize: 13, color: '#666', minWidth: 65 }}>{s.status}</span><span style={{ fontSize: 14, fontWeight: 700 }}>{s.count}</span></div>))}</div>
                  </div>
                </div>
                <div style={S.card}><div style={{ fontSize: 15, fontWeight: 600, marginBottom: 12 }}>Customers</div>
                  {dC.length > 0 ? [...dC].sort((a, b) => b.revenue - a.revenue).slice(0, 5).map((c) => (
                    <div key={c.id} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '8px 0', borderBottom: '1px solid #f8f8f8' }}>
                      <div style={S.av}>{c.name[0]}</div><div style={{ flex: 1, fontSize: 13, fontWeight: 500 }}>{c.name}</div><div style={{ fontSize: 14, fontWeight: 700 }}>{f$(c.revenue)}</div>
                    </div>
                  )) : <div style={{ color: '#ccc', textAlign: 'center', padding: 30 }}>No closed deals</div>}
                </div>
              </div>
            </>
          )}

          {/* PIPELINE */}
          {pg === 'pipeline' && (
            <>
              <h1 style={{ fontSize: 22, fontWeight: 700, marginBottom: 20 }}>Pipeline</h1>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 12 }}>
                {Object.entries(ST).map(([k, v]) => { const col = leads.filter((l) => l.status === k); return (
                  <div key={k} style={{ background: '#fafafa', borderRadius: 10, padding: 14, border: '1px solid #e8e8e8', minHeight: 300 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14, paddingBottom: 10, borderBottom: '1px solid #ebebeb' }}><span style={{ width: 8, height: 8, borderRadius: '50%', background: v.color }} /><span style={{ fontSize: 13, fontWeight: 600, flex: 1 }}>{v.label}</span><span style={{ fontSize: 12, fontWeight: 700, color: '#aaa' }}>{col.length}</span></div>
                    {col.map((l) => (<div key={l.id} onClick={() => setModal(l)} style={{ background: '#fff', borderRadius: 8, padding: 12, marginBottom: 8, border: '1px solid #e8e8e8', cursor: 'pointer' }}><div style={{ fontSize: 13, fontWeight: 600, marginBottom: 2 }}>{l.name}</div><div style={{ fontSize: 12, color: '#999' }}>{l.vehicle}</div>{l.notes && <div style={{ fontSize: 11, color: '#aaa', marginTop: 3 }}>{l.notes}</div>}{l.revenue > 0 && <div style={{ fontSize: 12, fontWeight: 700, color: '#10b981', marginTop: 4 }}>{f$(l.revenue)}</div>}</div>))}
                  </div>
                ) })}
              </div>
            </>
          )}

          {/* ADMIN */}
          {pg === 'admin' && isAdmin && (
            <>
              <h1 style={{ fontSize: 22, fontWeight: 700, marginBottom: 2 }}>Manage Your Team</h1>
              <p style={{ fontSize: 13, color: '#999', marginBottom: 20 }}>View and manage client accounts</p>
              <div style={{ display: 'flex', gap: 12, marginBottom: 16 }}>
                <input value={adminSearch} onChange={(e) => setAdminSearch(e.target.value)} placeholder="Search clients..." style={S.searchIn} />
                <button onClick={refreshC} style={S.dateBtn}>{'\u21BB'} Refresh</button>
              </div>
              <div style={S.table}><div style={S.tH}><div style={{ ...S.th, flex: 2 }}>Member</div><div style={S.th}>Company</div><div style={S.th}>Joined</div><div style={{ ...S.th, flex: 0.7 }}>Actions</div></div>
                {allClients.filter((c) => !adminSearch || [c.full_name, c.company_name, c.email].some((f) => (f || '').toLowerCase().includes(adminSearch.toLowerCase()))).map((c) => (
                  <div key={c.id} style={S.tR}>
                    <div style={{ ...S.td, flex: 2 }}><div style={S.av}>{(c.full_name || c.email || '?')[0].toUpperCase()}</div><div><div style={{ fontSize: 13, fontWeight: 500 }}>{c.full_name || 'No name'}</div><div style={{ fontSize: 11, color: '#aaa' }}>{c.email}</div></div></div>
                    <div style={S.td}>{c.company_name || '\u2014'}</div>
                    <div style={S.td}><span style={{ fontSize: 11, color: '#aaa' }}>{fD(c.created_at)}</span></div>
                    <div style={{ ...S.td, flex: 0.7, gap: 6 }}>
                      <button onClick={() => { setViewClient(c); setPg('dashboard') }} style={{ padding: '5px 12px', background: '#111', color: '#fff', border: 'none', borderRadius: 6, fontSize: 11, fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit' }}>View</button>
                      <button onClick={() => delClient(c.id)} style={{ padding: '5px 12px', background: 'none', color: '#ef4444', border: '1px solid #fecaca', borderRadius: 6, fontSize: 11, fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit' }}>Delete</button>
                    </div>
                  </div>
                ))}
                {allClients.length === 0 && <div style={{ padding: 50, textAlign: 'center', color: '#ccc' }}>No clients yet</div>}
              </div>
            </>
          )}

          {/* INTEGRATIONS */}
          {pg === 'setup' && (<><h1 style={{ fontSize: 22, fontWeight: 700, marginBottom: 20 }}>Integrations</h1><div style={S.card}><div style={{ fontSize: 15, fontWeight: 600, marginBottom: 8 }}>Facebook Lead Ads</div><div style={{ fontSize: 13, color: '#666', lineHeight: 1.8 }}>{"Facebook Lead Ad \u2192 Zapier \u2192 Lead appears here \u2192 Your team calls, books, closes"}</div></div></>)}

          {/* ACCOUNT / SETTINGS */}
          {pg === 'settings' && (
            <>
              <h1 style={{ fontSize: 22, fontWeight: 700, marginBottom: 4 }}>Settings</h1>
              <p style={{ fontSize: 13, color: '#999', marginBottom: 24 }}>Manage your services, team and account preferences</p>

              {/* SERVICES management */}
              <div style={{ ...S.card, marginBottom: 20 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 4 }}>
                  <div>
                    <div style={{ fontSize: 16, fontWeight: 700 }}>Services</div>
                    <div style={{ fontSize: 13, color: '#999', marginTop: 2 }}>Add or remove services that appear in the booking dropdown.</div>
                  </div>
                </div>
                <div style={{ marginTop: 18, display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                  {SVCS.map((sv, idx) => (
                    <div key={idx} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '7px 6px 7px 14px', background: '#f7f6fb', border: '1px solid #ece9f5', borderRadius: 20, fontSize: 13, color: '#333' }}>
                      <span>{sv}</span>
                      <button onClick={async () => { if (!window.confirm(`Remove "${sv}"?`)) return; await updateServices(SVCS.filter((_, i) => i !== idx)) }}
                        style={{ width: 22, height: 22, borderRadius: '50%', border: 'none', background: 'transparent', color: '#aaa', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 14, lineHeight: 1, padding: 0 }}
                        title="Remove">{'\u2715'}</button>
                    </div>
                  ))}
                  {SVCS.length === 0 && <div style={{ fontSize: 12, color: '#bbb', padding: '8px 0' }}>No services yet — add one below.</div>}
                </div>
                <div style={{ display: 'flex', gap: 8, marginTop: 16, alignItems: 'center', flexWrap: 'wrap' }}>
                  <input id="newSvcInput" placeholder="Add a service (e.g. Window Tint)" style={{ ...S.fI, maxWidth: 320, flex: '1 1 240px' }}
                    onKeyDown={async (e) => {
                      if (e.key === 'Enter') {
                        const v = e.target.value.trim()
                        if (v && !SVCS.includes(v)) { await updateServices([...SVCS, v]); e.target.value = '' }
                      }
                    }} />
                  <button onClick={async () => {
                    const inp = document.getElementById('newSvcInput')
                    const v = inp.value.trim()
                    if (v && !SVCS.includes(v)) { await updateServices([...SVCS, v]); inp.value = '' }
                  }} style={S.pri}>+ Add Service</button>
                  {JSON.stringify(SVCS) !== JSON.stringify(DEFAULT_SVCS) && <button onClick={async () => { if (window.confirm('Reset to default services?')) await updateServices(DEFAULT_SVCS) }} style={{ padding: '8px 14px', background: '#fff', color: '#888', border: '1px solid #ddd', borderRadius: 8, fontSize: 12, cursor: 'pointer', fontFamily: 'inherit' }}>Reset to defaults</button>}
                </div>
              </div>

              {/* ACCOUNT */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 20, marginBottom: 28 }}>
                <div style={{ width: 64, height: 64, borderRadius: '50%', background: '#f0eef5', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 26, fontWeight: 700, color: '#7c3aed' }}>{firstName[0]}</div>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}><span style={{ fontSize: 22, fontWeight: 700 }}>{prof?.full_name || firstName}</span><span style={{ fontSize: 11, fontWeight: 600, color: '#7c3aed', background: '#f3f0ff', padding: '2px 8px', borderRadius: 4 }}>Free</span></div>
                  <div style={{ fontSize: 13, color: '#999', marginTop: 2 }}>{user.email}</div>
                  <div style={{ fontSize: 12, color: '#aaa', marginTop: 2 }}>Joined {new Date(prof?.created_at || Date.now()).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}</div>
                </div>
              </div>
              <div style={S.card}>
                <div style={{ fontSize: 16, fontWeight: 700, marginBottom: 4 }}>Personal Information</div>
                <div style={{ fontSize: 13, color: '#999', marginBottom: 24 }}>Update your personal details and profile information.</div>
                <div style={{ marginBottom: 20 }}><label style={S.fL2}>Full Name</label><input style={S.fI2} value={accForm.fullName} onChange={(e) => setAccForm((p) => ({ ...p, fullName: e.target.value }))} /></div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24, marginBottom: 20 }}>
                  <div><label style={S.fL2}>Email</label><input style={{ ...S.fI2, color: '#999', background: '#fafafa' }} value={user.email} readOnly disabled /></div>
                  <div><label style={S.fL2}>Phone</label><input style={S.fI2} value={accForm.phone} onChange={(e) => setAccForm((p) => ({ ...p, phone: e.target.value }))} /></div>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24, marginBottom: 20 }}>
                  <div><label style={S.fL2}>Job Title</label><input style={S.fI2} value={accForm.jobTitle} onChange={(e) => setAccForm((p) => ({ ...p, jobTitle: e.target.value }))} /></div>
                  <div><label style={S.fL2}>Company</label><input style={S.fI2} value={accForm.companyName} onChange={(e) => setAccForm((p) => ({ ...p, companyName: e.target.value }))} /></div>
                </div>
                <div style={{ marginBottom: 24 }}><label style={S.fL2}>Bio</label><textarea style={{ ...S.fI2, minHeight: 80, resize: 'vertical' }} value={accForm.bio} onChange={(e) => setAccForm((p) => ({ ...p, bio: e.target.value }))} /></div>
                <button style={{ padding: '10px 20px', background: '#1a1e2e', color: '#fff', border: 'none', borderRadius: 6, fontSize: 13, fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit' }}>Save Changes</button>
              </div>
            </>
          )}
        </div>
      </main>

      {/* LEAD MODAL */}
      {modal && <div style={S.ov} onClick={() => setModal(null)}><div style={S.mo} onClick={(e) => e.stopPropagation()}>
        <LM lead={modal === 'add' ? null : modal} onSave={async (d) => { if (modal === 'add') await addL(d); else await updL(modal.id, d); setModal(null) }} onDelete={modal !== 'add' ? async () => { await delL(modal.id); setModal(null) } : null} onClose={() => setModal(null)} onBook={(l) => { setModal(null); setApptM({ prefillLead: l }); setPg('calendar') }} />
      </div></div>}

      {/* APPT MODAL */}
      {apptM && <div style={S.ov} onClick={() => setApptM(null)}><div style={S.mo} onClick={(e) => e.stopPropagation()}>
        <AM appt={apptM === 'add' || apptM.prefillDate || apptM.prefillLead ? null : apptM} prefillDate={apptM.prefillDate} prefillHour={apptM.prefillHour} prefillLead={apptM.prefillLead} allAppts={appts} services={SVCS}
          onSave={async (d) => { if (apptM === 'add' || apptM.prefillDate || apptM.prefillLead) await addA(d); else await updA(apptM.id, d); setApptM(null) }}
          onDelete={apptM !== 'add' && !apptM.prefillDate && !apptM.prefillLead ? async () => { await delA(apptM.id); setApptM(null) } : null}
          onClose={() => setApptM(null)} />
      </div></div>}
    </div>
  )
}

/* LEAD MODAL */
function LM({ lead, onSave, onDelete, onClose, onBook }) {
  const n = !lead
  const [f, setF] = useState({ name: lead?.name || '', email: lead?.email || '', phone: lead?.phone || '', source: lead?.source || 'Facebook', vehicle: lead?.vehicle || '', status: lead?.status || 'new', revenue: lead?.revenue || 0, notes: lead?.notes || '' })
  const [saving, setSaving] = useState(false)
  const s = (k, v) => setF((p) => ({ ...p, [k]: v }))
  return <div style={{ padding: 28 }}>
    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 20 }}><h2 style={{ fontSize: 18, fontWeight: 700, margin: 0 }}>{n ? 'Add New Lead' : 'Edit Lead'}</h2><button onClick={onClose} style={S.cl}>{'\u2715'}</button></div>
    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14, marginBottom: 16 }}>
      <div><label style={S.fL}>Name</label><input style={S.fI} value={f.name} onChange={(e) => s('name', e.target.value)} placeholder="John Smith" /></div>
      <div><label style={S.fL}>Email</label><input style={S.fI} value={f.email} onChange={(e) => s('email', e.target.value)} /></div>
      <div><label style={S.fL}>Phone</label><input style={S.fI} value={f.phone} onChange={(e) => s('phone', e.target.value)} /></div>
      <div><label style={S.fL}>Vehicle</label><input style={S.fI} value={f.vehicle} onChange={(e) => s('vehicle', e.target.value)} /></div>
      <div><label style={S.fL}>Source</label><select style={S.fI} value={f.source} onChange={(e) => s('source', e.target.value)}><option>Facebook</option><option>Walk-in</option></select></div>
      <div><label style={S.fL}>Status</label><select style={S.fI} value={f.status} onChange={(e) => s('status', e.target.value)}>{Object.entries(ST).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}</select></div>
      {f.status === 'closed' && <div><label style={S.fL}>Revenue</label><input style={S.fI} type="number" value={f.revenue} onChange={(e) => s('revenue', parseFloat(e.target.value) || 0)} /></div>}
      <div style={{ gridColumn: '1/-1' }}><label style={S.fL}>Notes</label><textarea style={{ ...S.fI, minHeight: 50, resize: 'vertical' }} value={f.notes} onChange={(e) => s('notes', e.target.value)} /></div>
    </div>
    {!n && <div style={{ display: 'flex', gap: 8, marginBottom: 14, flexWrap: 'wrap' }}>
      {f.status === 'new' && <button onClick={() => s('status', 'called')} style={ab('f59e0b', 'fffbeb', 'fde68a')}>{'☎ Called'}</button>}
      {(f.status === 'new' || f.status === 'called') && <button onClick={() => s('status', 'closed')} style={ab('10b981', 'ecfdf5', 'a7f3d0')}>{'\u2713 Closed'}</button>}
      {(f.status === 'new' || f.status === 'called') && <button onClick={() => s('status', 'lost')} style={ab('ef4444', 'fef2f2', 'fecaca')}>{'\u2717 Lost'}</button>}
      <button onClick={() => onBook(lead)} style={ab('7c3aed', 'f3f0ff', 'e0d6ff')}>{'\uD83D\uDCC5 Book'}</button>
    </div>}
    <div style={{ display: 'flex', gap: 10, paddingTop: 14, borderTop: '1px solid #eee' }}>
      {onDelete && <button onClick={async () => { setSaving(true); await onDelete(); }} style={{ padding: '8px 14px', color: '#ef4444', background: 'none', border: '1px solid #fecaca', borderRadius: 8, fontSize: 12, fontWeight: 600, cursor: 'pointer' }}>Delete</button>}
      <div style={{ flex: 1 }} /><button onClick={onClose} style={{ padding: '8px 16px', background: '#f5f5f5', color: '#888', border: 'none', borderRadius: 8, fontSize: 13, cursor: 'pointer', fontFamily: 'inherit' }}>Cancel</button>
      <button onClick={async () => { setSaving(true); await onSave(f); setSaving(false) }} disabled={saving} style={{ ...S.pri, opacity: saving ? 0.6 : 1 }}>{saving ? '...' : n ? 'Add Lead' : 'Save'}</button>
    </div>
  </div>
}

/* APPT MODAL */
function AM({ appt, prefillDate, prefillHour, prefillLead, onSave, onDelete, onClose, allAppts, services }) {
  const SVCS = services && services.length ? services : DEFAULT_SVCS
  const n = !appt
  const initialStatus = appt?.status || 'booked'
  const [f, setF] = useState({ customer_name: appt?.customer_name || prefillLead?.name || '', customer_phone: appt?.customer_phone || prefillLead?.phone || '', vehicle: appt?.vehicle || prefillLead?.vehicle || '', service_type: appt?.service_type || '', date: appt?.date || prefillDate || ld(new Date()), start_time: appt?.start_time || t24(prefillHour || 9), end_time: appt?.end_time || t24((prefillHour || 9) + 2), status: initialStatus, revenue: appt?.revenue || 0, notes: appt?.notes || '' })
  const [saving, setSaving] = useState(false)
  // Track previous status so the user can "Go Back" if they accidentally clicked a status
  const [prevStatus, setPrevStatus] = useState(null)
  const s = (k, v) => setF((p) => ({ ...p, [k]: v }))
  const setStatus = (newStatus) => { setPrevStatus(f.status); setF((p) => ({ ...p, status: newStatus })) }
  const goBackStatus = () => { if (prevStatus) { setF((p) => ({ ...p, status: prevStatus })); setPrevStatus(null) } }
  const tk = useMemo(() => { if (!allAppts) return new Set(); const da = allAppts.filter((a) => a.date === f.date && a.status !== 'cancelled' && (!appt || a.id !== appt.id)); const t = new Set(); da.forEach((a) => { const sh = parseInt(a.start_time.split(':')[0]); const eh = parseInt(a.end_time.split(':')[0]); for (let h = sh; h < eh; h++) t.add(h) }); return t }, [allAppts, f.date, appt])

  return <div style={{ padding: 28 }}>
    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 20 }}><h2 style={{ fontSize: 18, fontWeight: 700, margin: 0 }}>{n ? 'Book Appointment' : 'Edit Appointment'}</h2><button onClick={onClose} style={S.cl}>{'\u2715'}</button></div>
    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14, marginBottom: 16 }}>
      <div><label style={S.fL}>Customer</label><input style={S.fI} value={f.customer_name} onChange={(e) => s('customer_name', e.target.value)} /></div>
      <div><label style={S.fL}>Phone</label><input style={S.fI} value={f.customer_phone} onChange={(e) => s('customer_phone', e.target.value)} /></div>
      <div><label style={S.fL}>Vehicle</label><input style={S.fI} value={f.vehicle} onChange={(e) => s('vehicle', e.target.value)} /></div>
      <div><label style={S.fL}>Service</label><select style={S.fI} value={f.service_type} onChange={(e) => s('service_type', e.target.value)}><option value="">Select...</option>{SVCS.map((sv) => <option key={sv}>{sv}</option>)}</select></div>
      <div><label style={S.fL}>Date</label><input style={S.fI} type="date" value={f.date} onChange={(e) => s('date', e.target.value)} /></div>
      <div><label style={S.fL}>Status</label><select style={S.fI} value={f.status} onChange={(e) => { setPrevStatus(f.status); s('status', e.target.value) }}>{Object.entries(AS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}</select></div>
      <div><label style={S.fL}>Start</label><select style={S.fI} value={f.start_time} onChange={(e) => s('start_time', e.target.value)}>{SLOTS.map((h) => { const b = tk.has(h); return <option key={h} value={t24(h)} disabled={b} style={b ? { color: '#ccc' } : {}}>{fT(h)}{b ? ' (booked)' : ''}</option> })}</select></div>
      <div><label style={S.fL}>End</label><select style={S.fI} value={f.end_time} onChange={(e) => s('end_time', e.target.value)}>{SLOTS.map((h) => { const sh = parseInt(f.start_time.split(':')[0]); const bf = h <= sh; const b = tk.has(h) && h > sh; return <option key={h} value={t24(h)} disabled={bf || b} style={(bf || b) ? { color: '#ccc' } : {}}>{fT(h)}{b ? ' (booked)' : ''}</option> })}</select></div>
      {f.status === 'completed' && <div style={{ gridColumn: '1/-1' }}><label style={S.fL}>Revenue</label><input style={S.fI} type="number" step="0.01" min="0" value={f.revenue} onChange={(e) => s('revenue', parseFloat(e.target.value) || 0)} placeholder="0.00" /></div>}
      <div style={{ gridColumn: '1/-1' }}><label style={S.fL}>Notes</label><textarea style={{ ...S.fI, minHeight: 40, resize: 'vertical' }} value={f.notes} onChange={(e) => s('notes', e.target.value)} /></div>
    </div>
    {tk.size > 0 && <div style={{ fontSize: 12, color: '#f59e0b', padding: '8px 12px', background: '#fffbeb', borderRadius: 6, border: '1px solid #fde68a', marginBottom: 12 }}>Some slots are booked.</div>}
    {!n && <div style={{ display: 'flex', gap: 8, marginBottom: 14, flexWrap: 'wrap', alignItems: 'center' }}>
      {f.status === 'booked' && <>
        <button onClick={() => setStatus('completed')} style={ab('10b981', 'ecfdf5', 'a7f3d0')}>{'\u2713 Mark Complete'}</button>
        <button onClick={() => setStatus('cancelled')} style={ab('ef4444', 'fef2f2', 'fecaca')}>{'\u2717 Cancel'}</button>
        <button onClick={() => setStatus('no_show')} style={ab('f59e0b', 'fffbeb', 'fde68a')}>No Show</button>
      </>}
      {f.status !== 'booked' && <>
        <span style={{ fontSize: 12, color: '#888' }}>Status: <strong style={{ color: AS[f.status]?.color }}>{AS[f.status]?.label}</strong></span>
        <button onClick={() => setStatus('booked')} style={ab('7c3aed', 'f3f0ff', 'e0d6ff')}>{'\u21BA Reopen'}</button>
      </>}
      {prevStatus && prevStatus !== f.status && <button onClick={goBackStatus} style={{ ...ab('6b7280', 'f3f4f6', 'e5e7eb'), display: 'inline-flex', alignItems: 'center', gap: 4 }}>{'\u2190'} Go Back ({AS[prevStatus]?.label})</button>}
    </div>}
    <div style={{ display: 'flex', gap: 10, paddingTop: 14, borderTop: '1px solid #eee' }}>
      {onDelete && <button onClick={async () => { setSaving(true); await onDelete(); }} style={{ padding: '8px 14px', color: '#ef4444', background: 'none', border: '1px solid #fecaca', borderRadius: 8, fontSize: 12, fontWeight: 600, cursor: 'pointer' }}>Delete</button>}
      <div style={{ flex: 1 }} /><button onClick={onClose} style={{ padding: '8px 16px', background: '#f5f5f5', color: '#888', border: 'none', borderRadius: 8, fontSize: 13, cursor: 'pointer', fontFamily: 'inherit' }}>Cancel</button>
      <button onClick={async () => { setSaving(true); await onSave(f); setSaving(false) }} disabled={saving} style={{ ...S.pri, opacity: saving ? 0.6 : 1 }}>{saving ? '...' : n ? 'Book' : 'Save'}</button>
    </div>
  </div>
}

const S = {
  pri: { padding: '8px 18px', background: '#111', color: '#fff', border: 'none', borderRadius: 8, fontSize: 13, fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit' },
  card: { background: '#fff', borderRadius: 10, padding: 20, border: '1px solid #e8e8e8' },
  qa: { flex: 1, padding: '18px 20px', background: '#fff', border: '1px solid #e8e8e8', borderRadius: 10, cursor: 'pointer', textAlign: 'left', fontFamily: 'inherit' },
  dateBtn: { padding: '7px 14px', background: '#fff', border: '1px solid #ddd', borderRadius: 8, fontSize: 13, cursor: 'pointer', fontFamily: 'inherit', color: '#444' },
  dp: { position: 'absolute', top: '100%', right: 0, marginTop: 4, background: '#fff', border: '1px solid #ddd', borderRadius: 10, boxShadow: '0 8px 30px rgba(0,0,0,.08)', zIndex: 200, padding: 12, display: 'flex', gap: 4, flexWrap: 'wrap' },
  preBtn: { padding: '6px 12px', border: '1px solid #ddd', background: '#fff', borderRadius: 6, fontSize: 12, color: '#666', cursor: 'pointer', fontFamily: 'inherit' },
  table: { background: '#fff', borderRadius: 10, border: '1px solid #e8e8e8', overflow: 'hidden' },
  tH: { display: 'flex', padding: '12px 20px', borderBottom: '1px solid #ebebeb', background: '#fafafa' },
  th: { flex: 1, fontSize: 11, fontWeight: 500, color: '#aaa', textTransform: 'uppercase' },
  tR: { display: 'flex', alignItems: 'center', padding: '12px 20px', borderBottom: '1px solid #f5f5f5', cursor: 'pointer' },
  td: { flex: 1, display: 'flex', alignItems: 'center', gap: 10, fontSize: 13, minWidth: 0 },
  av: { width: 32, height: 32, borderRadius: '50%', background: '#f0eef5', color: '#7c3aed', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, fontWeight: 600, flexShrink: 0 },
  searchIn: { flex: 1, maxWidth: 300, padding: '9px 14px', border: '1px solid #ddd', borderRadius: 8, fontSize: 13, outline: 'none', fontFamily: 'inherit' },
  sel: { padding: '9px 14px', border: '1px solid #ddd', borderRadius: 8, fontSize: 13, fontFamily: 'inherit', color: '#555', cursor: 'pointer' },
  calN: { padding: '6px 10px', background: '#fff', border: '1px solid #ddd', borderRadius: 8, fontSize: 16, cursor: 'pointer', fontFamily: 'inherit', color: '#666' },
  ov: { position: 'fixed', inset: 0, background: 'rgba(0,0,0,.25)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 },
  mo: { background: '#fff', borderRadius: 14, width: '90%', maxWidth: 520, maxHeight: '90vh', overflow: 'auto', boxShadow: '0 16px 50px rgba(0,0,0,.1)' },
  cl: { width: 28, height: 28, borderRadius: 6, border: '1px solid #eee', background: 'none', fontSize: 12, cursor: 'pointer', color: '#999', display: 'flex', alignItems: 'center', justifyContent: 'center' },
  fL: { display: 'block', fontSize: 11, fontWeight: 500, color: '#999', marginBottom: 5 },
  fI: { width: '100%', padding: '10px 12px', border: '1px solid #ddd', borderRadius: 8, fontSize: 13, outline: 'none', fontFamily: 'inherit', boxSizing: 'border-box' },
  fL2: { display: 'block', fontSize: 13, fontWeight: 600, color: '#111', marginBottom: 6 },
  fI2: { width: '100%', padding: '10px 0', border: 'none', borderBottom: '1px solid #ddd', fontSize: 14, outline: 'none', fontFamily: 'inherit', boxSizing: 'border-box', borderRadius: 0 },
  lTh: { fontSize: 13, fontWeight: 500, color: '#888' },
}
