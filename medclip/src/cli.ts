#!/usr/bin/env node
import { Command } from 'commander';
import { loadConfig } from './core/load.js';
import { discoverMethods } from './methods/registry.js';
import type { Format } from './remotion/layout.js';
import { buildClip, stillClip, validateClip } from './pipeline.js';

const parseFormats = (v?: string): Format[] | undefined => {
  if (!v) return undefined;
  const list = v.split(',').map((x) => x.trim()).filter(Boolean);
  const bad = list.filter((x) => x !== 'vertical' && x !== 'horizontal');
  if (bad.length) throw new Error(`Unknown format(s): ${bad.join(', ')} (use vertical, horizontal)`);
  return list as Format[];
};

const program = new Command().name('medclip').description('MedClip Studio — evidence-based medical education clips');

program.command('methods').description('list presentation methods found in methods/').action(() => {
  const enabled = new Set(loadConfig().methods_enabled);
  for (const m of discoverMethods().values()) console.log(`${enabled.has(m.id) ? '●' : '○'} ${m.id.padEnd(18)} ${m.name.en} / ${m.name.ar} — best for: ${m.best_for.join(', ')}`);
});

program.command('check <clip>').description('validate a clip spec and run the claim-ledger check').action((clip: string) => {
  const { ledger, clip: c } = validateClip(clip);
  for (const f of ledger.findings) console.log(`${f.level === 'error' ? '✗' : '!'} ${f.where}: ${f.message}`);
  console.log(`${c.id}: ledger ${ledger.ok ? 'PASS' : 'FAIL'} (${ledger.checkedClaims} claims, ${ledger.checkedBeats} beats)`);
  process.exitCode = ledger.ok ? 0 : 1;
});

program.command('build <clip>').description('check → voice → captions → render → QA → package')
  .option('--date <yyyy-mm-dd>', 'output date folder (default: today, Baghdad time)')
  .option('--formats <list>', 'comma-separated: vertical,horizontal (default: config.yaml formats the method supports)')
  .action(async (clip: string, o: { date?: string; formats?: string }) => {
    const res = await buildClip(clip, { date: o.date, formats: parseFormats(o.formats) });
    console.log(`\nPackage: ${res.outDir}\nQA: ${res.qa.pass ? 'PASS' : 'FAIL'}`);
    process.exitCode = res.qa.pass ? 0 : 2;
  });

program.command('still <clip>').description('render one PNG frame of an already-built clip (fast visual check)')
  .option('--format <f>', 'vertical | horizontal', 'vertical')
  .option('--at <seconds>', 'time(s) of the frame, or a comma list e.g. 8,22,43', '2')
  .option('--out <file>', 'output PNG path')
  .action(async (clip: string, o: { format: string; at: string; out?: string }) => {
    await stillClip(clip, { format: parseFormats(o.format)![0], at: o.at.split(',').map(Number), out: o.out });
  });

program.parseAsync().catch((e) => { console.error(e instanceof Error ? e.message : e); process.exit(1); });
