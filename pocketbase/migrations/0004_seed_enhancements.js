migrate(
  (app) => {
    var user
    try {
      user = app.findAuthRecordByEmail('_pb_users_auth_', 'seej.rogerio.romero@gmail.com')
    } catch (_) {
      return
    }

    var programs = app.findRecordsByFilter('programs', '', '', 100, 0)
    for (var i = 0; i < programs.length; i++) {
      var p = programs[i]
      if (!p.getString('type')) {
        p.set('type', 'aéreo')
        app.save(p)
      }
    }

    var txCol = app.findCollectionByNameOrId('transactions')
    var smilesProg
    var latamProg
    try {
      smilesProg = app.findFirstRecordByData('programs', 'slug', 'smiles')
    } catch (_) {}
    try {
      latamProg = app.findFirstRecordByData('programs', 'slug', 'latam-pass')
    } catch (_) {}

    var now = new Date()
    function fmt(days) {
      var d = new Date(now)
      d.setDate(d.getDate() + days)
      return d.toISOString().replace('T', ' ').substring(0, 19) + 'Z'
    }

    var newTxs = [
      {
        pid: smilesProg ? smilesProg.id : '',
        date: fmt(-3),
        type: 'cartao',
        qty: 10000,
        credit: true,
        bal: 160000,
        uc: 14.0,
        notes: 'Compra de milhas via cartão de crédito',
      },
      {
        pid: latamProg ? latamProg.id : '',
        date: fmt(-7),
        type: 'voo',
        qty: 5000,
        credit: false,
        bal: 80000,
        uc: 22.0,
        notes: 'Resgate para voo nacional',
      },
    ]

    for (var j = 0; j < newTxs.length; j++) {
      var t = newTxs[j]
      if (!t.pid) continue
      var exists = false
      try {
        var found = app.findRecordsByFilter(
          'transactions',
          "program_id = '" + t.pid + "' && date = '" + t.date + "'",
          '',
          1,
          0,
        )
        exists = found.length > 0
      } catch (_) {}
      if (!exists) {
        var rec = new Record(txCol)
        rec.set('user_id', user.id)
        rec.set('program_id', t.pid)
        rec.set('date', t.date)
        rec.set('type', t.type)
        rec.set('quantity', t.qty)
        rec.set('is_credit', t.credit)
        rec.set('balance_after', t.bal)
        rec.set('unit_cost', t.uc)
        rec.set('notes', t.notes)
        app.save(rec)
      }
    }
  },
  (app) => {},
)
