require('dotenv').config();
const mongoose = require('mongoose');
const Product = require('./models/Product');
const DEFAULT_PRODUCTS = require('./data/defaultProducts');

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/joysticklovers';

async function seed() {
  await mongoose.connect(MONGODB_URI);
  let created = 0;
  let updated = 0;

  for (const item of DEFAULT_PRODUCTS) {
    const existing = await Product.findOne({ id: item.id });
    if (!existing) {
      await Product.create(item);
      created++;
    } else {
      await Product.updateOne({ id: item.id }, { $set: item });
      updated++;
    }
  }

  console.log(`Seed complete. Created ${created} new products, updated ${updated} existing products.`);
  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
