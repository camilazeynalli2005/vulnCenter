import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { ChangeEvent, FormEvent } from 'react';
import { Link, Navigate, NavLink, Outlet, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import AuditPage from './AuditPage';
import AuthPage from './AuthPage';
import LandingPage from './LandingPage';
import LegalPage from './LegalPage';
import ProfilePage from './ProfilePage';
import ResetPage from './ResetPage';
import SecurityPage from './SecurityPage';
import VerifyPage from './VerifyPage';
import { checklistGroups, emptyHubData, scopeReports, type Report, type ReportStatus, type Severity } from './data';
import { useAppDispatch, useAppSelector } from './hooks';
import { PageHeading } from './ui';
import { cyberGuardApi, setRole, useAddCommentMutation, useBulkUpdateMutation, useCreateReportMutation, useDeleteViewMutation, useGetActivityQuery, useGetCommentsQuery, useGetHubDataQuery, useGetMeQuery, useGetViewsQuery, useLogoutMutation, useRetestMutation, useSaveViewMutation, useSetCheckMutation, useSetUserTeamMutation, useCreateTeamMutation, useDeleteTeamMutation, useGetTeamsQuery, useTogglePriorityMutation, useToggleUserMutation, useUpdateReportDetailsMutation, useUpdateStatusMutation } from './store';

type IconName = 'grid' | 'file' | 'check' | 'users' | 'switch' | 'menu' | 'bell' | 'chevron' | 'plus' | 'arrow' | 'shield' | 'alert' | 'activity' | 'search' | 'star' | 'lock' | 'send' | 'close' | 'mail' | 'terminal' | 'checkCircle' | 'logout';
const iconMarkup: Record<IconName, string> = {
  grid: '<rect x="3.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="13.5" width="7" height="7" rx="1.5"/>',
  file: '<path d="M14 3.5H6.5A2.5 2.5 0 0 0 4 6v12a2.5 2.5 0 0 0 2.5 2.5h11A2.5 2.5 0 0 0 20 18V9.5L14 3.5Z"/><path d="M13.5 4v6h6M8 14h8M8 17h6"/>',
  check: '<path d="m5 12.5 4.1 4L19 6.8"/><path d="M20 12v5.5a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-11a2 2 0 0 1 2-2h8"/>',
  users: '<path d="M16 20v-1.6a3.4 3.4 0 0 0-3.4-3.4H7.4A3.4 3.4 0 0 0 4 18.4V20M10 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7ZM16 4.2a3.5 3.5 0 0 1 0 6.7M20 20v-1.6a3.4 3.4 0 0 0-2.5-3.3"/>',
  switch: '<path d="M17 3l4 4-4 4M3 7h18M7 21l-4-4 4-4M21 17H3"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  bell: '<path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4"/>',
  chevron: '<path d="m7 10 5 5 5-5"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  shield: '<path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11Z"/><path d="m9 12 2 2 4-4"/>',
  alert: '<path d="M10.3 4.3 2.7 17.5A2 2 0 0 0 4.4 20h15.2a2 2 0 0 0 1.7-2.5L13.7 4.3a2 2 0 0 0-3.4 0Z"/><path d="M12 9v4M12 17h.01"/>',
  activity: '<path d="M22 12h-4l-3 9L9 3l-3 9H2"/>',
  search: '<circle cx="10.8" cy="10.8" r="6.8"/><path d="m16 16 4.5 4.5"/>',
  star: '<path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-3-5.6 3 1.1-6.2L3 9.6l6.2-.9L12 3Z"/>',
  lock: '<rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3M12 14v3"/>',
  send: '<path d="m22 2-7 20-4-9-9-4 20-7ZM22 2 11 13"/>',
  close: '<path d="m18 6-12 12M6 6l12 12"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
  terminal: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="m7 9 3 3-3 3m6 0h4"/>',
  checkCircle: '<circle cx="12" cy="12" r="9"/><path d="m8 12 2.5 2.5L16.5 9"/>',
  logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>',
};

function Icon({ name, className = '' }: { name: IconName; className?: string }) {
  return <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><g dangerouslySetInnerHTML={{ __html: iconMarkup[name] }} /></svg>;
}

type Notify = (message: string, error?: boolean) => void;
const NotificationContext = createContext<Notify>(() => undefined);
function useNotify() { return useContext(NotificationContext); }

const statusClass: Record<ReportStatus, string> = { 'Açıq': 'open', 'Araşdırılır': 'investigating', 'Həll edildi': 'resolved' };
const severityClass: Record<Severity, string> = { 'Kritik': 'critical', 'Yüksək': 'high', 'Orta': 'medium', 'Aşağı': 'low' };
const formatCount = (value: number) => String(value).padStart(2, '0');

function StatCard({ label, value, meta, icon, color = '', good = false }: { label: string; value: number; meta: string; icon: IconName; color?: string; good?: boolean }) {
  return <article className={`stat-card ${color === 'red' ? 'critical-stat' : ''}`}><div className="stat-top"><span>{label}</span><span className={`stat-icon ${color}`}><Icon name={icon} /></span></div><div className="stat-value-row"><strong className="stat-value">{formatCount(value)}</strong><span className={`stat-meta ${good ? 'good' : ''}`}>{meta}</span></div></article>;
}

function UserChip({ initials, owner }: { initials: string; owner: string }) {
  return <span className="user-chip"><i>{initials}</i>{owner}</span>;
}

function ReportTable({ reports, mini = false, onOpen, selectedIds, onToggle }: { reports: Report[]; mini?: boolean; onOpen: (report: Report) => void; selectedIds?: Set<string>; onToggle?: (id: string) => void }) {
  const role = useAppSelector(state => state.interface.role);
  const data = useGetHubDataQuery().data ?? emptyHubData();
  const [updateStatus] = useUpdateStatusMutation();
  const [setPriority] = useTogglePriorityMutation();
  const notify = useNotify();

  const changeStatus = async (report: Report, event: ChangeEvent<HTMLSelectElement>) => {
    try {
      await updateStatus({ id: report.id, status: event.currentTarget.value as ReportStatus }).unwrap();
      notify('Hesabat statusu yeniləndi.');
    } catch { notify('Status yenilənmədi.', true); }
  };
  const togglePriority = async (report: Report) => {
    try {
      await setPriority(report.id).unwrap();
      notify(data.priority.includes(report.id) ? 'Hesabat prioritetdən çıxarıldı.' : 'Hesabat prioritetə alındı.');
    } catch { notify('Prioritet yenilənmədi.', true); }
  };

  const sorted = [...reports].sort((a, b) => b.id.localeCompare(a.id));
  const columnCount = (mini ? 6 : 7) + (onToggle ? 1 : 0);
  return <div className="table-wrap"><table className="reports-table"><thead><tr>{onToggle && <th><input type="checkbox" aria-label="Hamısını seç" checked={sorted.length > 0 && sorted.every(report => selectedIds?.has(report.id))} onChange={event => sorted.forEach(report => { const shouldSelect = event.currentTarget.checked; if (shouldSelect !== selectedIds?.has(report.id)) onToggle(report.id); })} /></th>}<th>Hesabat</th><th>Kateqoriya</th><th>Risk</th><th>Status</th>{mini ? null : <th>Müəllif</th>}<th>Yenilənib</th><th>{role === 'admin' ? 'Prioritet' : 'Sahib'}</th></tr></thead><tbody>
    {sorted.length === 0 ? <tr><td colSpan={columnCount}><div className="empty-state">Bu filtrlərə uyğun hesabat yoxdur.</div></td></tr> : sorted.map(report => <tr key={report.id}>
      {onToggle && <td><input type="checkbox" aria-label={`${report.id} seç`} checked={selectedIds?.has(report.id) ?? false} onChange={() => onToggle(report.id)} /></td>}
      <td><div className="report-name"><button className="report-link" type="button" onClick={() => onOpen(report)}>{report.title}</button><small>{report.id}</small></div></td>
      <td className="category-cell">{report.category}</td>
      <td><span className={`severity-badge severity-${severityClass[report.severity]}`}>{report.severity}</span></td>
      <td>{role === 'admin' ? <select className={`status-select status-${statusClass[report.status]}`} aria-label={`${report.id} statusı`} value={report.status} onChange={event => void changeStatus(report, event)}><option>Açıq</option><option>Araşdırılır</option><option>Həll edildi</option></select> : <span className={`status-badge status-${statusClass[report.status]}`}>{report.status}</span>}</td>
      {mini ? null : <td><UserChip initials={report.initials} owner={report.owner} /></td>}
      <td>{report.updated}</td>
      <td>{role === 'admin' ? <button className={`priority-button ${data.priority.includes(report.id) ? 'is-priority' : ''}`} type="button" aria-label={data.priority.includes(report.id) ? 'Prioritetdən çıxar' : 'Prioritet et'} onClick={() => void togglePriority(report)}><Icon name="star" /></button> : <UserChip initials={report.initials} owner={report.initials === data.me?.initials ? 'Mən' : report.initials} />}</td>
    </tr>)}
  </tbody></table></div>;
}

function ActivityChart() {
  const { data } = useGetActivityQuery();
  const days = data?.days ?? [];
  const max = Math.max(4, ...days.map(day => day.count));
  const points = days.map((day, index) => ({
    x: 40 + index * (650 / 6),
    y: 190 - (day.count / max) * 165,
  }));
  const line = points.length
    ? `M ${points.map(point => `${point.x.toFixed(1)} ${point.y.toFixed(1)}`).join(' L ')}`
    : '';
  const area = points.length ? `${line} L ${points[points.length - 1].x.toFixed(1)} 190 L 40 190 Z` : '';
  const ticks = Array.from({ length: 5 }, (_, index) => ({
    y: 25 + index * 41.25,
    label: Math.round(max * (1 - index / 4)),
  }));
  const change = data?.changePercent ?? 0;

  return <section className="panel"><div className="panel-head"><div><h2 className="panel-title">Hesabat aktivliyi</h2><p className="panel-subtitle">Son 7 gündə daxil olan zəiflik və insidentlər{(data?.mttrHours ?? 0) > 0 ? ` · Orta müdaxilə: ${data?.mttrHours} saat` : ''}</p></div><div className="activity-legend"><i />Yeni hesabatlar</div></div>
    <div className="chart-wrap"><svg viewBox="0 0 700 230" preserveAspectRatio="none" role="img" aria-label="Son yeddi gündə hesabat aktivliyinin artım xətti"><defs><linearGradient id="chartFill" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="#57cbd4" stopOpacity=".22" /><stop offset="100%" stopColor="#57cbd4" stopOpacity="0" /></linearGradient></defs>
      {ticks.map(tick => <g key={tick.y}><line className="chart-grid" x1="40" y1={tick.y} x2="690" y2={tick.y} /><text className="chart-label" x="8" y={tick.y + 3}>{tick.label}</text></g>)}
      {area && <path className="chart-area" d={area} />}
      {line && <path className="chart-line" d={line} />}
      {points.map((point, index) => <circle className="chart-point" key={index} cx={point.x} cy={point.y} r="4" />)}
    </svg>{(data?.current ?? 0) > 0 && <div className="chart-callout"><strong>{change >= 0 ? '+' : ''}{change}%</strong> ötən həftə ilə müqayisədə</div>}</div>
    <div className="chart-x-labels">{days.map((day, index) => <span key={index}>{day.label}</span>)}</div>
  </section>;
}

function RiskPanel({ reports }: { reports: Report[] }) {
  const levels: Severity[] = ['Kritik', 'Yüksək', 'Orta', 'Aşağı'];
  const counts = levels.map(level => ({ level, count: reports.filter(report => report.severity === level).length }));
  const total = Math.max(reports.length, 1);
  const p1 = counts[0].count / total * 100;
  const p2 = p1 + counts[1].count / total * 100;
  const p3 = p2 + counts[2].count / total * 100;
  const gradient = `conic-gradient(#f15a64 0 ${p1}%, #efb763 ${p1}% ${p2}%, #8298ff ${p2}% ${p3}%, #48c6a8 ${p3}% 100%)`;
  const colors: Record<Severity, string> = { 'Kritik': '#f15a64', 'Yüksək': '#efb763', 'Orta': '#8298ff', 'Aşağı': '#48c6a8' };
  return <section className="panel risk-panel"><div className="panel-head"><div><h2 className="panel-title">Risk paylanması</h2><p className="panel-subtitle">Hesabatlar üzrə</p></div><span className="stat-icon red"><Icon name="activity" /></span></div><div className="risk-content"><div className="risk-donut" style={{ background: gradient }}><div className="donut-hole"><strong>{formatCount(reports.length)}</strong><span>HESABAT</span></div></div><div className="risk-legend">{counts.map(item => <div className="risk-legend-row" key={item.level}><i style={{ background: colors[item.level] }} />{item.level}<strong>{formatCount(item.count)}</strong><em>{Math.round(item.count / total * 100)}%</em></div>)}</div></div></section>;
}

function SecurityMiniChecklist() {
  const data = useGetHubDataQuery().data ?? emptyHubData();
  const [setCheck] = useSetCheckMutation();
  const allKeys = checklistGroups.flatMap(group => group.items.map((_, index) => `${group.id}-${index}`));
  const done = allKeys.filter(key => data.checks[key]).length;
  return <><div className="check-progress"><div className="check-progress-head"><span>Bugünkü yoxlama</span><strong>{done} / {allKeys.length}</strong></div><div className="progress-track"><span style={{ width: `${done / allKeys.length * 100}%` }} /></div></div><div className="mini-check-list">{checklistGroups[0].items.slice(0, 3).map((item, index) => { const key = `account-${index}`; return <label className="mini-check" key={key}><input type="checkbox" checked={Boolean(data.checks[key])} onChange={event => void setCheck({ key, checked: event.currentTarget.checked })} /><span>{item}</span></label>; })}</div></>;
}

function DashboardPage() {
  const navigate = useNavigate();
  const role = useAppSelector(state => state.interface.role);
  const { data: queriedData } = useGetHubDataQuery();
  const data = queriedData ?? emptyHubData();
  const reports = scopeReports(data);
  const unresolved = reports.filter(report => report.status !== 'Həll edildi');
  const critical = unresolved.filter(report => report.severity === 'Kritik').length;
  const investigating = reports.filter(report => report.status === 'Araşdırılır').length;
  const resolved = reports.filter(report => report.status === 'Həll edildi').length;
  const [reportOpen, setReportOpen] = useState(false);
  const [selected, setSelected] = useState<Report | null>(null);
  const action = <button className="button button-primary" type="button" onClick={() => setReportOpen(true)}><Icon name="plus" />Yeni hesabat</button>;
  const recent = [...reports].sort((a, b) => b.id.localeCompare(a.id)).slice(0, 5);

  return <>
    <PageHeading title={role === 'admin' ? 'Təhlükəsizlik mərkəzi' : `Salam, ${data.me?.name?.split(/\s+/)[0] ?? 'İstifadəçi'}`} description={role === 'admin' ? 'İnsidentlərə nəzarət edin, riskləri vaxtında prioritetləşdirin.' : 'Hesabatlarınızın gedişini və təhlükəsizlik tədbirlərini izləyin.'} action={action} />
    {critical > 0 && <div className="alert-strip"><span className="alert-icon"><Icon name="alert" /></span><div className="alert-copy"><strong>{formatCount(critical)} kritik tapıntı</strong><span>{role === 'admin' ? 'diqqət və prioritetli araşdırma gözləyir.' : 'hesabatınız üzrə ilkin baxış davam edir.'}</span></div><button className="alert-action" type="button" onClick={() => navigate('/app/reports')}>Hesabatlara keç <Icon name="arrow" /></button></div>}
    <div className="stats-grid grid grid-cols-2 gap-4 lg:grid-cols-4">{role === 'admin' ? <><StatCard label="Aktiv hesabatlar" value={unresolved.length} meta="Bütün hesabatlar" icon="file" /><StatCard label="Kritik risk" value={critical} meta="Prioritetləşdirilməli" icon="alert" color="red" /><StatCard label="Araşdırılır" value={investigating} meta="Aktiv iş axını" icon="activity" color="amber" /><StatCard label="Həll edildi" value={resolved} meta="Bağlanmış hesabatlar" icon="checkCircle" color="green" /></> : <><StatCard label="Hesabatlarım" value={reports.length} meta="Göndərdiyim tapıntılar" icon="file" /><StatCard label="Açıq" value={reports.filter(report => report.status === 'Açıq').length} meta="İlkin baxış gözləyir" icon="alert" color="red" /><StatCard label="Araşdırılır" value={investigating} meta="Komanda baxır" icon="activity" color="amber" /><StatCard label="Həll edildi" value={resolved} meta="Tamamlanıb" icon="checkCircle" color="green" /></>}</div>
    <div className="content-grid grid gap-4"><ActivityChart /><RiskPanel reports={reports} /></div>
    <div className="lower-grid"><section className="panel"><div className="panel-head panel-heading-row"><div><h2 className="panel-title">{role === 'admin' ? 'Son hesabatlar' : 'Hesabatlarım'}</h2><p className="panel-subtitle">{role === 'admin' ? 'İnsident axını və cari risk vəziyyəti' : 'Göndərdiyiniz tapıntıların cari vəziyyəti'}</p></div><button className="text-link" type="button" onClick={() => navigate('/app/reports')}>Hamısına bax <Icon name="arrow" /></button></div><ReportTable reports={recent} mini onOpen={setSelected} /></section>
      <section className="panel check-panel"><div className="panel-head panel-heading-row"><div><h2 className="panel-title">Təhlükəsizlik yoxlaması</h2><p className="panel-subtitle">Gündəlik təhlükəsizlik üçün qısa siyahı</p></div><Link className="text-link" to="/app/checklist">Aç <Icon name="arrow" /></Link></div><SecurityMiniChecklist /></section>
    </div>
    <ReportModal open={reportOpen} onClose={() => setReportOpen(false)} />
    <ReportDetailsModal report={selected} onClose={() => setSelected(null)} />
  </>;
}

function ReportModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [createReport] = useCreateReportMutation();
  const { data: teamsData } = useGetTeamsQuery();
  const role = useAppSelector(state => state.interface.role);
  const notify = useNotify();
  useEffect(() => {
    if (!open) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => { window.removeEventListener('keydown', onKey); document.body.style.overflow = previousOverflow; };
  }, [open, onClose]);
  if (!open) return null;

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const title = String(form.get('title') ?? '').trim();
    const description = String(form.get('description') ?? '').trim();
    if (!title || !description) { notify('Başlıq və təsvir sahələrini doldurun.', true); return; }
    const category = String(form.get('category') ?? 'Other');
    const report = {
      title,
      category: category === 'Other' ? 'Digər' : category === 'Access Control' ? 'Giriş nəzarəti' : category,
      severity: String(form.get('severity') ?? 'Orta') as Severity,
      description,
      asset: String(form.get('asset') ?? '').trim(),
      cve: String(form.get('cve') ?? '').trim(),
      cvss: form.get('cvss') ? Number(form.get('cvss')) : null,
      dueDate: String(form.get('dueDate') ?? '').trim(),
      teamId: String(form.get('teamId') ?? '') || null,
    };
    try {
      await createReport(report).unwrap();
      onClose();
      notify('Hesabat əlavə olundu və veritabanına yazıldı.');
    } catch { notify('Hesabat saxlanmadı; server bağlantısını yoxlayın.', true); }
  };

  return <div className="modal-overlay" onClick={event => { if (event.target === event.currentTarget) onClose(); }}><section className="modal-card" role="dialog" aria-modal="true" aria-labelledby="reportModalTitle"><div className="modal-head"><div><span className="modal-kicker">YENİ TƏHLÜKƏSİZLİK HESABATI</span><h2 id="reportModalTitle">Zəifliyi bildirin</h2><p>Tapıntını təhlükəsiz şəkildə komandaya ötürün.</p></div><button className="modal-close" type="button" onClick={onClose} aria-label="Pəncərəni bağla"><Icon name="close" /></button></div>
    <form onSubmit={event => void handleSubmit(event)}><label className="field-label" htmlFor="reportTitle">Hesabat başlığı <span>*</span></label><input className="text-input" id="reportTitle" name="title" maxLength={90} placeholder="Məsələn: Profil səhifəsində XSS zəifliyi" required autoFocus />
      <div className="form-row"><div><label className="field-label" htmlFor="reportCategory">Kateqoriya <span>*</span></label><select className="text-input" id="reportCategory" name="category" required><option value="XSS">XSS</option><option value="SQL Injection">SQL Injection</option><option value="Phishing">Phishing</option><option value="Access Control">Giriş nəzarəti</option><option value="Data Exposure">Məlumat sızması</option><option value="Malware">Zərərli proqram</option><option value="Other">Digər</option></select></div><div><label className="field-label" htmlFor="reportSeverity">Risk səviyyəsi <span>*</span></label><select className="text-input" id="reportSeverity" name="severity" required defaultValue="Orta"><option value="Kritik">Kritik</option><option value="Yüksək">Yüksək</option><option value="Orta">Orta</option><option value="Aşağı">Aşağı</option></select></div></div>
      <div className="form-row"><div><label className="field-label" htmlFor="reportAsset">Təsir edən sistem</label><input className="text-input" id="reportAsset" name="asset" maxLength={120} placeholder="Məsələn: api.example.com" /></div><div><label className="field-label" htmlFor="reportCve">CVE</label><input className="text-input" id="reportCve" name="cve" maxLength={40} placeholder="CVE-2026-0000" /></div></div>
      <div className="form-row"><div><label className="field-label" htmlFor="reportCvss">CVSS (0–10)</label><input className="text-input" id="reportCvss" name="cvss" type="number" min={0} max={10} step={0.1} placeholder="7.5" /></div><div><label className="field-label" htmlFor="reportDue">Son tarix</label><input className="text-input" id="reportDue" name="dueDate" type="date" /></div></div>
      {role === 'admin' && <div className="form-row"><div><label className="field-label" htmlFor="reportTeam">Komanda</label><select className="text-input" id="reportTeam" name="teamId"><option value="">Komandasız</option>{(teamsData?.teams ?? []).map(team => <option key={team.id} value={team.id}>{team.name}</option>)}</select></div></div>}
      <label className="field-label" htmlFor="reportDescription">Təsvir <span>*</span></label><textarea className="text-input text-area" id="reportDescription" name="description" rows={5} maxLength={1200} placeholder="Zəifliyin təsirini, təkrar yaradılma addımlarını və gözlənilən nəticəni izah edin. Şifrə və şəxsi məlumat əlavə etməyin." required />
      <div className="form-hint"><Icon name="lock" />Məxfi açarları, parolları və real istifadəçi məlumatlarını daxil etməyin.</div><div className="modal-actions"><button className="button button-quiet" type="button" onClick={onClose}>Ləğv et</button><button className="button button-primary" type="submit"><Icon name="send" />Hesabatı göndər</button></div>
    </form></section></div>;
}

