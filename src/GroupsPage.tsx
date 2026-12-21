import { useState, type FormEvent } from 'react';
import type { FetchBaseQueryError } from '@reduxjs/toolkit/query';
import { PageHeading } from './ui';
import {
  useCreateGroupMutation,
  useDeleteGroupMutation,
  useGetGroupMembersQuery,
  useGetGroupsQuery,
  useJoinGroupMutation,
  useUpdateGroupMutation,
  useRemoveGroupMemberMutation,
  useUpdateGroupMemberMutation,
} from './store';

function errorText(error: unknown): string {
  if (error && typeof error === 'object' && 'data' in error) {
    const data = (error as FetchBaseQueryError).data;
    if (data && typeof data === 'object' && 'error' in data) return String(data.error);
  }
  return 'Əməliyyat uğursuz oldu.';
}

export default function GroupsPage() {
  const { data } = useGetGroupsQuery();
  const [createGroup] = useCreateGroupMutation();
  const [joinGroup] = useJoinGroupMutation();
  const [updateGroup] = useUpdateGroupMutation();
  const [deleteGroup] = useDeleteGroupMutation();
  const [updateMember] = useUpdateGroupMemberMutation();
  const [removeMember] = useRemoveGroupMemberMutation();
  const [selected, setSelected] = useState('');
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [visibility, setVisibility] = useState<'open' | 'closed'>('open');
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const { data: membersData } = useGetGroupMembersQuery(selected, { skip: !selected });
  const groups = data?.groups ?? [];
  const current = groups.find(group => group.id === selected);

  const run = async (action: () => Promise<unknown>, message: string) => {
    setError('');
    setNotice('');
    try { await action(); setNotice(message); }
    catch (caught) { setError(errorText(caught)); }
  };

  const create = (event: FormEvent) => {
    event.preventDefault();
    if (!name.trim()) return;
    void run(async () => {
      await createGroup({ name: name.trim(), visibility, description: description.trim() }).unwrap();
      setName(''); setDescription('');
    }, 'Qrup yaradıldı.');
  };

  return <>
    <PageHeading title="Qruplar" description="Öz qrupunu yarat, üzvləri və icazələri idarə et." />
    <div className="settings-grid">
      <section className="panel settings-card"><h2 className="panel-title">Yeni qrup</h2><p className="panel-subtitle">Açıq qrupu hər kəs görər; kapalı qrupa katılım sahibin onayını tələb edir.</p>
        <form onSubmit={create}>
          <label className="field-label" htmlFor="groupName">Qrup adı</label>
          <input className="text-input" id="groupName" value={name} onChange={event => setName(event.currentTarget.value)} maxLength={80} required />
          <label className="field-label" htmlFor="groupDesc">Təsvir</label>
          <input className="text-input" id="groupDesc" value={description} onChange={event => setDescription(event.currentTarget.value)} maxLength={300} />
          <label className="field-label" htmlFor="groupVisibility">Görünürlük</label>
          <select className="text-input" id="groupVisibility" value={visibility} onChange={event => setVisibility(event.currentTarget.value as 'open' | 'closed')}><option value="open">Açıq</option><option value="closed">Kapalı</option></select>
          <button className="button button-primary" type="submit">Yarat</button>
        </form>
      </section>

      <section className="panel settings-card"><h2 className="panel-title">Qruplarım və açıq qruplar</h2>
        <div className="group-list">{groups.length === 0 ? <p className="panel-subtitle">Hələ qrup yoxdur.</p> : groups.map(group => <div className="group-row" key={group.id}>
          <button className="group-name" type="button" onClick={() => setSelected(group.id)}>{group.name}</button>
          <span className="status-badge">{group.visibility === 'open' ? 'Açıq' : 'Kapalı'}</span>
          <span className="panel-subtitle">{group.members ?? 0} üzv</span>
          {group.myRole === 'owner' && <span className="status-badge status-resolved">Sahib</span>}
          {group.myStatus === 'pending' ? <span className="status-badge">Onay gözləyir</span> : !group.myRole && <button className="button button-quiet button-small" type="button" onClick={() => void run(() => joinGroup(group.id).unwrap(), 'Katılım sorğusu göndərildi.')}>Qatıl</button>}
        </div>)}</div>
      </section>
    </div>

    {current && <section className="panel settings-card group-detail">
      <div className="panel-head"><div><h2 className="panel-title">{current.name}</h2><p className="panel-subtitle">{current.description || 'Təsvir yoxdur'} · Sahib: {current.ownerName ?? '—'}</p></div></div>
      {current.myRole === 'owner' && <div className="group-controls">
        <input className="text-input" defaultValue={current.name} onChange={event => setName(event.currentTarget.value)} aria-label="Qrup adı" />
        <select className="filter-select" value={visibility} onChange={event => setVisibility(event.currentTarget.value as 'open' | 'closed')}><option value="open">Açıq</option><option value="closed">Kapalı</option></select>
        <button className="button button-quiet button-small" type="button" onClick={() => void run(() => updateGroup({ id: current.id, name: name || current.name, visibility }).unwrap(), 'Qrup yeniləndi.')}>Saxla</button>
        <button className="button button-quiet button-small" type="button" onClick={() => void run(() => deleteGroup(current.id).unwrap(), 'Qrup silindi.').then(() => setSelected(''))}>Sil</button>
      </div>}
      <h3 className="group-subhead">Üzvlər</h3>
      <div className="group-members">{(membersData?.members ?? []).map(member => <div className="group-row" key={member.user_id}>
        <span className="member-name">{member.name}</span>
        <span className="status-badge">{member.status === 'pending' ? 'Onay gözləyir' : member.role_in_team === 'owner' ? 'Sahib' : 'Üzv'}</span>
        {current.myRole === 'owner' && <>
          {member.status === 'pending' && <button className="button button-quiet button-small" type="button" onClick={() => void run(() => updateMember({ id: current.id, userId: member.user_id, status: 'active' }).unwrap(), 'Üzv onaylandı.')}>Onayla</button>}
          {member.status === 'active' && member.role_in_team !== 'owner' && <button className="button button-quiet button-small" type="button" onClick={() => void run(() => updateMember({ id: current.id, userId: member.user_id, roleInTeam: 'owner' }).unwrap(), 'Sahiblik verildi.')}>Sahib et</button>}
          {member.status === 'active' && <button className="button button-quiet button-small" type="button" onClick={() => void run(() => removeMember({ id: current.id, userId: member.user_id }).unwrap(), 'Üzv çıxarıldı.')}>Çıxar</button>}
        </>}
      </div>)}</div>
    </section>}
    {notice && <div className="auth-notice" role="status">{notice}</div>}
    {error && <div className="auth-error" role="alert">{error}</div>}
  </>;
}
