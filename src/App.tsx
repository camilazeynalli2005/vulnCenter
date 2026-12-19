import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { ChangeEvent, FormEvent, ReactNode } from 'react';
import { Link, Navigate, NavLink, Outlet, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import AuthPage from './AuthPage';
import { checklistGroups, emptyDemoData, scopeReports, type Report, type ReportStatus, type Severity } from './data';
import { useAppDispatch, useAppSelector } from './hooks';
import { cyberGuardApi, setRole, useCreateReportMutation, useGetDemoDataQuery, useGetMeQuery, useLogoutMutation, useSetCheckMutation, useTogglePriorityMutation, useToggleUserMutation, useUpdateStatusMutation } from './store';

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

function PageHeading({ kicker, title, description, action }: { kicker: string; title: string; description: string; action?: ReactNode }) {
  return <div className="page-heading"><div className="page-title-wrap"><div className="eyebrow"><span className="eyebrow-line" />{kicker}</div><h1>{title}</h1><p className="page-description">{description}</p></div>{action}</div>;
}

function StatCard({ label, value, meta, icon, color = '', good = false }: { label: string; value: number; meta: string; icon: IconName; color?: string; good?: boolean }) {
  return <article className={`stat-card ${color === 'red' ? 'critical-stat' : ''}`}><div className="stat-top"><span>{label}</span><span className={`stat-icon ${color}`}><Icon name={icon} /></span></div><div className="stat-value-row"><strong className="stat-value">{formatCount(value)}</strong><span className={`stat-meta ${good ? 'good' : ''}`}>{meta}</span></div></article>;
}

function UserChip({ initials, owner }: { initials: string; owner: string }) {
  return <span className="user-chip"><i>{initials}</i>{owner}</span>;
}

function ReportTable({ reports, mini = false, onOpen }: { reports: Report[]; mini?: boolean; onOpen: (report: Report) => void }) {
  const role = useAppSelector(state => state.interface.role);
  const data = useGetDemoDataQuery().data ?? emptyDemoData();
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
  const columnCount = mini ? 6 : 7;
  return <div className="table-wrap"><table className="reports-table"><thead><tr><th>Hesabat</th><th>Kateqoriya</th><th>Risk</th><th>Status</th>{mini ? null : <th>Müəllif</th>}<th>Yenilənib</th><th>{role === 'admin' ? 'Prioritet' : 'Sahib'}</th></tr></thead><tbody>
    {sorted.length === 0 ? <tr><td colSpan={columnCount}><div className="empty-state">Bu filtrlərə uyğun hesabat yoxdur.</div></td></tr> : sorted.map(report => <tr key={report.id}>
      <td><div className="report-name"><button className="report-link" type="button" onClick={() => onOpen(report)}>{report.title}</button><small>{report.id}</small></div></td>
      <td className="category-cell">{report.category}</td>
      <td><span className={`severity-badge severity-${severityClass[report.severity]}`}>{report.severity}</span></td>
      <td>{role === 'admin' ? <select className={`status-select status-${statusClass[report.status]}`} aria-label={`${report.id} statusı`} value={report.status} onChange={event => void changeStatus(report, event)}><option>Açıq</option><option>Araşdırılır</option><option>Həll edildi</option></select> : <span className={`status-badge status-${statusClass[report.status]}`}>{report.status}</span>}</td>
      {mini ? null : <td><UserChip initials={report.initials} owner={report.owner} /></td>}
      <td>{report.updated}</td>
      <td>{role === 'admin' ? <button className={`priority-button ${data.priority.includes(report.id) ? 'is-priority' : ''}`} type="button" aria-label={data.priority.includes(report.id) ? 'Prioritetdən çıxar' : 'Prioritet et'} onClick={() => void togglePriority(report)}><Icon name="star" /></button> : <UserChip initials={report.initials} owner={report.initials === 'KA' ? 'Mən' : report.initials} />}</td>
    </tr>)}
  </tbody></table></div>;
}

function ActivityChart() {
  return <section className="panel"><div className="panel-head"><div><h2 className="panel-title">Hesabat aktivliyi</h2><p className="panel-subtitle">Son 7 gündə daxil olan zəiflik və insidentlər</p></div><div className="activity-legend"><i />Yeni hesabatlar</div></div>
    <div className="chart-wrap"><svg viewBox="0 0 700 230" preserveAspectRatio="none" role="img" aria-label="Son yeddi gündə hesabat aktivliyinin artım xətti"><defs><linearGradient id="chartFill" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="#57cbd4" stopOpacity=".22" /><stop offset="100%" stopColor="#57cbd4" stopOpacity="0" /></linearGradient></defs><line className="chart-grid" x1="40" y1="25" x2="690" y2="25" /><line className="chart-grid" x1="40" y1="75" x2="690" y2="75" /><line className="chart-grid" x1="40" y1="125" x2="690" y2="125" /><line className="chart-grid" x1="40" y1="175" x2="690" y2="175" /><text className="chart-label" x="5" y="28">12</text><text className="chart-label" x="9" y="78">8</text><text className="chart-label" x="9" y="128">4</text><text className="chart-label" x="11" y="178">0</text><path className="chart-area" d="M40 166 C83 155 94 146 132 150 S197 113 230 126 S294 133 328 99 S392 105 425 91 S488 102 523 71 S588 83 620 52 S666 49 690 34 L690 190 L40 190 Z" /><path className="chart-line" d="M40 166 C83 155 94 146 132 150 S197 113 230 126 S294 133 328 99 S392 105 425 91 S488 102 523 71 S588 83 620 52 S666 49 690 34" /><circle className="chart-point" cx="132" cy="150" r="4" /><circle className="chart-point" cx="328" cy="99" r="4" /><circle className="chart-point" cx="523" cy="71" r="4" /><circle className="chart-point" cx="690" cy="34" r="4" /></svg><div className="chart-callout"><strong>+18%</strong> ötən həftə ilə müqayisədə</div></div><div className="chart-x-labels"><span>12 Dek</span><span>13 Dek</span><span>14 Dek</span><span>15 Dek</span><span>16 Dek</span><span>17 Dek</span><span>18 Dek</span></div>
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
  const data = useGetDemoDataQuery().data ?? emptyDemoData();
  const [setCheck] = useSetCheckMutation();
  const allKeys = checklistGroups.flatMap(group => group.items.map((_, index) => `${group.id}-${index}`));
  const done = allKeys.filter(key => data.checks[key]).length;
  return <><div className="check-progress"><div className="check-progress-head"><span>Bugünkü yoxlama</span><strong>{done} / {allKeys.length}</strong></div><div className="progress-track"><span style={{ width: `${done / allKeys.length * 100}%` }} /></div></div><div className="mini-check-list">{checklistGroups[0].items.slice(0, 3).map((item, index) => { const key = `account-${index}`; return <label className="mini-check" key={key}><input type="checkbox" checked={Boolean(data.checks[key])} onChange={event => void setCheck({ key, checked: event.currentTarget.checked })} /><span>{item}</span></label>; })}</div></>;
}

function DashboardPage() {
  const navigate = useNavigate();
  const role = useAppSelector(state => state.interface.role);
  const { data: queriedData } = useGetDemoDataQuery();
  const data = queriedData ?? emptyDemoData();
  const reports = scopeReports(data, role);
  const unresolved = reports.filter(report => report.status !== 'Həll edildi');
  const critical = unresolved.filter(report => report.severity === 'Kritik').length;
  const investigating = reports.filter(report => report.status === 'Araşdırılır').length;
  const resolved = reports.filter(report => report.status === 'Həll edildi').length;
  const [reportOpen, setReportOpen] = useState(false);
  const [selected, setSelected] = useState<Report | null>(null);
  const action = <button className="button button-primary" type="button" onClick={() => setReportOpen(true)}><Icon name="plus" />Yeni hesabat</button>;
  const recent = [...reports].sort((a, b) => b.id.localeCompare(a.id)).slice(0, 5);

  return <>
    <PageHeading kicker={role === 'admin' ? 'SECURITY OPERATIONS / OVERVIEW' : 'TƏHLÜKƏSİZLİK / ŞƏXSİ İCMAL'} title={role === 'admin' ? 'Təhlükəsizlik mərkəzi' : 'Salam, Kamran'} description={role === 'admin' ? 'İnsidentlərə nəzarət edin, riskləri vaxtında prioritetləşdirin.' : 'Hesabatlarınızın gedişini və təhlükəsizlik tədbirlərini izləyin.'} action={action} />
    <div className="alert-strip"><span className="alert-icon"><Icon name="alert" /></span><div className="alert-copy"><strong>{formatCount(critical)} kritik tapıntı</strong><span>{role === 'admin' ? 'diqqət və prioritetli araşdırma gözləyir.' : 'hesabatınız üzrə ilkin baxış davam edir.'}</span></div><button className="alert-action" type="button" onClick={() => navigate('/reports')}>Hesabatlara keç <Icon name="arrow" /></button></div>
    <div className="stats-grid">{role === 'admin' ? <><StatCard label="Aktiv hesabatlar" value={unresolved.length} meta="Bütün hesabatlar" icon="file" /><StatCard label="Kritik risk" value={critical} meta="Prioritetləşdirilməli" icon="alert" color="red" /><StatCard label="Araşdırılır" value={investigating} meta="Aktiv iş axını" icon="activity" color="amber" /><StatCard label="Həll edildi" value={resolved} meta="Bağlanmış hesabatlar" icon="checkCircle" color="green" /></> : <><StatCard label="Hesabatlarım" value={reports.length} meta="Göndərdiyim tapıntılar" icon="file" /><StatCard label="Açıq" value={reports.filter(report => report.status === 'Açıq').length} meta="İlkin baxış gözləyir" icon="alert" color="red" /><StatCard label="Araşdırılır" value={investigating} meta="Komanda baxır" icon="activity" color="amber" /><StatCard label="Həll edildi" value={resolved} meta="Tamamlanıb" icon="checkCircle" color="green" /></>}</div>
    <div className="content-grid"><ActivityChart /><RiskPanel reports={reports} /></div>
    <div className="lower-grid"><section className="panel"><div className="panel-head panel-heading-row"><div><h2 className="panel-title">{role === 'admin' ? 'Son hesabatlar' : 'Hesabatlarım'}</h2><p className="panel-subtitle">{role === 'admin' ? 'İnsident axını və cari risk vəziyyəti' : 'Göndərdiyiniz tapıntıların cari vəziyyəti'}</p></div><button className="text-link" type="button" onClick={() => navigate('/reports')}>Hamısına bax <Icon name="arrow" /></button></div><ReportTable reports={recent} mini onOpen={setSelected} /></section>
      <section className="panel check-panel"><div className="panel-head panel-heading-row"><div><h2 className="panel-title">Təhlükəsizlik yoxlaması</h2><p className="panel-subtitle">Gündəlik təhlükəsizlik üçün qısa siyahı</p></div><Link className="text-link" to="/checklist">Aç <Icon name="arrow" /></Link></div><SecurityMiniChecklist /></section>
    </div>
    <ReportModal open={reportOpen} onClose={() => setReportOpen(false)} />
    <ReportDetailsModal report={selected} onClose={() => setSelected(null)} />
  </>;
}

function ReportModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [createReport] = useCreateReportMutation();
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
  return <div className="modal-overlay" onClick={event => { if (event.target === event.currentTarget) onClose(); }}><section className="modal-card detail-modal-card" role="dialog" aria-modal="true" aria-labelledby="detailModalTitle"><div className="modal-head"><div><span className="modal-kicker">HESABAT TƏFƏRRÜATI</span><h2 id="detailModalTitle">{report.title}</h2></div><button className="modal-close" type="button" onClick={onClose} aria-label="Pəncərəni bağla"><Icon name="close" /></button></div><div className="detail-meta"><span className={`severity-badge severity-${severityClass[report.severity]}`}>{report.severity} risk</span><span className={`status-badge status-${statusClass[report.status]}`}>{report.status}</span><span className="status-badge">{report.category}</span></div><div className="detail-description">{report.description || 'Təsvir əlavə edilməyib.'}</div><div className="detail-id">{report.id} · {report.owner} · {report.updated}</div><div className="modal-actions"><button className="button button-quiet" type="button" onClick={onClose}>Bağla</button></div></section></div>;
}

