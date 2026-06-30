const mongoose = require("mongoose");

const indentSchema = new mongoose.Schema(
  {
    itemName: {
      type: String,
      required: true,
      trim: true,
    },
    quantity: {
      type: Number,
      required: true,
      min: 1,
    },
    approverId: {
      type: String,
      required: true,
      trim: true,
    },
    priority: {
      type: String,
      default: "Normal",
    },
    status: {
      type: String,
      enum: ["PENDING", "APPROVED"],
      default: "PENDING",
    },
    requestedBy: {
      type: String,
      required: true,
    },
    approvedBy: {
      type: String,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Indent", indentSchema);