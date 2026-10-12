// Criptografia e descriptografia seguras delegadas ao backend do PocketBase via endpoints autenticados.
// A chave secreta NUNCA é exposta no bundle front-end do navegador.
import pb from '@/lib/pocketbase/client'

/**
 * Criptografa texto puro usando o backend seguro do PocketBase.
 */
export async function encryptSensitiveText(plainText: string): Promise<string> {
  if (!plainText) return ''
  try {
    const res = await pb.send<{ encrypted: string }>('/backend/v1/credentials/encrypt', {
      method: 'POST',
      body: { text: plainText },
    })
    return res?.encrypted || ''
  } catch (err) {
    console.error('Erro na criptografia remota:', err)
    return ''
  }
}

/**
 * Descriptografa texto cifrado usando o backend seguro do PocketBase.
 */
export async function decryptSensitiveText(cipherText: string): Promise<string> {
  if (!cipherText) return ''
  try {
    const res = await pb.send<{ plain: string }>('/backend/v1/credentials/decrypt', {
      method: 'POST',
      body: { encrypted: cipherText },
    })
    return res?.plain || ''
  } catch (err) {
    console.error('Erro ao descriptografar no servidor:', err)
    return ''
  }
}
