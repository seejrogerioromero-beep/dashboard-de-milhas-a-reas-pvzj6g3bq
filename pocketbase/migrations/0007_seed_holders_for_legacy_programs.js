migrate(
  (app) => {
    // Preencher titular nos programas que estão sem holder_name preenchido
    // Para termos exemplos realistas de titulares (ex: Rogério Romero e Camila Romero)
    try {
      var smiles = app.findFirstRecordByData('programs', 'slug', 'smiles')
      if (smiles && (!smiles.get('holder_name') || smiles.get('holder_name') === '')) {
        smiles.set('holder_name', 'Rogério Romero')
        smiles.set('loyalty_number', '109283746')
        app.save(smiles)
      }
    } catch (_) {}

    try {
      var latam = app.findFirstRecordByData('programs', 'slug', 'latam-pass')
      if (latam && (!latam.get('holder_name') || latam.get('holder_name') === '')) {
        latam.set('holder_name', 'Rogério Romero')
        latam.set('loyalty_number', '9988223311')
        app.save(latam)
      }
    } catch (_) {}

    try {
      var azul = app.findFirstRecordByData('programs', 'slug', 'tudoazul')
      if (azul && (!azul.get('holder_name') || azul.get('holder_name') === '')) {
        azul.set('holder_name', 'Camila Romero')
        azul.set('identity_doc', 'MG-18.765.432')
        azul.set('loyalty_number', 'AZ55443322')
        app.save(azul)
      }
    } catch (_) {}

    try {
      var azulFid = app.findFirstRecordByData('programs', 'slug', 'azul-fidelidade')
      if (azulFid && (!azulFid.get('holder_name') || azulFid.get('holder_name') === '')) {
        azulFid.set('holder_name', 'Camila Romero')
        azulFid.set('loyalty_number', 'AZ99001122')
        app.save(azulFid)
      }
    } catch (_) {}

    try {
      var avios = app.findFirstRecordByData('programs', 'slug', 'avios')
      if (avios && (!avios.get('holder_name') || avios.get('holder_name') === '')) {
        avios.set('holder_name', 'Camila Romero')
        avios.set('loyalty_number', 'AV88776655')
        app.save(avios)
      }
    } catch (_) {}

    try {
      var aa = app.findFirstRecordByData('programs', 'slug', 'aadvantage')
      if (aa && (!aa.get('holder_name') || aa.get('holder_name') === '')) {
        aa.set('holder_name', 'Rogério Romero')
        aa.set('loyalty_number', 'AA33445566')
        app.save(aa)
      }
    } catch (_) {}
  },
  () => {},
)
