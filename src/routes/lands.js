const express = require('express');
const { body, query, validationResult } = require('express-validator');
const Land = require('../models/Land');
const Contract = require('../models/Contract');
const { protect, authorize, optionalAuth } = require('../middleware/auth');

const router = express.Router();

// @route  GET /api/lands
// @desc   Get all available lands with filtering & pagination
// @access Public
router.get('/', optionalAuth, async (req, res) => {
  try {
    const {
      status = 'available',
      soilType,
      minSize,
      maxSize,
      minPrice,
      maxPrice,
      state,
      features,
      page = 1,
      limit = 12,
      sortBy = 'createdAt',
      order = 'desc'
    } = req.query;

    const filter = {};
    if (status) filter.status = status;
    if (soilType) filter.soilType = soilType;
    if (state) filter['location.state'] = new RegExp(state, 'i');
    if (minSize || maxSize) {
      filter.sizeHectares = {};
      if (minSize) filter.sizeHectares.$gte = parseFloat(minSize);
      if (maxSize) filter.sizeHectares.$lte = parseFloat(maxSize);
    }
    if (minPrice || maxPrice) {
      filter.pricePerYear = {};
      if (minPrice) filter.pricePerYear.$gte = parseFloat(minPrice);
      if (maxPrice) filter.pricePerYear.$lte = parseFloat(maxPrice);
    }
    if (features) {
      const featureList = features.split(',').map(f => f.trim());
      filter.features = { $in: featureList };
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const sortObj = { [sortBy]: order === 'asc' ? 1 : -1 };

    const [lands, total] = await Promise.all([
      Land.find(filter)
        .populate('ownerId', 'name phone email location')
        .sort(sortObj)
        .skip(skip)
        .limit(parseInt(limit)),
      Land.countDocuments(filter)
    ]);

    res.json({
      success: true,
      count: lands.length,
      total,
      pages: Math.ceil(total / parseInt(limit)),
      currentPage: parseInt(page),
      lands
    });
  } catch (error) {
    console.error('Get lands error:', error);
    res.status(500).json({ success: false, message: 'Error fetching lands.' });
  }
});

// @route  GET /api/lands/nearby
// @desc   Get lands near GPS coordinates
// @access Public
router.get('/nearby', async (req, res) => {
  try {
    const { lat, lng, radius = 50 } = req.query;

    if (!lat || !lng) {
      return res.status(400).json({
        success: false,
        message: 'Latitude (lat) and longitude (lng) are required.'
      });
    }

    const lands = await Land.findNearby(
      parseFloat(lng),
      parseFloat(lat),
      parseFloat(radius)
    );

    // Calculate distance for each land
    const landsWithDistance = lands.map(land => {
      const landLng = land.location.coordinates[0];
      const landLat = land.location.coordinates[1];
      const R = 6371; // Earth radius km
      const dLat = (landLat - parseFloat(lat)) * Math.PI / 180;
      const dLng = (landLng - parseFloat(lng)) * Math.PI / 180;
      const a = Math.sin(dLat/2)**2 +
                Math.cos(parseFloat(lat)*Math.PI/180) *
                Math.cos(landLat*Math.PI/180) *
                Math.sin(dLng/2)**2;
      const distanceKm = R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
      return { ...land.toObject(), distanceKm: Math.round(distanceKm * 10) / 10 };
    });

    res.json({
      success: true,
      count: landsWithDistance.length,
      center: { lat: parseFloat(lat), lng: parseFloat(lng) },
      radiusKm: parseFloat(radius),
      lands: landsWithDistance
    });
  } catch (error) {
    console.error('Nearby lands error:', error);
    res.status(500).json({ success: false, message: 'Error finding nearby lands.' });
  }
});

// @route  GET /api/lands/my
// @desc   Get lands owned by current user
// @access Private (Landowner)
router.get('/my', protect, authorize('landowner', 'admin'), async (req, res) => {
  try {
    const lands = await Land.find({ ownerId: req.user.id })
      .populate('activeContract')
      .sort({ createdAt: -1 });

    res.json({ success: true, count: lands.length, lands });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error fetching your lands.' });
  }
});

// @route  GET /api/lands/:id
// @desc   Get single land by ID
// @access Public
router.get('/:id', optionalAuth, async (req, res) => {
  try {
    const land = await Land.findById(req.params.id)
      .populate('ownerId', 'name phone email location isVerified')
      .populate('activeContract');

    if (!land) {
      return res.status(404).json({ success: false, message: 'Land not found.' });
    }

    // Increment view count
    await Land.findByIdAndUpdate(req.params.id, { $inc: { viewCount: 1 } });

    // Find 3 nearby lands
    const [lng, lat] = land.location.coordinates;
    const nearbyLands = await Land.find({
      _id: { $ne: land._id },
      location: {
        $near: {
          $geometry: { type: 'Point', coordinates: [lng, lat] },
          $maxDistance: 100000 // 100km
        }
      },
      status: 'available'
    }).limit(3).select('title location sizeHectares pricePerYear soilType');

    res.json({ success: true, land, nearbyLands });
  } catch (error) {
    console.error('Get land error:', error);
    res.status(500).json({ success: false, message: 'Error fetching land.' });
  }
});

// @route  POST /api/lands
// @desc   Create new land listing
// @access Private (Landowner)
router.post('/', protect, authorize('landowner', 'admin'), [
  body('title').notEmpty().trim().withMessage('Title is required'),
  body('description').notEmpty().withMessage('Description is required'),
  body('location.coordinates').isArray({ min: 2, max: 2 }).withMessage('GPS coordinates [lng, lat] required'),
  body('sizeHectares').isFloat({ min: 0.1 }).withMessage('Valid size required'),
  body('soilType').notEmpty().withMessage('Soil type required'),
  body('pricePerYear').isFloat({ min: 0 }).withMessage('Valid price required')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, errors: errors.array() });
    }

    const landData = { ...req.body, ownerId: req.user.id };
    const land = await Land.create(landData);

    await land.populate('ownerId', 'name email phone');

    // Update owner's land count
    await require('../models/User').findByIdAndUpdate(
      req.user.id,
      { $inc: { totalLandsListed: 1 } }
    );

    res.status(201).json({
      success: true,
      message: 'Land listed successfully!',
      land
    });
  } catch (error) {
    console.error('Create land error:', error);
    res.status(500).json({ success: false, message: 'Error creating land listing.' });
  }
});