function ReportsPage() {
  const role = useAppSelector(state => state.interface.role);
  const { data: queriedData } = useGetDemoDataQuery();
  const reports = scopeReports(queriedData ?? emptyDemoData(), role);
  const [search, setSearch] = useState('');
  const [severity, setSeverity] = useState('all');
  const [status, setStatus] = useState('all');
  const [reportOpen, setReportOpen] = useState(false);
  const [selected, setSelected] = useState<Report | null>(null);
  const filtered = useMemo(() => reports.filter(report => {
    const query = search.trim().toLocaleLowerCase('az-AZ');
    const content = `${report.title} ${report.id} ${report.category} ${report.owner} ${report.severity} ${report.status}`.toLocaleLowerCase('az-AZ');
    return (!query || content.includes(query)) && (severity === 'all' || report.severity === severity) && (status === 'all' || report.status === status);
  }), [reports, search, severity, status]);
  const action = <button className="button button-primary" type="button" onClick={() => setReportOpen(true)}><Icon name="plus" />Yeni hesabat</button>;
  return <>
    <PageHeading kicker="HESABAT MƏRKƏZİ / İNSİDENTLƏR" title={role === 'admin' ? 'Hesabatların idarəsi' : 'Mənim hesabatlarım'} description={role === 'admin' ? 'Bütün zəiflikləri izləyin, risk və statusa görə çeşidləyin.' : 'Göndərdiyiniz hesabatların statusunu və prioritetini izləyin.'} action={action} />
    <section className="panel report-table-panel"><div className="view-toolbar"><div className="toolbar-left"><div><h2 className="panel-title">{role === 'admin' ? 'Bütün hesabatlar' : 'Göndərdiyim hesabatlar'}</h2><span className="result-count">{filtered.length} nəticə</span></div></div><div className="toolbar-right"><label className="search-box"><Icon name="search" /><input type="search" placeholder="Axtar: başlıq, ID, müəllif..." autoComplete="off" value={search} onChange={event => setSearch(event.currentTarget.value)} /></label><select className="filter-select" aria-label="Risk səviyyəsinə görə filtr" value={severity} onChange={event => setSeverity(event.currentTarget.value)}><option value="all">Bütün risklər</option><option>Kritik</option><option>Yüksək</option><option>Orta</option><option>Aşağı</option></select><select className="filter-select" aria-label="Statusa görə filtr" value={status} onChange={event => setStatus(event.currentTarget.value)}><option value="all">Bütün statuslar</option><option>Açıq</option><option>Araşdırılır</option><option>Həll edildi</option></select></div></div><ReportTable reports={filtered} onOpen={setSelected} /></section>
    <p className="page-description" style={{ margin: '13px 2px 0', fontSize: 9 }}>{role === 'admin' ? 'Status dəyişiklikləri veritabanına yazılır və komandaya canlı görünür.' : 'Statusları SOC analitiki yeniləyir. Tapıntının təfərrüatlarına baxmaq üçün hesabat sətrini açın.'}</p>
    <ReportModal open={reportOpen} onClose={() => setReportOpen(false)} /><ReportDetailsModal report={selected} onClose={() => setSelected(null)} />
  </>;
}

