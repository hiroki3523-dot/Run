import { describe, expect, it } from 'vitest';
import { fixWeekdays, fixWeekdaysDeep, weekdayJa } from '../src/format';

describe('曜日: AI の文章の曜日を正しく直す', () => {
  const T = '2026-12-14'; // 月曜日
  it('曜日', () => {
    expect([weekdayJa('2026-12-14'), weekdayJa('2026-12-13'), weekdayJa('2027-01-01')]).toEqual(['月', '日', '金']);
  });
  it('いろいろな書き方の日付(曜日)を直し、合っているものと日付でないものは変えない', () => {
    expect(fixWeekdays('12/16(火)はポイント練、12/20(日)はロング', T)).toBe('12/16(水)はポイント練、12/20(日)はロング');
    expect(fixWeekdays('2026-12-17（水）に休養', T)).toBe('2026-12-17（木）に休養');
    expect(fixWeekdays('12月19日(金曜日)', T)).toBe('12月19日(土曜日)');
    expect(fixWeekdays('2026/12/18(火曜)', T)).toBe('2026/12/18(金曜)');
    expect(fixWeekdays('1/2(月) は年明け', T)).toBe('1/2(土) は年明け'); // 年が無ければ今日に近い年 (2027)
    expect(fixWeekdays('2/30(月) と 3km×5(月)', T)).toBe('2/30(月) と 3km×5(月)');
    expect(fixWeekdays('ペース 4:30(目安)', T)).toBe('ペース 4:30(目安)');
  });
  it('返事のオブジェクトの文字列すべてに効く (日付のキーはそのまま)', () => {
    const r = fixWeekdaysDeep({ reply: '12/16(火)を休みに', changes: [{ date: '2026-12-16', notes: '12/16(火)' }], n: 3 }, T);
    expect(r).toEqual({ reply: '12/16(水)を休みに', changes: [{ date: '2026-12-16', notes: '12/16(水)' }], n: 3 });
  });
});
