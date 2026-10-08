migrate(
  (app) => {
    // 1. Localizar usuário principal (Rogério Romero)
    var user = null
    try {
      user = app.findFirstRecordByData('users', 'email', 'seej.rogerio.romero@gmail.com')
    } catch (_) {}

    var userId = user ? user.id : 'tz2qtupmiuc7hpm'

    // Coleções
    var txCol = app.findCollectionByNameOrId('transactions')

    // 2. Definir os dados dos 3 programas com base nos prints da planilha real
    // Custos médios oficiais mantidos rigorosamente:
    // AAdvantage: 37,32
    // Livelo: 19,69
    // Smiles: 14,81

    var programsData = [
      {
        slug: 'aadvantage',
        name: 'AAdvantage',
        avg_cost: 37.32,
        expected_final_balance: 330758,
        txs: [
          // saldo_inicial: 255.971 em 01/12/2025
          {
            date: '2025-12-01 12:00:00.000Z',
            desc: 'Saldo inicial',
            miles: 255971,
            cost: 0,
            type: 'saldo_inicial',
            is_credit: true,
            accum: 255971,
          },
          // 12/12/2025 | cancel | 76.000 | 2.502,68 | C | 331.971
          {
            date: '2025-12-12 12:00:00.000Z',
            desc: 'cancel',
            miles: 76000,
            cost: 2502.68,
            type: 'reembolso',
            is_credit: true,
            accum: 331971,
          },
          // 05/01/2026 | cartão de crédito | 10.669 | 125,00 | C | 342.640
          {
            date: '2026-01-05 12:00:00.000Z',
            desc: 'cartão de crédito',
            miles: 10669,
            cost: 125.0,
            type: 'cartao',
            is_credit: true,
            accum: 342640,
          },
          // 07/01/2026 | LIT - GIG | 70.000 | — | D | 272.640
          {
            date: '2026-01-07 10:00:00.000Z',
            desc: 'LIT - GIG',
            miles: 70000,
            cost: 0,
            type: 'voo',
            is_credit: false,
            accum: 272640,
          },
          // 07/01/2026 | cancel | 80.000 | 2.581,60 | C | 352.640
          {
            date: '2026-01-07 14:00:00.000Z',
            desc: 'cancel',
            miles: 80000,
            cost: 2581.6,
            type: 'reembolso',
            is_credit: true,
            accum: 352640,
          },
          // 16/01/2026 | LIT - GIG | 34.000 | — | D | 318.640
          {
            date: '2026-01-16 12:00:00.000Z',
            desc: 'LIT - GIG',
            miles: 34000,
            cost: 0,
            type: 'voo',
            is_credit: false,
            accum: 318640,
          },
          // 22/01/2026 | LIT - GIG | 43.000 | — | D | 275.640
          {
            date: '2026-01-22 12:00:00.000Z',
            desc: 'LIT - GIG',
            miles: 43000,
            cost: 0,
            type: 'voo',
            is_credit: false,
            accum: 275640,
          },
          // 04/02/2026 | cancel | 76.000 | 2.452,52 | C | 351.640
          {
            date: '2026-02-04 10:00:00.000Z',
            desc: 'cancel',
            miles: 76000,
            cost: 2452.52,
            type: 'reembolso',
            is_credit: true,
            accum: 351640,
          },
          // 04/02/2026 | cartão de crédito | 11.499 | 300,00 | C | 363.139
          {
            date: '2026-02-04 14:00:00.000Z',
            desc: 'cartão de crédito',
            miles: 11499,
            cost: 300.0,
            type: 'cartao',
            is_credit: true,
            accum: 363139,
          },
          // 24/02/2026 | aa hotels | 4.000 | — | C | 367.139
          {
            date: '2026-02-24 12:00:00.000Z',
            desc: 'aa hotels',
            miles: 4000,
            cost: 0,
            type: 'outro',
            is_credit: true,
            accum: 367139,
          },
          // 03/03/2026 | cartão de crédito | 9.167 | 400,00 | C | 376.306
          {
            date: '2026-03-03 12:00:00.000Z',
            desc: 'cartão de crédito',
            miles: 9167,
            cost: 400.0,
            type: 'cartao',
            is_credit: true,
            accum: 376306,
          },
          // 10/03/2026 | GIG - JFK | 40.000 | — | D | 336.306
          {
            date: '2026-03-10 12:00:00.000Z',
            desc: 'GIG - JFK',
            miles: 40000,
            cost: 0,
            type: 'voo',
            is_credit: false,
            accum: 336306,
          },
          // 02/04/2026 | cartão de crédito | 8.850 | 250,00 | C | 345.156
          {
            date: '2026-04-02 12:00:00.000Z',
            desc: 'cartão de crédito',
            miles: 8850,
            cost: 250.0,
            type: 'cartao',
            is_credit: true,
            accum: 345156,
          },
          // 04/04/2026 | cancel GIG - JFK | 40.000 | 2.866,40 | C | 385.156
          {
            date: '2026-04-04 10:00:00.000Z',
            desc: 'cancel GIG - JFK',
            miles: 40000,
            cost: 2866.4,
            type: 'reembolso',
            is_credit: true,
            accum: 385156,
          },
          // 04/04/2026 | GIG-LIT | 30.000 | — | D | 355.156
          {
            date: '2026-04-04 14:00:00.000Z',
            desc: 'GIG-LIT',
            miles: 30000,
            cost: 0,
            type: 'voo',
            is_credit: false,
            accum: 355156,
          },
          // 04/05/2026 | cartão de crédito | 9.907 | 300,00 | C | 365.063
          {
            date: '2026-05-04 12:00:00.000Z',
            desc: 'cartão de crédito',
            miles: 9907,
            cost: 300.0,
            type: 'cartao',
            is_credit: true,
            accum: 365063,
          },
          // 02/06/2026 | cartão de crédito | 8.551 | 250,00 | C | 373.614
          {
            date: '2026-06-02 12:00:00.000Z',
            desc: 'cartão de crédito',
            miles: 8551,
            cost: 250.0,
            type: 'cartao',
            is_credit: true,
            accum: 373614,
          },
          // 29/06/2026 | GIG-LIT | 30.000 | 1.938,00 | C | 403.614
          {
            date: '2026-06-29 12:00:00.000Z',
            desc: 'GIG-LIT',
            miles: 30000,
            cost: 1938.0,
            type: 'reembolso',
            is_credit: true,
            accum: 403614,
          },
          // 03/07/2026 | cartão de crédito | 8.584 | 250,00 | C | 412.198
          {
            date: '2026-07-03 12:00:00.000Z',
            desc: 'cartão de crédito',
            miles: 8584,
            cost: 250.0,
            type: 'cartao',
            is_credit: true,
            accum: 412198,
          },
          // 03/08/2026 | cartão de crédito | 11.140 | 250,00 | C | 423.338
          {
            date: '2026-08-03 12:00:00.000Z',
            desc: 'cartão de crédito',
            miles: 11140,
            cost: 250.0,
            type: 'cartao',
            is_credit: true,
            accum: 423338,
          },
          // 02/09/2026 | cartão de crédito | 6.420 | 250,00 | C | 429.758
          {
            date: '2026-09-02 12:00:00.000Z',
            desc: 'cartão de crédito',
            miles: 6420,
            cost: 250.0,
            type: 'cartao',
            is_credit: true,
            accum: 429758,
          },
          // 21/09/2026 | psg GRU MIA | 99.000 | — | D | 330.758
          {
            date: '2026-09-21 12:00:00.000Z',
            desc: 'psg GRU MIA',
            miles: 99000,
            cost: 0,
            type: 'voo',
            is_credit: false,
            accum: 330758,
          },
        ],
      },
      {
        slug: 'livelo',
        name: 'Livelo',
        avg_cost: 19.69,
        expected_final_balance: 30274,
        txs: [
          // saldo_inicial: 48.240 em 01/01/2026
          {
            date: '2026-01-01 12:00:00.000Z',
            desc: 'Saldo inicial',
            miles: 48240,
            cost: 0,
            type: 'saldo_inicial',
            is_credit: true,
            accum: 48240,
          },
          // 15/01 | clube | 3.667 | 87,90 | C | 51.907
          {
            date: '2026-01-15 12:00:00.000Z',
            desc: 'clube',
            miles: 3667,
            cost: 87.9,
            type: 'clube',
            is_credit: true,
            accum: 51907,
          },
          // 15/02 | clube | 3.667 | 87,90 | C | 55.574
          {
            date: '2026-02-15 12:00:00.000Z',
            desc: 'clube',
            miles: 3667,
            cost: 87.9,
            type: 'clube',
            is_credit: true,
            accum: 55574,
          },
          // 15/03 | clube | 4.867 | 87,90 | C | 60.441
          {
            date: '2026-03-15 12:00:00.000Z',
            desc: 'clube',
            miles: 4867,
            cost: 87.9,
            type: 'clube',
            is_credit: true,
            accum: 60441,
          },
          // 15/04 | clube | 3.667 | 87,90 | C | 64.108
          {
            date: '2026-04-15 12:00:00.000Z',
            desc: 'clube',
            miles: 3667,
            cost: 87.9,
            type: 'clube',
            is_credit: true,
            accum: 64108,
          },
          // 17/04 | turbo livelo | 238.860 | 7.050,50 | C | 302.968
          {
            date: '2026-04-17 12:00:00.000Z',
            desc: 'turbo livelo',
            miles: 238860,
            cost: 7050.5,
            type: 'clube',
            is_credit: true,
            accum: 302968,
          },
          // 13/05 | transferência Latam | 300.000 | — | D | 2.968
          {
            date: '2026-05-13 12:00:00.000Z',
            desc: 'transferência Latam',
            miles: 300000,
            cost: 0,
            type: 'outro',
            is_credit: false,
            accum: 2968,
          },
          // 15/05 | clube | 3.667 | 87,90 | C | 6.635
          {
            date: '2026-05-15 12:00:00.000Z',
            desc: 'clube',
            miles: 3667,
            cost: 87.9,
            type: 'clube',
            is_credit: true,
            accum: 6635,
          },
          // 15/06 | clube | 4.867 | 87,90 | C | 11.502
          {
            date: '2026-06-15 12:00:00.000Z',
            desc: 'clube',
            miles: 4867,
            cost: 87.9,
            type: 'clube',
            is_credit: true,
            accum: 11502,
          },
          // 15/07 | clube | 3.667 | 87,90 | C | 15.169
          {
            date: '2026-07-15 12:00:00.000Z',
            desc: 'clube',
            miles: 3667,
            cost: 87.9,
            type: 'clube',
            is_credit: true,
            accum: 15169,
          },
          // 15/08 | clube | 3.667 | 87,90 | C | 18.836
          {
            date: '2026-08-15 12:00:00.000Z',
            desc: 'clube',
            miles: 3667,
            cost: 87.9,
            type: 'clube',
            is_credit: true,
            accum: 18836,
          },
          // 17/08 | Livelo celular | 21.596 | 400,00 | C | 40.432
          {
            date: '2026-08-17 12:00:00.000Z',
            desc: 'Livelo celular',
            miles: 21596,
            cost: 400.0,
            type: 'outro',
            is_credit: true,
            accum: 40432,
          },
          // 19/08 | compras | 116 | 0 | C | 40.548
          {
            date: '2026-08-19 12:00:00.000Z',
            desc: 'compras',
            miles: 116,
            cost: 0,
            type: 'cartao',
            is_credit: true,
            accum: 40548,
          },
          // 08/09 | transferencia smiles | 2.000 | 0 | D | 38.548
          {
            date: '2026-09-08 12:00:00.000Z',
            desc: 'transferencia smiles',
            miles: 2000,
            cost: 0,
            type: 'outro',
            is_credit: false,
            accum: 38548,
          },
          // 15/09 | clube | 4.867 | 87,90 | C | 43.415
          {
            date: '2026-09-15 12:00:00.000Z',
            desc: 'clube',
            miles: 4867,
            cost: 87.9,
            type: 'clube',
            is_credit: true,
            accum: 43415,
          },
          // 15/10 | clube | 3.667 | 87,90 | C | 47.082
          {
            date: '2026-10-15 12:00:00.000Z',
            desc: 'clube',
            miles: 3667,
            cost: 87.9,
            type: 'clube',
            is_credit: true,
            accum: 47082,
          },
          // 02/11 | compras | 2.192 | 0 | C | 49.274
          {
            date: '2026-11-02 12:00:00.000Z',
            desc: 'compras',
            miles: 2192,
            cost: 0,
            type: 'cartao',
            is_credit: true,
            accum: 49274,
          },
          // 26/11 | transferencias | 19.000 | — | D | 30.274 (na planilha original constava 26/9 posicionada após 2/11)
          {
            date: '2026-11-26 12:00:00.000Z',
            desc: 'transferencias',
            miles: 19000,
            cost: 0,
            type: 'outro',
            is_credit: false,
            accum: 30274,
          },
        ],
      },
      {
        slug: 'smiles',
        name: 'Smiles',
        avg_cost: 14.81,
        expected_final_balance: 278274,
        txs: [
          // saldo_inicial: 120.748 em 01/01/2026
          {
            date: '2026-01-01 12:00:00.000Z',
            desc: 'Saldo inicial',
            miles: 120748,
            cost: 0,
            type: 'saldo_inicial',
            is_credit: true,
            accum: 120748,
          },
          // 09/01 | psg Piu e Pa | 44.600 | — | D | 76.148
          {
            date: '2026-01-09 10:00:00.000Z',
            desc: 'psg Piu e Pa',
            miles: 44600,
            cost: 0,
            type: 'voo',
            is_credit: false,
            accum: 76148,
          },
          // 09/01 | ?? | 55.200 | 797,50 | C | 131.348
          {
            date: '2026-01-09 14:00:00.000Z',
            desc: '??',
            miles: 55200,
            cost: 797.5,
            type: 'outro',
            is_credit: true,
            accum: 131348,
          },
          // 15/01 | transf Esfera | 323.000 | 4.378,00 | C | 454.348
          {
            date: '2026-01-15 12:00:00.000Z',
            desc: 'transf Esfera',
            miles: 323000,
            cost: 4378.0,
            type: 'outro',
            is_credit: true,
            accum: 454348,
          },
          // 25/01 | clube | 1.000 | 42,00 | C | 455.348
          {
            date: '2026-01-25 12:00:00.000Z',
            desc: 'clube',
            miles: 1000,
            cost: 42.0,
            type: 'clube',
            is_credit: true,
            accum: 455348,
          },
          // 25/02 | clube | 1.000 | 42,00 | C | 456.348
          {
            date: '2026-02-25 12:00:00.000Z',
            desc: 'clube',
            miles: 1000,
            cost: 42.0,
            type: 'clube',
            is_credit: true,
            accum: 456348,
          },
          // 25/03 | clube | 1.000 | 42,00 | C | 457.348
          {
            date: '2026-03-25 12:00:00.000Z',
            desc: 'clube',
            miles: 1000,
            cost: 42.0,
            type: 'clube',
            is_credit: true,
            accum: 457348,
          },
          // 18/04 | acum voo | 1.726 | — | C | 459.074
          {
            date: '2026-04-18 12:00:00.000Z',
            desc: 'acum voo',
            miles: 1726,
            cost: 0,
            type: 'voo',
            is_credit: true,
            accum: 459074,
          },
          // 25/04 | clube | 1.000 | 42,00 | C | 460.074
          {
            date: '2026-04-25 12:00:00.000Z',
            desc: 'clube',
            miles: 1000,
            cost: 42.0,
            type: 'clube',
            is_credit: true,
            accum: 460074,
          },
          // 14/05 | psg Nanda | 348.000 | — | D | 112.074
          {
            date: '2026-05-14 12:00:00.000Z',
            desc: 'psg Nanda',
            miles: 348000,
            cost: 0,
            type: 'voo',
            is_credit: false,
            accum: 112074,
          },
          // 19/05 | compra e transf Esfera | 216.000 | 3.162,00 | C | 328.074
          {
            date: '2026-05-19 12:00:00.000Z',
            desc: 'compra e transf Esfera',
            miles: 216000,
            cost: 3162.0,
            type: 'outro',
            is_credit: true,
            accum: 328074,
          },
          // 25/05 | clube | 1.000 | 46,00 | C | 329.074
          {
            date: '2026-05-25 12:00:00.000Z',
            desc: 'clube',
            miles: 1000,
            cost: 46.0,
            type: 'clube',
            is_credit: true,
            accum: 329074,
          },
          // 24/06 | passagem mãe | 56.400 | — | D | 272.674
          {
            date: '2026-06-24 12:00:00.000Z',
            desc: 'passagem mãe',
            miles: 56400,
            cost: 0,
            type: 'voo',
            is_credit: false,
            accum: 272674,
          },
          // 25/06 | clube | 1.000 | 46,00 | C | 273.674
          {
            date: '2026-06-25 12:00:00.000Z',
            desc: 'clube',
            miles: 1000,
            cost: 46.0,
            type: 'clube',
            is_credit: true,
            accum: 273674,
          },
          // 25/07 | clube | 1.000 | 46,00 | C | 274.674
          {
            date: '2026-07-25 12:00:00.000Z',
            desc: 'clube',
            miles: 1000,
            cost: 46.0,
            type: 'clube',
            is_credit: true,
            accum: 274674,
          },
          // 11/08 | psg Piu Lda | 49.700 | — | D | 224.974
          {
            date: '2026-08-11 12:00:00.000Z',
            desc: 'psg Piu Lda',
            miles: 49700,
            cost: 0,
            type: 'voo',
            is_credit: false,
            accum: 224974,
          },
          // 12/09 | psg Bia | 70.000 | — | D | 154.974
          {
            date: '2026-09-12 12:00:00.000Z',
            desc: 'psg Bia',
            miles: 70000,
            cost: 0,
            type: 'voo',
            is_credit: false,
            accum: 154974,
          },
          // 18/09 | transferencia Premmia | 132.000 | 1.932,00 | C | 286.974
          {
            date: '2026-09-18 12:00:00.000Z',
            desc: 'transferencia Premmia',
            miles: 132000,
            cost: 1932.0,
            type: 'outro',
            is_credit: true,
            accum: 286974,
          },
          // 25/09 | clube | 1.000 | 46,00 | C | 287.974
          {
            date: '2026-09-25 12:00:00.000Z',
            desc: 'clube',
            miles: 1000,
            cost: 46.0,
            type: 'clube',
            is_credit: true,
            accum: 287974,
          },
          // 26/09 | ajuste | 9.700 | — | D | 278.274
          {
            date: '2026-09-26 12:00:00.000Z',
            desc: 'ajuste',
            miles: 9700,
            cost: 0,
            type: 'outro',
            is_credit: false,
            accum: 278274,
          },
        ],
      },
    ]

    for (var i = 0; i < programsData.length; i++) {
      var pData = programsData[i]
      var progRec = null
      try {
        progRec = app.findFirstRecordByData('programs', 'slug', pData.slug)
      } catch (_) {
        try {
          progRec = app.findFirstRecordByData('programs', 'name', pData.name)
        } catch (_) {}
      }

      if (!progRec) {
        continue
      }

      // 1. Apagar todas as transações anteriores deste programa
      app
        .db()
        .newQuery('DELETE FROM transactions WHERE program_id = {:pid}')
        .bind({ pid: progRec.id })
        .execute()

      // 2. Inserir todas as novas transações na ordem
      for (var j = 0; j < pData.txs.length; j++) {
        var t = pData.txs[j]
        var unitCost = t.cost > 0 && t.miles > 0 ? (t.cost / t.miles) * 1000 : 0
        var newTx = new Record(txCol)
        newTx.set('program_id', progRec.id)
        newTx.set('user_id', userId)
        newTx.set('date', t.date)
        newTx.set('type', t.type)
        newTx.set('quantity', t.miles)
        newTx.set('is_credit', t.is_credit)
        newTx.set('balance_after', t.accum)
        newTx.set('unit_cost', unitCost)
        newTx.set('notes', t.desc)
        app.save(newTx)
      }

      // 3. Garantir saldo final, custo médio oficial mantido e valor total de estoque correto
      var totalInv = (pData.expected_final_balance / 1000) * pData.avg_cost
      app
        .db()
        .newQuery(
          'UPDATE programs SET balance = {:b}, avg_cost = {:c}, total_inventory_value = {:inv} WHERE id = {:pid}',
        )
        .bind({
          b: pData.expected_final_balance,
          c: pData.avg_cost,
          inv: totalInv,
          pid: progRec.id,
        })
        .execute()
    }

    // 4. Limpar mensagens de alerta pré-existentes relacionadas a vencimento
    app.db().newQuery("UPDATE programs SET alert_message = ''").execute()
  },
  (app) => {},
)
