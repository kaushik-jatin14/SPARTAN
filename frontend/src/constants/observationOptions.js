// Local observation presets for the v0.1 demo.
//
// IMPORTANT: These are LABELED examples for a controlled local observation
// scan. They are NOT the result of any real network or TLS scan. Step 6
// explicitly forbids real network scanning; this list mirrors the v0.1
// algorithm catalog from the backend.
//
// "unknown" is included so users can see how the engine tags an algorithm
// it does not recognise.

export const SEVERITY_OPTIONS = [
  { id: 'critical', label: 'Critical' },
  { id: 'high', label: 'High' },
  { id: 'medium', label: 'Medium' },
  { id: 'low', label: 'Low' },
  { id: 'info', label: 'Info' },
];

export const OBSERVATION_PRESETS = [
  { algorithm: 'RSA-1024', label: 'RSA-1024 (broken)', hint: '1024-bit RSA modulus' },
  { algorithm: 'RSA-2048', label: 'RSA-2048 (acceptable)', hint: '2048-bit RSA modulus' },
  { algorithm: 'AES-128', label: 'AES-128 (recommended)', hint: 'AES with a 128-bit key' },
  { algorithm: 'AES-256', label: 'AES-256 (recommended)', hint: 'AES with a 256-bit key' },
  { algorithm: 'SHA-1', label: 'SHA-1 (broken)', hint: 'Hash function with known collisions' },
  { algorithm: 'SHA-256', label: 'SHA-256 (recommended)', hint: 'SHA-2 family hash' },
  { algorithm: 'MD5', label: 'MD5 (broken)', hint: 'Trivially collidable digest' },
  { algorithm: '3DES', label: '3DES (broken)', hint: 'Triple DES, withdrawn by NIST' },
  {
    algorithm: 'BLAKE3',
    label: 'BLAKE3 (unknown to v0.1)',
    hint: 'Demonstrates the unknown-algorithm path',
  },
];

export const DEFAULT_OBSERVATIONS = ['RSA-1024', 'AES-256', 'MD5'];
