import { query } from '../../db';
import type { CreatorRow } from '../../ledger';

export async function getCreatorForUser(userId: string): Promise<CreatorRow | null> {
  const res = await query<CreatorRow>('SELECT * FROM creators WHERE user_id = $1', [userId]);
  return res.rows[0] ?? null;
}
