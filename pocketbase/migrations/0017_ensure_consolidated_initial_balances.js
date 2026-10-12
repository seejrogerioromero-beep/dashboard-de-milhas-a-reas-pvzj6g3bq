migrate(
  (app) => {
    // 8 programas sem print que utilizam o saldo consolidado inicial como ponto de partida
    var programsConfig = [
      { slug: 'latam-pass', name: 'Latam Pass', balance: 423967, avg_cost: 22.58 },
      { slug: 'tudo-azul', name: 'Tudo Azul', balance: 73719, avg_cost: 8.97 },
      { slug: 'tap-miles-go', name: 'TAP Miles&Go', balance: 500, avg_cost: 29.52 },
      { slug: 'iberia-plus', name: 'Iberia Plus', balance: 194400, avg_cost: 47.01 },
      { slug: 'british', name: 'British', balance: 32000, avg_cost: 70.0 },
      { slug: 'esfera', name: 'Esfera', balance: 11184, avg_cost: 11.52 },
      { slug: 'interloop', name: 'Interloop', balance: 10512, avg_cost: 1.42 },
      { slug: 'all-accor', name: 'ALL Accor', balance: 111717, avg_cost: 86.29 },
    ]

    for (var i = 0; i < programsConfig.length; i++) {
      var item = programsConfig[i]
      var prog = null
      try {
        prog = app.findFirstRecordByData('programs', 'slug', item.slug)
      } catch (_) {
        try {
          prog = app.findFirstRecordByData('programs', 'name', item.name)
        } catch (_) {}
      }

      if (!prog) continue

      var totalInv = (item.balance / 1000) * item.avg_cost

      // 1. Garantir que o registro do programa tenha saldo, custo médio e valor do estoque corretos
      app
        .db()
        .newQuery(
          'UPDATE programs SET balance = {:b}, avg_cost = {:c}, total_inventory_value = {:inv} WHERE id = {:id}',
        )
        .bind({
          b: item.balance,
          c: item.avg_cost,
          inv: totalInv,
          id: prog.id,
        })
        .execute()

      // 2. Verificar transações existentes desse programa
      var existingTxs = []
      try {
        existingTxs = app.findRecordsByFilter(
          'transactions',
          "program_id = '" + prog.id + "'",
          'date',
          100,
          0,
        )
      } catch (_) {}

      var initialTx = null
      for (var j = 0; j < existingTxs.length; j++) {
        var tx = existingTxs[j]
        if (tx.getString('type') === 'saldo_inicial' && !initialTx) {
          initialTx = tx
        } else {
          // Remover qualquer transação duplicada ou órfã não-oficial para esses 8 programas
          try {
            app.delete(tx)
          } catch (_) {}
        }
      }

      var defaultDate = '2026-01-01 10:00:00.000Z'
      var defaultNotes = 'Saldo inicial conforme planilha de saldos'

      if (initialTx) {
        // Atualizar a transação existente com os valores exatos de saldo inicial consolidado
        initialTx.set('quantity', item.balance)
        initialTx.set('balance_after', item.balance)
        initialTx.set('unit_cost', item.avg_cost)
        initialTx.set('is_credit', true)
        initialTx.set('type', 'saldo_inicial')
        initialTx.set('date', defaultDate)
        if (!initialTx.getString('notes')) {
          initialTx.set('notes', defaultNotes)
        }
        app.save(initialTx)
      } else {
        // Criar transação de saldo inicial se não existia
        var txCol = app.findCollectionByNameOrId('transactions')
        var newTx = new Record(txCol)
        newTx.set('program_id', prog.id)
        newTx.set('user_id', prog.getString('user_id'))
        newTx.set('date', defaultDate)
        newTx.set('type', 'saldo_inicial')
        newTx.set('quantity', item.balance)
        newTx.set('balance_after', item.balance)
        newTx.set('unit_cost', item.avg_cost)
        newTx.set('is_credit', true)
        newTx.set('notes', defaultNotes)
        app.save(newTx)
      }
    }
  },
  (app) => {},
)