function ChecklistPage() {
  const { data: queriedData } = useGetDemoDataQuery();
  const data = queriedData ?? emptyDemoData();
  const [setCheck] = useSetCheckMutation();
  const keys = checklistGroups.flatMap(group => group.items.map((_, index) => `${group.id}-${index}`));
  const completed = keys.filter(key => data.checks[key]).length;
  const update = (key: string, checked: boolean) => { void setCheck({ key, checked }); };
  return <><PageHeading kicker="TƏHLÜKƏSİZLİK / ÖZÜNÜYOXLAMA" title="Gündəlik təhlükəsizlik siyahısı" description="Kiçik təhlükəsizlik addımları insident riskini azaltmağa kömək edir. Tamamladığınız maddələri işarələyin." />
    <section className="checklist-summary"><div className="checklist-summary-copy"><span className="checklist-summary-icon"><Icon name="check" /></span><div><h2>Əsas təhlükəsizlik tədbirləri</h2><p>Gedişat hesabınıza bağlı olaraq saxlanır.</p></div></div><div className="checklist-completion">{completed} / {keys.length}</div></section>
    <div className="checklist-grid">{checklistGroups.map(group => { const groupDone = group.items.filter((_, index) => data.checks[`${group.id}-${index}`]).length; return <section className="panel check-category" key={group.id}><div className="check-category-head"><span className="category-icon"><Icon name={group.icon as IconName} /></span><div><h3>{group.title}</h3><p>{group.subtitle}</p></div><span className="check-category-count">{groupDone}/{group.items.length}</span></div><div className="check-items">{group.items.map((item, index) => { const key = `${group.id}-${index}`; return <label className="check-item" key={key}><input type="checkbox" checked={Boolean(data.checks[key])} onChange={event => update(key, event.currentTarget.checked)} /><span>{item}</span></label>; })}</div></section>; })}</div>
  </>;
}

