import { buatPendengar, useLangganan } from './langganan';

interface Kabar {
  pesan: string;
  urungkan?: () => Promise<void>;
  gagal?: boolean;
}

let kini: Kabar | null = null;
let jam: ReturnType<typeof setTimeout> | undefined;
const { langgan, kabari } = buatPendengar();

function pasang(k: Kabar | null) {
  kini = k;
  clearTimeout(jam);
  if (k) jam = setTimeout(() => pasang(null), k.urungkan || k.gagal ? 7000 : 3500);
  kabari();
}
export const kabarkan = (pesan: string, urungkan?: () => Promise<unknown>) => pasang({ pesan, urungkan: urungkan && (async () => void (await urungkan())) });
export const hapusKabar = () => kini && pasang(null);
export const kabarkanGagal = (e: unknown) => {
  console.error(e);
  pasang({ pesan: `Gagal menyimpan. ${e instanceof Error ? e.message : ''}`.trim(), gagal: true });
};

/** Dipasang di halaman, dan di dalam lembar yang terbuka karena lembar menutupi semua yang di luarnya. */
export function TempatKabar() {
  useLangganan(langgan);
  const k = kini;
  return (
    <div class="kabar" role="status" aria-live="polite">
      {k && (
        <div class={k.gagal ? 'kabar-isi gagal' : 'kabar-isi'}>
          <span>{k.pesan}</span>
          {k.urungkan && (
            <button
              type="button"
              onClick={() => {
                pasang(null);
                k.urungkan!().catch(kabarkanGagal);
              }}
            >
              Urungkan
            </button>
          )}
        </div>
      )}
    </div>
  );
}
