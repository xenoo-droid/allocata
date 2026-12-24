const rapat = (tgl: string, jam: string) => `${tgl.replace(/-/g, '')}T${jam.replace(':', '')}00`;
const tambah15 = (jam: string) => {
  const m = Math.min(23 * 60 + 59, Number(jam.slice(0, 2)) * 60 + Number(jam.slice(3)) + 15);
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
};
const JUDUL = 'Catat pengeluaran hari ini';

export function tautanKalender(tgl: string, jam: string, alamat: string, zona: string): string {
  const q = new URLSearchParams({ action: 'TEMPLATE', text: JUDUL, details: alamat, dates: `${rapat(tgl, jam)}/${rapat(tgl, tambah15(jam))}`, ctz: zona, recur: 'RRULE:FREQ=DAILY' });
  return `https://calendar.google.com/calendar/render?${q}`;
}

export const fileKalender = (tgl: string, jam: string, alamat: string): string =>
  ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Allocata//ID', 'BEGIN:VEVENT', 'UID:pengingat-harian@allocata', `DTSTAMP:${rapat(tgl, jam)}Z`,
    `DTSTART:${rapat(tgl, jam)}`, `DTEND:${rapat(tgl, tambah15(jam))}`, 'RRULE:FREQ=DAILY', `SUMMARY:${JUDUL}`, `DESCRIPTION:${alamat}`,
    'BEGIN:VALARM', 'ACTION:DISPLAY', 'TRIGGER:PT0M', `DESCRIPTION:${JUDUL}`, 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR', ''].join('\r\n');
