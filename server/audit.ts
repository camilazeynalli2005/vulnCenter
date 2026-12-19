import { pool } from './db';

export async function logAudit(
  actorId: string | null,
  action: string,
  entity?: string,
  entityId?: string,
  detail?: Record<string, unknown>,
): Promise<void> {
  try {
    await pool.query(
      `insert into audit_log (actor_id, action, entity, entity_id, detail)
       values ($1, $2, $3, $4, $5::jsonb)`,
      [actorId, action, entity ?? null, entityId ?? null, detail ? JSON.stringify(detail) : null],
    );
  } catch (error) {
    console.error('[audit] qeyd yazılmadı:', error);
  }
}
