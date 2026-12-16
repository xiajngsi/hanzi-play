import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import type { HanziStrokeData } from '../types/literacy';
import {
  buildStrokeOrderSteps,
  classifyStrokeName,
  formatStrokeOrderText,
} from './strokeOrderEngine';

const require = createRequire(import.meta.url);

function loadChar(ch: string): HanziStrokeData {
  return require(`hanzi-writer-data/${ch}.json`) as HanziStrokeData;
}

test('classifyStrokeName accurately identifies strokes for water-radical story characters (池, 波, 浪, 边, 湖, 溪)', () => {
  // 池 (6画): 点 点 提 横折钩 竖 竖弯钩
  const chi = buildStrokeOrderSteps(loadChar('池'));
  assert.deepEqual(
    chi.map((s) => s.name),
    ['点', '点', '提', '横折钩', '竖', '竖弯钩']
  );
  assert.equal(chi[0].isRadicalStroke, true);
  assert.equal(chi[3].isRadicalStroke, false);

  // 波 (8画): 点 点 提 横钩 撇 竖 横撇 捺
  const bo = buildStrokeOrderSteps(loadChar('波'));
  assert.deepEqual(
    bo.map((s) => s.name),
    ['点', '点', '提', '横钩', '撇', '竖', '横撇', '捺']
  );

  // 边 (5画): 横折钩 撇 点 横折折撇 捺
  const bian = buildStrokeOrderSteps(loadChar('边'));
  assert.deepEqual(
    bian.map((s) => s.name),
    ['横折钩', '撇', '点', '横折折撇', '捺']
  );

  // 浪 (10画): 点 点 提 点 横折 横 横 竖提 撇 捺
  const lang = buildStrokeOrderSteps(loadChar('浪'));
  assert.deepEqual(
    lang.map((s) => s.name),
    ['点', '点', '提', '点', '横折', '横', '横', '竖提', '撇', '捺']
  );

  // 湖 (12画): 点 点 提 横 竖 竖 横折 横 撇 横折钩 横 横
  const hu = buildStrokeOrderSteps(loadChar('湖'));
  assert.deepEqual(
    hu.map((s) => s.name),
    ['点', '点', '提', '横', '竖', '竖', '横折', '横', '撇', '横折钩', '横', '横']
  );
});

test('classifyStrokeName accurately identifies classic pictograph and radical characters (水, 日, 月, 山, 问, 晴)', () => {
  // 水 (4画): 竖钩 横撇 撇 捺
  assert.deepEqual(
    buildStrokeOrderSteps(loadChar('水')).map((s) => s.name),
    ['竖钩', '横撇', '撇', '捺']
  );

  // 日 (4画): 竖 横折 横 横
  assert.deepEqual(
    buildStrokeOrderSteps(loadChar('日')).map((s) => s.name),
    ['竖', '横折', '横', '横']
  );

  // 月 (4画): 撇 横折钩 横 横
  assert.deepEqual(
    buildStrokeOrderSteps(loadChar('月')).map((s) => s.name),
    ['撇', '横折钩', '横', '横']
  );

  // 山 (3画): 竖 竖折 竖
  assert.deepEqual(
    buildStrokeOrderSteps(loadChar('山')).map((s) => s.name),
    ['竖', '竖折', '竖']
  );

  // 问 (6画): 点 竖 横折钩 竖 横折 横
  assert.deepEqual(
    buildStrokeOrderSteps(loadChar('问')).map((s) => s.name),
    ['点', '竖', '横折钩', '竖', '横折', '横']
  );

  // 晴 (12画): 竖 横折 横 横 横 横 竖 横 竖 横折钩 横 横
  assert.deepEqual(
    buildStrokeOrderSteps(loadChar('晴')).map((s) => s.name),
    ['竖', '横折', '横', '横', '横', '横', '竖', '横', '竖', '横折钩', '横', '横']
  );
});

test('formatStrokeOrderText formats numbered stroke summary cleanly and handles empty input', () => {
  assert.equal(formatStrokeOrderText([]), '');
  const shan = buildStrokeOrderSteps(loadChar('山'));
  assert.equal(formatStrokeOrderText(shan), '共3画：1竖 2竖折 3竖');
  assert.equal(classifyStrokeName([]), '笔画');
});
