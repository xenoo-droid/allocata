import { type IDBPDatabase, openDB } from 'idb';
import { type Data, KOLEKSI, type Koleksi, type Rekaman, dataKosong } from '../inti/tipe';

/** Satu perubahan pada satu rekaman. `waktu` dan `lama` diisi oleh toko, supaya penghapusan bisa ikut disinkronkan. */
export type Operasi = { [K in Koleksi]: { koleksi: K; simpan: Data[K][number] } | { koleksi: K; hapus: string; waktu?: number; lama?: Data[K][number] } }[Koleksi];

/** Keadaan terbaru satu rekaman, dalam bentuk yang dikirim antar perangkat. Tanpa `isi` berarti sudah dihapus. */
export interface Perubahan {
  koleksi: Koleksi;
  id: string;
  diubah: number;
  isi?: Rekaman;
  /** Isi terakhir sebelum dihapus. */
  lama?: Rekaman;
}

/** Jejak rekaman yang sudah dihapus. Tanpa ini, perangkat lain mengembalikan rekaman yang sudah dihapus di sini. */
export type Nisan = Perubahan & { kunci: string };
export interface Antre {
  kunci: string;
  koleksi: Koleksi;
  id: string;
  waktu: number;
}

export interface MetaSinkron {
  kode: string;
  /** Waktu server dari perubahan terakhir yang sudah diterima. */
  sejak: number;
  /** Kalau aplikasi mengenal jenis data baru, semuanya diambil ulang dari awal. */
  skema: number;
}
export const SKEMA = KOLEKSI.length;

export interface Isi {
  data: Data;
  nisan: Nisan[];
  sinkron: MetaSinkron | undefined;
}

export interface Gudang {
  /** false kalau data hilang saat halaman ditutup. */
  tetap: boolean;
  muat(): Promise<Isi>;
  /** Semua perubahan masuk bersama, atau tidak sama sekali. Selama sinkron aktif, perubahannya sekalian masuk antrean kirim. */
  tulis(ops: Operasi[]): Promise<void>;
  bacaMeta<T>(kunci: string): Promise<T | undefined>;
  tulisMeta(kunci: string, nilai: unknown): Promise<void>;
  /** Mulai mengirim. Semua yang sudah ada langsung masuk antrean. */
  nyalakanSinkron(kode: string): Promise<void>;
  matikanSinkron(): Promise<void>;
  antrean(): Promise<{ antre: Antre; ubah: Perubahan }[]>;
  /** Yang berubah lagi selama dikirim tetap di antrean. */
  terkirim(antre: Antre[]): Promise<void>;
  /** Yang paling baru diubah menang. `gantiKode` membuang semua isi perangkat ini lebih dulu. Mengembalikan true kalau ada yang berubah. */
  gabung(masuk: Perubahan[], sejak: number, gantiKode?: string): Promise<boolean>;
}

export const kunciRekaman = (koleksi: Koleksi, id: string) => `${koleksi}/${id}`;
const SEMUA = [...KOLEKSI, 'antre', 'nisan', 'meta'];