function ReportDetailsModal({ report, onClose }: { report: Report | null; onClose: () => void }) {
  useEffect(() => {
    if (!report) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => { window.removeEventListener('keydown', onKey); document.body.style.overflow = previousOverflow; };
  }, [report, onClose]);
  if (!report) return null;
  return <ReportDetailsContent key={report.id} report={report} onClose={onClose} />;
}

function ReportDetailsContent({ report, onClose }: { report: Report; onClose: () => void }) {
  const role = useAppSelector(state => state.interface.role);
  const notify = useNotify();
  const [addComment] = useAddCommentMutation();
  const [retest] = useRetestMutation();
  const [updateDetails] = useUpdateReportDetailsMutation();
  const { data: commentsData } = useGetCommentsQuery(report.id);
  const { data: teamsData } = useGetTeamsQuery();
  const { data: hubData } = useGetHubDataQuery();
  const [comment, setComment] = useState('');
  const [evidence, setEvidence] = useState(report.evidence ?? '');
  const [teamId, setTeamId] = useState(report.teamId ?? '');
  const [assigneeId, setAssigneeId] = useState(report.assigneeId ?? '');
  const [dueDate, setDueDate] = useState(report.dueDate ?? '');
  const [notice, setNotice] = useState('');
  const isAdmin = role === 'admin';

  const sendComment = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!comment.trim()) return;
    try {
      await addComment({ id: report.id, body: comment.trim() }).unwrap();
      setComment('');
    } catch { notify('Şərh əlavə edilmədi.', true); }
  };

  const saveDetails = async () => {
    try {
      await updateDetails({
        id: report.id,
        body: {
          asset: report.asset ?? '', cve: report.cve ?? '', cvss: report.cvss ?? null,
          dueDate, assigneeId: assigneeId || null, teamId: teamId || null,
          evidence, retestStatus: report.retestStatus ?? 'Yoxlanılmayıb',
        },
      }).unwrap();
      setNotice('Təyinat və SLA məlumatları saxlanıldı.');
    } catch { notify('Məlumatlar saxlanılmadı.', true); }
  };

  const runRetest = async (passed: boolean) => {
    try {
      await retest({ id: report.id, passed }).unwrap();
      setNotice(passed ? 'Yenidən yoxlama təsdiqləndi.' : 'Yenidən yoxlama uğursuz oldu.');
    } catch { notify('Yenidən yoxlama yenilənmədi.', true); }
  };

  return <div className="modal-overlay" onClick={event => { if (event.target === event.currentTarget) onClose(); }}><section className="modal-card detail-modal-card" role="dialog" aria-modal="true" aria-labelledby="detailModalTitle"><div className="modal-head"><div><span className="modal-kicker">HESABAT TƏFƏRRÜATI</span><h2 id="detailModalTitle">{report.title}</h2></div><button className="modal-close" type="button" onClick={onClose} aria-label="Pəncərəni bağla"><Icon name="close" /></button></div>
    <div className="detail-meta"><span className={`severity-badge severity-${severityClass[report.severity]}`}>{report.severity} risk</span><span className={`status-badge status-${statusClass[report.status]}`}>{report.status}</span><span className="status-badge">{report.category}</span>{report.slaStatus && <span className={`sla-badge sla-${report.slaStatus === 'Gecikib' ? 'late' : report.slaStatus === 'Təhlükə' ? 'warn' : report.slaStatus === 'Tamamlandı' ? 'done' : 'normal'}`}>SLA: {report.slaStatus}</span>}{report.retestStatus && <span className="status-badge">{report.retestStatus}</span>}</div>
    <div className="detail-facts">
      <span>Təsir edən sistem: <strong>{report.asset || '—'}</strong></span>
      <span>CVE: <strong>{report.cve || '—'}</strong></span>
      <span>CVSS: <strong>{report.cvss ?? '—'}</strong></span>
      <span>Son tarix: <strong>{report.dueDate || '—'}</strong></span>
      <span>Komanda: <strong>{(teamsData?.teams ?? []).find(team => team.id === report.teamId)?.name || '—'}</strong></span>
      <span>Sorumlu: <strong>{(hubData?.users ?? []).find(user => user.id === report.assigneeId)?.name || '—'}</strong></span>
    </div>
    <div className="detail-description">{report.description || 'Təsvir əlavə edilməyib.'}</div>
    <div className="detail-id">{report.id} · {report.owner} · {report.updated}</div>
    {isAdmin && <div className="detail-actions">
      <div className="form-row"><div><label className="field-label" htmlFor="detailTeam">Komanda</label><select className="text-input" id="detailTeam" value={teamId} onChange={event => setTeamId(event.currentTarget.value)}><option value="">Komandasız</option>{(teamsData?.teams ?? []).map(team => <option key={team.id} value={team.id}>{team.name}</option>)}</select></div><div><label className="field-label" htmlFor="detailAssignee">Sorumlu</label><select className="text-input" id="detailAssignee" value={assigneeId} onChange={event => setAssigneeId(event.currentTarget.value)}><option value="">Təyin edilməyib</option>{(hubData?.users ?? []).map(user => <option key={user.id} value={user.id}>{user.name}</option>)}</select></div></div>
      <label className="field-label" htmlFor="detailDue">SLA son tarixi</label><input className="text-input" id="detailDue" type="date" value={dueDate} onChange={event => setDueDate(event.currentTarget.value)} />
      <label className="field-label" htmlFor="evidence">Düzəltmə sübutu</label><textarea className="text-input text-area" id="evidence" rows={3} value={evidence} onChange={event => setEvidence(event.currentTarget.value)} placeholder="Necə düzəldildiyini qeyd edin" />
      <button className="button button-quiet" type="button" onClick={() => void saveDetails()}>Təyinatı saxla</button>
      <div className="retest-buttons"><button className="button button-quiet" type="button" onClick={() => void runRetest(true)}>Yenidən yoxla ✓</button><button className="button button-quiet" type="button" onClick={() => void runRetest(false)}>Uğursuz</button></div>
    </div>}
    <div className="detail-comments"><h3>Şərhlər</h3>{(commentsData?.comments ?? []).map(item => <div className="comment" key={item.id}><strong>{item.author}</strong><span>{new Date(item.created_at).toLocaleString('az-AZ')}</span><p>{item.body}</p></div>)}
      <form onSubmit={event => void sendComment(event)}><input className="text-input" value={comment} onChange={event => setComment(event.currentTarget.value)} placeholder="Şərh yazın..." maxLength={2000} /><button className="button button-quiet" type="submit">Əlavə et</button></form>
    </div>
    {notice && <div className="auth-notice" role="status">{notice}</div>}
    <div className="modal-actions"><button className="button button-quiet" type="button" onClick={onClose}>Bağla</button></div></section></div>;
}

