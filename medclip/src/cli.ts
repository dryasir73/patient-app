#!/usr/bin/env node
import { Command } from 'commander';
import { loadConfig } from './core/load.js';
import { discoverMethods } from './methods/registry.js';
import { buildClip, validateClip } from './pipeline.js';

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

program.command('build <clip>').description('check → voice → captions → render (vertical) → QA → package')
  .option('--date <yyyy-mm-dd>', 'output date folder (default: today, Baghdad time)')
  .action(async (clip: string, o: { date?: string }) => {
    const res = await buildClip(clip, { date: o.date });
    console.log(`\nPackage: ${res.outDir}\nQA: ${res.qa.pass ? 'PASS' : 'FAIL'}`);
    process.exitCode = res.qa.pass ? 0 : 2;
  });

program.parseAsync().catch((e) => { console.error(e instanceof Error ? e.message : e); process.exit(1); });
