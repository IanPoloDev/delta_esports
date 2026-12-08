import {test} from 'node:test';
import assert from 'node:assert/strict';
import {localReturnPath} from '../lib/return-path.ts';
test('Account return routes stay within supported local sections',()=>{
 assert.equal(localReturnPath('/torneos/final?tab=bracket'),'/torneos/final?tab=bracket');
 for(const v of ['https://outside.test','//outside.test','/admin','/torneos/..//outside.test','/cuenta\\bad'])assert.equal(localReturnPath(v),undefined);
});
