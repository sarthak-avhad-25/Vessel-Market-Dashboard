import mongoose from 'mongoose';
import { REGIONS } from '../constants/regions.js';

const rateSchema = new mongoose.Schema(
  {
    vessel: {
      type: String,
      required: [true, 'vessel is required'],
      trim: true,
    },
    region: {
      type: String,
      required: [true, 'region is required'],
      enum: {
        values: REGIONS,
        message: `region must be one of: ${REGIONS.join(', ')}`,
      },
      trim: true,
    },
    date: {
      type: Date,
      required: [true, 'date is required'],
    },
    hireRate: {
      type: Number,
      required: [true, 'hireRate is required'],
      min: [0, 'hireRate must be non-negative'],
    },
    marketRate: {
      type: Number,
      required: [true, 'marketRate is required'],
      min: [0, 'marketRate must be non-negative'],
    },
    hsCode: {
      type: String,
      required: [true, 'hsCode is required'],
      trim: true,
    },
  },
  {
    collection: 'rates',
    timestamps: true,
  }
);

// One record per vessel per day.
rateSchema.index({ vessel: 1, date: 1 }, { unique: true });

// Fast date-range lookups and fleet aggregations.
rateSchema.index({ date: 1 });

export const Rate = mongoose.model('Rate', rateSchema);
