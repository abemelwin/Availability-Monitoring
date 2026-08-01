const express = require('express');
const User = require('../models/User');
const Location = require('../models/Location');
const { protect } = require('../middleware/auth');
const { isManagerOrAdmin, selfOrManager, branchAccess } = require('../middleware/rbac');
const { getIO } = require('../config/socket');

const router = express.Router();

/**
 * GET /api/technicians
 * Get all technicians (admin sees all, branch_manager sees their branch)
 */
router.get('/', protect, isManagerOrAdmin, async (req, res) => {
  try {
    const filter = { role: 'technician', isActive: true };

    // Branch managers only see their own branch
    if (req.user.role === 'branch_manager') {
      filter.branch = req.user.branch;
    } else if (req.query.branch) {
      filter.branch = req.query.branch;
    }

    // Optional status filter
    if (req.query.status) {
      filter.status = req.query.status;
    }

    const technicians = await User.find(filter)
      .select('-password')
      .populate('branch', 'name code')
      .sort({ lastName: 1 });

    res.json({ count: technicians.length, technicians });
  } catch (error) {
    console.error('Get technicians error:', error.message);
    res.status(500).json({ error: 'Server error.' });
  }
});

/**
 * GET /api/technicians/:technicianId
 * Get a single technician's details
 */
router.get('/:technicianId', protect, selfOrManager, async (req, res) => {
  try {
    const technician = await User.findById(req.params.technicianId)
      .select('-password')
      .populate('branch', 'name code address');

    if (!technician || technician.role !== 'technician') {
      return res.status(404).json({ error: 'Technician not found.' });
    }

    res.json({ technician });
  } catch (error) {
    console.error('Get technician error:', error.message);
    res.status(500).json({ error: 'Server error.' });
  }
});

/**
 * PATCH /api/technicians/:technicianId/status
 * Update technician availability status
 * Technicians can update their own, managers can update their branch's technicians
 */
router.patch('/:technicianId/status', protect, selfOrManager, async (req, res) => {
  try {
    const { status } = req.body;
    const validStatuses = ['available', 'unavailable', 'on_job', 'offline'];

    if (!status || !validStatuses.includes(status)) {
      return res.status(400).json({
        error: `Invalid status. Must be one of: ${validStatuses.join(', ')}`,
      });
    }

    const technician = await User.findByIdAndUpdate(
      req.params.technicianId,
      { status },
      { new: true, runValidators: true }
    ).select('-password');

    if (!technician) {
      return res.status(404).json({ error: 'Technician not found.' });
    }

    res.json({
      message: `Status updated to '${status}'`,
      technician: {
        id: technician._id,
        fullName: technician.fullName,
        status: technician.status,
        branch: technician.branch,
      },
    });

    // Broadcast status change to all connected clients
    try {
      const io = getIO();
      io.emit('technician:statusChanged', {
        technicianId: technician._id,
        fullName: technician.fullName,
        status: technician.status,
        branch: technician.branch,
        updatedAt: new Date(),
      });
    } catch (socketError) {
      console.error('Socket broadcast error:', socketError.message);
    }
  } catch (error) {
    console.error('Update status error:', error.message);
    res.status(500).json({ error: 'Server error.' });
  }
});

/**
 * POST /api/technicians/:technicianId/location
 * Update technician's current GPS location and save to history
 */
router.post('/:technicianId/location', protect, selfOrManager, async (req, res) => {
  try {
    const { latitude, longitude, accuracy, speed, heading, battery } = req.body;

    if (latitude == null || longitude == null) {
      return res.status(400).json({ error: 'Latitude and longitude are required.' });
    }

    const coordinates = [longitude, latitude]; // GeoJSON format: [lng, lat]

    // Update user's current location
    const technician = await User.findByIdAndUpdate(
      req.params.technicianId,
      {
        currentLocation: { type: 'Point', coordinates },
        lastLocationUpdate: new Date(),
      },
      { new: true }
    ).select('-password');

    if (!technician) {
      return res.status(404).json({ error: 'Technician not found.' });
    }

    // Save to location history
    await Location.create({
      technician: req.params.technicianId,
      location: { type: 'Point', coordinates },
      accuracy,
      speed,
      heading,
      battery,
      recordedAt: new Date(),
    });

    res.json({
      message: 'Location updated',
      location: {
        latitude,
        longitude,
        accuracy,
        updatedAt: technician.lastLocationUpdate,
      },
    });

    // Broadcast location update to all connected clients
    try {
      const io = getIO();
      io.emit('technician:locationUpdated', {
        technicianId: technician._id,
        location: { latitude, longitude },
        accuracy,
        updatedAt: technician.lastLocationUpdate,
      });
    } catch (socketError) {
      console.error('Socket broadcast error:', socketError.message);
    }
  } catch (error) {
    console.error('Update location error:', error.message);
    res.status(500).json({ error: 'Server error.' });
  }
});

/**
 * GET /api/technicians/:technicianId/location/history
 * Get location history for a technician
 */
router.get('/:technicianId/location/history', protect, selfOrManager, async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 50;
    const since = req.query.since ? new Date(req.query.since) : null;

    const filter = { technician: req.params.technicianId };
    if (since) {
      filter.recordedAt = { $gte: since };
    }

    const history = await Location.find(filter)
      .sort({ recordedAt: -1 })
      .limit(limit)
      .select('location accuracy speed heading battery recordedAt');

    res.json({ count: history.length, history });
  } catch (error) {
    console.error('Get location history error:', error.message);
    res.status(500).json({ error: 'Server error.' });
  }
});

module.exports = router;