// @route  PUT /api/lands/:id
// @desc   Update land listing
// @access Private (Owner only)
router.put('/:id', protect, authorize('landowner', 'admin'), async (req, res) => {
  try {
    const land = await Land.findById(req.params.id);
    if (!land) return res.status(404).json({ success: false, message: 'Land not found.' });

    if (land.ownerId.toString() !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Not authorized to edit this land.' });
    }

    const notAllowed = ['ownerId', 'isVerified', 'viewCount', 'requestCount'];
    notAllowed.forEach(f => delete req.body[f]);

    const updated = await Land.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true
    }).populate('ownerId', 'name email phone');

    res.json({ success: true, message: 'Land updated.', land: updated });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error updating land.' });
  }
});

// @route  DELETE /api/lands/:id
// @desc   Delete land listing
// @access Private (Owner or Admin)
router.delete('/:id', protect, authorize('landowner', 'admin'), async (req, res) => {
  try {
    const land = await Land.findById(req.params.id);
    if (!land) return res.status(404).json({ success: false, message: 'Land not found.' });

    if (land.ownerId.toString() !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Not authorized.' });
    }

    const activeContract = await Contract.findOne({ landId: req.params.id, status: 'active' });
    if (activeContract) {
      return res.status(400).json({
        success: false,
        message: 'Cannot delete land with an active contract.'
      });
    }

    await Land.findByIdAndDelete(req.params.id);
    res.json({ success: true, message: 'Land listing deleted.' });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error deleting land.' });
  }
});

module.exports = router;
