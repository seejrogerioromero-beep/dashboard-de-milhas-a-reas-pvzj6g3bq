migrate(
  (app) => {
    // 1. Adicionar campo login_url na coleção programs se não existir
    var programsCol = app.findCollectionByNameOrId('programs')
    if (!programsCol.fields.getByName('login_url')) {
      programsCol.fields.add(new URLField({ name: 'login_url' }))
      app.save(programsCol)
    }

    // 2. Tabela de correção dos 11 programas:
    // Custo médio por milheiro (R$ por 1.000 milhas) e login_url oficial
    var programUpdates = [
      {
        slug: 'latam-pass',
        avg_cost: 24.0, // R$ 24,00 por milheiro (exemplo do usuário)
        login_url: 'https://www.latampass.latam.com/',
      },
      {
        slug: 'smiles',
        avg_cost: 17.5,
        login_url: 'https://www.smiles.com.br/login',
      },
      {
        slug: 'tudo-azul',
        avg_cost: 19.5,
        login_url: 'https://www.voeazul.com.br/br/pt/login',
      },
      {
        slug: 'tap-miles-go',
        avg_cost: 32.5,
        login_url: 'https://flytap.com/pt-br/login',
      },
      {
        slug: 'aadvantage',
        avg_cost: 45.0,
        login_url: 'https://www.aa.com/loyalty/login',
      },
      {
        slug: 'iberia-plus',
        avg_cost: 65.0,
        login_url: 'https://www.iberia.com/br/iberiaplus/',
      },
      {
        slug: 'british',
        avg_cost: 68.0,
        login_url: 'https://www.britishairways.com/travel/login/public/pt_br',
      },
      {
        slug: 'livelo',
        avg_cost: 35.0,
        login_url: 'https://www.livelo.com.br/login',
      },
      {
        slug: 'esfera',
        avg_cost: 35.0,
        login_url: 'https://www.esfera.com.vc/login',
      },
      {
        slug: 'interloop',
        avg_cost: 30.0,
        login_url: 'https://inter.co/pra-voce/inter-loop/',
      },
      {
        slug: 'all-accor',
        avg_cost: 85.0,
        login_url: 'https://all.accor.com/authentication/index.pt-br.shtml',
      },
    ]

    for (var i = 0; i < programUpdates.length; i++) {
      var item = programUpdates[i]
      try {
        var rec = app.findFirstRecordByData('programs', 'slug', item.slug)
        var balance = rec.getFloat('balance') || 0
        var totalInv = (balance / 1000) * item.avg_cost

        rec.set('avg_cost', item.avg_cost)
        rec.set('total_inventory_value', totalInv)
        rec.set('login_url', item.login_url)
        app.save(rec)

        // Atualizar também transação inicial se o unit_cost estiver descalibrado
        try {
          var txs = app.findRecordsByFilter(
            'transactions',
            "program_id = '" + rec.id + "' && type = 'saldo_inicial'",
            'date',
            10,
            0,
          )
          for (var t = 0; t < txs.length; t++) {
            txs[t].set('unit_cost', item.avg_cost)
            app.save(txs[t])
          }
        } catch (_) {}
      } catch (_) {}
    }
  },
  (app) => {
    var programsCol = app.findCollectionByNameOrId('programs')
    if (programsCol.fields.getByName('login_url')) {
      programsCol.fields.removeByName('login_url')
      app.save(programsCol)
    }
  },
)
