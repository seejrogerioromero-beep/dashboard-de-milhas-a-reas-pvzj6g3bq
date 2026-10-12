migrate(
  (app) => {
    var officialCosts = {
      livelo: 19.69,
      esfera: 11.52,
      smiles: 14.81,
      'latam-pass': 22.58,
      'tudo-azul': 8.97,
      'tap-miles-go': 29.52,
      aadvantage: 37.32,
      'iberia-plus': 47.01,
      interloop: 1.42,
      british: 70.0,
      'all-accor': 86.29,
    }

    var programs = app.findRecordsByFilter('programs', '1=1', 'sort_order', 100, 0)
    var now = new Date()

    for (var p = 0; p < programs.length; p++) {
      var prog = programs[p]
      var pid = prog.id
      var progSlug = prog.getString('slug')

      var txs = []
      try {
        txs = app.findRecordsByFilter('transactions', "program_id = '" + pid + "'", 'date', 1000, 0)
      } catch (_) {}

      var balance = 0
      var balanceAvailable = 0
      var balancePending = 0
      var sumPaidBRL = 0
      var sumCreditMilesWithCost = 0
      var totalCreditMiles = 0
      var hasCostTransaction = false

      for (var i = 0; i < txs.length; i++) {
        var tx = txs[i]
        var qty = tx.getInt('quantity') || 0
        var bonusQty = tx.getInt('bonus_quantity') || 0
        var isCredit = tx.getBool('is_credit')
        var uc = tx.getFloat('unit_cost') || 0
        var expCreditDateStr = tx.getString('expected_credit_date')

        var isPending = false
        if (expCreditDateStr) {
          var expDate = new Date(expCreditDateStr)
          if (expDate > now) {
            isPending = true
          }
        }

        if (isCredit) {
          var totalCreditedMiles = qty + bonusQty
          balance += totalCreditedMiles
          totalCreditMiles += totalCreditedMiles

          if (isPending) {
            balancePending += totalCreditedMiles
          } else {
            balanceAvailable += totalCreditedMiles
          }

          if (uc > 0) {
            hasCostTransaction = true
            var costInBRL = (qty / 1000) * uc
            sumPaidBRL += costInBRL
            sumCreditMilesWithCost += totalCreditedMiles
          }
        } else {
          balance -= qty
          balanceAvailable -= qty
        }
      }

      if (balanceAvailable < 0) balanceAvailable = 0

      var avg = 0
      var fallbackCost = officialCosts[progSlug] || 0

      if (hasCostTransaction && sumCreditMilesWithCost > 0) {
        avg = (sumPaidBRL / sumCreditMilesWithCost) * 1000
      } else if (fallbackCost > 0) {
        avg = fallbackCost
      }

      var inv = (balance / 1000) * avg

      prog.set('balance', balance)
      prog.set('balance_available', balanceAvailable)
      prog.set('balance_pending', balancePending)
      prog.set('avg_cost', avg)
      prog.set('total_inventory_value', inv)
      app.save(prog)
    }
  },
  (app) => {},
)
