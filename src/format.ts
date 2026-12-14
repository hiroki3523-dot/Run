/** 秒/km → "4:15" */
export function fmtPace(secPerKm: number | null | undefined): string {
  if (secPerKm == null || !isFinite(secPerKm)) return '-';
  const s = Math.round(secPerKm);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

/** 秒 → "2:59:30" / "45:10" */
export function fmtDuration(sec: number | null | undefined): string {
  if (sec == null) return '-';
  const s = Math.round(sec);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const ss = String(s % 60).padStart(2, '0');
  return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${ss}` : `${m}:${ss}`;
}

export function fmtKm(m: number | null | undefined, digits = 1): string {
  if (m == null) return '-';
  return (m / 1000).toFixed(digits);
}

/** "4:15" / "2:59:30" → 秒 */
export function parseDuration(text: string): number | null {
  const parts = text.trim().split(':').map(Number);
  if (parts.length < 2 || parts.length > 3 || parts.some((n) => !Number.isFinite(n))) return null;
  return parts.reduce((acc, n) => acc * 60 + n, 0);
}

/** JST の日付文字列 YYYY-MM-DD */
export function jstDate(d: Date = new Date()): string {
  return new Date(d.getTime() + 9 * 3600_000).toISOString().slice(0, 10);
}

export function addDays(date: string, days: number): string {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** その日を含む週の月曜日 */
export function weekStart(date: string): string {
  const dow = new Date(`${date}T00:00:00Z`).getUTCDay(); // 0=日
  return addDays(date, dow === 0 ? -6 : 1 - dow);
}

export function daysBetween(from: string, to: string): number {
  return Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86400_000);
}

const DOW_JA = ['日', '月', '火', '水', '木', '金', '土'];
/** その日の曜日 (日〜土) */
export function weekdayJa(date: string): string {
  return DOW_JA[new Date(`${date}T00:00:00Z`).getUTCDay()];
}

/**
 * AI が書いた文章の「日付(曜日)」の曜日を、正しい曜日に直す。AI は曜日の計算を間違えやすいため。
 * 2026-12-16(火) ・ 12/16(火) ・ 12月16日（火曜日）などを読む。年が無いときは、今日から前後 6 か月の範囲の年とみなす。
 * 日付として成り立たないもの (2/30 など) はそのまま。
 */
export function fixWeekdays(text: string, today: string): string {
  if (!text) return text;
  const ty = Number(today.slice(0, 4));
  const pick = (m: number, d: number): string | null => {
    for (const y of [ty, ty + 1, ty - 1]) {
      const s = `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      if (new Date(`${s}T00:00:00Z`).toISOString().slice(0, 10) !== s) return null; // 2/30 など
      if (Math.abs(Date.parse(s) - Date.parse(today)) <= 183 * 86400_000) return s;
    }
    return null;
  };
  const re = /(?:(\d{4})[-/年])?(\d{1,2})(?:[-/]|月)(\d{1,2})日?\s*([(（])\s*([日月火水木金土])(曜日|曜)?\s*([)）])/g;
  return text.replace(re, (all, y, m, d, open, _w, suffix, close) => {
    const mm = Number(m), dd = Number(d);
    if (mm < 1 || mm > 12 || dd < 1 || dd > 31) return all;
    let s: string | null;
    if (y) {
      s = `${y}-${String(mm).padStart(2, '0')}-${String(dd).padStart(2, '0')}`;
      if (new Date(`${s}T00:00:00Z`).toISOString?.().slice(0, 10) !== s) return all;
    } else s = pick(mm, dd);
    if (!s) return all;
    const head = all.slice(0, all.indexOf(open));
    return `${head}${open}${weekdayJa(s)}${suffix ?? ''}${close}`;
  });
}

/** オブジェクトの中の文字列すべてに fixWeekdays をかける (日付のキーそのものは変えない) */
export function fixWeekdaysDeep<T>(v: T, today: string): T {
  if (typeof v === 'string') return fixWeekdays(v, today) as unknown as T;
  if (Array.isArray(v)) return v.map((x) => fixWeekdaysDeep(x, today)) as unknown as T;
  if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v as any).map(([k, x]) => [k, fixWeekdaysDeep(x, today)])) as T;
  return v;
}
