const mongoose = require("mongoose");

const leadSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, trim: true },
    phone: { type: String, trim: true },
    message: { type: String, required: true, trim: true },
    interestType: { type: String, trim: true },
    investmentRange: { type: String, trim: true },
  },
  { timestamps: true }
);

module.exports = mongoose.models.Lead || mongoose.model("Lead", leadSchema);
