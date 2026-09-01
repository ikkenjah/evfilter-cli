import { pathToFileURL } from 'node:url';
import { buildFilters, FilterError, formatFilters, parseWindow } from './filter.ts';

interface CliOptions {
  window: ReturnType<typeof parseWindow>;
  topics: string[];
  chunkSize: number;
  json: boolean;
}

export function usage(): string {
  return [
    'usage: evfilter FROM-TO [options]',
    '',
    'options:',
    '  --topic HEX    add a topic filter (repeatable)',
    '  --chunk N      blocks per eth_getLogs request (default: 1000)',
    '  --json         print one JSON array instead of one object per line',
    '  -h, --help     show this message',
  ].join(String.fromCharCode(10));
}

function parsePositiveInteger(raw: string, label: string): number {
  if (!/^[0-9]+$/.test(raw)) {
    throw new FilterError(`${label} must be a positive integer`);
  }
  const value = Number(raw);
  if (!Number.isSafeInteger(value) || value <= 0) {
    throw new FilterError(`${label} must be a positive safe integer`);
  }
  return value;
}

export function parseArgs(argv: string[]): CliOptions {
  let windowInput: string | undefined;
  const topics: string[] = [];
  let chunkSize = 1000;
  let json = false;

  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === '--topic') {
      const value = argv[index + 1];
      if (value === undefined) {
        throw new FilterError('--topic requires a value');
      }
      topics.push(value);
      index += 1;
      continue;
    }
    if (arg === '--chunk') {
      const value = argv[index + 1];
      if (value === undefined) {
        throw new FilterError('--chunk requires a value');
      }
      chunkSize = parsePositiveInteger(value, 'chunk size');
      index += 1;
      continue;
    }
    if (arg === '--json') {
      json = true;
      continue;
    }
    if (arg.startsWith('-')) {
      throw new FilterError(`unknown option ${arg}`);
    }
    if (windowInput !== undefined) {
      throw new FilterError('only one block window may be supplied');
    }
    windowInput = arg;
  }

  if (windowInput === undefined) {
    throw new FilterError('block window is required');
  }

  return {
    window: parseWindow(windowInput),
    topics,
    chunkSize,
    json,
  };
}

export function main(argv: string[] = process.argv.slice(2)): number {
  if (argv.includes('--help') || argv.includes('-h')) {
    console.log(usage());
    return 0;
  }
  try {
    const options = parseArgs(argv);
    const filters = buildFilters(options.window, options.topics, options.chunkSize);
    console.log(formatFilters(filters, options.json));
    return 0;
  } catch (error) {
    if (error instanceof FilterError) {
      console.error(`evfilter: ${error.message}`);
      return 2;
    }
    throw error;
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.exitCode = main();
}