function ReportsPage() {
  const role = useAppSelector(state => state.interface.role);
  const { data: queriedData } = useGetHubDataQuery();
  const reports = scopeReports(queriedData ?? emptyHubData());
  const [search, setSearch] = useState('');
  const [severity, setSeverity] = useState('all');
  const [status, setStatus] = useState('all');
  const [team, setTeam] = useState('all');
  const [reportOpen, setReportOpen] = useState(false);
  const [selected, setSelected] = useState<Report | null>(null);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [bulkStatus, setBulkStatus] = useState('Açıq');
  const [viewName, setViewName] = useState('');
  const [selectedViewId, setSelectedViewId] = useState('');
  const { data: viewsData } = useGetViewsQuery();
  const [saveView] = useSaveViewMutation();
  const [deleteView] = useDeleteViewMutation();
  const [bulkUpdate] = useBulkUpdateMutation();
  const notify = useNotify();
  const toggleSelected = (id: string) => setSelectedIds(previous => {
    const next = new Set(previous);
    if (next.has(id)) next.delete(id); else next.add(id);
    return next;
  });
  const exportUrl = (format: 'csv' | 'pdf') => `/api/reporting/${format}?severity=${encodeURIComponent(severity)}&status=${encodeURIComponent(status)}&team=${encodeURIComponent(team)}`;
  const filtered = useMemo(() => reports.filter(report => {
    const query = search.trim().toLocaleLowerCase('az-AZ');
    const content = `${report.title} ${report.id} ${report.category} ${report.owner} ${report.severity} ${report.status}`.toLocaleLowerCase('az-AZ');
    return (!query || content.includes(query)) && (severity === 'all' || report.severity === severity) && (status === 'all' || report.status === status) && (team === 'all' || report.teamId === team);
  }), [reports, search, severity, status, team]);
  const action = <button className="button button-primary" type="button" onClick={() => setReportOpen(true)}><Icon name="plus" />Yeni hesabat</button>;

  const applyView = (id: string) => {
    setSelectedViewId(id);
    const view = (viewsData?.views ?? []).find(item => String(item.id) === id);
    if (!view) return;
    setSeverity(view.filters.severity ?? 'all');
    setStatus(view.filters.status ?? 'all');
    setSearch(view.filters.search ?? '');
  };
  const saveCurrentView = async () => {
    if (!viewName.trim()) return;
    try {
      await saveView({ name: viewName.trim(), filters: { severity, status, search } }).unwrap();
      setViewName('');
      notify('Görünüm saxlanıldı.');
    } catch { notify('Görünüm saxlanılmadı.', true); }
  };
  const removeView = async () => {
    if (!selectedViewId) return;
    try {
      await deleteView(Number(selectedViewId)).unwrap();
      setSelectedViewId('');
      notify('Görünüm silindi.');
    } catch { notify('Görünüm silinmədi.', true); }
  };
  const runBulk = async (priority = false) => {
    try {
      const result = await bulkUpdate({ ids: [...selectedIds], ...(priority ? { priority: true } : { status: bulkStatus }) }).unwrap();
      notify(`${result.updated} hesabat yeniləndi.`);
      setSelectedIds(new Set());
    } catch { notify('Toplu əməliyyat uğursuz oldu.', true); }
  };

  return <>
    <PageHeading title={role === 'admin' ? 'Hesabatların idarəsi' : 'Mənim hesabatlarım'} description={role === 'admin' ? 'Bütün zəiflikləri izləyin, risk və statusa görə çeşidləyin.' : 'Göndərdiyiniz hesabatların statusunu və prioritetini izləyin.'} action={action} />
    <section className="panel report-table-panel"><div className="view-toolbar"><div className="toolbar-left"><div><h2 className="panel-title">{role === 'admin' ? 'Bütün hesabatlar' : 'Göndərdiyim hesabatlar'}</h2><span className="result-count">{filtered.length} nəticə</span></div></div><div className="toolbar-right"><label className="search-box"><Icon name="search" /><input type="search" placeholder="Axtar: başlıq, ID, müəllif..." autoComplete="off" value={search} onChange={event => setSearch(event.currentTarget.value)} /></label><select className="filter-select" aria-label="Risk səviyyəsinə görə filtr" value={severity} onChange={event => setSeverity(event.currentTarget.value)}><option value="all">Bütün risklər</option><option>Kritik</option><option>Yüksək</option><option>Orta</option><option>Aşağı</option></select><select className="filter-select" aria-label="Statusa görə filtr" value={status} onChange={event => setStatus(event.currentTarget.value)}><option value="all">Bütün statuslar</option><option>Açıq</option><option>Araşdırılır</option><option>Həll edildi</option></select><select className="filter-select" aria-label="Komandaya görə filtr" value={team} onChange={event => setTeam(event.currentTarget.value)}><option value="all">Bütün komandalar</option>{(queriedData?.teams ?? []).map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</select>{role === 'admin' && <div className="export-group"><a className="button button-quiet button-small" href={exportUrl('csv')}>CSV</a><a className="button button-quiet button-small" href={exportUrl('pdf')}>PDF</a></div>}</div></div>
      <div className="views-bar"><select className="filter-select" aria-label="Saxlanılmış görünümlər" value={selectedViewId} onChange={event => applyView(event.currentTarget.value)}><option value="">Saxlanılmış görünüm</option>{(viewsData?.views ?? []).map(view => <option key={view.id} value={view.id}>{view.name}</option>)}</select><input className="text-input view-name" value={viewName} onChange={event => setViewName(event.currentTarget.value)} placeholder="Görünüm adı" maxLength={60} /><button className="button button-quiet button-small" type="button" onClick={() => void saveCurrentView()}>Saxla</button>{selectedViewId && <button className="button button-quiet button-small" type="button" onClick={() => void removeView()}>Sil</button>}</div>
      {selectedIds.size > 0 && <div className="bulk-bar"><strong>{selectedIds.size} hesabat seçildi</strong><select className="filter-select" value={bulkStatus} onChange={event => setBulkStatus(event.currentTarget.value)}><option>Açıq</option><option>Araşdırılır</option><option>Həll edildi</option></select><button className="button button-quiet button-small" type="button" onClick={() => void runBulk()}>Statusu tətbiq et</button><button className="button button-quiet button-small" type="button" onClick={() => void runBulk(true)}>Prioritetə al</button><button className="button button-quiet button-small" type="button" onClick={() => setSelectedIds(new Set())}>Təmizlə</button></div>}
      <ReportTable reports={filtered} onOpen={setSelected} selectedIds={selectedIds} onToggle={toggleSelected} /></section>
    <ReportModal open={reportOpen} onClose={() => setReportOpen(false)} /><ReportDetailsModal report={selected} onClose={() => setSelected(null)} />
  </>;
}

function ChecklistPage() {
  const { data: queriedData } = useGetHubDataQuery();
  const data = queriedData ?? emptyHubData();
  const [setCheck] = useSetCheckMutation();
  const keys = checklistGroups.flatMap(group => group.items.map((_, index) => `${group.id}-${index}`));
  const completed = keys.filter(key => data.checks[key]).length;
  const update = (key: string, checked: boolean) => { void setCheck({ key, checked }); };
  return <><PageHeading title="Gündəlik təhlükəsizlik siyahısı" description="Kiçik təhlükəsizlik addımları insident riskini azaltmağa kömək edir. Tamamladığınız maddələri işarələyin." />
    <section className="checklist-summary"><div className="checklist-summary-copy"><span className="checklist-summary-icon"><Icon name="check" /></span><div><h2>Əsas təhlükəsizlik tədbirləri</h2><p>Gedişat hesabınıza bağlı olaraq saxlanır.</p></div></div><div className="checklist-completion">{completed} / {keys.length}</div></section>
    <div className="checklist-grid">{checklistGroups.map(group => { const groupDone = group.items.filter((_, index) => data.checks[`${group.id}-${index}`]).length; return <section className="panel check-category" key={group.id}><div className="check-category-head"><span className="category-icon"><Icon name={group.icon as IconName} /></span><div><h3>{group.title}</h3><p>{group.subtitle}</p></div><span className="check-category-count">{groupDone}/{group.items.length}</span></div><div className="check-items">{group.items.map((item, index) => { const key = `${group.id}-${index}`; return <label className="check-item" key={key}><input type="checkbox" checked={Boolean(data.checks[key])} onChange={event => update(key, event.currentTarget.checked)} /><span>{item}</span></label>; })}</div></section>; })}</div>
  </>;
}

function UsersPage() {
  const { data: queriedData } = useGetHubDataQuery();
  const data = queriedData ?? emptyHubData();
  const { data: teamsData } = useGetTeamsQuery();
  const [toggleUser] = useToggleUserMutation();
  const [setTeam] = useSetUserTeamMutation();
  const [createTeam] = useCreateTeamMutation();
  const [deleteTeam] = useDeleteTeamMutation();
  const [teamName, setTeamName] = useState('');
  const notify = useNotify();
  const active = data.users.filter(user => user.active).length;
  const teams = teamsData?.teams ?? data.teams;

  const toggle = async (id: string, name: string) => {
    try { await toggleUser(id).unwrap(); notify(`${name}: hesab vəziyyəti yeniləndi.`); }
    catch { notify('İstifadəçi vəziyyəti yenilənmədi.', true); }
  };
  const assignTeam = async (id: string, teamId: string) => {
    try { await setTeam({ id, teamId: teamId || null }).unwrap(); notify('Komanda təyin edildi.'); }
    catch { notify('Komanda təyin edilmədi.', true); }
  };
  const addTeam = async () => {
    if (!teamName.trim()) return;
    try { await createTeam(teamName.trim()).unwrap(); setTeamName(''); notify('Komanda yaradıldı.'); }
    catch { notify('Komanda yaradılmadı.', true); }
  };
  const removeTeam = async (id: string) => {
    try { await deleteTeam(id).unwrap(); notify('Komanda silindi.'); }
    catch { notify('Komanda silinmədi.', true); }
  };

  return <><PageHeading title="İstifadəçilər və komandalar" description="Rol, hesab vəziyyəti və komanda təyinatlarını idarə edin." />
    <div className="users-summary"><span className="users-summary-icon"><Icon name="users" /></span><div><strong>{formatCount(active)} / {formatCount(data.users.length)}</strong><span>aktiv hesab · komanda</span></div></div>
    <section className="panel settings-card"><h2 className="panel-title">Komandalar</h2><p className="panel-subtitle">Hesabatları komandaya və sorumluya təyin etmək üçün.</p>
      <div className="team-create"><input className="text-input" value={teamName} onChange={event => setTeamName(event.currentTarget.value)} placeholder="Yeni komanda adı" maxLength={80} /><button className="button button-quiet button-small" type="button" onClick={() => void addTeam()}>Yarat</button></div>
      <div className="team-list">{teams.length === 0 ? <span className="panel-subtitle">Hələ komanda yoxdur.</span> : teams.map(team => <span className="team-pill" key={team.id}>{team.name}<small>{team.members ?? 0} üzv</small><button type="button" aria-label={`${team.name} sil`} onClick={() => void removeTeam(team.id)}>×</button></span>)}</div>
    </section>
    <section className="panel report-table-panel"><div className="view-toolbar"><div><h2 className="panel-title">Komanda üzvləri</h2><span className="result-count">Qeydiyyatlı istifadəçilər</span></div><span className="environment-pill"><Icon name="lock" />POSTGRES</span></div><div className="table-wrap"><table><thead><tr><th>İstifadəçi</th><th>E-poçt</th><th>Rol</th><th>Komanda</th><th>Göndərdiyi hesabat</th><th>Vəziyyət</th><th>İdarə et</th></tr></thead><tbody>{data.users.map(user => <tr key={user.id}><td><span className="member-name"><i className="member-avatar">{user.name.split(/\s+/).map(part => part[0] ?? '').join('').slice(0, 2).toLocaleUpperCase('az-AZ')}</i>{user.name}</span></td><td className="member-email">{user.email}</td><td className="member-role">{user.role}</td><td><select className="filter-select" aria-label={`${user.name} komandası`} value={user.teamId ?? ''} onChange={event => void assignTeam(user.id, event.currentTarget.value)}><option value="">Komandasız</option>{teams.map(team => <option key={team.id} value={team.id}>{team.name}</option>)}</select></td><td>{user.reports ?? 0}</td><td><span className={`status-badge ${user.active ? 'status-resolved' : ''}`}>{user.active ? 'Aktiv' : 'Dayandırılıb'}</span></td><td><button className={`toggle-user ${user.active ? '' : 'inactive'}`} type="button" onClick={() => void toggle(user.id, user.name)}>{user.active ? 'Dayandır' : 'Aktiv et'}</button></td></tr>)}</tbody></table></div></section>
  </>;
}

function AdminOnlyUsers() {
  const { data, isLoading } = useGetMeQuery();
  if (isLoading) return <div className="loading-screen">Yüklənir...</div>;
  return data?.user.role === 'admin' ? <UsersPage /> : <Navigate to="/app" replace />;
}

function AdminOnlyAudit() {
  const { data, isLoading } = useGetMeQuery();
  if (isLoading) return <div className="loading-screen">Yüklənir...</div>;
  return data?.user.role === 'admin' ? <AuditPage /> : <Navigate to="/app" replace />;
}

function AppShell() {
  const role = useAppSelector(state => state.interface.role);
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const { data: queriedData } = useGetHubDataQuery();
  const { data: meData } = useGetMeQuery();
  const [logout] = useLogoutMutation();
  const data = queriedData ?? emptyHubData();
  const me = meData?.user;
  const [menuOpen, setMenuOpen] = useState(false);
  const [toast, setToast] = useState<{ message: string; error: boolean } | null>(null);
  const timer = useRef<number | undefined>(undefined);
  const notify = useCallback<Notify>((message, error = false) => {
    setToast({ message, error });
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setToast(null), 3300);
  }, []);

  useEffect(() => {
    if (me?.role) dispatch(setRole(me.role));
  }, [me?.role, dispatch]);

  // Backend-deki dəyişikliklər bu kanal üzərindən arayüzə canlı gəlir.
  useEffect(() => {
    const stream = new EventSource('/api/stream', { withCredentials: true });
    stream.onmessage = () => dispatch(cyberGuardApi.util.invalidateTags(['HubData']));
    return () => stream.close();
  }, [dispatch]);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const doLogout = async () => {
    try { await logout().unwrap(); } catch { /* yenə də giriş ekranına yönləndir */ }
    setMenuOpen(false);
    dispatch(setRole('user'));
    navigate('/login', { replace: true });
    // Keş yəni qalarsa AuthPage köhnə /auth/me cavabı ilə geri /app-ə yönlənir.
    dispatch(cyberGuardApi.util.resetApiState());
  };

  const section = location.pathname.includes('/reports') ? 'Hesabatlar' : location.pathname.includes('/checklist') ? 'Təhlükəsizlik siyahısı' : location.pathname.includes('/users') ? 'İstifadəçilər' : location.pathname.includes('/settings') ? 'Təhlükəsizlik' : location.pathname.includes('/profile') ? 'Profil' : 'İcmal';
  const reportCount = scopeReports(data).length;
  const navLinkClass = ({ isActive }: { isActive: boolean }) => `nav-item${isActive ? ' active' : ''}`;
  return <NotificationContext.Provider value={notify}><div className={`app-shell min-h-screen ${menuOpen ? 'sidebar-open' : ''}`}>
    <aside className="sidebar" aria-label="Əsas naviqasiya"><Link className="brand" to="/app" aria-label="VulnCENTER ana səhifə"><span className="brand-mark" aria-hidden="true"><svg viewBox="0 0 40 40" fill="none"><path d="M20 3.8 34 9v9.7c0 8.3-5.8 14.3-14 18-8.2-3.7-14-9.7-14-18V9l14-5.2Z" stroke="currentColor" strokeWidth="1.8" /><path d="m13.2 19.7 4.4 4.2 9.4-9.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /><circle cx="30.5" cy="8.5" r="2.3" fill="#f15a64" /></svg></span><span className="brand-copy"><strong>VulnCENTER</strong><small>SECURITY OPERATIONS</small></span></Link>
      <div className="workspace-label">İŞ SAHƏSİ</div><nav className="nav-list">
        <NavLink to="/app" end className={navLinkClass} onClick={() => setMenuOpen(false)}><span className="nav-icon"><Icon name="grid" /></span><span className="nav-label">İcmal</span><span className="nav-active-dot" /></NavLink>
        <NavLink to="/app/reports" className={navLinkClass} onClick={() => setMenuOpen(false)}><span className="nav-icon"><Icon name="file" /></span><span className="nav-label">Hesabatlar</span><span className="nav-count">{formatCount(reportCount)}</span></NavLink>
        <NavLink to="/app/checklist" className={navLinkClass} onClick={() => setMenuOpen(false)}><span className="nav-icon"><Icon name="check" /></span><span className="nav-label">Təhlükəsizlik siyahısı</span></NavLink>
        {role === 'admin' && <NavLink to="/app/users" className={navLinkClass} onClick={() => setMenuOpen(false)}><span className="nav-icon"><Icon name="users" /></span><span className="nav-label">İstifadəçilər</span></NavLink>}
        <NavLink to="/app/profile" className={navLinkClass} onClick={() => setMenuOpen(false)}><span className="nav-icon"><Icon name="users" /></span><span className="nav-label">Profil</span></NavLink>
        {role === 'admin' && <NavLink to="/app/audit" className={navLinkClass} onClick={() => setMenuOpen(false)}><span className="nav-icon"><Icon name="activity" /></span><span className="nav-label">Audit qeydləri</span></NavLink>}
        <NavLink to="/app/settings" className={navLinkClass} onClick={() => setMenuOpen(false)}><span className="nav-icon"><Icon name="lock" /></span><span className="nav-label">Təhlükəsizlik</span></NavLink>
      </nav>
      <div className="sidebar-spacer" />
      <div className="sidebar-footer"><div className="account-card info"><span className="avatar">{me?.initials ?? 'VC'}</span><span className="account-copy"><strong>{me?.name ?? 'İstifadəçi'}</strong><small>{role === 'admin' ? 'SOC ANALYST' : 'İSTİFADƏÇİ'}</small></span></div></div>
    </aside>
    <main className="main-area"><div className="mobile-bar"><button className="icon-button mobile-menu" id="mobileMenu" type="button" aria-label="Menyunu aç" onClick={() => setMenuOpen(open => !open)}><Icon name="menu" /></button><Link className="mobile-brand" to="/app"><span className="mini-shield">VC</span><strong>VulnCENTER</strong></Link><button className="icon-button" id="mobileLogout" type="button" aria-label="Çıxış et" onClick={() => void doLogout()}><Icon name="logout" /></button></div>
      <header className="topbar"><div className="breadcrumbs"><span className="crumb-muted">VULNCENTER</span><span className="crumb-divider">/</span><span>{section}</span></div><div className="topbar-actions"><span className="topbar-divider" /><button className="role-pill" id="topLogout" type="button" aria-label="Çıxış et" onClick={() => void doLogout()}><span className="role-avatar">{me?.initials ?? 'VC'}</span><span>{role === 'admin' ? 'Admin görünüşü' : 'İstifadəçi görünüşü'}</span><span className="chevron"><Icon name="logout" /></span></button></div></header>
      <section className="page-content" aria-live="polite"><Outlet /></section>
    </main>
  </div>{toast && <div className="toast-region" aria-live="polite" aria-atomic="true"><div className={`toast${toast.error ? ' error' : ''}`}><Icon name={toast.error ? 'alert' : 'checkCircle'} /><span>{toast.message}</span></div></div>}</NotificationContext.Provider>;
}

