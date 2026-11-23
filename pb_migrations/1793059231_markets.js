/// <reference path="../pb_data/types.d.ts" />

// Markets (same as 0026_markets in packages/backend-sql/migrations.ts): checkout sessions and orders
// keep the exchange rate they were priced with (1 store-currency unit = exchange_rate units of
// `currency`). Empty / 0 on older rows means 1 (the store currency).
migrate(
  (app) => {
    for (const name of ["checkout_sessions", "orders"]) {
      const collection = app.findCollectionByNameOrId(name);
      collection.fields.add(new Field({ type: "number", name: "exchange_rate", min: 0 }));
      app.save(collection);
    }
  },
  (app) => {
    for (const name of ["checkout_sessions", "orders"]) {
      const collection = app.findCollectionByNameOrId(name);
      collection.fields.removeByName("exchange_rate");
      app.save(collection);
    }
  },
);
