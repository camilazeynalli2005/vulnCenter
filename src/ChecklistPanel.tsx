import { checklistGroups, emptyHubData } from './data';
import { useGetHubDataQuery, useSetCheckMutation } from './store';

export default function ChecklistPanel() {
  const data = useGetHubDataQuery().data ?? emptyHubData();
  const [setCheck] = useSetCheckMutation();
  const keys = checklistGroups.flatMap(group => group.items.map((_, index) => `${group.id}-${index}`));
  const completed = keys.filter(key => data.checks[key]).length;
  const update = (key: string, checked: boolean) => { void setCheck({ key, checked }); };

  return <section className="panel settings-card checklist-profile">
    <div className="checklist-summary"><div className="checklist-summary-copy"><span className="checklist-summary-icon"><IconCheck /></span><div><h2 className="panel-title">Gündəlik təhlükəsizlik siyahısı</h2><p className="panel-subtitle">Tamamladığınız maddələr hesabınıza bağlı saxlanılır.</p></div></div><div className="checklist-completion">{completed} / {keys.length}</div></div>
    <div className="checklist-grid">{checklistGroups.map(group => {
      const groupDone = group.items.filter((_, index) => data.checks[`${group.id}-${index}`]).length;
      return <section className="panel check-category" key={group.id}>
        <div className="check-category-head"><span className="category-icon"><Icon name={group.icon} /></span><div><h3>{group.title}</h3><p>{group.subtitle}</p></div><span className="check-category-count">{groupDone}/{group.items.length}</span></div>
        <div className="check-items">{group.items.map((item, index) => {
          const key = `${group.id}-${index}`;
          return <label className="check-item" key={key}><input type="checkbox" checked={Boolean(data.checks[key])} onChange={event => update(key, event.currentTarget.checked)} /><span>{item}</span></label>;
        })}</div>
      </section>;
    })}</div>
  </section>;
}

function IconCheck() {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m5 12.5 4.1 4L19 6.8" /></svg>;
}

function Icon({ name }: { name: string }) {
  const markup: Record<string, string> = {
    lock: '<rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3M12 14v3"/>',
    mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
    terminal: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="m7 9 3 3-3 3m6 0h4"/>',
    shield: '<path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11Z"/><path d="m9 12 2 2 4-4"/>',
  };
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><g dangerouslySetInnerHTML={{ __html: markup[name] ?? markup.shield }} /></svg>;
}
