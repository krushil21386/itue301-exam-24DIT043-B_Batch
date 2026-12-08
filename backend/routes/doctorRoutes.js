const express = require('express');
const mongoose = require('mongoose');
const Doctor = require('../models/Doctor');
const authGuard = require('../middleware/authGuard');
const authorize = require('../middleware/authorize');
const cache = require('../utils/cache');

const router = express.Router();
const DOCTORS_CACHE_KEY = 'doctors:all';

// GET /api/v1/doctors (Public, cached with node-cache)
router.get('/', async (req, res, next) => {
  const start = process.hrtime.bigint();
  try {
    const cachedDoctors = cache.get(DOCTORS_CACHE_KEY);
    if (cachedDoctors) {
      const elapsedMs = Number(process.hrtime.bigint() - start) / 1e6;
      res.set('X-Cache', 'HIT');
      return res.json({
        success: true,
        source: 'cache',
        responseTimeMs: Number(elapsedMs.toFixed(3)),
        doctors: cachedDoctors,
      });
    }

    const doctors = await Doctor.find().sort({ name: 1 }).lean();
    cache.set(DOCTORS_CACHE_KEY, doctors);
    const elapsedMs = Number(process.hrtime.bigint() - start) / 1e6;
    res.set('X-Cache', 'MISS');
    res.json({
      success: true,
      source: 'database',
      responseTimeMs: Number(elapsedMs.toFixed(3)),
      doctors,
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/v1/doctors (Admin only)
router.post('/', authGuard, authorize('admin'), async (req, res, next) => {
  try {
    const { name, specialization, consultationFee, isAvailable, userId } = req.body;
    const doctor = await Doctor.create({
      name,
      specialization,
      consultationFee,
      isAvailable: isAvailable !== undefined ? isAvailable : true,
      userId,
    });
    cache.del(DOCTORS_CACHE_KEY);
    res.status(201).json({ success: true, doctor });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/v1/doctors/:id (Doctor only: toggle isAvailable & invalidate cache)
router.patch('/:id', authGuard, authorize('doctor'), async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid doctor ID.',
      });
    }

    const doctor = await Doctor.findById(req.params.id);
    if (!doctor) {
      return res.status(404).json({
        success: false,
        message: 'Doctor not found.',
      });
    }

    doctor.isAvailable =
      req.body && req.body.isAvailable !== undefined
        ? Boolean(req.body.isAvailable)
        : !doctor.isAvailable;

    await doctor.save();
    cache.del(DOCTORS_CACHE_KEY);
    res.json({ success: true, doctor });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
