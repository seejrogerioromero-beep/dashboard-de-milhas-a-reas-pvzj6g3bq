migrate(
  (app) => {
    var user
    try {
      user = app.findAuthRecordByEmail('_pb_users_auth_', 'seej.rogerio.romero@gmail.com')
    } catch (_) {
      return
    }

    var programsCol = app.findCollectionByNameOrId('programs')
    var txCol = app.findCollectionByNameOrId('transactions')

    var programsToAdd = [
      {
        name: 'TAP Miles&Go',
        slug: 'tap',
        type: 'aéreo',
        balance: 189959,
        avg_cost: 32.5,
        total_inventory_value: 6173.67,
        loyalty_number: 'TP984521763',
        miles_expiry_date: '2026-12-31 23:59:59.000Z',
      },
      {
        name: 'ALL',
        slug: 'all',
        type: 'banco',
        balance: 47199,
        avg_cost: 85.0,
        total_inventory_value: 4011.92,
        loyalty_number: 'ALL30829104',
        miles_expiry_date: '2027-04-15 23:59:59.000Z',
      },
      {
        name: 'British Airways Club/Avios',
        slug: 'british',
        type: 'aéreo',
        balance: 65400,
        avg_cost: 68.0,
        total_inventory_value: 4447.2,
        loyalty_number: 'BA09182736',
        miles_expiry_date: '2026-11-20 23:59:59.000Z',
      },
      {
        name: 'Qatar Airways Privilege Club',
        slug: 'qatar',
        type: 'aéreo',
        balance: 52300,
        avg_cost: 72.0,
        total_inventory_value: 3765.6,
        loyalty_number: 'QA44829102',
        miles_expiry_date: '2027-01-10 23:59:59.000Z',
      },
      {
        name: 'Esfera',
        slug: 'esfera',
        type: 'cartão de crédito',
        balance: 99000,
        avg_cost: 35.0,
        total_inventory_value: 3465.0,
        loyalty_number: 'ESF55192038',
        miles_expiry_date: '2026-10-30 23:59:59.000Z',
      },
      {
        name: 'Iberia Plus',
        slug: 'iberia',
        type: 'aéreo',
        balance: 47199,
        avg_cost: 64.5,
        total_inventory_value: 3044.34,
        loyalty_number: 'IB77281923',
        miles_expiry_date: '2026-09-15 23:59:59.000Z',
      },
    ]

    for (var i = 0; i < programsToAdd.length; i++) {
      var item = programsToAdd[i]
      var existing = null
      try {
        existing = app.findFirstRecordByData('programs', 'slug', item.slug)
      } catch (_) {}

      var rec = existing || new Record(programsCol)
      rec.set('name', item.name)
      rec.set('slug', item.slug)
      rec.set('type', item.type)
      rec.set('balance', item.balance)
      rec.set('avg_cost', item.avg_cost)
      rec.set('total_inventory_value', item.total_inventory_value)
      rec.set('loyalty_number', item.loyalty_number)
      rec.set('holder_name', 'Rogério Romero')
      rec.set('identity_doc', 'MG-12.345.678')
      rec.set('passport_number', 'FB892341')
      rec.set('passport_expiry', '2032-05-20 00:00:00.000Z')
      rec.set('visa_number', 'E12345678')
      rec.set('visa_type', 'B1/B2')
      rec.set('visa_issue_date', '2022-03-10 00:00:00.000Z')
      rec.set('visa_expiry_date', '2032-03-08 00:00:00.000Z')
      rec.set('visa_country', 'Estados Unidos')
      rec.set('miles_expiry_date', item.miles_expiry_date)
      rec.set('user_id', user.id)
      app.save(rec)

      // Se foi recém criado, registrar saldo inicial correspondente
      if (!existing) {
        var tx = new Record(txCol)
        tx.set('user_id', user.id)
        tx.set('program_id', rec.id)
        tx.set('date', '2026-07-01 10:00:00.000Z')
        tx.set('type', 'saldo_inicial')
        tx.set('quantity', item.balance)
        tx.set('is_credit', true)
        tx.set('balance_after', item.balance)
        tx.set('unit_cost', item.avg_cost)
        tx.set('notes', 'Carga inicial de milhas conforme planilha')
        app.save(tx)
      }
    }
  },
  (app) => {
    var slugs = ['tap', 'all', 'british', 'qatar', 'esfera', 'iberia']
    for (var i = 0; i < slugs.length; i++) {
      try {
        var p = app.findFirstRecordByData('programs', 'slug', slugs[i])
        var txs = app.findRecordsByFilter('transactions', "program_id = '" + p.id + "'", '', 100, 0)
        for (var j = 0; j < txs.length; j++) {
          app.delete(txs[j])
        }
        app.delete(p)
      } catch (_) {}
    }
  },
)