function RequireAuth() {
  const { data, isLoading } = useGetMeQuery();
  if (isLoading) return <div className="loading-screen">Yüklənir...</div>;
  if (!data?.user) return <Navigate to="/login" replace />;
  return <Outlet />;
}

export default function App() {
  return <Routes>
    <Route path="/" element={<LandingPage />} />
    <Route path="/login" element={<AuthPage mode="login" />} />
    <Route path="/register" element={<AuthPage mode="register" />} />
    <Route path="/verify" element={<VerifyPage />} />
    <Route path="/reset" element={<ResetPage />} />
    <Route path="/gizlilik" element={<LegalPage kind="privacy" />} />
    <Route path="/kosullar" element={<LegalPage kind="terms" />} />
    <Route path="/app" element={<RequireAuth />}>
      <Route element={<AppShell />}>
        <Route index element={<DashboardPage />} />
        <Route path="reports" element={<ReportsPage />} />
        <Route path="checklist" element={<ChecklistPage />} />
        <Route path="users" element={<AdminOnlyUsers />} />
        <Route path="settings" element={<SecurityPage />} />
        <Route path="profile" element={<ProfilePage />} />
        <Route path="audit" element={<AdminOnlyAudit />} />
      </Route>
    </Route>
    <Route path="/reports" element={<Navigate to="/app/reports" replace />} />
    <Route path="/checklist" element={<Navigate to="/app/checklist" replace />} />
    <Route path="/users" element={<Navigate to="/app/users" replace />} />
    <Route path="*" element={<Navigate to="/" replace />} />
  </Routes>;
}
