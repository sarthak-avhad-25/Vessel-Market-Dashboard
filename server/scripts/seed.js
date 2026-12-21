import 'dotenv/config';
import mongoose from 'mongoose';
import { Rate } from '../src/models/Rate.js';

const MONGODB_URI = process.env.MONGODB_URI;
const RESET = process.argv.includes('--reset');

if (!MONGODB_URI) {
  console.error('Missing MONGODB_URI environment variable. Copy .env.example to .env.');
  process.exit(1);
}

const VESSELS = [
  {
    name: 'East Bangkok',
    region: 'Southeast Asia',
    baseHire: 108,
    hsCodes: ['HS1_38', 'HS1_42', 'HS1_45'],
    phase: 0.2,
  },
  {
    name: 'West Singapore',
    region: 'Southeast Asia',
    baseHire: 94,
    hsCodes: ['HS2_14', 'HS2_19', 'HS2_23'],
    phase: 1.1,
  },
  {
    name: 'Gulf Horizon',
    region: 'Middle East',
    baseHire: 88,
    hsCodes: ['HS3_21', 'HS3_27', 'HS3_31'],
    phase: 2.3,
  },
  {
    name: 'Nordic Star',
    region: 'Europe',
    baseHire: 82,
    hsCodes: ['HS4_08', 'HS4_11', 'HS4_15'],
    phase: 3.4,
  },
  {
    name: 'Pacific Meridian',
    region: 'East Asia',
    baseHire: 78,
    hsCodes: ['HS5_33', 'HS5_37', 'HS5_41'],
    phase: 4.5,
  },
];

// Deterministic pseudo-random helper so re-running the seed produces identical series.
function seededNoise(seed) {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}

function buildRecords() {
  const start = Date.UTC(2025, 4, 1); // 2025-05-01
  const end = Date.UTC(2025, 8, 30); // 2025-09-30
  const msPerDay = 24 * 60 * 60 * 1000;
  const totalDays = Math.round((end - start) / msPerDay) + 1; // 153 days

  const records = [];

  for (let d = 0; d < totalDays; d += 1) {
    const date = new Date(start + d * msPerDay);

    for (let v = 0; v < VESSELS.length; v += 1) {
      const vessel = VESSELS[v];
      const trend = (d / totalDays) * 4;
      const hireWave = Math.sin((d / 28) + vessel.phase) * 1.6;
      const hireRate = Math.round(vessel.baseHire + hireWave);

      const marketSwing =
        Math.sin((d / 7) + vessel.phase * 2) * 3.2 +
        (seededNoise(d * 10 + v) - 0.5) * 6.5;
      const marketRate = Math.max(0, Math.round(vessel.baseHire + trend + marketSwing));

      const hsIndex = Math.floor(d / 51) % vessel.hsCodes.length;
      const hsCode = vessel.hsCodes[hsIndex];

      records.push({
        vessel: vessel.name,
        region: vessel.region,
        date,
        hireRate,
        marketRate,
        hsCode,
      });
    }
  }

  return records;
}

async function seed() {
  try {
    await mongoose.connect(MONGODB_URI);
    await Rate.syncIndexes();

    if (RESET) {
      const deleted = await Rate.deleteMany({});
      console.log(`Cleared ${deleted.deletedCount} existing records.`);
    }

    const records = buildRecords();
    const ops = records.map((record) => ({
      updateOne: {
        filter: { vessel: record.vessel, date: record.date },
        update: { $setOnInsert: record },
        upsert: true,
      },
    }));

    const result = await Rate.bulkWrite(ops, { ordered: false });
    console.log(
      `Seed complete: ${result.upsertedCount} inserted, ` +
        `${records.length - result.upsertedCount} already existed ` +
        `(${VESSELS.length} vessels, 2025-05-01 to 2025-09-30).`
    );
  } catch (err) {
    console.error('Seed failed:', err);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

seed();
