import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import YAML from 'yaml';
import {automationTestFiles} from '../scripts/automation-test-plan.js';

test('data workflows retain shared roster, patch and Pages gates with focused collection tests',()=>{
 const workflows={ranks:'daily-ranks',graph:'graph-snapshots',patch:'official-patch-notes',shop:'shop-news',events:'competitive-events'};
 for(const [kind,name] of Object.entries(workflows)){
  const files=automationTestFiles(kind);
  assert(files.every(file=>existsSync(file)),`${kind} references an existing test`);
  for(const common of ['perkCoverage','japanese','patchAutomation','pages','pagesArtifact','pagesRevisionHandoff'])assert(files.includes(`tests/${common}.test.js`));
  const workflow=YAML.parse(readFileSync(`.github/workflows/${name}.yml`,'utf8'));
  assert(JSON.stringify(workflow).includes(`node scripts/automation-test-plan.js ${kind}`));
  assert(JSON.stringify(workflow).includes('npm run verify:pages'));
  assert(workflow.concurrency?.group==='pages');
 }
 const pages=YAML.parse(readFileSync('.github/workflows/pages.yml','utf8'));
 assert(JSON.stringify(pages).includes('npm test'),'main publication retains the full suite');
 assert.throws(()=>automationTestFiles('unknown'),/Unknown automation/);
});
