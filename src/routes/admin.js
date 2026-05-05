const express = require('express');
const User = require('../models/User');
const Land = require('../models/Land');
const Contract = require('../models/Contract');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

// All admin routes require admin role
router.use(protect, authorize('admin'));

// @route  GET /api/admin/stats
// @desc   Get platform-wide statistics
// @access Admin
router.get('/stats', async (req, res) => {
  try {
    const [
      totalUsers, totalFarmers, totalOwners,
      totalLands, availableLands, contractedLands,
      totalContracts, activeContracts, pendingContracts,
      completedContracts, disputedContracts
    ] = await Promise.all([
      User.countDocuments({ isActive: true }),
      User.countDocuments({ role: 'farmer', isActive: true }),
      User.countDocuments({ role: 'landowner', isActive: true }),
      Land.countDocuments(),
      Land.countDocuments({ status: 'available' }),
      Land.countDocuments({ status: 'under_contract' }),
      Contract.countDocuments(),
      Contract.countDocuments({ status: 'active' }),
      Contract.countDocuments({ status: 'pending' }),
      Contract.countDocuments({ status: 'completed' }),
      Contract.countDocuments({ status: 'disputed' })
    ]);

    // Total contract value
    const revenueData = await Contract.aggregate([
      { $match: { status: { $in: ['active', 'completed'] } } },
      { $group: { _id: null, total: { $sum: '$totalAmount' }, count: { $sum: 1 } } }
    ]);

    // Monthly contracts (last 6 months)
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);

    const monthlyContracts = await Contract.aggregate([
      { $match: { createdAt: { $gte: sixMonthsAgo } } },
      {
        $group: {
          _id: {
            year: { $year: '$createdAt' },
            month: { $month: '$createdAt' }
          },
          count: { $sum: 1 },
          value: { $sum: '$totalAmount' }
        }
      },
      { $sort: { '_id.year': 1, '_id.month': 1 } }
    ]);

    // Contracts by state
    const contractsByState = await Contract.aggregate([
      { $lookup: { from: 'lands', localField: 'landId', foreignField: '_id', as: 'land' } },
      { $unwind: '$land' },
      { $group: { _id: '$land.location.state', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 10 }
    ]);

    res.json({
      success: true,
      stats: {
        users: { total: totalUsers, farmers: totalFarmers, landowners: totalOwners },
        lands: { total: totalLands, available: availableLands, underContract: contractedLands },
        contracts: {
          total: totalContracts,
          active: activeContracts,
          pending: pendingContracts,
          completed: completedContracts,
          disputed: disputedContracts,
          completionRate: totalContracts > 0
            ? Math.round((completedContracts / totalContracts) * 100) + '%'
            : '0%'
        },
        revenue: revenueData[0] || { total: 0, count: 0 }
      },
      charts: {
        monthlyContracts,
        contractsByState
      }
    });
  } catch (error) {
    console.error('Admin stats error:', error);
    res.status(500).json({ success: false, message: 'Error fetching statistics.' });
  }
});

// @route  GET /api/admin/users
// @desc   Get all users with filtering
// @access Admin
router.get('/users', async (req, res) => {
  try {
    const { role, isActive, search, page = 1, limit = 20 } = req.query;
    const filter = {};
    if (role) filter.role = role;
    if (isActive !== undefined) filter.isActive = isActive === 'true';
    if (search) {
      filter.$or = [
        { name: new RegExp(search, 'i') },
        { email: new RegExp(search, 'i') }
      ];
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const [users, total] = await Promise.all([
      User.find(filter).sort({ createdAt: -1 }).skip(skip).limit(parseInt(limit)),
      User.countDocuments(filter)
    ]);

    res.json({ success: true, count: users.length, total, pages: Math.ceil(total / parseInt(limit)), users });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error fetching users.' });
  }
});

// @route  PUT /api/admin/users/:id/suspend
// @desc   Suspend or reactivate a user
// @access Admin
router.put('/users/:id/suspend', async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ success: false, message: 'User not found.' });
    if (user.role === 'admin') return res.status(400).json({ success: false, message: 'Cannot suspend an admin.' });

    user.isActive = !user.isActive;
    await user.save();

    const io = req.app.get('io');
    if (io && !user.isActive) {
      io.to(`user_${user._id}`).emit('account_suspended', {
        message: 'Your account has been suspended. Contact admin@agrilink.ng.'
      });
    }

    res.json({
      success: true,
      message: `User ${user.isActive ? 'reactivated' : 'suspended'} successfully.`,
      user
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error updating user status.' });
  }
});

// @route  PUT /api/admin/users/:id/verify
// @desc   Verify a user account
// @access Admin
router.put('/users/:id/verify', async (req, res) => {
  try {
    const user = await User.findByIdAndUpdate(
      req.params.id,
      { isVerified: true },
      { new: true }
    );
    if (!user) return res.status(404).json({ success: false, message: 'User not found.' });
    res.json({ success: true, message: 'User verified.', user });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error verifying user.' });
  }
});

// @route  PUT /api/admin/lands/:id/verify
// @desc   Verify a land listing
// @access Admin
router.put('/lands/:id/verify', async (req, res) => {
  try {
    const land = await Land.findByIdAndUpdate(
      req.params.id,
      { isVerified: true },
      { new: true }
    ).populate('ownerId', 'name email');

    if (!land) return res.status(404).json({ success: false, message: 'Land not found.' });
    res.json({ success: true, message: 'Land verified.', land });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error verifying land.' });
  }
});

// @route  GET /api/admin/disputes
// @desc   Get all disputed contracts
// @access Admin
router.get('/disputes', async (req, res) => {
  try {
    const disputes = await Contract.find({ status: 'disputed' })
      .populate('landId', 'title location')
      .populate('farmerId', 'name email phone')
      .populate('ownerId', 'name email phone')
      .sort({ 'dispute.filedAt': -1 });

    res.json({ success: true, count: disputes.length, disputes });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error fetching disputes.' });
  }
});

// @route  GET /api/admin/activity
// @desc   Get recent platform activity log
// @access Admin
router.get('/activity', async (req, res) => {
  try {
    const recentContracts = await Contract.find()
      .populate('landId', 'title')
      .populate('farmerId', 'name')
      .sort({ updatedAt: -1 })
      .limit(20)
      .select('contractNumber status farmerId landId updatedAt activityLog');

    res.json({ success: true, activity: recentContracts });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error fetching activity.' });
  }
});

module.exports = router;
