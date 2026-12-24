import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildFilters,
  chunkWindow,
  FilterError,
  formatFilters,
  normalizeTopic,
  parseWindow,
  toQuantity,
} from '../src/filter.ts';

test('parseWindow accepts an inclusive range', () => {
  assert.deepEqual(parseWindow('18000000-18001000'), { fromBlock: 18000000, toBlock: 18001000 });
});

test('parseWindow rejects reversed ranges', () => {
  assert.throws(() => parseWindow('10-9'), FilterError);
});

test('parseWindow rejects malformed windows', () => {
  assert.throws(() => parseWindow('not-a-window'), FilterError);
});

test('chunkWindow keeps boundaries contiguous', () => {
  const chunks = chunkWindow({ fromBlock: 10, toBlock: 25 }, 5);
  assert.deepEqual(chunks, [
    { fromBlock: 10, toBlock: 14 },
    { fromBlock: 15, toBlock: 19 },
    { fromBlock: 20, toBlock: 24 },
    { fromBlock: 25, toBlock: 25 },
  ]);
});

test('chunkWindow rejects zero chunk size', () => {
  assert.throws(() => chunkWindow({ fromBlock: 1, toBlock: 2 }, 0), FilterError);
});

test('normalizeTopic expands short hex to 32 bytes', () => {
  assert.equal(
    normalizeTopic('0xdd'),
    '0xdd00000000000000000000000000000000000000000000000000000000000000',
  );
});

test('normalizeTopic rejects non-hex input', () => {
  assert.throws(() => normalizeTopic('0xzz'), FilterError);
});

test('buildFilters adds topics only when supplied', () => {
  const window = { fromBlock: 16, toBlock: 17 };
  assert.deepEqual(buildFilters(window, [], 1), [
    { fromBlock: '0x10', toBlock: '0x10' },
    { fromBlock: '0x11', toBlock: '0x11' },
  ]);
  assert.equal(buildFilters(window, ['0xdd'], 2)[0]?.topics?.[0], normalizeTopic('0xdd'));
});

test('formatFilters emits parseable output', () => {
  const filters = [{ fromBlock: '0x1', toBlock: '0x2' }];
  assert.deepEqual(JSON.parse(formatFilters(filters)), filters[0]);
  assert.deepEqual(JSON.parse(formatFilters(filters, true)), filters);
});

test('toQuantity encodes block numbers as hex', () => {
  assert.equal(toQuantity(18_000_000), '0x112a880');
});
