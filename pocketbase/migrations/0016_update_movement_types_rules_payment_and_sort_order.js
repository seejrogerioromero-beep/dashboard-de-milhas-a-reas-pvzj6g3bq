migrate(
  (app) => {
    // 1. Atualizar SelectField 'type' em transactions: nomad -> compra_milhas
    var txCol = app.findCollectionByNameOrId('transactions')

    // Salvar tipos existentes caso haja dados
    var existingTxs = []
    try {
      existingTxs = app.db().newQuery('SELECT id, type FROM transactions').all()
    } catch (_) {}

    if (txCol.fields.getByName('type')) {
      txCol.fields.removeByName('type')
    }
    txCol.fields.add(
      new SelectField({
        name: 'type',
        required: true,
        values: [
          'saldo_inicial',
          'voo',
          'clube',
          'cartao',
          'resgate',
          'reembolso',
          'compra_milhas',
          'outro',
        ],
        maxSelect: 1,
      }),
    )

    // 2. Adicionar campo 'rules' (regras da movimentação) em transactions se não existir
    if (!txCol.fields.getByName('rules')) {
      txCol.fields.add(
        new TextField({
          name: 'rules',
          required: false,
        }),
      )
    }

    // 3. Adicionar campo 'payment_method' (forma de pagamento) em transactions se não existir
    if (!txCol.fields.getByName('payment_method')) {
      txCol.fields.add(
        new SelectField({
          name: 'payment_method',
          required: false,
          values: ['cartao_credito', 'debito_conta', 'sem_custo', 'outro'],
          maxSelect: 1,
        }),
      )
    }

    app.save(txCol)

    // Migrar registros existentes com tipo 'nomad' para 'compra_milhas'
    for (var i = 0; i < existingTxs.length; i++) {
      var row = existingTxs[i]
      var currentType = row['type']
      if (currentType === 'nomad') {
        currentType = 'compra_milhas'
      }
      app
        .db()
        .newQuery('UPDATE transactions SET type = {:t} WHERE id = {:id}')
        .bind({ t: currentType, id: row['id'] })
        .execute()
    }

    // 4. Adicionar 'sort_order' em programs se não existir
    var progCol = app.findCollectionByNameOrId('programs')
    if (!progCol.fields.getByName('sort_order')) {
      progCol.fields.add(
        new NumberField({
          name: 'sort_order',
          required: false,
          onlyInt: true,
        }),
      )
    }
    app.save(progCol)

    // 5. Popular sort_order nos programas existentes de acordo com as regras:
    // Programas brasileiros de milhagem primeiro (Latam Pass, Smiles, Tudo Azul),
    // depois Livelo, depois Esfera, depois AAdvantage, e em seguida os demais.
    var allProgs = app.findRecordsByFilter('programs', "id != ''", '', 100, 0)

    function getProgramSortOrder(slug, name) {
      var s = (slug || '').toLowerCase().trim()
      var n = (name || '').toLowerCase().trim()

      if (s === 'latam-pass' || n.includes('latam')) return 10
      if (s === 'smiles' || n.includes('smiles')) return 20
      if (s === 'tudo-azul' || n.includes('azul')) return 30
      if (s === 'livelo' || n.includes('livelo')) return 40
      if (s === 'esfera' || n.includes('esfera')) return 50
      if (s === 'aadvantage' || n.includes('aadvantage') || n.includes('american')) return 60
      if (s === 'tap-miles-go' || n.includes('tap')) return 70
      if (s === 'iberia-plus' || n.includes('iberia')) return 80
      if (s === 'british' || n.includes('british')) return 90
      if (s === 'qatar' || n.includes('qatar')) return 100
      if (s === 'all-accor' || n.includes('accor')) return 110
      if (s === 'interloop' || n.includes('inter')) return 120
      return 999
    }

    for (var j = 0; j < allProgs.length; j++) {
      var p = allProgs[j]
      var order = getProgramSortOrder(p.getString('slug'), p.getString('name'))
      p.set('sort_order', order)
      app.save(p)
    }
  },
  (app) => {
    var progCol = app.findCollectionByNameOrId('programs')
    if (progCol.fields.getByName('sort_order')) {
      progCol.fields.removeByName('sort_order')
      app.save(progCol)
    }

    var txCol = app.findCollectionByNameOrId('transactions')
    if (txCol.fields.getByName('rules')) txCol.fields.removeByName('rules')
    if (txCol.fields.getByName('payment_method')) txCol.fields.removeByName('payment_method')
    if (txCol.fields.getByName('type')) txCol.fields.removeByName('type')
    txCol.fields.add(
      new SelectField({
        name: 'type',
        required: true,
        values: [
          'saldo_inicial',
          'voo',
          'clube',
          'cartao',
          'resgate',
          'reembolso',
          'nomad',
          'outro',
        ],
        maxSelect: 1,
      }),
    )
    app.save(txCol)
  },
)