function UsersPage() {
  const { data: queriedData } = useGetDemoDataQuery();
  const data = queriedData ?? emptyDemoData();
  const [toggleUser] = useToggleUserMutation();
  const notify = useNotify();
  const active = data.users.filter(user => user.active).length;
  const toggle = async (id: string, name: string) => {
    try { await toggleUser(id).unwrap(); notify(`${name}: hesab vəziyyəti yeniləndi.`); }
    catch { notify('İstifadəçi vəziyyəti yenilənmədi.', true); }
  };
  return <><PageHeading kicker="ADMIN / KOMANDA" title="İstifadəçilər" description="Komanda üzvlərinin rolunu və hesab aktivliyini nəzərdən keçirin." />
    <div className="users-summary"><span className="users-summary-icon"><Icon name="users" /></span><div><strong>{formatCount(active)} / {formatCount(data.users.length)}</strong><span>aktiv hesab · komanda</span></div></div>
    <section className="panel report-table-panel"><div className="view-toolbar"><div><h2 className="panel-title">Komanda üzvləri</h2><span className="result-count">Qeydiyyatlı istifadəçilər</span></div><span className="environment-pill"><Icon name="lock" />POSTGRES</span></div><div className="table-wrap"><table><thead><tr><th>İstifadəçi</th><th>E-poçt</th><th>Rol</th><th>Göndərdiyi hesabat</th><th>Vəziyyət</th><th>İdarə et</th></tr></thead><tbody>{data.users.map(user => <tr key={user.id}><td><span className="member-name"><i className="member-avatar">{user.name.split(/\s+/).map(part => part[0] ?? '').join('').slice(0, 2).toLocaleUpperCase('az-AZ')}</i>{user.name}</span></td><td className="member-email">{user.email}</td><td className="member-role">{user.role}</td><td>{user.reports ?? 0}</td><td><span className={`status-badge ${user.active ? 'status-resolved' : ''}`}>{user.active ? 'Aktiv' : 'Dayandırılıb'}</span></td><td><button className={`toggle-user ${user.active ? '' : 'inactive'}`} type="button" onClick={() => void toggle(user.id, user.name)}>{user.active ? 'Dayandır' : 'Aktiv et'}</button></td></tr>)}</tbody></table></div></section>
    <p className="page-description" style={{ margin: '13px 2px 0', fontSize: 9 }}>Bu idarəetmə yalnız nümayiş məqsədlidir; real hesab və icazə sistemi yoxdur.</p>
  </>;
}

