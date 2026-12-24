import { openDB } from 'idb';
import { type Data, KOLEKSI, type Koleksi, dataKosong } from '../inti/tipe';

/** Satu perubahan pada satu rekaman. Tahap 2 cukup mengganti gudang ini dengan Firestore. */
export type Operasi = { [K in Koleksi]: { koleksi: K; simpan: Data[K][number] } | { koleksi: K; hapus: string } }[Koleksi];

export interface Gudang {
  /** false kalau data hilang saat halaman ditutup. */
  tetap: boolean;
  muat(): Promise<Data>;
  /** Semua perubahan masuk bersama, atau tidak sama sekali. */
  tulis(ops: Operasi[]): Promise<void>;
  gantiSemua(data: Data): Promise<void>;
  bacaMeta<T>(kunci: string): Promise<T | undefined>;
  tulisMeta(kunci: string, nilai: unknown): Promise<void>;
}

export async function gudangPerangkat(nama = 'allocata'): Promise<Gudang> {
  const db = await openDB(nama, 1, {
    upgrade(db) {
      for (const k of KOLEKSI) db.createObjectStore(k, { keyPath: 'id' });
      db.createObjectStore('meta');
    },
  });
  return {
    tetap: true,
    async muat() {
      const tx = db.transaction(KOLEKSI);
      const isi = await Promise.all(KOLEKSI.map((k) => tx.objectStore(k).getAll()));
      return Object.fromEntries(KOLEKSI.map((k, i) => [k, isi[i]])) as unknown as Data;
    },
    async tulis(ops) {
      const tx = db.transaction(KOLEKSI, 'readwrite');
      for (const op of ops) {
        const s = tx.objectStore(op.koleksi);
        void ('hapus' in op ? s.delete(op.hapus) : s.put(op.simpan));
      }
      await tx.done;
    },
    async gantiSemua(data) {
      const tx = db.transaction(KOLEKSI, 'readwrite');
      for (const k of KOLEKSI) {
        const s = tx.objectStore(k);
        void s.clear();
        for (const r of data[k]) void s.put(r);
      }
      await tx.done;
    },
    bacaMeta: (kunci) => db.get('meta', kunci),
    async tulisMeta(kunci, nilai) {
      await db.put('meta', nilai, kunci);
    },
  };
}

export function gudangSementara(): Gudang {
  const meta = new Map<string, unknown>();
  return {
    tetap: false,
    muat: async () => dataKosong(),
    tulis: async () => {},
    gantiSemua: async () => {},
    bacaMeta: async <T,>(k: string) => meta.get(k) as T | undefined,
    tulisMeta: async (k, v) => void meta.set(k, v),
  };
}
