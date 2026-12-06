require('dotenv').config();
const path = require('path');
const crypto = require('crypto');
const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');

const Product = require('../models/Product');
const Order = require('../models/Order');
const DEFAULT_PRODUCTS = require('../data/defaultProducts');

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/joysticklovers';

const SIZE_UPCHARGE = 4;
const STORE_CONFIG = {
  shipping: 6,
  coins: {
    BTC: { rate: 95000, addr: 'bc1q9aadenl75amcq0h82xd2x4dcxrxnldq40r34h2', dp: 6 },
    ETH: { rate: 3400, addr: '0x4Bd03E52DA3B0E85A21232635E7F2f6622383D69', dp: 5 },
    USDT: { rate: 1, addr: '0x4Bd03E52DA3B0E85A21232635E7F2f6622383D69', dp: 2 },
    USDC: { rate: 1, addr: '0x4Bd03E52DA3B0E85A21232635E7F2f6622383D69', dp: 2 }
  }
};

app.use(cors());
app.use(express.json({ limit: '5mb' }));

// Reuse one connection across serverless invocations (Vercel warm starts).
let dbPromise = null;
async function connectDb() {
  if (mongoose.connection.readyState === 1) return mongoose.connection;
  if (!dbPromise) {
    dbPromise = mongoose
      .connect(MONGODB_URI, { serverSelectionTimeoutMS: 5000 })
      .then(async () => {
        await seedIfEmpty();
        return mongoose.connection;
      })
      .catch((err) => {
        dbPromise = null;
        throw err;
      });
  }
  return dbPromise;
}

async function requireDb(req, res, next) {
  try {
    await connectDb();
  } catch (err) {
    return res.status(503).json({ error: 'Database is not connected. Check MONGODB_URI and ensure MongoDB is running.' });
  }
  if (mongoose.connection.readyState !== 1) {
    return res.status(503).json({ error: 'Database is not connected. Check MONGODB_URI and ensure MongoDB is running.' });
  }
  next();
}

app.get('/api/health', async (req, res) => {
  try { await connectDb(); } catch (err) { /* report the state below */ }
  const states = ['disconnected', 'connected', 'connecting', 'disconnecting'];
  res.json({
    ok: mongoose.connection.readyState === 1,
    db: states[mongoose.connection.readyState] || 'unknown'
  });
});

app.get('/api/products', requireDb, async (req, res) => {
  try {
    const products = await Product.find().sort({ id: 1 }).lean();
    res.json(products);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch products.' });
  }
});

app.post('/api/products', requireDb, async (req, res) => {
  try {
    const { name, cat, price, desc, long, specs, c, type, img, colors, sizesCm, hidden } = req.body || {};
    const trimmedName = String(name || '').trim();
    const trimmedCat = String(cat || '').trim();
    const trimmedDesc = String(desc || '').trim();
    const numericPrice = Number(price);

    if (!trimmedName || !trimmedCat || !trimmedDesc || Number.isNaN(numericPrice) || numericPrice < 0) {
      return res.status(400).json({ error: 'Please provide valid name, category, price, and description.' });
    }

    const last = await Product.findOne().sort({ id: -1 }).select('id').lean();
    const nextId = last ? last.id + 1 : 1;

    const shortDesc = trimmedDesc.length > 90 ? trimmedDesc.slice(0, 87) + '…' : trimmedDesc;
    const product = await Product.create({
      id: nextId,
      name: trimmedName,
      desc: shortDesc,
      long: String(long || trimmedDesc).trim(),
      specs: Array.isArray(specs) ? specs : [],
      price: numericPrice,
      c: c || '#8a4b73',
      cat: trimmedCat,
      type: type || 'box',
      img: typeof img === 'string' ? img : '',
      colors: Array.isArray(colors) ? colors.filter((x) => x && x.name && x.hex) : [],
      sizesCm: Array.isArray(sizesCm) ? sizesCm.map(Number).filter((n) => !Number.isNaN(n) && n > 0) : [],
      hidden: Boolean(hidden)
    });

    res.status(201).json(product);
  } catch (err) {
    res.status(500).json({ error: 'Failed to save product.' });
  }
});

app.delete('/api/products/:id', requireDb, async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (Number.isNaN(id)) {
      return res.status(400).json({ error: 'Invalid product ID.' });
    }
    const deleted = await Product.findOneAndDelete({ id });
    if (!deleted) {
      return res.status(404).json({ error: 'Product not found.' });
    }
    res.json({ deleted: true, id });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete product.' });
  }
});

