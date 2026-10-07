migrate(
  (app) => {
    // 1. Obter usuário titular padrão
    var user
    try {
      user = app.findAuthRecordByEmail('_pb_users_auth_', 'seej.rogerio.romero@gmail.com')
    } catch (_) {
      var usersCol = app.findCollectionByNameOrId('_pb_users_auth_')
      user = new Record(usersCol)
      user.setEmail('seej.rogerio.romero@gmail.com')
      user.setPassword('Skip@Pass')
      user.setVerified(true)
      user.set('name', 'Rogério Romero')
      app.save(user)
    }

    // 2. Adicionar novos campos para Metas de Resgate em programs caso não existam
    var programsCol = app.findCollectionByNameOrId('programs')
    if (!programsCol.fields.getByName('target_description')) {
      programsCol.fields.add(new TextField({ name: 'target_description' }))
    }
    if (!programsCol.fields.getByName('target_miles')) {
      programsCol.fields.add(new NumberField({ name: 'target_miles', min: 0 }))
    }
    app.save(programsCol)

    // 3. Reset total: apagar TODAS as movimentações e TODOS os programas existentes
    // Uso de app.db().newQuery para limpeza segura de todas as linhas
    app.db().newQuery('DELETE FROM transactions').execute()
    app.db().newQuery('DELETE FROM programs').execute()

    // 4. Lista dos 11 programas solicitados com saldos EXATOS da planilha
    var programsData = [
      {
        name: 'Livelo',
        slug: 'livelo',
        type: 'banco',
        balance: 30274,
        avg_cost: 35.0,
        loyalty_number: '',
        miles_expiry_date: '2026-12-31 23:59:59.000Z',
      },
      {
        name: 'Esfera',
        slug: 'esfera',
        type: 'cartão de crédito',
        balance: 11184,
        avg_cost: 35.0,
        loyalty_number: 'ESF55192038',
        miles_expiry_date: '2026-10-30 23:59:59.000Z',
      },
      {
        name: 'Smiles',
        slug: 'smiles',
        type: 'aéreo',
        balance: 278274,
        avg_cost: 17.5,
        loyalty_number: '109283746',
        miles_expiry_date: '2026-11-15 23:59:59.000Z',
      },
      {
        name: 'Latam Pass',
        slug: 'latam-pass',
        type: 'aéreo',
        balance: 423967,
        avg_cost: 24.0,
        loyalty_number: '9988223311',
        miles_expiry_date: '2027-03-31 23:59:59.000Z',
      },
      {
        name: 'Tudo Azul',
        slug: 'tudo-azul',
        type: 'aéreo',
        balance: 73719,
        avg_cost: 19.5,
        loyalty_number: 'AZ55443322',
        miles_expiry_date: '2026-12-31 23:59:59.000Z',
      },
      {
        name: 'TAP Miles&Go',
        slug: 'tap-miles-go',
        type: 'aéreo',
        balance: 500,
        avg_cost: 32.5,
        loyalty_number: 'TP984521763',
        miles_expiry_date: '2026-12-31 23:59:59.000Z',
      },
      {
        name: 'AAdvantage',
        slug: 'aadvantage',
        type: 'aéreo',
        balance: 330758,
        avg_cost: 45.0,
        loyalty_number: 'AA33445566',
        miles_expiry_date: '2027-06-30 23:59:59.000Z',
      },
      {
        name: 'Iberia Plus',
        slug: 'iberia-plus',
        type: 'aéreo',
        balance: 194400,
        avg_cost: 65.0,
        loyalty_number: 'IB77281923',
        miles_expiry_date: '2026-09-15 23:59:59.000Z',
      },
      {
        name: 'Interloop',
        slug: 'interloop',
        type: 'banco',
        balance: 10512,
        avg_cost: 30.0,
        loyalty_number: '',
        miles_expiry_date: '2027-01-31 23:59:59.000Z',
      },
      {
        name: 'British',
        slug: 'british',
        type: 'aéreo',
        balance: 32000,
        avg_cost: 68.0,
        loyalty_number: 'BA09182736',
        miles_expiry_date: '2026-11-20 23:59:59.000Z',
      },
      {
        name: 'ALL Accor',
        slug: 'all-accor',
        type: 'banco',
        balance: 111717,
        avg_cost: 85.0,
        loyalty_number: 'ALL30829104',
        miles_expiry_date: '2027-04-15 23:59:59.000Z',
      },
    ]

    var txCol = app.findCollectionByNameOrId('transactions')

    for (var i = 0; i < programsData.length; i++) {
      var item = programsData[i]
      var totalInv = (item.balance / 1000) * item.avg_cost

      var prog = new Record(programsCol)
      prog.set('name', item.name)
      prog.set('slug', item.slug)
      prog.set('type', item.type)
      prog.set('balance', item.balance)
      prog.set('avg_cost', item.avg_cost)
      prog.set('total_inventory_value', totalInv)
      prog.set('alert_message', '')
      prog.set('loyalty_number', item.loyalty_number)
      prog.set('holder_name', 'Rogério Romero')
      prog.set('identity_doc', 'MG-12.345.678')
      prog.set('passport_number', 'FB892341')
      prog.set('passport_expiry', '2032-05-20 00:00:00.000Z')
      prog.set('visa_number', 'E12345678')
      prog.set('visa_type', 'B1/B2')
      prog.set('visa_issue_date', '2022-03-10 00:00:00.000Z')
      prog.set('visa_expiry_date', '2032-03-08 00:00:00.000Z')
      prog.set('visa_country', 'Estados Unidos')
      prog.set('miles_expiry_date', item.miles_expiry_date)
      prog.set('user_id', user.id)
      app.save(prog)

      // Criar transação correspondente de saldo inicial retroativa (01/01/2026)
      var tx = new Record(txCol)
      tx.set('user_id', user.id)
      tx.set('program_id', prog.id)
      tx.set('date', '2026-01-01 10:00:00.000Z')
      tx.set('type', 'saldo_inicial')
      tx.set('quantity', item.balance)
      tx.set('is_credit', true)
      tx.set('balance_after', item.balance)
      tx.set('unit_cost', item.avg_cost)
      tx.set('notes', 'Saldo inicial conforme planilha de saldos')
      app.save(tx)
    }
  },
  (app) => {
    app.db().newQuery('DELETE FROM transactions').execute()
    app.db().newQuery('DELETE FROM programs').execute()
  },
)
