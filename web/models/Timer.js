import mongoose from "mongoose";

const timerSchema = new mongoose.Schema(
  {
    shop: {
      type: String,
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    type: {
      type: String,
      enum: ["fixed", "evergreen"],
      required: true,
    },
    startDate: {
      type: Date,
    },
    endDate: {
      type: Date,
    },
    description: {
      type: String,
      default: "",
      trim: true,
      maxlength: 500,
    },
    durationMinutes: {
      type: Number,
      min: 1,
    },
    targeting: {
      type: {
        type: String,
        enum: ["all", "products", "collections"],
        default: "all",
      },
      ids: {
        type: [String],
        default: [],
      },
    },
    active: {
      type: Boolean,
      default: true,
    },
    impressions: {
      type: Number,
      default: 0,
    },
    addToCartClicks: {
      type: Number,
      default: 0,
    },
  },
  { timestamps: true }
);

timerSchema.index({ shop: 1, active: 1 });

export default mongoose.model("Timer", timerSchema);
