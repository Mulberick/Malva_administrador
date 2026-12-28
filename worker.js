/**
 * Cloudflare Worker para MALVA:
 * - Sirve los archivos estáticos de ./dist (Vite + React PWA).
 * - Expone /api/push/public-key y /api/push/notify para Web Push (VAPID ES256 + RFC 8291 aes128gcm)
 *   usando únicamente Web Crypto API (sin dependencias externas).
 */

function b64UrlToBytes(b64) {
  const pad = '='.repeat((4 - (b64.length % 4)) % 4);
  const str = atob((b64 + pad).replace(/-/g, '+').replace(/_/g, '/'));
  const out = new Uint8Array(str.length);
  for (let i = 0; i < str.length; i++) out[i] = str.charCodeAt(i);
  return out;
}

function bytesToB64Url(bytes) {
  let bin = '';
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function concatBytes(...arrays) {
  const total = arrays.reduce((s, a) => s + a.length, 0);
  const out = new Uint8Array(total);
  let offset = 0;
  for (const a of arrays) {
    out.set(a, offset);
    offset += a.length;
  }
  return out;
}

async function hkdf(salt, ikm, info, length) {
  const key = await crypto.subtle.importKey('raw', ikm, { name: 'HKDF' }, false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits(
    { name: 'HKDF', hash: 'SHA-256', salt, info },
    key,
    length * 8
  );
  return new Uint8Array(bits);
}

async function encryptWebPushPayload(plaintext, p256dhB64, authB64) {
  const clientPubBytes = b64UrlToBytes(p256dhB64);
  const authSecret = b64UrlToBytes(authB64);
  const salt = crypto.getRandomValues(new Uint8Array(16));

  const serverKeyPair = await crypto.subtle.generateKey(
    { name: 'ECDH', namedCurve: 'P-256' },
    true,
    ['deriveBits']
  );
  const serverPubBytes = new Uint8Array(
    await crypto.subtle.exportKey('raw', serverKeyPair.publicKey)
  );
  const clientPubKey = await crypto.subtle.importKey(
    'raw',
    clientPubBytes,
    { name: 'ECDH', namedCurve: 'P-256' },
    false,
    []
  );
  const sharedSecret = new Uint8Array(
    await crypto.subtle.deriveBits(
      { name: 'ECDH', public: clientPubKey },
      serverKeyPair.privateKey,
      256
    )
  );

  const te = new TextEncoder();
  const keyInfo = concatBytes(
    te.encode('WebPush: info\0'),
    clientPubBytes,
    serverPubBytes
  );
  const ikm = await hkdf(authSecret, sharedSecret, keyInfo, 32);
  const cek = await hkdf(salt, ikm, te.encode('Content-Encoding: aes128gcm\0'), 16);
  const nonce = await hkdf(salt, ikm, te.encode('Content-Encoding: nonce\0'), 12);

  const aesKey = await crypto.subtle.importKey('raw', cek, { name: 'AES-GCM' }, false, ['encrypt']);
  const paddedPlaintext = concatBytes(te.encode(plaintext), new Uint8Array([2]));
  const ciphertext = new Uint8Array(
    await crypto.subtle.encrypt({ name: 'AES-GCM', iv: nonce }, aesKey, paddedPlaintext)
  );

  // Header RFC 8291: salt(16) || rs(4) || idlen(1) || keyid(65)
  const rs = new Uint8Array(4);
  new DataView(rs.buffer).setUint32(0, 4096, false);
  const header = concatBytes(salt, rs, new Uint8Array([serverPubBytes.length]), serverPubBytes);
  return concatBytes(header, ciphertext);
}

async function createVapidJwt(endpoint, publicKeyB64, privateKeyB64, subject) {
  const origin = new URL(endpoint).origin;
  const header = bytesToB64Url(new TextEncoder().encode(JSON.stringify({ typ: 'JWT', alg: 'ES256' })));
  const exp = Math.floor(Date.now() / 1000) + 12 * 60 * 60;
  const claims = bytesToB64Url(
    new TextEncoder().encode(JSON.stringify({ aud: origin, exp, sub: subject || 'mailto:malva@example.com' }))
  );
  const signingInput = `${header}.${claims}`;

  const pubBytes = b64UrlToBytes(publicKeyB64);
  const x = bytesToB64Url(pubBytes.slice(1, 33));
  const y = bytesToB64Url(pubBytes.slice(33, 65));

  const jwk = { kty: 'EC', crv: 'P-256', x, y, d: privateKeyB64 };
  const key = await crypto.subtle.importKey(
    'jwk',
    jwk,
    { name: 'ECDSA', namedCurve: 'P-256' },
    false,
    ['sign']
  );
  const sig = new Uint8Array(
    await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, new TextEncoder().encode(signingInput))
  );
  return `${signingInput}.${bytesToB64Url(sig)}`;
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === '/api/push/public-key' && request.method === 'GET') {
      if (!env.VAPID_PUBLIC_KEY) {
        return Response.json({ ok: false, configured: false }, { status: 200 });
      }
      return Response.json({ ok: true, publicKey: env.VAPID_PUBLIC_KEY });
    }

    if (url.pathname === '/api/push/notify' && request.method === 'POST') {
      if (!env.VAPID_PUBLIC_KEY || !env.VAPID_PRIVATE_KEY) {
        return Response.json({ ok: false, error: 'Llaves VAPID no configuradas.' }, { status: 200 });
      }
      try {
        const body = await request.json();
        const subs = Array.isArray(body.subscriptions) ? body.subscriptions : [];
        const payloadStr = JSON.stringify({
          title: body.title || 'MALVA · Nuevo pedido',
          body: body.body || '',
          url: body.url || '/',
        });

        const results = await Promise.all(
          subs.map(async (sub) => {
            if (!sub?.endpoint || !sub?.p256dh || !sub?.auth) return { ok: false };
            try {
              const jwt = await createVapidJwt(
                sub.endpoint,
                env.VAPID_PUBLIC_KEY,
                env.VAPID_PRIVATE_KEY,
                env.VAPID_SUBJECT
              );
              const encrypted = await encryptWebPushPayload(payloadStr, sub.p256dh, sub.auth);
              const res = await fetch(sub.endpoint, {
                method: 'POST',
                headers: {
                  'Content-Type': 'application/octet-stream',
                  'Content-Encoding': 'aes128gcm',
                  TTL: '86400',
                  Authorization: `vapid t=${jwt}, k=${env.VAPID_PUBLIC_KEY}`,
                },
                body: encrypted,
              });
              return { endpoint: sub.endpoint, status: res.status, ok: res.ok };
            } catch (err) {
              return { endpoint: sub.endpoint, ok: false, error: err.message };
            }
          })
        );
        return Response.json({ ok: true, sent: results.filter((r) => r.ok).length, results });
      } catch (err) {
        return Response.json({ ok: false, error: err.message }, { status: 400 });
      }
    }

    return env.ASSETS.fetch(request);
  },
};
