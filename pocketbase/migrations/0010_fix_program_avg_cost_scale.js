migrate(
  (app) => {
    // Correção dos valores de avg_cost e total_inventory_value para escala de R$ por milheiro
    var programUpdates = [
      { slug: 'latam-pass', avg_cost: 24.0 },
      { slug: 'smiles', avg_cost: 17.5 },
      { slug: 'tudo-azul', avg_cost: 19.5 },
      { slug: 'tap-miles-go', avg_cost: 32.5 },
      { slug: 'aadvantage', avg_cost: 45.0 },
      { slug: 'iberia-plus', avg_cost: 65.0 },
      { slug: 'british', avg_cost: 68.0 },
      { slug: 'livelo', avg_cost: 35.0 },
      { slug: 'esfera', avg_cost: 35.0 },
      { slug: 'interloop', avg_cost: 30.0 },
      { slug: 'all-accor', avg_cost: 85.0 },
    ]

    for (var i = 0; i < programUpdates.length; i++) {
      var item = programUpdates[i]
      try {
        var rec = app.findFirstRecordByData('programs', 'slug', item.slug)
        var balance = rec.getFloat('balance') || 0
        var totalInv = (balance / 1000) * item.avg_cost

        app
          .db()
          .newQuery(
            'UPDATE programs SET avg_cost = {:c}, total_inventory_value = {:inv} WHERE id = {:id}',
          )
          .bind({
            c: item.avg_cost,
            inv: totalInv,
            id: rec.id,
          })
          .execute()

        app
          .db()
          .newQuery(
            "UPDATE transactions SET unit_cost = {:c} WHERE program_id = {:pid} AND type = 'saldo_inicial'",
          )
          .bind({
            c: item.avg_cost,
            pid: rec.id,
          })
          .execute()
      } catch (_) {}
    }
  },
  (app) => {},
)
