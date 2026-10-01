import test from 'node:test';
import assert from 'node:assert/strict';
import { FilterError } from '../src/filter.ts';
import { parseArgs, usage } from '../src/cli.ts';

test('parseArgs accepts repeated topics and chunk size', () => {
  const options = parseArgs([
    '18000000-18001000',
    '--topic',
    '0xdd',
    '--topic',
    '0xaa',
    '--chunk',
    '500',
  ]);
  assert.equal(options.window.fromBlock, 18000000);
  assert.equal(options.window.toBlock, 18001000);
  assert.deepEqual(options.topics, ['0xdd', '0xaa']);
  assert.equal(options.chunkSize, 500);
  assert.equal(options.json, false);
});

test('parseArgs enables json output', () => {
  assert.equal(parseArgs(['1-2', '--json']).json, true);
});

test('parseArgs rejects missing window', () => {
  assert.throws(() => parseArgs(['--json']), FilterError);
});

test('parseArgs rejects duplicate windows', () => {
  assert.throws(() => parseArgs(['1-2', '3-4']), FilterError);
});

test('parseArgs rejects invalid chunk sizes', () => {
  assert.throws(() => parseArgs(['1-2', '--chunk', '0']), FilterError);
  assert.throws(() => parseArgs(['1-2', '--chunk', 'abc']), FilterError);
});

test('usage names the executable', () => {
  assert.match(usage(), /usage: evfilter/);
});
