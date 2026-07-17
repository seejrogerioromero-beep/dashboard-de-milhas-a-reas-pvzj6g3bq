migrate(
  (app) => {
    var existingTypes = []
    try {
      existingTypes = app.db().newQuery('SELECT id, type FROM transactions').all()
    } catch (_) {}

    var txCol = app.findCollectionByNameOrId('transactions')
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
    if (!txCol.fields.getByName('notes')) {
      txCol.fields.add(new TextField({ name: 'notes' }))
    }
    app.save(txCol)

    for (var i = 0; i < existingTypes.length; i++) {
      var row = existingTypes[i]
      if (row['type']) {
        app
          .db()
          .newQuery('UPDATE transactions SET type = {:t} WHERE id = {:id}')
          .bind({ t: row['type'], id: row['id'] })
          .execute()
      }
    }

    var progCol = app.findCollectionByNameOrId('programs')
    if (!progCol.fields.getByName('type')) {
      progCol.fields.add(
        new SelectField({
          name: 'type',
          values: ['banco', 'aéreo', 'cartão de crédito'],
          maxSelect: 1,
        }),
      )
    }
    app.save(progCol)
  },
  (app) => {
    var progCol = app.findCollectionByNameOrId('programs')
    if (progCol.fields.getByName('type')) progCol.fields.removeByName('type')
    app.save(progCol)

    var txCol = app.findCollectionByNameOrId('transactions')
    if (txCol.fields.getByName('notes')) txCol.fields.removeByName('notes')
    if (txCol.fields.getByName('type')) txCol.fields.removeByName('type')
    txCol.fields.add(
      new SelectField({
        name: 'type',
        required: true,
        values: ['saldo_inicial', 'voo', 'clube', 'cartao', 'resgate', 'reembolso', 'nomad'],
        maxSelect: 1,
      }),
    )
    app.save(txCol)
  },
)
