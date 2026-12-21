import { Router } from 'express';
import { REGIONS } from '../constants/regions.js';
import { requireAdmin } from '../middleware/requireAdmin.js';
import { Rate } from '../models/Rate.js';
import { formatIsoDate, parseIsoDate } from '../utils/date.js';

const router = Router();

function parseNonNegativeNumber(value) {
  if (typeof value === 'boolean' || value === null || value === undefined) {
    return null;
  }
  if (typeof value === 'string' && value.trim() === '') {
    return null;
  }
  const num = Number(value);
  if (!Number.isFinite(num) || num < 0) {
    return null;
  }
  return num;
}

function buildDateFilter(fromRaw, toRaw) {
  const filter = {};

  if (fromRaw !== undefined && fromRaw !== '') {
    const fromDate = parseIsoDate(String(fromRaw));
    if (!fromDate) {
      return { error: 'Invalid "from" date. Expected YYYY-MM-DD.' };
    }
    filter.$gte = fromDate;
  }

  if (toRaw !== undefined && toRaw !== '') {
    const toDate = parseIsoDate(String(toRaw));
    if (!toDate) {
      return { error: 'Invalid "to" date. Expected YYYY-MM-DD.' };
    }
    filter.$lte = toDate;
  }

  if (filter.$gte && filter.$lte && filter.$gte > filter.$lte) {
    return { error: '"from" date must be on or before "to" date.' };
  }

  return { filter: Object.keys(filter).length > 0 ? filter : null };
}

// POST /api/rates — Admin only: add a daily vessel rate entry
router.post('/', requireAdmin, async (req, res, next) => {
  try {
    const { vessel, region, date, hireRate, marketRate, hsCode } = req.body ?? {};

    const cleanVessel = typeof vessel === 'string' ? vessel.trim() : '';
    const cleanRegion = typeof region === 'string' ? region.trim() : '';
    const cleanHsCode = typeof hsCode === 'string' ? hsCode.trim() : '';
    const parsedDate = parseIsoDate(date);
    const parsedHireRate = parseNonNegativeNumber(hireRate);
    const parsedMarketRate = parseNonNegativeNumber(marketRate);

    const errors = [];
    if (!cleanVessel) errors.push('vessel is required.');
    if (!REGIONS.includes(cleanRegion)) {
      errors.push(`region must be one of: ${REGIONS.join(', ')}.`);
    }
    if (!parsedDate) errors.push('date is required in YYYY-MM-DD format.');
    if (parsedHireRate === null) errors.push('hireRate must be a non-negative number.');
    if (parsedMarketRate === null) errors.push('marketRate must be a non-negative number.');
    if (!cleanHsCode) errors.push('hsCode is required.');

    if (errors.length > 0) {
      return res.status(400).json({ error: 'Validation failed.', details: errors });
    }

    const created = await Rate.create({
      vessel: cleanVessel,
      region: cleanRegion,
      date: parsedDate,
      hireRate: parsedHireRate,
      marketRate: parsedMarketRate,
      hsCode: cleanHsCode,
    });

    return res.status(201).json({
      id: created._id,
      vessel: created.vessel,
      region: created.region,
      date: formatIsoDate(created.date),
      hireRate: created.hireRate,
      marketRate: created.marketRate,
      hsCode: created.hsCode,
    });
  } catch (err) {
    if (err?.code === 11000) {
      return res.status(409).json({
        error: 'A rate entry for this vessel and date already exists.',
      });
    }
    if (err?.name === 'ValidationError') {
      return res.status(400).json({
        error: 'Validation failed.',
        details: Object.values(err.errors).map((e) => e.message),
      });
    }
    return next(err);
  }
});

// GET /api/rates/aggregate?from=&to= — Admin only: daily sums across all vessels (NO hsCode)
router.get('/aggregate', requireAdmin, async (req, res, next) => {
  try {
    const { filter: dateFilter, error } = buildDateFilter(req.query.from, req.query.to);
    if (error) {
      return res.status(400).json({ error });
    }

    const pipeline = [];
    if (dateFilter) {
      pipeline.push({ $match: { date: dateFilter } });
    }

    pipeline.push(
      {
        $group: {
          _id: '$date',
          hireRateSum: { $sum: '$hireRate' },
          marketRateSum: { $sum: '$marketRate' },
        },
      },
      { $sort: { _id: 1 } },
      {
        $project: {
          _id: 0,
          date: {
            $dateToString: {
              format: '%Y-%m-%d',
              date: '$_id',
              timezone: 'UTC',
            },
          },
          hireRateSum: { $round: ['$hireRateSum', 2] },
          marketRateSum: { $round: ['$marketRateSum', 2] },
        },
      }
    );

    const data = await Rate.aggregate(pipeline);
    return res.json({ data });
  } catch (err) {
    return next(err);
  }
});

// GET /api/rates?vessel=&from=&to= — All roles: per-vessel series including hsCode
router.get('/', async (req, res, next) => {
  try {
    const vessel = typeof req.query.vessel === 'string' ? req.query.vessel.trim() : '';
    if (!vessel) {
      return res.status(400).json({ error: 'Query parameter "vessel" is required.' });
    }

    const { filter: dateFilter, error } = buildDateFilter(req.query.from, req.query.to);
    if (error) {
      return res.status(400).json({ error });
    }

    const query = { vessel };
    if (dateFilter) {
      query.date = dateFilter;
    }

    const docs = await Rate.find(query)
      .sort({ date: 1 })
      .select({ _id: 0, date: 1, hireRate: 1, marketRate: 1, hsCode: 1 })
      .lean();

    const data = docs.map((doc) => ({
      date: formatIsoDate(doc.date),
      hireRate: doc.hireRate,
      marketRate: doc.marketRate,
      hsCode: doc.hsCode,
    }));

    return res.json({ vessel, data });
  } catch (err) {
    return next(err);
  }
});

export default router;
