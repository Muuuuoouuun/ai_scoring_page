import test from 'node:test';
import assert from 'node:assert/strict';
import {Bookmark,BookOpen,CalendarDays,LayoutGrid,Newspaper,Scale} from 'lucide-react';
import {savedContentKind,savedContentKinds} from '../lib/saved-content-kinds.ts';

test('saved items share the search icons and retain their short Korean type names',()=>{
  for(const [type,name,icon] of [
    ['comparison','비교',Scale],['guide','가이드',BookOpen],['news','소식',Newspaper],
    ['event','행사',CalendarDays],['tool','도구',LayoutGrid],
  ]){
    assert.deepEqual(savedContentKind(type),{name,icon});
    assert.equal(savedContentKind(type),savedContentKinds[type]);
  }
});

test('missing or unrecognized saved types keep the bookmark icon',()=>{
  for(const type of [null,undefined,'','community','legacy','constructor','__proto__']){
    assert.deepEqual(savedContentKind(type),{name:'저장 항목',icon:Bookmark});
  }
});
