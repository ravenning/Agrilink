const express = require('express');
const User = require('../models/User');
const Land = require('../models/Land');
const Contract = require('../models/Contract');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

// @route  GET /api/users/:id/profile
// @desc   Get public profile of a user
// @access Public
router.get('/:id/profile', async (req, res) => {
  try {
    const user = await User.findById(req.params.id)
      .select('name role location isVerified totalLandsListed farmingExperience cropsSpecialty createdAt');

    if (!user || !user.isActive) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }

    // Get counts
    const [landsCount, contractsCount] = await Promise.all([
      user.role === 'landowner' ? Land.countDocuments({ ownerId: user._id }) : 0,
      Contract.countDocuments({
        [user.role === 'farmer' ? 'farmerId' : 'ownerId']: user._id,
        status: { $in: ['active', 'completed'] }
      })
    ]);

    res.json({
      success: true,
      user: {
        ...user.toObject(),
        stats: { lands: landsCount, contracts: contractsCount }
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error fetching profile.' });
  }
});

// @route  GET /api/users/:id/lands
// @desc   Get lands listed by a landowner
// @access Public
router.get('/:id/lands', async (req, res) => {
  try {
    const lands = await Land.find({ ownerId: req.params.id, status: 'available' })
      .select('title location sizeHectares soilType pricePerYear status images features')
      .sort({ createdAt: -1 });

    res.json({ success: true, count: lands.length, lands });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error fetching lands.' });
  }
});

// @route  GET /api/users/farmers
// @desc   List farmers (for landowners to browse)
// @access Private (Landowner / Admin)
router.get('/role/farmers', protect, authorize('landowner', 'admin'), async (req, res) => {
  try {
    const { state, experience, crops, page = 1, limit = 12 } = req.query;
    const filter = { role: 'farmer', isActive: true };

    if (state) filter['location.state'] = new RegExp(state, 'i');
    if (experience) filter.farmingExperience = { $gte: parseInt(experience) };
    if (crops) filter.cropsSpecialty = { $in: crops.split(',').map(c => c.trim()) };

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const [farmers, total] = await Promise.all([
      User.find(filter)
        .select('name location isVerified farmingExperience cropsSpecialty createdAt')
        .sort({ farmingExperience: -1 })
        .skip(skip)
        .limit(parseInt(limit)),
      User.countDocuments(filter)
    ]);

    res.json({ success: true, count: farmers.length, total, farmers });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error fetching farmers.' });
  }
});

// @route  GET /api/users/landowners
// @desc   List landowners
// @access Private
router.get('/role/landowners', protect, async (req, res) => {
  try {
    const { state, page = 1, limit = 12 } = req.query;
    const filter = { role: 'landowner', isActive: true };
    if (state) filter['location.state'] = new RegExp(state, 'i');

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const [owners, total] = await Promise.all([
      User.find(filter)
        .select('name location isVerified totalLandsListed createdAt')
        .sort({ totalLandsListed: -1 })
        .skip(skip)
        .limit(parseInt(limit)),
      User.countDocuments(filter)
    ]);

    res.json({ success: true, count: owners.length, total, owners });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error fetching landowners.' });
  }
});

// @route  GET /api/users/me/dashboard
// @desc   Get personalised dashboard data for current user
// @access Private
router.get('/me/dashboard', protect, async (req, res) => {
  try {
    const userId = req.user._id;
    const role = req.user.role;

    if (role === 'farmer') {
      const [myContracts, nearbyLands] = await Promise.all([
        Contract.find({ farmerId: userId })
          .populate('landId', 'title location sizeHectares soilType')
          .sort({ createdAt: -1 })
          .limit(5),
        Land.find({ status: 'available' }).limit(6).select('title location sizeHectares pricePerYear soilType')
      ]);

      const stats = {
        active: myContracts.filter(c => c.status === 'active').length,
        pending: myContracts.filter(c => c.status === 'pending').length,
        completed: myContracts.filter(c => c.status === 'completed').length
      };

      return res.json({ success: true, role, stats, recentContracts: myContracts, nearbyLands });
    }

    if (role === 'landowner') {
      const [myLands, pendingContracts, activeContracts] = await Promise.all([
        Land.find({ ownerId: userId }).select('title status sizeHectares pricePerYear viewCount requestCount'),
        Contract.find({ ownerId: userId, status: 'pending' })
          .populate('farmerId', 'name phone farmingExperience')
          .populate('landId', 'title sizeHectares'),
        Contract.find({ ownerId: userId, status: 'active' })
          .populate('farmerId', 'name phone')
          .populate('landId', 'title')
      ]);

      const totalRevenue = activeContracts.reduce((s, c) => s + c.totalAmount, 0);

      return res.json({
        success: true, role,
        stats: {
          totalLands: myLands.length,
          availableLands: myLands.filter(l => l.status === 'available').length,
          pendingRequests: pendingContracts.length,
          activeContracts: activeContracts.length,
          totalRevenue
        },
        myLands,
        pendingContracts,
        activeContracts
      });
    }

    // Admin dashboard
    const [users, lands, contracts] = await Promise.all([
      User.countDocuments(),
      Land.countDocuments(),
      Contract.countDocuments()
    ]);
    res.json({ success: true, role, stats: { users, lands, contracts } });

  } catch (error) {
    console.error('Dashboard error:', error);
    res.status(500).json({ success: false, message: 'Error loading dashboard.' });
  }
});

module.exports = router;
