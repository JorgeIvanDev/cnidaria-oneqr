// tests/uri.test.mjs
// Zero-install regression and characterization tests for src/lib/uri.ts.
// Run: npm test  (= node --test "tests/**/*.test.mjs"; Node >= 22.18, zero installs).
// Plain .mjs on purpose: tsconfig.json includes **/*.ts and has no
// allowImportingTsExtensions, so a .ts test importing '../src/lib/uri.ts' would be
// type-checked by `next build` and fail with TS5097. Node imports uri.ts itself
// through built-in type stripping.
//
// uri.ts builds the payment links donors tap. It is trust-critical: a wrong
// URI fails in the wallet or points value at the wrong place. These tests pin
// the current behavior so any change to it is deliberate and reviewed.
import { test } from 'node:test';
import assert from 'node:assert/strict';

import { buildUri } from '../src/lib/uri.ts';

/** Every ChainKey and the URI scheme it maps to today. */
// Must stay in sync with the ChainKey union in src/lib/chains.ts.
const SCHEMES = {
  btc: 'bitcoin',
  bsv: 'bitcoinsv',
  bch: 'bitcoincash',
  eth: 'ethereum',
  base: 'ethereum',
  polygon: 'ethereum',
  arbitrum: 'ethereum',
  sol: 'solana',
};

// The placeholder addresses from the hard-coded fallback in src/lib/db.ts.
const SAMPLE = {
  btc: 'bc1qEXAMPLEmikebtc',
  bsv: '1EXAMPLEmikebsv',
  bch: 'qEXAMPLEmikebch',
  eth: '0xAbCDEF...ETH',
  base: '0xAbCDEF...ETH',
  polygon: '0xAbCDEF...ETH',
  arbitrum: '0xAbCDEF...ETH',
  sol: '9xyEXAMPLEmikesol',
};

const CHAINS = Object.keys(SCHEMES);

// ---------------------------------------------------------------------------
// Characterization: scheme per chain (current behavior, must not change)
// ---------------------------------------------------------------------------

for (const chain of CHAINS) {
  test(`${chain}: bare address gets the ${SCHEMES[chain]}: scheme`, () => {
    assert.equal(buildUri(chain, SAMPLE[chain]), `${SCHEMES[chain]}:${SAMPLE[chain]}`);
  });
}

test('exact URIs for the bare fallback addresses in db.ts', () => {
  assert.equal(buildUri('btc', 'bc1qEXAMPLEmikebtc'), 'bitcoin:bc1qEXAMPLEmikebtc');
  assert.equal(buildUri('bsv', '1EXAMPLEmikebsv'), 'bitcoinsv:1EXAMPLEmikebsv');
  assert.equal(buildUri('eth', '0xAbCDEF...ETH'), 'ethereum:0xAbCDEF...ETH');
  assert.equal(buildUri('sol', '9xyEXAMPLEmikesol'), 'solana:9xyEXAMPLEmikesol');
});

test('EVM chains share the ethereum: scheme with no chain id (EIP-681 @chainId not emitted)', () => {
  const addr = '0x1111111111111111111111111111111111111111';
  const expected = `ethereum:${addr}`;
  for (const chain of ['eth', 'base', 'polygon', 'arbitrum']) {
    const uri = buildUri(chain, addr);
    assert.equal(uri, expected, chain);
    assert.ok(!uri.includes('@'), `${chain} must not carry a chain id today`);
  }
});

test('asset is ignored today: the URI is identical with or without it', () => {
  const cases = [
    ['eth', '0xAbCDEF...ETH', 'USDC'],
    ['eth', '0xAbCDEF...ETH', 'USDT'],
    ['sol', '9xyEXAMPLEmikesol', 'USDC'],
    ['sol', '9xyEXAMPLEmikesol', 'USDT'],
    ['btc', 'bc1qEXAMPLEmikebtc', 'ORDI'],
    ['btc', 'bc1qEXAMPLEmikebtc', 'DOG'],
    ['base', '0xAbCDEF...ETH', 'usdc'],
    ['bch', 'qEXAMPLEmikebch', 'anything'],
  ];
  for (const [chain, addr, asset] of cases) {
    assert.equal(buildUri(chain, addr, asset), buildUri(chain, addr), `${chain}/${asset}`);
    assert.equal(buildUri(chain, addr, asset), `${SCHEMES[chain]}:${addr}`, `${chain}/${asset}`);
  }
});

