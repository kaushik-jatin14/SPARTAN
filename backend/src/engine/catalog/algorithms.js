'use strict';

/**
 * SPARTAN algorithm catalog — v0.1
 *
 * A deliberately small, hand-curated set of well-known cryptographic
 * primitives used to demonstrate the local detection layer. This is NOT a
 * comprehensive cryptographic database; entries are chosen so severity
 * choices are easy to defend in a university evaluation.
 *
 * Each entry shape:
 *   {
 *     algorithm:      string,    // canonical lookup key
 *     category:       'symmetric' | 'asymmetric' | 'hash' | 'kdf' | 'mac' | 'other',
 *     status:         'recommended' | 'acceptable' | 'legacy' | 'broken',
 *     severity:       'critical' | 'high' | 'medium' | 'low' | 'info',
 *     family:         string,    // algorithm family (e.g. 'RSA', 'AES', 'SHA-2')
 *     keySize:        number | null,  // effective key size in bits, or null if not applicable
 *     quantumRisk:    'safe' | 'reduced' | 'vulnerable' | 'unknown',
 *                              // quantum-readiness classification
 *     classicalRisk:  'critical' | 'high' | 'medium' | 'low' | 'info',
 *                              // pre-quantum risk level (kept in sync with severity for v0.1)
 *     description:    string,
 *     recommendation: string
 *   }
 *
 * Entries are deep-frozen so consumers cannot mutate the canonical catalog.
 * Lookup goes through an O(1)-average hash map (`Map`) built once at module
 * load and exposed via `lookup(name)`.
 *
 * Severity choices (defensible for v0.1):
 *   - RSA-1024  -> critical  (1024-bit RSA is below current 2048 minimums;
 *                             factoring/cert advisories apply)
 *   - MD5       -> critical  (trivially collidable, broken in practice)
 *   - SHA-1     -> high      (chosen-prefix collisions exist; deprecated)
 *   - 3DES      -> high      (Sweet32; NIST withdrawn since 2023)
 *   - RSA-2048  -> low       (still NIST-acceptable; flagged to plan migration)
 *   - AES-128   -> info      (strong, current recommendation)
 *   - AES-256   -> info      (strong, current recommendation)
 *   - SHA-256   -> info      (strong, current recommendation)
 */

const ENTRIES = Object.freeze([
  Object.freeze({
    algorithm: 'RSA-1024',
    category: 'asymmetric',
    status: 'broken',
    severity: 'critical',
    family: 'RSA',
    keySize: 1024,
    quantumRisk: 'vulnerable',
    classicalRisk: 'critical',
    description:
      '1024-bit RSA modulus. Below current 2048-bit minimum and considered weak against state-level and well-resourced attackers.',
    recommendation:
      'Replace with RSA-2048 or larger, or migrate to ECDSA / Ed25519 / a post-quantum-capable scheme where appropriate.',
  }),
  Object.freeze({
    algorithm: 'RSA-2048',
    category: 'asymmetric',
    status: 'acceptable',
    severity: 'low',
    family: 'RSA',
    keySize: 2048,
    quantumRisk: 'vulnerable',
    classicalRisk: 'low',
    description: '2048-bit RSA modulus. NIST-acceptable through ~2030.',
    recommendation:
      'Acceptable today, but plan a migration to RSA-3072+ or to a post-quantum-capable scheme before 2030.',
  }),
  Object.freeze({
    algorithm: 'AES-128',
    category: 'symmetric',
    status: 'recommended',
    severity: 'info',
    family: 'AES',
    keySize: 128,
    quantumRisk: 'reduced',
    classicalRisk: 'info',
    description: 'AES with a 128-bit key. Approved by NIST; no practical attacks known.',
    recommendation: 'Continue using AES-128 (or AES-256 where higher margin is desired).',
  }),
  Object.freeze({
    algorithm: 'AES-256',
    category: 'symmetric',
    status: 'recommended',
    severity: 'info',
    family: 'AES',
    keySize: 256,
    quantumRisk: 'reduced',
    classicalRisk: 'info',
    description: 'AES with a 256-bit key. Approved by NIST; no practical attacks known.',
    recommendation: 'Continue using AES-256.',
  }),
  Object.freeze({
    algorithm: 'SHA-1',
    category: 'hash',
    status: 'broken',
    severity: 'high',
    family: 'SHA-1',
    keySize: 160,
    quantumRisk: 'vulnerable',
    classicalRisk: 'high',
    description:
      'SHA-1 hash. Practical collision attacks (SHAttered, 2017) make it unsuitable for digital signatures and certificate integrity.',
    recommendation: 'Migrate to SHA-256 or SHA-3 family.',
  }),
  Object.freeze({
    algorithm: 'SHA-256',
    category: 'hash',
    status: 'recommended',
    severity: 'info',
    family: 'SHA-2',
    keySize: 256,
    quantumRisk: 'reduced',
    classicalRisk: 'info',
    description:
      'SHA-256, part of the SHA-2 family. Currently considered secure for general-purpose hashing.',
    recommendation: 'Continue using SHA-256 (or SHA-3 / BLAKE2 where appropriate).',
  }),
  Object.freeze({
    algorithm: 'MD5',
    category: 'hash',
    status: 'broken',
    severity: 'critical',
    family: 'MD5',
    keySize: 128,
    quantumRisk: 'vulnerable',
    classicalRisk: 'critical',
    description:
      'MD5 message digest. Trivially collidable and unsuitable for any integrity or authentication purpose.',
    recommendation: 'Replace immediately with SHA-256 or SHA-3.',
  }),
  Object.freeze({
    algorithm: '3DES',
    category: 'symmetric',
    status: 'broken',
    severity: 'high',
    family: '3DES',
    keySize: 168,
    quantumRisk: 'vulnerable',
    classicalRisk: 'high',
    description:
      'Triple DES (3DES / TDEA). Vulnerable to Sweet32 birthday attacks; NIST formally withdrew it in 2023.',
    recommendation: 'Replace with AES-128 or AES-256.',
  }),
]);

// Hash map (Map<string, frozen entry>) for O(1) average-case lookup.
const _index = new Map();
for (const entry of ENTRIES) _index.set(entry.algorithm, entry);

// Public read-only view. We don't expose _index directly because callers
// could otherwise call .set() / .clear() on it.
function entries() {
  return ENTRIES.slice();
}

function size() {
  return _index.size;
}

function has(name) {
  return _index.has(name);
}

function lookup(name) {
  if (typeof name !== 'string' || name.length === 0) return null;
  return _index.get(name) || null;
}

module.exports = { entries, size, has, lookup };
