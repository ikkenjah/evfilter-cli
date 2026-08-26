export interface BlockWindow {
  fromBlock: number;
  toBlock: number;
}

export interface LogFilter {
  fromBlock: string;
  toBlock: string;
  topics?: string[];
}

export class FilterError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'FilterError';
  }
}

const WINDOW_PATTERN = /^([0-9]+)-([0-9]+)$/;
const TOPIC_PATTERN = /^0x[0-9a-fA-F]+$/;
const NEWLINE = String.fromCharCode(10);

function requireSafeInteger(value: number, label: string): number {
  if (!Number.isSafeInteger(value) || value < 0) {
    throw new FilterError(`${label} must be a non-negative safe integer`);
  }
  return value;
}

export function parseWindow(input: string): BlockWindow {
  const match = WINDOW_PATTERN.exec(input);
  if (!match) {
    throw new FilterError(`block window must look like FROM-TO, received ${input}`);
  }
  const fromBlock = requireSafeInteger(Number(match[1]), 'from block');
  const toBlock = requireSafeInteger(Number(match[2]), 'to block');
  if (fromBlock > toBlock) {
    throw new FilterError('from block must not exceed to block');
  }
  return { fromBlock, toBlock };
}

export function toQuantity(value: number): string {
  requireSafeInteger(value, 'block number');
  return `0x${value.toString(16)}`;
}

export function chunkWindow(window: BlockWindow, chunkSize = 1000): BlockWindow[] {
  requireSafeInteger(window.fromBlock, 'from block');
  requireSafeInteger(window.toBlock, 'to block');
  if (!Number.isSafeInteger(chunkSize) || chunkSize <= 0) {
    throw new FilterError('chunk size must be a positive safe integer');
  }
  if (window.fromBlock > window.toBlock) {
    throw new FilterError('from block must not exceed to block');
  }
  const chunks: BlockWindow[] = [];
  for (let start = window.fromBlock; start <= window.toBlock; start += chunkSize) {
    const end = Math.min(start + chunkSize - 1, window.toBlock);
    chunks.push({ fromBlock: start, toBlock: end });
  }
  return chunks;
}

export function normalizeTopic(input: string): string {
  if (!TOPIC_PATTERN.test(input)) {
    throw new FilterError(`topic must be 0x-prefixed hex, received ${input}`);
  }
  const hex = input.slice(2).toLowerCase();
  if (hex.length > 64) {
    throw new FilterError('topic must not exceed 32 bytes');
  }
  return `0x${hex.padEnd(64, '0')}`;
}

export function buildFilters(
  window: BlockWindow,
  topics: string[],
  chunkSize = 1000,
): LogFilter[] {
  const normalizedTopics = topics.map(normalizeTopic);
  return chunkWindow(window, chunkSize).map((chunk) => {
    const filter: LogFilter = {
      fromBlock: toQuantity(chunk.fromBlock),
      toBlock: toQuantity(chunk.toBlock),
    };
    if (normalizedTopics.length > 0) {
      filter.topics = [...normalizedTopics];
    }
    return filter;
  });
}

export function formatFilters(filters: LogFilter[], asJson = false): string {
  if (asJson) {
    return JSON.stringify(filters, null, 2);
  }
  return filters.map((filter) => JSON.stringify(filter)).join(NEWLINE);
}
