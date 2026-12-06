const mongoose = require('mongoose');

const productSchema = new mongoose.Schema(
  {
    id: { type: Number, required: true, unique: true, index: true },
    name: { type: String, required: true, trim: true },
    desc: { type: String, required: true, trim: true },
    long: { type: String, default: '' },
    specs: { type: [String], default: [] },
    price: { type: Number, required: true, min: 0 },
    c: { type: String, default: '#8a4b73' },
    cat: { type: String, required: true, trim: true },
    type: { type: String, default: 'box' },
    img: { type: String, default: '' },
    colors: {
      type: [{ name: String, hex: String, _id: false }],
      default: []
    },
    sizesCm: {
      type: [Number],
      default: []
    },
    hidden: { type: Boolean, default: false }
  },
  { timestamps: true }
);

module.exports = mongoose.model('Product', productSchema);
