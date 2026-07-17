migrate(
  (app) => {
    // Programs Collection
    const programs = new Collection({
      name: 'programs',
      type: 'base',
      listRule: "@request.auth.id != '' && user_id = @request.auth.id",
      viewRule: "@request.auth.id != '' && user_id = @request.auth.id",
      createRule: "@request.auth.id != ''",
      updateRule: "@request.auth.id != '' && user_id = @request.auth.id",
      deleteRule: "@request.auth.id != '' && user_id = @request.auth.id",
      fields: [
        {
          name: 'user_id',
          type: 'relation',
          required: true,
          collectionId: '_pb_users_auth_',
          cascadeDelete: true,
          maxSelect: 1,
        },
        { name: 'name', type: 'text', required: true },
        { name: 'slug', type: 'text', required: true },
        { name: 'balance', type: 'number', required: true },
        { name: 'avg_cost', type: 'number', required: true },
        { name: 'total_inventory_value', type: 'number', required: true },
        { name: 'alert_message', type: 'text' },
        { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
        { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
      ],
      indexes: ['CREATE UNIQUE INDEX idx_programs_slug ON programs (user_id, slug)'],
    })
    app.save(programs)

    // Transactions Collection
    const transactions = new Collection({
      name: 'transactions',
      type: 'base',
      listRule: "@request.auth.id != '' && user_id = @request.auth.id",
      viewRule: "@request.auth.id != '' && user_id = @request.auth.id",
      createRule: "@request.auth.id != ''",
      updateRule: "@request.auth.id != '' && user_id = @request.auth.id",
      deleteRule: "@request.auth.id != '' && user_id = @request.auth.id",
      fields: [
        {
          name: 'user_id',
          type: 'relation',
          required: true,
          collectionId: '_pb_users_auth_',
          cascadeDelete: true,
          maxSelect: 1,
        },
        {
          name: 'program_id',
          type: 'relation',
          required: true,
          collectionId: app.findCollectionByNameOrId('programs').id,
          cascadeDelete: true,
          maxSelect: 1,
        },
        { name: 'date', type: 'text', required: true },
        {
          name: 'type',
          type: 'select',
          required: true,
          values: ['saldo_inicial', 'voo', 'clube', 'cartao', 'resgate', 'reembolso', 'nomad'],
          maxSelect: 1,
        },
        { name: 'quantity', type: 'number', required: true },
        { name: 'is_credit', type: 'bool' },
        { name: 'balance_after', type: 'number', required: true },
        { name: 'unit_cost', type: 'number' },
        { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
        { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
      ],
      indexes: ['CREATE INDEX idx_transactions_date ON transactions (user_id, date DESC)'],
    })
    app.save(transactions)
  },
  (app) => {
    const transactions = app.findCollectionByNameOrId('transactions')
    app.delete(transactions)

    const programs = app.findCollectionByNameOrId('programs')
    app.delete(programs)
  },
)
