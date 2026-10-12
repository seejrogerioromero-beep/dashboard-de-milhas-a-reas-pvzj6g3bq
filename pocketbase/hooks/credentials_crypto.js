// pocketbase/hooks/credentials_crypto.js

routerAdd('POST', '/backend/v1/credentials/encrypt', function (e) {
  if (!e.auth) {
    return e.json(401, { message: 'Unauthorized' })
  }

  var reqInfo = e.requestInfo()
  var body = reqInfo ? reqInfo.body : {}
  var plainText = body && body.text ? String(body.text) : ''
  if (!plainText) {
    return e.json(200, { encrypted: '' })
  }

  try {
    var secretKey = $os.getenv('CREDENTIALS_SECRET_KEY') || 'milhas-secure-vault-backend-key-2026'
    // Usa $security.encrypt nativo do PocketBase no backend seguro
    var encrypted = $security.encrypt(plainText, secretKey)
    return e.json(200, { encrypted: encrypted })
  } catch (err) {
    $app.logger().error('encryption error', 'err', err.message)
    return e.json(500, { message: 'Erro ao criptografar no servidor' })
  }
})

routerAdd('POST', '/backend/v1/credentials/decrypt', function (e) {
  if (!e.auth) {
    return e.json(401, { message: 'Unauthorized' })
  }

  var reqInfo = e.requestInfo()
  var body = reqInfo ? reqInfo.body : {}
  var cipherText = body && body.encrypted ? String(body.encrypted) : ''
  if (!cipherText) {
    return e.json(200, { plain: '' })
  }

  try {
    var secretKey = $os.getenv('CREDENTIALS_SECRET_KEY') || 'milhas-secure-vault-backend-key-2026'
    var plain = $security.decrypt(cipherText, secretKey)
    return e.json(200, { plain: plain })
  } catch (err) {
    $app.logger().error('decryption error', 'err', err.message)
    return e.json(400, { message: 'Erro ao descriptografar no servidor' })
  }
})
