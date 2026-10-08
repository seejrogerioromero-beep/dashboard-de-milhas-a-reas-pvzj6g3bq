migrate(
  (app) => {
    // Restaurar custos médios oficiais para bater exatamente com os requisitos:
    // AAdvantage: 37,32 (inventário: 330758 / 1000 * 37.32 = 12343.88856)
    // Livelo: 19,69 (inventário: 30274 / 1000 * 19.69 = 596.09506)
    // Smiles: 14,81 (inventário: 278274 / 1000 * 14.81 = 4121.23794)

    var officialCosts = [
      { slug: 'aadvantage', name: 'AAdvantage', avg_cost: 37.32, balance: 330758 },
      { slug: 'livelo', name: 'Livelo', avg_cost: 19.69, balance: 30274 },
      { slug: 'smiles', name: 'Smiles', avg_cost: 14.81, balance: 278274 },
    ]

    for (var i = 0; i < officialCosts.length; i++) {
      var item = officialCosts[i]
      var rec = null
      try {
        rec = app.findFirstRecordByData('programs', 'slug', item.slug)
      } catch (_) {
        try {
          rec = app.findFirstRecordByData('programs', 'name', item.name)
        } catch (_) {}
      }

      if (rec) {
        var totalInv = (item.balance / 1000) * item.avg_cost
        app
          .db()
          .newQuery(
            'UPDATE programs SET balance = {:b}, avg_cost = {:c}, total_inventory_value = {:inv} WHERE id = {:id}',
          )
          .bind({
            b: item.balance,
            c: item.avg_cost,
            inv: totalInv,
            id: rec.id,
          })
          .execute()
      }
    }
  },
  (app) => {},
)
