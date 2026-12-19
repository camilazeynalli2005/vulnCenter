import { describe, expect, it } from 'vitest';
import type { Report } from './data';
import { checklistGroups, emptyDemoData, scopeReports } from './data';

const report: Report = {
  id: 'CG-2026-0001',
  title: 'Test hesabatı',
  category: 'XSS',
  severity: 'Kritik',
  status: 'Açıq',
  owner: 'Test İstifadəçi',
  initials: 'TI',
  updated: 'İndi',
  description: 'Test təsviri',
};

describe('frontend data helpers', () => {
  it('starts with empty data instead of seeded demo records', () => {
    expect(emptyDemoData().reports).toEqual([]);
    expect(emptyDemoData().users).toEqual([]);
  });

  it('shows the reports scoped by the backend', () => {
    const data = { ...emptyDemoData(), reports: [report] };
    expect(scopeReports(data, 'admin')).toEqual([report]);
    expect(scopeReports(data, 'user')).toEqual([report]);
  });

  it('exposes sixteen checklist items', () => {
    expect(checklistGroups.flatMap(group => group.items)).toHaveLength(16);
  });
});
