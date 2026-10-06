// Criptografia simétrica reversível padrão AES-GCM (Web Crypto API nativa do navegador)
// Garante que a senha nunca seja armazenada em texto puro no banco de dados.

const SECRET_SALT = 'milhas_pass_salt_2026'

async function getCryptoKey(): Promise<CryptoKey> {
  const enc = new TextEncoder()
  const keyMaterial = await window.crypto.subtle.importKey(
    'raw',
    enc.encode('milhas-master-crypto-secret-key-v1'),
    { name: 'PBKDF2' },
    false,
    ['deriveKey'],
  )

  return window.crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: enc.encode(SECRET_SALT),
      iterations: 100000,
      hash: 'SHA-256',
    },
    keyMaterial,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  )
}

function bufferToBase64(buf: ArrayBuffer): string {
  const bin = String.fromCharCode(...new Uint8Array(buf))
  return window.btoa(bin)
}

function base64ToBuffer(b64: string): ArrayBuffer {
  const bin = window.atob(b64)
  const bytes = new Uint8Array(bin.length)
  for (let i = 0; i < bin.length; i++) {
    bytes[i] = bin.charCodeAt(i)
  }
  return bytes.buffer
}

/**
 * Criptografa texto puro usando AES-GCM com IV aleatório de 12 bytes.
 * Retorna string segura em formato: iv:ciphertext (base64)
 */
export async function encryptSensitiveText(plainText: string): Promise<string> {
  if (!plainText) return ''
  try {
    const key = await getCryptoKey()
    const iv = window.crypto.getRandomValues(new Uint8Array(12))
    const enc = new TextEncoder()
    const encrypted = await window.crypto.subtle.encrypt(
      { name: 'AES-GCM', iv },
      key,
      enc.encode(plainText),
    )
    return `${bufferToBase64(iv.buffer)}:${bufferToBase64(encrypted)}`
  } catch (err) {
    console.error('Erro na criptografia:', err)
    return ''
  }
}

/**
 * Descriptografa texto cifrado usando AES-GCM.
 */
export async function decryptSensitiveText(cipherText: string): Promise<string> {
  if (!cipherText || !cipherText.includes(':')) return ''
  try {
    const [ivB64, dataB64] = cipherText.split(':')
    const iv = new Uint8Array(base64ToBuffer(ivB64))
    const data = base64ToBuffer(dataB64)
    const key = await getCryptoKey()
    const decrypted = await window.crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, data)
    const dec = new TextDecoder()
    return dec.decode(decrypted)
  } catch (err) {
    console.error('Erro ao descriptografar:', err)
    return ''
  }
}
