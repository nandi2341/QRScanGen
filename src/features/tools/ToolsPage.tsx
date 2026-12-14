import React, { useState } from 'react';
import CryptoJS from 'crypto-js';
import { Lock, Unlock, Hash, Code, GitCompare, ArrowRightLeft, Copy, Check } from 'lucide-react';

const PBKDF2_ITERATIONS = 600_000;
const ENCRYPTION_FORMAT = 'QRSAFE1';

const toArrayBuffer = (bytes: Uint8Array): ArrayBuffer => {
  const buffer = new ArrayBuffer(bytes.byteLength);
  new Uint8Array(buffer).set(bytes);
  return buffer;
};

const encodeBase64Url = (bytes: Uint8Array): string => {
  let binary = '';
  bytes.forEach((byte) => {
    binary += String.fromCharCode(byte);
  });
  return btoa(binary).replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_');
};

const decodeBase64Url = (value: string): Uint8Array => {
  if (!/^[A-Za-z0-9_-]+$/.test(value)) {
    throw new Error('Encrypted data has an invalid format.');
  }
  const base64 = value.replace(/-/g, '+').replace(/_/g, '/');
  const padded = base64.padEnd(Math.ceil(base64.length / 4) * 4, '=');
  return Uint8Array.from(atob(padded), (character) => character.charCodeAt(0));
};

const deriveEncryptionKey = async (passphrase: string, salt: Uint8Array, usage: KeyUsage[]): Promise<CryptoKey> => {
  if (!globalThis.crypto?.subtle) {
    throw new Error('Secure encryption is unavailable in this browser context. Open the app over HTTPS.');
  }
  const material = await crypto.subtle.importKey(
    'raw',
    toArrayBuffer(new TextEncoder().encode(passphrase)),
    'PBKDF2',
    false,
    ['deriveKey']
  );
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt: toArrayBuffer(salt), iterations: PBKDF2_ITERATIONS, hash: 'SHA-256' },
    material,
    { name: 'AES-GCM', length: 256 },
    false,
    usage
  );
};

