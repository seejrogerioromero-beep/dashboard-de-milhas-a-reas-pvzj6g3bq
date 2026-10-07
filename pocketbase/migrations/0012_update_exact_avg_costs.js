migrate(
  (app) => {
    // Tabela exata do usuário: "Custo do Milheiro" (R$ por 1.000 milhas)
    // LIVELO: R$ 19,69
    // ESFERA: R$ 11,52
    // SMILES: R$ 14,81
    // LATAM PASS: R$ 22,58
    // TUDO AZUL: R$ 8,97
    // TAP MILES&GO: R$ 29,52
    // AADVANTAGE: R$ 37,32
    // IBERIA PLUS: R$ 47,01
    // INTERLOOP: R$ 1,42
    // BRITISH: R$ 70,00
    // ALL ACCOR: R$ 86,29
    var officialCosts = [
      { slug: 'livelo', name: 'LIVELO', avg_cost: 19.69 },
      { slug: 'esfera', name: 'ESFERA', avg_cost: 11.52 },
      { slug: 'smiles', name: 'SMILES', avg_cost: 14.81 },
      { slug: 'latam-pass', name: 'LATAM PASS', avg_cost: 22.58 },
      { slug: 'tudo-azul', name: 'TUDO AZUL', avg_cost: 8.97 },
      { slug: 'tap-miles-go', name: 'TAP MILES&GO', avg_cost: 29.52 },
      { slug: 'aadvantage', name: 'AADVANTAGE', avg_cost: 37.32 },
      { slug: 'iberia-plus', name: 'IBERIA PLUS', avg_cost: 47.01 },
      { slug: 'interloop', name: 'INTERLOOP', avg_cost: 1.42 },
      { slug: 'british', name: 'BRITISH', avg_cost: 70.0 },
      { slug: 'all-accor', name: 'ALL ACCOR', avg_cost: 86.29 },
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

        // Atualizar saldo inicial na tabela transactions para manter coerência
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
      }
    }
  },
  (app) => {},
)
