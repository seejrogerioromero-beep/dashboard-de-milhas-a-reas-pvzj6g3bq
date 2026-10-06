migrate(
  (app) => {
    var progCol = app.findCollectionByNameOrId('programs')

    // Login & Credenciais
    if (!progCol.fields.getByName('loyalty_number')) {
      progCol.fields.add(new TextField({ name: 'loyalty_number' }))
    }
    if (!progCol.fields.getByName('encrypted_password')) {
      progCol.fields.add(new TextField({ name: 'encrypted_password' }))
    }

    // Detalhes pessoais do titular
    if (!progCol.fields.getByName('holder_name')) {
      progCol.fields.add(new TextField({ name: 'holder_name' }))
    }
    if (!progCol.fields.getByName('identity_doc')) {
      progCol.fields.add(new TextField({ name: 'identity_doc' }))
    }
    if (!progCol.fields.getByName('passport_number')) {
      progCol.fields.add(new TextField({ name: 'passport_number' }))
    }
    if (!progCol.fields.getByName('passport_expiry')) {
      progCol.fields.add(new DateField({ name: 'passport_expiry' }))
    }

    // Visto Americano
    if (!progCol.fields.getByName('visa_number')) {
      progCol.fields.add(new TextField({ name: 'visa_number' }))
    }
    if (!progCol.fields.getByName('visa_type')) {
      progCol.fields.add(new TextField({ name: 'visa_type' }))
    }
    if (!progCol.fields.getByName('visa_issue_date')) {
      progCol.fields.add(new DateField({ name: 'visa_issue_date' }))
    }
    if (!progCol.fields.getByName('visa_expiry_date')) {
      progCol.fields.add(new DateField({ name: 'visa_expiry_date' }))
    }
    if (!progCol.fields.getByName('visa_country')) {
      progCol.fields.add(new TextField({ name: 'visa_country' }))
    }

    // Validade das milhas no programa (para alertas dinâmicos de vencimento)
    if (!progCol.fields.getByName('miles_expiry_date')) {
      progCol.fields.add(new DateField({ name: 'miles_expiry_date' }))
    }

    app.save(progCol)
  },
  (app) => {
    var progCol = app.findCollectionByNameOrId('programs')
    var fieldsToRemove = [
      'loyalty_number',
      'encrypted_password',
      'holder_name',
      'identity_doc',
      'passport_number',
      'passport_expiry',
      'visa_number',
      'visa_type',
      'visa_issue_date',
      'visa_expiry_date',
      'visa_country',
      'miles_expiry_date',
    ]
    for (var i = 0; i < fieldsToRemove.length; i++) {
      if (progCol.fields.getByName(fieldsToRemove[i])) {
        progCol.fields.removeByName(fieldsToRemove[i])
      }
    }
    app.save(progCol)
  },
)
