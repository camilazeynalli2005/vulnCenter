export function slaStatus(dueDate: string | null | undefined, status: string): string {
  if (!dueDate) return 'Təyin edilməyib';
  if (status === 'Həll edildi') return 'Tamamlandı';
  const deadline = new Date(`${dueDate.slice(0, 10)}T23:59:59`).getTime();
  if (Number.isNaN(deadline)) return 'Təyin edilməyib';
  const remaining = deadline - Date.now();
  if (remaining < 0) return 'Gecikib';
  if (remaining < 24 * 60 * 60 * 1000) return 'Təhlükə';
  return 'Normal';
}