test('no query string (amount, label, token) is added today', () => {
  for (const chain of CHAINS) {
    assert.ok(!buildUri(chain, SAMPLE[chain], 'USDC').includes('?'), chain);
  }
});

test('the address is passed through verbatim: no trimming, no case change, no validation', () => {
  assert.equal(buildUri('btc', ' bc1qABC '), 'bitcoin: bc1qABC ');
  assert.equal(buildUri('eth', '0xAbCdEf'), 'ethereum:0xAbCdEf');
  assert.equal(buildUri('sol', ''), 'solana:');
});

test('an address with a different chain\'s scheme is not rewritten (wrong-chain input is out of scope)', () => {
  // btc's scheme "bitcoin:" is a prefix of "bitcoincash:", so this also guards
  // against a naive startsWith check stripping the wrong scheme.
  assert.equal(buildUri('btc', 'bitcoincash:qEXAMPLE'), 'bitcoin:bitcoincash:qEXAMPLE');
  assert.equal(buildUri('bch', 'bitcoin:bc1qEXAMPLE'), 'bitcoincash:bitcoin:bc1qEXAMPLE');
  assert.equal(buildUri('bsv', 'bitcoin:1EXAMPLE'), 'bitcoinsv:bitcoin:1EXAMPLE');
});

test('unknown chain key falls back to the raw address', () => {
  assert.equal(buildUri('doge', 'DEXAMPLE'), 'DEXAMPLE');
});

test('default export is the same function', async () => {
  const mod = await import('../src/lib/uri.ts');
  assert.equal(mod.default, buildUri);
});

// ---------------------------------------------------------------------------
// Regression: an address already carrying its scheme gets exactly one prefix
// ---------------------------------------------------------------------------

test('REGRESSION: db.ts fallback bch address "bitcoincash:q..." yields exactly one prefix', () => {
  assert.equal(
    buildUri('bch', 'bitcoincash:qEXAMPLEmikebch'),
    'bitcoincash:qEXAMPLEmikebch',
  );
});

for (const chain of CHAINS) {
  test(`REGRESSION: ${chain} address already prefixed with ${SCHEMES[chain]}: is not doubled`, () => {
    const prefixed = `${SCHEMES[chain]}:${SAMPLE[chain]}`;
    const uri = buildUri(chain, prefixed);
    assert.equal(uri, prefixed);
    assert.equal(uri.split(':').length, 2, `exactly one scheme in ${uri}`);
  });
}

test('REGRESSION: scheme match is case-insensitive (RFC 3986) and the input is returned unchanged', () => {
  // All-uppercase CashAddr/BIP21 URIs are common in QR codes (alphanumeric mode).
  // Returning the input unchanged avoids producing a mixed-case address.
  assert.equal(buildUri('bch', 'BITCOINCASH:QEXAMPLEMIKEBCH'), 'BITCOINCASH:QEXAMPLEMIKEBCH');
  assert.equal(buildUri('btc', 'BITCOIN:BC1QEXAMPLE'), 'BITCOIN:BC1QEXAMPLE');
  assert.equal(buildUri('bch', 'BitcoinCash:qEXAMPLE'), 'BitcoinCash:qEXAMPLE');
});

test('REGRESSION: prefixed address keeps its own query string unchanged', () => {
  assert.equal(
    buildUri('bch', 'bitcoincash:qEXAMPLE?amount=0.1'),
    'bitcoincash:qEXAMPLE?amount=0.1',
  );
});
