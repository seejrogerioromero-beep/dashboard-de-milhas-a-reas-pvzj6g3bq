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

    const progs = app.findCollectionByNameOrId('programs')
    const seedPrograms = [
      {
        name: 'Smiles',
        slug: 'smiles',
        balance: 150000,
        cost: 15.5,
        alert: 'Clube vence em 5 dias',
      },
      { name: 'Latam Pass', slug: 'latam-pass', balance: 85000, cost: 22.0, alert: '' },
      { name: 'TudoAzul', slug: 'tudoazul', balance: 12000, cost: 18.0, alert: '' },
      {
        name: 'Azul Fidelidade',
        slug: 'azul-fidelidade',
        balance: 40000,
        cost: 17.5,
        alert: '10.000 mi expiram no próximo mês',
      },
      { name: 'Avios', slug: 'avios', balance: 25000, cost: 45.0, alert: '' },
      { name: 'AAdvantage', slug: 'aadvantage', balance: 100000, cost: 55.0, alert: '' },
    ]

    const createdPrograms = {}
    for (const p of seedPrograms) {
      try {
        const existing = app.findFirstRecordByData('programs', 'slug', p.slug)
        if (existing.getString('user_id') === user.id) {
          createdPrograms[p.slug] = existing
        }
      } catch (_) {
        const rec = new Record(progs)
        rec.set('user_id', user.id)
        rec.set('name', p.name)
        rec.set('slug', p.slug)
        rec.set('balance', p.balance)
        rec.set('avg_cost', p.cost)
        rec.set('total_inventory_value', (p.balance / 1000) * p.cost)
        rec.set('alert_message', p.alert)
        app.save(rec)
        createdPrograms[p.slug] = rec
      }
    }

    const txs = app.findCollectionByNameOrId('transactions')
    const txData = [
      { slug: 'smiles', type: 'saldo_inicial', qty: 50000, cost: 15.0, credit: true, daysAgo: 150 },
      { slug: 'latam-pass', type: 'voo', qty: 5000, cost: 0, credit: true, daysAgo: 120 },
      { slug: 'smiles', type: 'clube', qty: 10000, cost: 16.0, credit: true, daysAgo: 90 },
      { slug: 'aadvantage', type: 'cartao', qty: 100000, cost: 55.0, credit: true, daysAgo: 80 },
      { slug: 'smiles', type: 'resgate', qty: 20000, cost: 0, credit: false, daysAgo: 60 },
      {
        slug: 'azul-fidelidade',
        type: 'cartao',
        qty: 40000,
        cost: 17.5,
        credit: true,
        daysAgo: 45,
      },
      { slug: 'avios', type: 'nomad', qty: 25000, cost: 45.0, credit: true, daysAgo: 30 },
      { slug: 'smiles', type: 'clube', qty: 10000, cost: 16.0, credit: true, daysAgo: 20 },
      { slug: 'tudoazul', type: 'cartao', qty: 12000, cost: 18.0, credit: true, daysAgo: 10 },
      { slug: 'smiles', type: 'voo', qty: 100000, cost: 15.5, credit: true, daysAgo: 5 },
    ]

    for (const t of txData) {
      const prog = createdPrograms[t.slug]
      if (!prog) continue

      const d = new Date()
      d.setDate(d.getDate() - t.daysAgo)
      const dateStr = d.toISOString().replace('T', ' ').replace('Z', 'Z')

      const result = app
        .db()
        .newQuery(`SELECT id FROM transactions WHERE program_id = {:pid} AND quantity = {:qty}`)
        .bind({ pid: prog.id, qty: t.qty })
        .execute()

      if (!result || result.length === 0) {
        const rec = new Record(txs)
        rec.set('user_id', user.id)
        rec.set('program_id', prog.id)
        rec.set('date', dateStr)
        rec.set('type', t.type)
        rec.set('quantity', t.qty)
        rec.set('is_credit', t.credit)
        rec.set('balance_after', t.qty)
        rec.set('unit_cost', t.cost)
        app.save(rec)
      }
    }
  },
  (app) => {
    app.db().newQuery('DELETE FROM transactions').execute()
    app.db().newQuery('DELETE FROM programs').execute()
  },
)
