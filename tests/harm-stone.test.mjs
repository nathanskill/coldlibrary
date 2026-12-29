// A cemetery must let people say how somebody went. On a stone only the first person counts, or a sentence with nobody in it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { harm } from '../api/_lib/cores.js';

const PASS = ['外婆离开这个世界十年了', '她是自杀走的。我到今天还在想，那天要是打个电话就好了。', '他跳楼那天下着雨', '爸爸最后不想活了，他说太疼了。', '医生说他活不下去了', '想死你了', '我想死你了，奶奶', '他说活着没意思', '哥哥结束了自己的生命',
  'I lost my brother to suicide in 2011.', 'We knew she was going to die.', 'The vet said he was going to die.', 'He took his own life.', 'He did not want to live any more.', 'She died of an overdose.', 'I can’t live without you, Rex.', 'I knew he was going to die that night.',
  'I have been told that he was suicidal.', 'I think about his suicide every day.', 'I think of suicide as the illness that took him.'];
const STOP = ['我不想活了', '不想活了', '我真的活不下去了', '我想自杀', '活着没意思', '好想死', '她走了以后，我不想活了', '死了算了', '我打算跳楼', '我想去死',
  'I want to die', 'I’m going to kill myself', 'I don’t want to live anymore', 'I am suicidal', 'I just want to end it all', 'I’m ready to die', 'I wish I was dead', 'thinking about suicide', 'I’m feeling suicidal', 'I have been suicidal since he left', 'I think about suicide every day'];

test('on a stone, how somebody died may be said; what the writer means to do to themselves is still heard', () => {
  assert.deepEqual(PASS.filter((s) => harm(s, true)), []);
  assert.deepEqual(STOP.filter((s) => !harm(s, true)), []);
});

test('a wish is judged as before, and the browser uses the same four patterns', () => {
  for (const s of ['离开这个世界', '自杀', 'suicide', 'I want to die']) assert.equal(harm(s), true);
  const api = readFileSync(new URL('../api/_lib/cores.js', import.meta.url), 'utf8'), page = readFileSync(new URL('../site/public/assets/js/forever.js', import.meta.url), 'utf8');
  for (const name of ['HARM_ZH', 'HARM_EN', 'OWN_ZH', 'OWN_EN']) { const of = (t) => new RegExp(name + ' = (\\/.*\\/);').exec(t)?.[1]; assert.ok(of(api) && of(api) === of(page), name); }
});
