import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const review=JSON.parse(fs.readFileSync(new URL('../docs/review/HOW-synergy-review-2026-12-23.json',import.meta.url),'utf8'));
const counter=JSON.parse(fs.readFileSync(new URL('../src/data/counterDbV02.json',import.meta.url),'utf8'));
const roles=new Map(counter.heroes.map(hero=>[hero.heroKey,hero.role]));

test('synergy draft keeps directed candidates separate from live counter and synergy data',()=>{
  assert.equal(review.publicationStatus,'review-only');
  assert.deepEqual(review.counts,{heroes:55,teamSynergy:165,sameRolePair:80});
  assert.equal(roles.get('sombra'),'support');
  assert.equal(review.relations.length,245);
  const seen=new Set();
  for(const row of review.relations){
    const id=`${row.relationType}|${row.subjectHeroId}|${row.partnerHeroId}`;
    assert(!seen.has(id),`duplicate ${id}`);seen.add(id);
    assert(roles.has(row.subjectHeroId)&&roles.has(row.partnerHeroId));
    assert.notEqual(row.subjectHeroId,row.partnerHeroId);
    assert(['team_synergy','same_role_pair'].includes(row.relationType));
    if(row.relationType==='same_role_pair'){
      assert.equal(roles.get(row.subjectHeroId),roles.get(row.partnerHeroId));
      assert.notEqual(roles.get(row.subjectHeroId),'tank');
    }
    assert(['자료 예시','검토 후보'].includes(row.reviewStatus));
    assert.equal(row.evidencePurpose,'illustrative-reference-not-statistical-proof');
    assert.equal(row.rosterVersion,'how-active-55-2026-12-23');
  }
  assert(review.relations.some(row=>row.subjectHeroId==='hudson'));
  assert(review.reviewIssues.length>0);
});
