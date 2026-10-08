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
    var txs = $app.findRecordsByFilter('transactions', "program_id = '" + pid + "'", 'date', 500, 0)
    var balance = 0,
      creditQty = 0,
      creditCost = 0
    for (var i = 0; i < txs.length; i++) {
      var qty = txs[i].getInt('quantity')
      var isCredit = txs[i].getBool('is_credit')
      var uc = txs[i].getFloat('unit_cost') || 0 // R$ por milheiro (R$ / 1.000 milhas)
      if (isCredit) {
        balance += qty
        creditQty += qty
        creditCost += (qty / 1000) * uc
      } else {
        balance -= qty
      }
    }

    var officialCost = officialCosts[progSlug]
    var avg =
      officialCost !== undefined
        ? officialCost
        : creditQty > 0
          ? creditCost / (creditQty / 1000)
          : 0
    var inv = (balance / 1000) * avg

    prog.set('balance', balance)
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
        500,
        0,
      )
      var balance = 0,
        creditQty = 0,
        creditCost = 0
      for (var i = 0; i < txs.length; i++) {
        var qty = txs[i].getInt('quantity')
        var isCredit = txs[i].getBool('is_credit')
        var uc = txs[i].getFloat('unit_cost') || 0 // R$ por milheiro
        if (isCredit) {
          balance += qty
          creditQty += qty
          creditCost += (qty / 1000) * uc
        } else {
          balance -= qty
        }
      }

      var officialCost = officialCosts[progSlug]
      var avg =
        officialCost !== undefined
          ? officialCost
          : creditQty > 0
            ? creditCost / (creditQty / 1000)
            : 0
      var inv = (balance / 1000) * avg

      prog.set('balance', balance)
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
    var txs = $app.findRecordsByFilter('transactions', "program_id = '" + pid + "'", 'date', 500, 0)
    var balance = 0,
      creditQty = 0,
      creditCost = 0
    for (var i = 0; i < txs.length; i++) {
      var qty = txs[i].getInt('quantity')
      var isCredit = txs[i].getBool('is_credit')
      var uc = txs[i].getFloat('unit_cost') || 0 // R$ por milheiro
      if (isCredit) {
        balance += qty
        creditQty += qty
        creditCost += (qty / 1000) * uc
      } else {
        balance -= qty
      }
    }

    var officialCost = officialCosts[progSlug]
    var avg =
      officialCost !== undefined
        ? officialCost
        : creditQty > 0
          ? creditCost / (creditQty / 1000)
          : 0
    var inv = (balance / 1000) * avg

    prog.set('balance', balance)
    prog.set('avg_cost', avg)
    prog.set('total_inventory_value', inv)
    $app.save(prog)
  } catch (err) {
    $app.logger().error('recalc delete failed', 'pid', pid, 'err', err.message)
  }
  e.next()
}, 'transactions')
