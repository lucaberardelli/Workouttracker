import type { SupabaseClient } from '@supabase/supabase-js';
import type { RemoteRow, RemoteStore, TableName } from './syncEngine';

// Collegamento tra il motore di sincronizzazione e le tabelle Supabase.
// Ogni riga contiene: id, data (il dato completo in formato JSON), client_updated_at, deleted.
export function createSupabaseRemote(client: SupabaseClient, userId: string): RemoteStore {
  return {
    async fetchAll<T>(table: TableName): Promise<RemoteRow<T>[]> {
      const rows: RemoteRow<T>[] = [];
      const pageSize = 1000;
      for (let from = 0; ; from += pageSize) {
        const { data, error }: { data: any[] | null; error: any } = await (client.from(table) as any)
          .select('id, data, client_updated_at, deleted')
          .order('id')
          .range(from, from + pageSize - 1);
        if (error) throw error;
        (data ?? []).forEach(r => {
          rows.push({
            key: String(r.id),
            data: (r.data ?? null) as T | null,
            updatedAt: Number(r.client_updated_at) || 0,
            deleted: !!r.deleted,
          });
        });
        if (!data || data.length < pageSize) break;
      }
      return rows;
    },

    async upsertRows<T>(table: TableName, rows: RemoteRow<T>[]): Promise<void> {
      const chunkSize = 200;
      for (let i = 0; i < rows.length; i += chunkSize) {
        const chunk = rows.slice(i, i + chunkSize).map(r => ({
          user_id: userId,
          id: r.key,
          data: r.data,
          client_updated_at: r.updatedAt,
          deleted: r.deleted,
        }));
        const { error }: { error: any } = await (client.from(table) as any)
          .upsert(chunk, { onConflict: 'user_id,id' });
        if (error) throw error;
      }
    },
  };
}

export async function deleteAllCloudRows(client: SupabaseClient, userId: string): Promise<void> {
  const tables: TableName[] = ['workout_sessions', 'workout_templates', 'custom_exercises'];
  for (const table of tables) {
    const { error }: { error: any } = await (client.from(table) as any)
      .delete()
      .eq('user_id', userId);
    if (error) throw error;
  }
}
