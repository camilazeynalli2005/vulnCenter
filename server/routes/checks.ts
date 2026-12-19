import { Router } from 'express';
import { pool } from '../db';
import { asyncHandler, checkSchema, parseOrThrow } from '../http';

export const checkRoutes = Router();

checkRoutes.get(
  '/',
  asyncHandler(async (req, res) => {
    const { rows } = await pool.query(
      'select key, checked from checks where user_id = $1',
      [req.authUser!.id],
    );
    const checks: Record<string, boolean> = {};
    for (const row of rows) checks[row.key] = row.checked;
    res.json({ checks });
  }),
);

checkRoutes.put(
  '/:key',
  asyncHandler(async (req, res) => {
    const input = parseOrThrow(checkSchema, req.body);
    await pool.query(
      `insert into checks (user_id, key, checked) values ($1, $2, $3)
       on conflict (user_id, key) do update set checked = excluded.checked`,
      [req.authUser!.id, req.params.key, input.checked],
    );
    res.json({ ok: true });
  }),
);
