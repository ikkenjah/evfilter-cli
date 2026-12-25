# evfilter-cli

`evfilter` turns a block window and a list of topic filters into `eth_getLogs` request objects. The intended use is exploratory analysis and batch backfills where a single window is too large for one RPC call.

## Motivation

- JSON-RPC providers often cap the block span or result count for `eth_getLogs`.
- Manual chunking invites off-by-one errors at chunk boundaries.
- Topic abbreviations are convenient in shell history but must be expanded before they reach an RPC endpoint.

## Behaviour

- A window is written as `FROM-TO`, inclusive on both ends.
- Windows are split into contiguous chunks; the default chunk size is 1000 blocks.
- Topic arguments accept `0x`-prefixed hex strings and right-pad short values to 32 bytes.
- Empty topic lists produce filters without a `topics` key.
- Invalid ranges, non-hex topics, and zero chunk sizes exit with status 2.

## Usage

```sh
node --experimental-strip-types src/cli.ts 18000000-18001000 --topic 0xdd --chunk 500
```

The default output is one JSON filter per line. Add `--json` to emit a single JSON array.

## Caveats

- The tool only builds filters; it does not perform RPC calls.
- Topic padding assumes the abbreviated value is a left-aligned prefix. For exact 32-byte topics, supply the full value.
- Chunk boundaries are inclusive, so adjacent chunks do not overlap.
- Invalid input exits with status 2; successful runs exit with status 0.

## Tests

```sh
npm test
```
