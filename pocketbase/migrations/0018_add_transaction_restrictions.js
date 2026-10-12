migrate(
  (app) => {
    var txCol = app.findCollectionByNameOrId('transactions')

    // 1. is_bonus: bool (flag indicando se é bônus)
    // OBS: nunca definir required: true em bool field no PocketBase
    if (!txCol.fields.getByName('is_bonus')) {
      txCol.fields.add(
        new BoolField({
          name: 'is_bonus',
          required: false,
        }),
      )
    }

    // 2. bonus_description: text (descrição do bônus, ex: 100% bônus, bônus clube)
    if (!txCol.fields.getByName('bonus_description')) {
      txCol.fields.add(
        new TextField({
          name: 'bonus_description',
          required: false,
        }),
      )
    }

    // 3. miles_expiry_date: date (validade das milhas creditadas nessa movimentação)
    if (!txCol.fields.getByName('miles_expiry_date')) {
      txCol.fields.add(
        new DateField({
          name: 'miles_expiry_date',
          required: false,
        }),
      )
    }

    // 4. expected_credit_date: date (data prevista de crédito quando não cai de imediato)
    if (!txCol.fields.getByName('expected_credit_date')) {
      txCol.fields.add(
        new DateField({
          name: 'expected_credit_date',
          required: false,
        }),
      )
    }

    // 5. origin_program: select (Livelo, Esfera, Banco, outros)
    if (!txCol.fields.getByName('origin_program')) {
      txCol.fields.add(
        new SelectField({
          name: 'origin_program',
          required: false,
          values: ['livelo', 'esfera', 'banco', 'cartao', 'outro'],
          maxSelect: 1,
        }),
      )
    }

    // 6. destination_program: select (Smiles, Azul, Latam, outros)
    if (!txCol.fields.getByName('destination_program')) {
      txCol.fields.add(
        new SelectField({
          name: 'destination_program',
          required: false,
          values: ['smiles', 'azul', 'latam', 'tap', 'aadvantage', 'iberia', 'outro'],
          maxSelect: 1,
        }),
      )
    }

    app.save(txCol)
  },
  (app) => {
    var txCol = app.findCollectionByNameOrId('transactions')
    if (txCol.fields.getByName('is_bonus')) txCol.fields.removeByName('is_bonus')
    if (txCol.fields.getByName('bonus_description')) txCol.fields.removeByName('bonus_description')
    if (txCol.fields.getByName('miles_expiry_date')) txCol.fields.removeByName('miles_expiry_date')
    if (txCol.fields.getByName('expected_credit_date'))
      txCol.fields.removeByName('expected_credit_date')
    if (txCol.fields.getByName('origin_program')) txCol.fields.removeByName('origin_program')
    if (txCol.fields.getByName('destination_program'))
      txCol.fields.removeByName('destination_program')
    app.save(txCol)
  },
)