/** `terhalang` dipanggil kalau tab lain masih memakai versi Allocata sebelumnya. */
export async function gudangPerangkat(terhalang: () => void, nama = 'allocata'): Promise<Gudang> {
  const db: IDBPDatabase = await openDB(nama, 2, {
    upgrade(db) {
      for (const k of KOLEKSI) if (!db.objectStoreNames.contains(k)) db.createObjectStore(k, { keyPath: 'id' });
      for (const k of ['antre', 'nisan']) db.createObjectStore(k, { keyPath: 'kunci' });
      if (!db.objectStoreNames.contains('meta')) db.createObjectStore('meta');
    },
    blocked: terhalang,
    // Tab dengan versi baru menunggu sampai tab ini melepas datanya.
    blocking(_lama, _baru, acara) {
      (acara.target as IDBDatabase).close();
      location.reload();
    },
  });
  const sinkronDari = (tx: { objectStore(n: string): { get(k: string): Promise<unknown> } }) => tx.objectStore('meta').get('sinkron') as Promise<MetaSinkron | undefined>;
  return {
    tetap: true,
    async muat() {
      const tx = db.transaction(SEMUA);
      const [nisan, sinkron, ...isi] = await Promise.all([tx.objectStore('nisan').getAll(), sinkronDari(tx), ...KOLEKSI.map((k) => tx.objectStore(k).getAll())]);
      return { data: Object.fromEntries(KOLEKSI.map((k, i) => [k, isi[i]])) as unknown as Data, nisan, sinkron };
    },
    async tulis(ops) {
      const tx = db.transaction(SEMUA, 'readwrite');
      const kirim = !!(await sinkronDari(tx));
      for (const op of ops) {
        const id = 'hapus' in op ? op.hapus : op.simpan.id;
        const kunci = kunciRekaman(op.koleksi, id);
        const waktu = 'hapus' in op ? (op.waktu ?? Date.now()) : op.simpan.diubah;
        void ('hapus' in op ? tx.objectStore(op.koleksi).delete(id) : tx.objectStore(op.koleksi).put(op.simpan));
        if (!kirim) continue;
        void tx.objectStore('antre').put({ kunci, koleksi: op.koleksi, id, waktu } satisfies Antre);
        void ('hapus' in op ? tx.objectStore('nisan').put({ kunci, koleksi: op.koleksi, id, diubah: waktu, lama: op.lama } satisfies Nisan) : tx.objectStore('nisan').delete(kunci));
      }
      await tx.done;
    },
    bacaMeta: (kunci) => db.get('meta', kunci),
    async tulisMeta(kunci, nilai) {
      await db.put('meta', nilai, kunci);
    },
    async nyalakanSinkron(kode) {
      const tx = db.transaction(SEMUA, 'readwrite');
      void tx.objectStore('meta').put({ kode, sejak: 0, skema: SKEMA } satisfies MetaSinkron, 'sinkron');
      for (const koleksi of KOLEKSI) {
        for (const r of (await tx.objectStore(koleksi).getAll()) as Rekaman[]) void tx.objectStore('antre').put({ kunci: kunciRekaman(koleksi, r.id), koleksi, id: r.id, waktu: r.diubah } satisfies Antre);
      }
      await tx.done;
    },
    async matikanSinkron() {
      const tx = db.transaction(['meta', 'antre', 'nisan'], 'readwrite');
      void tx.objectStore('meta').delete('sinkron');
      void tx.objectStore('antre').clear();
      void tx.objectStore('nisan').clear();
      await tx.done;
    },
    async antrean() {
      const tx = db.transaction(SEMUA);
      const antre: Antre[] = await tx.objectStore('antre').getAll();
      return Promise.all(
        antre.map(async (a) => {
          const isi: Rekaman | undefined = await tx.objectStore(a.koleksi).get(a.id);
          if (isi) return { antre: a, ubah: { koleksi: a.koleksi, id: a.id, diubah: isi.diubah, isi } };
          const n: Nisan | undefined = await tx.objectStore('nisan').get(a.kunci);
          return { antre: a, ubah: { koleksi: a.koleksi, id: a.id, diubah: n?.diubah ?? a.waktu, lama: n?.lama } };
        }),
      );
    },
    async terkirim(antre) {
      const tx = db.transaction('antre', 'readwrite');
      for (const a of antre) if ((await tx.store.get(a.kunci))?.waktu === a.waktu) void tx.store.delete(a.kunci);
      await tx.done;
    },
    async gabung(masuk, sejak, gantiKode) {
      const tx = db.transaction(SEMUA, 'readwrite');
      const [antre, nisan, meta] = [tx.objectStore('antre'), tx.objectStore('nisan'), tx.objectStore('meta')];
      if (gantiKode) for (const k of [...KOLEKSI, 'antre', 'nisan']) void tx.objectStore(k).clear();
      const lama = await sinkronDari(tx);
      // Sinkron diputus dari tab lain selagi data sedang diambil.
      if (!gantiKode && !lama) return false;
      let berubah = !!gantiKode;
      for (const p of masuk) {
        const kunci = kunciRekaman(p.koleksi, p.id);
        const toko = tx.objectStore(p.koleksi);
        const punya: number = (await toko.get(p.id))?.diubah ?? (await nisan.get(kunci))?.diubah ?? -1;
        if (p.diubah === punya) continue;
        if (p.diubah < punya) {
          // Yang di server ternyata lebih lama, jadi versi perangkat ini dikirim lagi.
          void antre.put({ kunci, koleksi: p.koleksi, id: p.id, waktu: punya } satisfies Antre);
          continue;
        }
        berubah = true;
        void antre.delete(kunci);
        void (p.isi ? toko.put(p.isi) : toko.delete(p.id));
        void (p.isi ? nisan.delete(kunci) : nisan.put({ kunci, koleksi: p.koleksi, id: p.id, diubah: p.diubah, lama: p.lama } satisfies Nisan));
      }
      void meta.put({ kode: gantiKode ?? lama!.kode, sejak, skema: SKEMA } satisfies MetaSinkron, 'sinkron');
      await tx.done;
      return berubah;
    },
  };
}

export function gudangSementara(): Gudang {
  const meta = new Map<string, unknown>();
  const tidakBisa = async () => {
    throw new Error('Browser ini tidak mengizinkan penyimpanan, jadi sinkron tidak bisa dipakai.');
  };
  return {
    tetap: false,
    muat: async () => ({ data: dataKosong(), nisan: [], sinkron: undefined }),
    tulis: async () => {},
    bacaMeta: async <T,>(k: string) => meta.get(k) as T | undefined,
    tulisMeta: async (k, v) => void meta.set(k, v),
    nyalakanSinkron: tidakBisa,
    matikanSinkron: async () => {},
    antrean: async () => [],
    terkirim: async () => {},
    gabung: tidakBisa,
  };
}
