#!/usr/bin/env node
// Render the last completed local collection. No network or credentials are needed.
import { readFileSync, writeFileSync, realpathSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
export function mondayOf(day) {
  const date = new Date(day + 'T00:00:00Z');
  date.setUTCDate(date.getUTCDate() - (date.getUTCDay() + 6) % 7);
  return date.toISOString().slice(0, 10);
}

export function writeWeeklyReport(cat = join(here, '../../catalog/reference'), day = new Date().toISOString().slice(0, 10)) {
  const read = (name) => JSON.parse(readFileSync(join(cat, name), 'utf8'));
  const queue = read('_queue.json'), shelf = read('repos.json');
  const start = mondayOf(day);
  const additions = queue.week?.start === start ? queue.week.added.length + ' 个仓库' : '尚无本周采集记录';
  const gone = shelf.entries.filter((e) => e.status === 'gone');
  const changed = shelf.entries.filter((e) => Object.hasOwn(e, 'license_was'));
  const entry = (e) => `\`${e.id}\` · \`${e.repo}\``;
  const licence = (value) => value ? `\`${value}\`` : '未声明';
  const section = (heading, rows) => [`## ${heading}（${rows.length}）`, '', ...(rows.length ? rows.map((r) => '- ' + r) : ['无。']), ''];
  const report = [
    '# 资料室周报', '', `本周自 ${start} 起（UTC）。本周新进队列：${additions}。`, '',
    `队列最近更新于 ${queue.made}，馆藏最近核对于 ${shelf.checked}。`, '',
    ...section('已上架后找不到的仓库', gone.map(entry)),
    ...section('待复核的许可证变更', changed.map((e) => `${entry(e)}　${licence(e.license_was)} → ${licence(e.license)}`)),
  ].join('\n');
  writeFileSync(join(cat, '_weekly.md'), report);
}

if (process.argv[1] && realpathSync(fileURLToPath(import.meta.url)) === realpathSync(process.argv[1])) {
  try { writeWeeklyReport(); }
  catch (e) { console.error('未能生成资料室周报：' + e.message); process.exitCode = 1; }
}
