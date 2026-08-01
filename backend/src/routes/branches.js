const express = require('express');
const Branch = require('../models/Branch');
const { protect } = require('../middleware/auth');
const { isAdmin, isManagerOrAdmin } = require('../middleware/rbac');

const router = express.Router();

/**
 * GET /api/branches
 * Get all branches (admin sees all, branch_manager sees their own)
 */
router.get('/', protect, isManagerOrAdmin, async (req, res) => {
  try {
    const filter = { isActive: true };

    // Branch managers only see their own branch
    if (req.user.role === 'branch_manager') {
      filter._id = req.user.branch;
    }

    const branches = await Branch.find(filter)
      .populate('manager', 'firstName lastName email')
      .sort({ name: 1 });

    res.json({ count: branches.length, branches });
  } catch (error) {
    console.error('Get branches error:', error.message);
    res.status(500).json({ error: 'Server error.' });
  }
});

/**
 * GET /api/branches/:branchId
 * Get a single branch with its technicians
 */
router.get('/:branchId', protect, isManagerOrAdmin, async (req, res) => {
  try {
    const branch = await Branch.findById(req.params.branchId)
      .populate('manager', 'firstName lastName email phone')
      .populate('technicians');

    if (!branch) {
      return res.status(404).json({ error: 'Branch not found.' });
    }

    // Branch managers can only view their own branch
    if (
      req.user.role === 'branch_manager' &&
      req.user.branch?.toString() !== branch._id.toString()
    ) {
      return res.status(403).json({ error: 'Access denied to this branch.' });
    }

    res.json({ branch });
  } catch (error) {
    console.error('Get branch error:', error.message);
    res.status(500).json({ error: 'Server error.' });
  }
});

/**
 * POST /api/branches
 * Create a new branch (admin only)
 */
router.post('/', protect, isAdmin, async (req, res) => {
  try {
    const { name, code, address, location, manager, contactNumber, email } = req.body;

    // Check for duplicate name or code
    const existing = await Branch.findOne({
      $or: [{ name }, { code: code?.toUpperCase() }],
    });

    if (existing) {
      return res.status(400).json({ error: 'Branch name or code already exists.' });
    }

    const branch = await Branch.create({
      name,
      code,
      address,
      location,
      manager,
      contactNumber,
      email,
    });

    res.status(201).json({ message: 'Branch created', branch });
  } catch (error) {
    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map((e) => e.message);
      return res.status(400).json({ error: messages.join(', ') });
    }
    console.error('Create branch error:', error.message);
    res.status(500).json({ error: 'Server error.' });
  }
});

/**
 * PATCH /api/branches/:branchId
 * Update a branch (admin only)
 */
router.patch('/:branchId', protect, isAdmin, async (req, res) => {
  try {
    const allowedFields = ['name', 'code', 'address', 'location', 'manager', 'contactNumber', 'email', 'isActive'];
    const updates = {};

    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    }

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({ error: 'No valid fields to update.' });
    }

    const branch = await Branch.findByIdAndUpdate(req.params.branchId, updates, {
      new: true,
      runValidators: true,
    }).populate('manager', 'firstName lastName email');

    if (!branch) {
      return res.status(404).json({ error: 'Branch not found.' });
    }

    res.json({ message: 'Branch updated', branch });
  } catch (error) {
    console.error('Update branch error:', error.message);
    res.status(500).json({ error: 'Server error.' });
  }
});

/**
 * DELETE /api/branches/:branchId
 * Soft-delete a branch (admin only) - sets isActive to false
 */
router.delete('/:branchId', protect, isAdmin, async (req, res) => {
  try {
    const branch = await Branch.findByIdAndUpdate(
      req.params.branchId,
      { isActive: false },
      { new: true }
    );

    if (!branch) {
      return res.status(404).json({ error: 'Branch not found.' });
    }

    res.json({ message: 'Branch deactivated', branch: { id: branch._id, name: branch.name } });
  } catch (error) {
    console.error('Delete branch error:', error.message);
    res.status(500).json({ error: 'Server error.' });
  }
});

module.exports = router;
