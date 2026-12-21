// src/lib/uri.ts
import type { ChainKey } from './chains';

/**
 * Prefix `scheme:` unless the address already carries exactly that scheme.
 * Schemes are case-insensitive (RFC 3986 section 3.1), so the check ignores
 * case. A prefixed address is returned unchanged rather than re-cased, because
 * CashAddr rejects mixed-case addresses ("BITCOINCASH:Q..." must stay upper).
 */
function withScheme(scheme: string, address: string): string {
  const prefix = `${scheme}:`;
  return address.slice(0, prefix.length).toLowerCase() === prefix
    ? address
    : `${prefix}${address}`;
}

/**
 * Minimal, reliable payment URI generator.
 * Keeps things simple for launch. Wallets will still open and
 * pre-fill the address. You can extend to EIP-681 / SPL later.
 */
export function buildUri(chain: ChainKey, address: string, asset?: string): string {
  switch (chain) {
    case 'btc': {
      // For BRC-20 like ORDI/DOG we still use standard bitcoin: URI.
      return withScheme('bitcoin', address);
    }
    case 'bch': {
      return withScheme('bitcoincash', address);
    }
    case 'bsv': {
      // Commonly recognized by compatible wallets
      return withScheme('bitcoinsv', address);
    }
    case 'sol': {
      // Basic solana: address URI. (SPL token-aware links can be added later.)
      return withScheme('solana', address);
    }
    case 'eth':
    case 'base':
    case 'polygon':
    case 'arbitrum': {
      // Simple ethereum-style deep link. (You can upgrade to EIP-681 later.)
      return withScheme('ethereum', address);
    }
    default: {
      // Fallback to raw address as last resort (shouldn't happen if ChainKey is correct)
      return address;
    }
  }
}

export default buildUri;
