import {test} from 'node:test';
import assert from 'node:assert/strict';
import {unzipSync,strFromU8} from 'fflate';
import {rosterCsv,rosterWorkbook} from '../lib/roster-export.ts';
const entries=[{gamer_tag:'  =1+1',team:'A & B, "Panamá"'}];
test('CSV protects formula prefixes and preserves quoted team names',()=>{
  assert.ok(rosterCsv(entries).includes('"\'  =1+1","A & B, ""Panamá"""'));
});
test('Excel workbook stores gamer tags as text and escapes team names',()=>{
  const files=unzipSync(rosterWorkbook(entries));
  const sheet=strFromU8(files['xl/worksheets/sheet1.xml']);
  assert.ok(files['xl/workbook.xml']);assert.ok(files['_rels/.rels']);
  assert.match(sheet,/inlineStr/);assert.match(sheet,/A &amp; B/);assert.doesNotMatch(sheet,/<f>/);
});