export const ToolsPage: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'encode' | 'crypto' | 'compare'>('encode');

  // Encoders/Decoders State
  const [encodeInput, setEncodeInput] = useState('');
  const [encodeMode, setEncodeMode] = useState<'base64' | 'url' | 'hex' | 'binary' | 'html'>('base64');
  const [encodeOutput, setEncodeOutput] = useState('');

  // Crypto State
  const [cryptoInput, setCryptoInput] = useState('');
  const [cryptoKey, setCryptoKey] = useState('');
  const [aesOutput, setAesOutput] = useState('');
  const [cryptoError, setCryptoError] = useState('');
  const [isCryptoBusy, setIsCryptoBusy] = useState(false);
  const [hashOutput, setHashOutput] = useState({ sha256: '', sha512: '', md5: '' });

  // Compare State
  const [compareA, setCompareA] = useState('');
  const [compareB, setCompareB] = useState('');

  const [copied, setCopied] = useState(false);

  // Encode / Decode Execution
  const handleEncode = () => {
    try {
      if (encodeMode === 'base64') setEncodeOutput(btoa(encodeInput));
      else if (encodeMode === 'url') setEncodeOutput(encodeURIComponent(encodeInput));
      else if (encodeMode === 'hex') setEncodeOutput(CryptoJS.enc.Hex.stringify(CryptoJS.enc.Utf8.parse(encodeInput)));
      else if (encodeMode === 'binary') setEncodeOutput(encodeInput.split('').map(c => c.charCodeAt(0).toString(2).padStart(8, '0')).join(' '));
      else if (encodeMode === 'html') setEncodeOutput(encodeInput.replace(/[\u00A0-\u9999<>&]/g, (i) => '&#' + i.charCodeAt(0) + ';'));
    } catch {
      setEncodeOutput('Encoding error');
    }
  };

  const handleDecode = () => {
    try {
      if (encodeMode === 'base64') setEncodeOutput(atob(encodeInput));
      else if (encodeMode === 'url') setEncodeOutput(decodeURIComponent(encodeInput));
      else if (encodeMode === 'hex') setEncodeOutput(CryptoJS.enc.Utf8.stringify(CryptoJS.enc.Hex.parse(encodeInput)));
      else if (encodeMode === 'binary') setEncodeOutput(encodeInput.split(' ').map(bin => String.fromCharCode(parseInt(bin, 2))).join(''));
      else if (encodeMode === 'html') setEncodeOutput(encodeInput);
    } catch {
      setEncodeOutput('Decoding error');
    }
  };

  // Encrypt / Decrypt
  const handleEncryptAES = async () => {
    if (!cryptoInput || !cryptoKey) {
      setCryptoError('Enter both the text and a passphrase before encrypting.');
      return;
    }

    setIsCryptoBusy(true);
    setCryptoError('');
    try {
      const salt = crypto.getRandomValues(new Uint8Array(16));
      const iv = crypto.getRandomValues(new Uint8Array(12));
      const key = await deriveEncryptionKey(cryptoKey, salt, ['encrypt']);
      const encrypted = await crypto.subtle.encrypt(
        {
          name: 'AES-GCM',
          iv: toArrayBuffer(iv),
          additionalData: toArrayBuffer(new TextEncoder().encode(ENCRYPTION_FORMAT))
        },
        key,
        toArrayBuffer(new TextEncoder().encode(cryptoInput))
      );
      setAesOutput([
        ENCRYPTION_FORMAT,
        encodeBase64Url(salt),
        encodeBase64Url(iv),
        encodeBase64Url(new Uint8Array(encrypted))
      ].join('.'));
    } catch (error) {
      setCryptoError(error instanceof Error ? error.message : 'Encryption failed. Please try again.');
    } finally {
      setIsCryptoBusy(false);
    }
  };

  const handleDecryptAES = async () => {
    if (!cryptoInput || !cryptoKey) {
      setCryptoError('Paste the encrypted data and enter its passphrase before decrypting.');
      return;
    }

    setIsCryptoBusy(true);
    setCryptoError('');
    try {
      const [format, encodedSalt, encodedIv, encodedCiphertext, ...extra] = cryptoInput.trim().split('.');
      if (format !== ENCRYPTION_FORMAT || !encodedSalt || !encodedIv || !encodedCiphertext || extra.length > 0) {
        throw new Error('Unsupported encrypted data. Expected a QRSAFE1 encrypted value.');
      }

      const salt = decodeBase64Url(encodedSalt);
      const iv = decodeBase64Url(encodedIv);
      const ciphertext = decodeBase64Url(encodedCiphertext);
      if (salt.length !== 16 || iv.length !== 12 || ciphertext.length < 16) {
        throw new Error('Encrypted data is incomplete or invalid.');
      }

      const key = await deriveEncryptionKey(cryptoKey, salt, ['decrypt']);
      const decrypted = await crypto.subtle.decrypt(
        {
          name: 'AES-GCM',
          iv: toArrayBuffer(iv),
          additionalData: toArrayBuffer(new TextEncoder().encode(ENCRYPTION_FORMAT))
        },
        key,
        toArrayBuffer(ciphertext)
      );
      setAesOutput(new TextDecoder().decode(decrypted));
    } catch {
      setCryptoError('Could not decrypt. Check the passphrase and make sure the encrypted data is complete.');
      setAesOutput('');
    } finally {
      setIsCryptoBusy(false);
    }
  };

  const handleGenerateHashes = () => {
    if (!cryptoInput) return;
    setHashOutput({
      sha256: CryptoJS.SHA256(cryptoInput).toString(),
      sha512: CryptoJS.SHA512(cryptoInput).toString(),
      md5: CryptoJS.MD5(cryptoInput).toString()
    });
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // Compare diff logic
  const hasCompareValues = compareA.length > 0 || compareB.length > 0;
  const isIdentical = hasCompareValues && compareA === compareB;

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      {/* Tab Switcher */}
      <div className="flex gap-2 p-1.5 glass-panel rounded-2xl border border-slate-800 max-w-md mx-auto">
        <button
          onClick={() => setActiveTab('encode')}
          className={`flex-1 py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
            activeTab === 'encode' ? 'bg-cyan-500 text-slate-950 shadow-md' : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <Code className="w-4 h-4" /> Encoders
        </button>

        <button
          onClick={() => setActiveTab('crypto')}
          className={`flex-1 py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
            activeTab === 'crypto' ? 'bg-cyan-500 text-slate-950 shadow-md' : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <Lock className="w-4 h-4" /> Encryption & Hashes
        </button>

        <button
          onClick={() => setActiveTab('compare')}
          className={`flex-1 py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
            activeTab === 'compare' ? 'bg-cyan-500 text-slate-950 shadow-md' : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <GitCompare className="w-4 h-4" /> QR Compare
        </button>
      </div>

      {/* Tab 1: Encoders/Decoders */}
      {activeTab === 'encode' && (
        <div className="glass-panel p-6 rounded-3xl border border-slate-800 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-slate-100 text-sm flex items-center gap-2">
              <Code className="w-4 h-4 text-cyan-400" /> Data Encoders & Decoders
            </h3>
            <select
              value={encodeMode}
              onChange={(e) => setEncodeMode(e.target.value as unknown as typeof encodeMode)}
              className="bg-slate-900 border border-slate-700 text-slate-200 text-xs rounded-xl px-3 py-1.5 focus:outline-none"
            >
              <option value="base64">Base64</option>
              <option value="url">URL Encoding</option>
              <option value="hex">Hexadecimal</option>
              <option value="binary">Binary</option>
              <option value="html">HTML Entities</option>
            </select>
          </div>

          <textarea
            rows={3}
            value={encodeInput}
            onChange={(e) => setEncodeInput(e.target.value)}
            placeholder="Enter input text..."
            className="w-full bg-slate-900 border border-slate-700 text-slate-200 text-xs rounded-xl p-3 focus:outline-none font-mono"
          />

          <div className="flex gap-2">
            <button
              onClick={handleEncode}
              className="flex-1 py-2.5 bg-cyan-600 hover:bg-cyan-500 text-white font-semibold text-xs rounded-xl transition-colors"
            >
              Encode
            </button>
            <button
              onClick={handleDecode}
              className="flex-1 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold text-xs rounded-xl transition-colors"
            >
              Decode
            </button>
          </div>

          {encodeOutput && (
            <div className="bg-slate-900/90 p-4 rounded-2xl border border-slate-800 space-y-2">
              <div className="flex justify-between items-center text-xs font-bold text-slate-400">
                <span>Result ({encodeMode.toUpperCase()})</span>
                <button onClick={() => copyToClipboard(encodeOutput)} className="text-cyan-400 hover:text-cyan-300">
                  {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                </button>
              </div>
              <p className="text-xs text-slate-200 font-mono break-all">{encodeOutput}</p>
            </div>
          )}
        </div>
      )}

      {/* Tab 2: AES & Hashes */}
      {activeTab === 'crypto' && (
        <div className="glass-panel p-6 rounded-3xl border border-slate-800 space-y-4" aria-busy={isCryptoBusy}>
          <h3 className="font-bold text-slate-100 text-sm flex items-center gap-2">
            <Lock className="w-4 h-4 text-cyan-400" /> Encryption & Hashing
          </h3>
          <p className="text-xs leading-5 text-slate-400">
            Encryption runs in your browser using AES-256-GCM and PBKDF2-SHA-256. Keep your passphrase safe; it cannot be recovered.
          </p>

          <textarea
            rows={2}
            value={cryptoInput}
            onChange={(e) => setCryptoInput(e.target.value)}
            placeholder="Text to encrypt, or paste a QRSAFE1 value to decrypt..."
            aria-label="Text to encrypt or encrypted data to decrypt"
            className="w-full bg-slate-900 border border-slate-700 text-slate-200 text-xs rounded-xl p-3 focus:outline-none font-mono"
          />

          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              type="password"
              placeholder="Passphrase"
              value={cryptoKey}
              onChange={(e) => setCryptoKey(e.target.value)}
              aria-label="Encryption passphrase"
              autoComplete="new-password"
              className="flex-1 bg-slate-900 border border-slate-700 text-slate-200 text-xs rounded-xl px-3 py-2 focus:outline-none font-mono"
            />
            <button
              onClick={handleEncryptAES}
              disabled={isCryptoBusy}
              className="px-4 py-2 bg-cyan-600 hover:bg-cyan-500 text-white font-semibold text-xs rounded-xl flex items-center justify-center gap-1 disabled:cursor-wait disabled:opacity-60"
            >
              <Lock className="w-3.5 h-3.5" /> Encrypt
            </button>
            <button
              onClick={handleDecryptAES}
              disabled={isCryptoBusy}
              className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold text-xs rounded-xl flex items-center justify-center gap-1 disabled:cursor-wait disabled:opacity-60"
            >
              <Unlock className="w-3.5 h-3.5" /> Decrypt
            </button>
          </div>

          {isCryptoBusy && <p role="status" className="text-xs text-cyan-300">Deriving key securely…</p>}
          {cryptoError && <p role="alert" className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">{cryptoError}</p>}

          {aesOutput && (
            <div className="bg-slate-900 p-4 rounded-2xl border border-slate-800 space-y-1">
              <span className="text-[10px] font-bold text-cyan-400 uppercase">Result</span>
              <p className="text-xs text-slate-200 font-mono break-all">{aesOutput}</p>
            </div>
          )}

          <div className="pt-3 border-t border-slate-800 space-y-3">
            <button
              onClick={handleGenerateHashes}
              className="w-full py-2 bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 font-semibold text-xs rounded-xl flex items-center justify-center gap-2"
            >
              <Hash className="w-4 h-4 text-cyan-400" /> Calculate SHA-256 / SHA-512 / MD5
            </button>

            {hashOutput.sha256 && (
              <div className="bg-slate-900 p-4 rounded-2xl border border-slate-800 space-y-2 text-xs font-mono">
                <div>
                  <span className="text-[10px] font-bold text-slate-400 block">SHA-256</span>
                  <p className="text-slate-200 break-all">{hashOutput.sha256}</p>
                </div>
                <div>
                  <span className="text-[10px] font-bold text-slate-400 block">SHA-512</span>
                  <p className="text-slate-200 break-all">{hashOutput.sha512}</p>
                </div>
                <div>
                  <span className="text-[10px] font-bold text-amber-400 block">MD5 · legacy only, not for security</span>
                  <p className="text-slate-200 break-all">{hashOutput.md5}</p>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Tab 3: QR Compare Tool */}
      {activeTab === 'compare' && (
        <div className="glass-panel p-6 rounded-3xl border border-slate-800 space-y-4">
          <h3 className="font-bold text-slate-100 text-sm flex items-center gap-2">
            <GitCompare className="w-4 h-4 text-cyan-400" /> QR Code Side-by-Side Comparator
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-400">Entry A</label>
              <textarea
                rows={4}
                value={compareA}
                onChange={(e) => setCompareA(e.target.value)}
                className="w-full bg-slate-900 border border-slate-700 text-slate-200 text-xs rounded-xl p-3 focus:outline-none font-mono"
              />
            </div>

            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-400">Entry B</label>
              <textarea
                rows={4}
                value={compareB}
                onChange={(e) => setCompareB(e.target.value)}
                className="w-full bg-slate-900 border border-slate-700 text-slate-200 text-xs rounded-xl p-3 focus:outline-none font-mono"
              />
            </div>
          </div>

          <div className={`p-4 rounded-2xl border text-center font-bold text-sm flex items-center justify-center gap-2 ${
            !hasCompareValues ? 'bg-slate-900 text-slate-400 border-slate-800' : isIdentical ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30' : 'bg-amber-500/10 text-amber-400 border-amber-500/30'
          }`}>
            <ArrowRightLeft className="w-5 h-5" />
            <span>{!hasCompareValues ? 'Enter two values to compare' : isIdentical ? 'Entries match' : 'Entries are different'}</span>
          </div>
        </div>
      )}
    </div>
  );
};

export default ToolsPage;
