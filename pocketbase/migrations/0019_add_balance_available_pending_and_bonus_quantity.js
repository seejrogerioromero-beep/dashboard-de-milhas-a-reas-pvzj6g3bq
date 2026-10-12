migrate(
  (app) => {
    const programsCol = app.findCollectionByNameOrId('programs')

    if (!programsCol.fields.getByName('balance_available')) {
      programsCol.fields.add(
        new NumberField({
          name: 'balance_available',
          min: 0,
        }),
      )
    }

    if (!programsCol.fields.getByName('balance_pending')) {
      programsCol.fields.add(
        new NumberField({
          name: 'balance_pending',
          min: 0,
        }),
      )
    }

    app.save(programsCol)

    const txCol = app.findCollectionByNameOrId('transactions')
    if (!txCol.fields.getByName('bonus_quantity')) {
      txCol.fields.add(
        new NumberField({
          name: 'bonus_quantity',
          min: 0,
        }),
      )
    }

    app.save(txCol)
  },
  (app) => {
    const programsCol = app.findCollectionByNameOrId('programs')
    const fAvail = programsCol.fields.getByName('balance_available')
    if (fAvail) programsCol.fields.remove(fAvail)
    const fPend = programsCol.fields.getByName('balance_pending')
    if (fPend) programsCol.fields.remove(fPend)
    app.save(programsCol)

    const txCol = app.findCollectionByNameOrId('transactions')
    const fBonusQty = txCol.fields.getByName('bonus_quantity')
    if (fBonusQty) txCol.fields.remove(fBonusQty)
    app.save(txCol)
  },
)