app.get('/api/orders', requireDb, async (req, res) => {
  try {
    const orders = await Order.find().sort({ createdAt: -1 }).limit(100).lean();
    res.json(orders);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch orders.' });
  }
});

app.get('/api/orders/:orderId', requireDb, async (req, res) => {
  try {
    const order = await Order.findOne({ orderId: req.params.orderId }).lean();
    if (!order) {
      return res.status(404).json({ error: 'Order not found.' });
    }
    res.json(order);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch order.' });
  }
});

app.post('/api/orders', requireDb, async (req, res) => {
  try {
    const { items, coin, shipping, txHash } = req.body || {};
    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ error: 'Order must contain at least one item.' });
    }

    const coinKey = String(coin || '').toUpperCase();
    const coinCfg = STORE_CONFIG.coins[coinKey];
    if (!coinCfg) {
      return res.status(400).json({ error: 'Unsupported cryptocurrency.' });
    }

    const ship = shipping || {};
    const requiredFields = ['first', 'last', 'street', 'zip', 'country', 'phone'];
    for (const field of requiredFields) {
      if (!String(ship[field] || '').trim()) {
        return res.status(400).json({ error: `Missing shipping field: ${field}` });
      }
    }

    const productIds = items.map((item) => Number(item.productId)).filter((id) => !Number.isNaN(id));
    const dbProducts = await Product.find({ id: { $in: productIds } }).lean();
    const productMap = new Map(dbProducts.map((p) => [p.id, p]));

    const orderItems = [];
    let subtotal = 0;

    for (const item of items) {
      const pid = Number(item.productId);
      const qty = Math.floor(Number(item.qty));
      const prod = productMap.get(pid);
      if (!prod || qty < 1) {
        return res.status(400).json({ error: `Invalid product or quantity for product ID ${item.productId}.` });
      }
      const requestedSize = item.sizeCm !== undefined && item.sizeCm !== null && item.sizeCm !== '' && !Number.isNaN(Number(item.sizeCm))
        ? Number(item.sizeCm)
        : null;
      const sizes = Array.isArray(prod.sizesCm) ? prod.sizesCm : [];
      const sizeIdx = requestedSize !== null ? sizes.indexOf(requestedSize) : -1;
      const unitPrice = prod.price + (sizeIdx > 0 ? sizeIdx * SIZE_UPCHARGE : 0);

      orderItems.push({
        productId: prod.id,
        name: prod.name,
        price: unitPrice,
        qty,
        color: String(item.color || '').trim(),
        sizeCm: requestedSize
      });
      subtotal += unitPrice * qty;
    }

    const shippingCost = STORE_CONFIG.shipping;
    const total = subtotal + shippingCost;
    const cryptoAmount = (total / coinCfg.rate).toFixed(coinCfg.dp);
    const orderId = 'DC-' + crypto.randomBytes(3).toString('hex').toUpperCase();

    const order = await Order.create({
      orderId,
      items: orderItems,
      subtotal,
      shippingCost,
      total,
      coin: coinKey,
      cryptoAmount,
      walletAddress: coinCfg.addr,
      txHash: String(txHash || '').trim().slice(0, 100),
      network: coinKey === 'ETH' ? 'ethereum' : '',
      shipping: {
        first: String(ship.first).trim(),
        last: String(ship.last).trim(),
        street: String(ship.street).trim(),
        apt: String(ship.apt || '').trim(),
        zip: String(ship.zip).trim(),
        country: String(ship.country).trim(),
        phone: String(ship.phone).trim(),
        dial: String(ship.dial || '').trim()
      }
    });

    res.status(201).json({ orderId: order.orderId, order });
  } catch (err) {
    res.status(500).json({ error: 'Failed to place order.' });
  }
});

app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, '..', '2.html'));
});

app.use(express.static(path.join(__dirname, '..')));

async function seedIfEmpty() {
  const count = await Product.countDocuments();
  if (count === 0) {
    await Product.insertMany(DEFAULT_PRODUCTS);
    console.log(`Seeded ${DEFAULT_PRODUCTS.length} default products into MongoDB.`);
  }
}

async function start() {
  app.listen(PORT, () => {
    console.log(`JoyStickLovers running at http://localhost:${PORT}`);
  });

  try {
    await connectDb();
    console.log('Connected to MongoDB');
  } catch (err) {
    console.error('MongoDB connection error:', err.message);
    console.error('Database endpoints will return 503 until MongoDB is reachable.');
  }
}

if (require.main === module) {
  start();
}

module.exports = app;
