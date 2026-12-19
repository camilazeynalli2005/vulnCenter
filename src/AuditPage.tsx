import { PageHeading } from './ui';
import { useGetAuditQuery } from './store';

export default function AuditPage() {
  const { data, isLoading } = useGetAuditQuery();
  const entries = data?.entries ?? [];

  return <>
    <PageHeading title="Audit qeydləri" description="Giriş, rol və hesabat dəyişikliklərinin izi." />
    <section className="panel report-table-panel"><div className="view-toolbar"><div><h2 className="panel-title">Son əməliyyatlar</h2><span className="result-count">{entries.length} qeyd</span></div></div>
      <div className="table-wrap"><table><thead><tr><th>Vaxt</th><th>İstifadəçi</th><th>Əməliyyat</th><th>Obyekt</th><th>ID</th></tr></thead><tbody>
        {isLoading ? <tr><td colSpan={5}><div className="empty-state">Yüklənir...</div></td></tr> : entries.length === 0 ? <tr><td colSpan={5}><div className="empty-state">Hələ qeyd yoxdur.</div></td></tr> : entries.map(entry => <tr key={entry.id}>
          <td>{new Date(entry.created_at).toLocaleString('az-AZ')}</td>
          <td>{entry.actor ?? 'Sistem'}</td>
          <td>{entry.action}</td>
          <td>{entry.entity ?? '—'}</td>
          <td>{entry.entity_id ?? '—'}</td>
        </tr>)}
      </tbody></table></div>
    </section>
  </>;
}
