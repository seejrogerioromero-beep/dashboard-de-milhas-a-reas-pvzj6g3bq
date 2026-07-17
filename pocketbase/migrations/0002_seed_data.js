migrate(
  (app) => {
    const users = app.findCollectionByNameOrId('_pb_users_auth_')

    let user
    try {
      user = app.findAuthRecordByEmail('_pb_users_auth_', 'seej.rogerio.romero@gmail.com')
    } catch (_) {
      user = new Record(users)
      user.setEmail('seej.rogerio.romero@gmail.com')
      user.setPassword('Skip@Pass')
      user.setVerified(true)
      user.set('name', 'Rogério Romero')
      app.save(user)
    }

    const programsCol = app.findCollectionByNameOrId('programs')

    const seedPrograms = [
      {
        name: 'Smiles',
        slug: 'smiles',
        balance: 150000,
        avg_cost: 15.5,
        total_inventory_value: 2325.0,
        alert_message: 'Clube vence em 10 dias',
      },
      {
        name: 'Latam Pass',
        slug: 'latam-pass',
        balance: 85000,
        avg_cost: 22.0,
        total_inventory_value: 1870.0,
        alert_message: '',
      },
      {
        name: 'TudoAzul',
        slug: 'tudoazul',
        balance: 40000,
        avg_cost: 18.0,
        total_inventory_value: 720.0,
        alert_message: '',
      },
      {
        name: 'Azul Fidelidade',
        slug: 'azul-fidelidade',
        balance: 10000,
        avg_cost: 20.0,
        total_inventory_value: 200.0,
        alert_message: '',
      },
      {
        name: 'Avios',
        slug: 'avios',
        balance: 25000,
        avg_cost: 60.0,
        total_inventory_value: 1500.0,
        alert_message: '',
      },
      {
        name: 'AAdvantage',
        slug: 'aadvantage',
        balance: 120000,
        avg_cost: 45.0,
        total_inventory_value: 5400.0,
        alert_message: 'Milhas expiram em 30 dias',
      },
    ]

    const programMap = {}

    for (const p of seedPrograms) {
      try {
        const existing = app.findFirstRecordByData('programs', 'slug', p.slug)
        programMap[p.slug] = existing
      } catch (_) {
        const record = new Record(programsCol)
        record.set('name', p.name)
        record.set('slug', p.slug)
        record.set('balance', p.balance)
        record.set('avg_cost', p.avg_cost)
        record.set('total_inventory_value', p.total_inventory_value)
        record.set('alert_message', p.alert_message)
        record.set('user_id', user.id)
        app.save(record)
        programMap[p.slug] = record
      }
    }

    const transactionsCol = app.findCollectionByNameOrId('transactions')

    const now = new Date()

    const formatOffsetDate = (days) => {
      const d = new Date(now)
      d.setDate(d.getDate() + days)
      return d.toISOString().replace('T', ' ').substring(0, 19) + 'Z'
    }

    const seedTransactions = [
      {
        slug: 'smiles',
        date: formatOffsetDate(-10),
        type: 'saldo_inicial',
        quantity: 100000,
        is_credit: true,
        balance_after: 100000,
        unit_cost: 15.0,
      },
      {
        slug: 'smiles',
        date: formatOffsetDate(-5),
        type: 'clube',
        quantity: 50000,
        is_credit: true,
        balance_after: 150000,
        unit_cost: 16.5,
      },
      {
        slug: 'latam-pass',
        date: formatOffsetDate(-30),
        type: 'cartao',
        quantity: 85000,
        is_credit: true,
        balance_after: 85000,
        unit_cost: 22.0,
      },
      {
        slug: 'tudoazul',
        date: formatOffsetDate(-60),
        type: 'voo',
        quantity: 40000,
        is_credit: true,
        balance_after: 40000,
        unit_cost: 18.0,
      },
      {
        slug: 'avios',
        date: formatOffsetDate(-15),
        type: 'nomad',
        quantity: 25000,
        is_credit: true,
        balance_after: 25000,
        unit_cost: 60.0,
      },
      {
        slug: 'aadvantage',
        date: formatOffsetDate(-2),
        type: 'cartao',
        quantity: 120000,
        is_credit: true,
        balance_after: 120000,
        unit_cost: 45.0,
      },
      {
        slug: 'smiles',
        date: formatOffsetDate(-1),
        type: 'resgate',
        quantity: 20000,
        is_credit: false,
        balance_after: 130000,
        unit_cost: 15.5,
      },
      {
        slug: 'smiles',
        date: formatOffsetDate(0),
        type: 'reembolso',
        quantity: 20000,
        is_credit: true,
        balance_after: 150000,
        unit_cost: 15.5,
      },
    ]

    for (const t of seedTransactions) {
      const prog = programMap[t.slug]
      if (prog) {
        try {
          app.findFirstRecordByData('transactions', 'date', t.date)
        } catch (_) {
          const rec = new Record(transactionsCol)
          rec.set('user_id', user.id)
          rec.set('program_id', prog.id)
          rec.set('date', t.date)
          rec.set('type', t.type)
          rec.set('quantity', t.quantity)
          rec.set('is_credit', t.is_credit)
          rec.set('balance_after', t.balance_after)
          rec.set('unit_cost', t.unit_cost)
          app.save(rec)
        }
      }
    }
  },
  (app) => {
    try {
      const records = app.findRecordsByFilter(
        'programs',
        "slug = 'smiles' || slug = 'latam-pass'",
        '',
        100,
        0,
      )
      for (const r of records) app.delete(r)
    } catch (_) {}
  },
)