function AdminOnlyUsers() {
  const { data, isLoading } = useGetMeQuery();
  if (isLoading) return <div className="loading-screen">Yüklənir...</div>;
  return data?.user.role === 'admin' ? <UsersPage /> : <Navigate to="/" replace />;
}

function AppShell() {
  const role = useAppSelector(state => state.interface.role);
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const { data: queriedData } = useGetDemoDataQuery();
  const { data: meData } = useGetMeQuery();
  const [logout] = useLogoutMutation();
  const data = queriedData ?? emptyDemoData();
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
    stream.onmessage = () => dispatch(cyberGuardApi.util.invalidateTags(['DemoData']));
    return () => stream.close();
  }, [dispatch]);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const doLogout = async () => {
    try { await logout().unwrap(); } catch { /* yenə də giriş ekranına yönləndir */ }
    setMenuOpen(false);
    navigate('/login', { replace: true });
  };

  const section = location.pathname === '/reports' ? 'Hesabatlar' : location.pathname === '/checklist' ? 'Təhlükəsizlik siyahısı' : location.pathname === '/users' ? 'İstifadəçilər' : 'İcmal';
  const reportCount = scopeReports(data, role).length;
  const navLinkClass = ({ isActive }: { isActive: boolean }) => `nav-item${isActive ? ' active' : ''}`;
  return <NotificationContext.Provider value={notify}><div className={`app-shell min-h-screen ${menuOpen ? 'sidebar-open' : ''}`}>
    <aside className="sidebar" aria-label="Əsas naviqasiya"><Link className="brand" to="/" aria-label="CyberGuard Hub ana səhifə"><span className="brand-mark" aria-hidden="true"><svg viewBox="0 0 40 40" fill="none"><path d="M20 3.8 34 9v9.7c0 8.3-5.8 14.3-14 18-8.2-3.7-14-9.7-14-18V9l14-5.2Z" stroke="currentColor" strokeWidth="1.8" /><path d="m13.2 19.7 4.4 4.2 9.4-9.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /><circle cx="30.5" cy="8.5" r="2.3" fill="#f15a64" /></svg></span><span className="brand-copy"><strong>CyberGuard</strong><small>HUB / SECURITY OPS</small></span></Link>
      <div className="workspace-label">İŞ SAHƏSİ</div><nav className="nav-list">
        <NavLink to="/" end className={navLinkClass} onClick={() => setMenuOpen(false)}><span className="nav-icon"><Icon name="grid" /></span><span className="nav-label">İcmal</span><span className="nav-active-dot" /></NavLink>
        <NavLink to="/reports" className={navLinkClass} onClick={() => setMenuOpen(false)}><span className="nav-icon"><Icon name="file" /></span><span className="nav-label">Hesabatlar</span><span className="nav-count">{formatCount(reportCount)}</span></NavLink>
        <NavLink to="/checklist" className={navLinkClass} onClick={() => setMenuOpen(false)}><span className="nav-icon"><Icon name="check" /></span><span className="nav-label">Təhlükəsizlik siyahısı</span></NavLink>
        {role === 'admin' && <NavLink to="/users" className={navLinkClass} onClick={() => setMenuOpen(false)}><span className="nav-icon"><Icon name="users" /></span><span className="nav-label">İstifadəçilər</span></NavLink>}
      </nav>
      <div className="sidebar-spacer" /><div className="sidebar-status"><span className="live-dot" /><span className="nav-label">Sistemlər aktivdir</span><span className="status-live">LIVE</span></div>
      <div className="sidebar-footer"><button className="account-card" id="logoutButton" type="button" aria-label="Çıxış et" onClick={() => void doLogout()}><span className="avatar">{me?.initials ?? 'CG'}</span><span className="account-copy"><strong>{me?.name ?? 'İstifadəçi'}</strong><small>{role === 'admin' ? 'SOC ANALYST' : 'İSTİFADƏÇİ'}</small></span><span className="switch-role"><Icon name="logout" /></span></button><div className="sidebar-note">Məlumatlar serverdə saxlanır</div></div>
    </aside>
    <main className="main-area"><div className="mobile-bar"><button className="icon-button mobile-menu" id="mobileMenu" type="button" aria-label="Menyunu aç" onClick={() => setMenuOpen(open => !open)}><Icon name="menu" /></button><Link className="mobile-brand" to="/"><span className="mini-shield">CG</span><strong>CyberGuard</strong></Link><button className="icon-button" id="mobileLogout" type="button" aria-label="Çıxış et" onClick={() => void doLogout()}><Icon name="logout" /></button></div>
      <header className="topbar"><div className="breadcrumbs"><span className="crumb-muted">CYBERGUARD HUB</span><span className="crumb-divider">/</span><span>{section}</span></div><div className="topbar-actions"><span className="environment-pill"><span className="live-dot" />MÜHİT: TƏHLÜKƏSİZ</span><button className="icon-button notification-button" id="notificationButton" type="button" aria-label="Bildirişlər" onClick={() => notify('Yeni bildiriş yoxdur.')}><Icon name="bell" /><i /></button><span className="topbar-divider" /><button className="role-pill" id="topLogout" type="button" aria-label="Çıxış et" onClick={() => void doLogout()}><span className="role-avatar">{me?.initials ?? 'CG'}</span><span>{role === 'admin' ? 'Admin görünüşü' : 'İstifadəçi görünüşü'}</span><span className="chevron"><Icon name="logout" /></span></button></div></header>
      <section className="page-content" aria-live="polite"><Outlet /></section><footer className="page-footer"><span>CYBERGUARD HUB <span className="footer-dot">·</span> V2.0</span><span>Həssas məlumatları ictimai hesabatda paylaşmayın.</span></footer>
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
    <Route path="/login" element={<AuthPage mode="login" />} />
    <Route path="/register" element={<AuthPage mode="register" />} />
    <Route element={<RequireAuth />}>
      <Route element={<AppShell />}>
        <Route index element={<DashboardPage />} />
        <Route path="reports" element={<ReportsPage />} />
        <Route path="checklist" element={<ChecklistPage />} />
        <Route path="users" element={<AdminOnlyUsers />} />
      </Route>
    </Route>
    <Route path="*" element={<Navigate to="/" replace />} />
  </Routes>;
}
