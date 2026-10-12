// pocketbase/hooks/update_program_totals.js

onRecordAfterCreateSuccess(function (e) {
  var pid = e.record.getString('program_id')
  if (!pid) {
    e.next()
    return
  }
  try {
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

    var prog = $app.findRecordById('programs', pid)
    var progSlug = prog.getString('slug')
    var txs = $app.findRecordsByFilter(
      'transactions',
      "program_id = '" + pid + "'",
      'date',
      1000,
      0,
    )

    var balance = 0
    var balanceAvailable = 0
    var balancePending = 0
    var sumPaidBRL = 0
    var sumCreditMilesWithCost = 0
    var hasCostTransaction = false
    var now = new Date()

    for (var i = 0; i < txs.length; i++) {
      var tx = txs[i]
      var qty = tx.getInt('quantity') || 0
      var bonusQty = tx.getInt('bonus_quantity') || 0
      var isCredit = tx.getBool('is_credit')
      var uc = tx.getFloat('unit_cost') || 0 // R$ por milheiro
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
    $app.save(prog)
  } catch (err) {
    $app.logger().error('recalc create failed', 'pid', pid, 'err', err.message)
  }
  e.next()
}, 'transactions')

onRecordAfterUpdateSuccess(function (e) {
  var newPid = e.record.getString('program_id')
  var oldPid = e.record.original().getString('program_id')
  var pids = []
  if (newPid) pids.push(newPid)
  if (oldPid && oldPid !== newPid) pids.push(oldPid)

  for (var p = 0; p < pids.length; p++) {
    var pid = pids[p]
    try {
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

      var prog = $app.findRecordById('programs', pid)
      var progSlug = prog.getString('slug')
      var txs = $app.findRecordsByFilter(
        'transactions',
        "program_id = '" + pid + "'",
        'date',
        1000,
        0,
      )

      var balance = 0
      var balanceAvailable = 0
      var balancePending = 0
      var sumPaidBRL = 0
      var sumCreditMilesWithCost = 0
      var hasCostTransaction = false
      var now = new Date()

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
      $app.save(prog)
    } catch (err) {
      $app.logger().error('recalc update failed', 'pid', pid, 'err', err.message)
    }
  }
  e.next()
}, 'transactions')

onRecordAfterDeleteSuccess(function (e) {
  var pid = e.record.getString('program_id')
  if (!pid) {
    e.next()
    return
  }
  try {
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

    var prog = $app.findRecordById('programs', pid)
    var progSlug = prog.getString('slug')
    var txs = $app.findRecordsByFilter(
      'transactions',
      "program_id = '" + pid + "'",
      'date',
      1000,
      0,
    )

    var balance = 0
    var balanceAvailable = 0
    var balancePending = 0
    var sumPaidBRL = 0
    var sumCreditMilesWithCost = 0
    var hasCostTransaction = false
    var now = new Date()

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
    $app.save(prog)
  } catch (err) {
    $app.logger().error('recalc delete failed', 'pid', pid, 'err', err.message)
  }
  e.next()
}, 'transactions')
