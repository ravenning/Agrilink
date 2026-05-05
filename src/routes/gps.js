const express = require('express');
const Land = require('../models/Land');
const { protect } = require('../middleware/auth');

const router = express.Router();

// In-memory GPS store (replace with Redis in production)
const gpsStore = new Map();

// @route  POST /api/gps/ping
// @desc   Send GPS ping for a land location
// @access Private
router.post('/ping', protect, async (req, res) => {
  try {
    const { landId, latitude, longitude, accuracy } = req.body;

    if (!latitude || !longitude) {
      return res.status(400).json({ success: false, message: 'Latitude and longitude required.' });
    }

    const ping = {
      userId: req.user._id,
      userName: req.user.name,
      userRole: req.user.role,
      landId: landId || null,
      latitude: parseFloat(latitude),
      longitude: parseFloat(longitude),
      accuracy: accuracy || null,
      timestamp: new Date()
    };

    // Store latest ping for this user
    gpsStore.set(req.user._id.toString(), ping);

    // Emit via Socket.IO
    const io = req.app.get('io');
    if (io) {
      io.to('admin_room').emit('gps_received', ping);
      if (landId) {
        io.to(`land_${landId}`).emit('land_gps_update', ping);
      }
    }

    res.json({ success: true, message: 'GPS ping recorded.', ping });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error recording GPS ping.' });
  }
});

// @route  GET /api/gps/live
// @desc   Get all live GPS pings (admin dashboard)
// @access Private (Admin)
router.get('/live', protect, async (req, res) => {
  try {
    const livePings = Array.from(gpsStore.values())
      .filter(p => (Date.now() - new Date(p.timestamp)) < 5 * 60 * 1000); // last 5 min

    res.json({ success: true, count: livePings.length, pings: livePings });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error fetching GPS data.' });
  }
});

// @route  GET /api/gps/lands
// @desc   Get all land GPS coordinates for map
// @access Public
router.get('/lands', async (req, res) => {
  try {
    const { bounds } = req.query;
    let filter = { status: { $in: ['available', 'under_contract'] } };

    // Filter by map bounds [swLng, swLat, neLng, neLat]
    if (bounds) {
      const [swLng, swLat, neLng, neLat] = bounds.split(',').map(Number);
      filter['location'] = {
        $geoWithin: {
          $box: [[swLng, swLat], [neLng, neLat]]
        }
      };
    }

    const lands = await Land.find(filter)
      .select('title location sizeHectares soilType pricePerYear status isVerified')
      .populate('ownerId', 'name phone');

    const geoJSON = {
      type: 'FeatureCollection',
      features: lands.map(land => ({
        type: 'Feature',
        geometry: {
          type: 'Point',
          coordinates: land.location.coordinates
        },
        properties: {
          id: land._id,
          title: land.title,
          size: land.sizeHectares,
          soilType: land.soilType,
          price: land.pricePerYear,
          status: land.status,
          isVerified: land.isVerified,
          state: land.location.state,
          address: land.location.address,
          owner: land.ownerId?.name
        }
      }))
    };

    res.json({ success: true, count: lands.length, geoJSON });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error fetching GPS land data.' });
  }
});

// @route  GET /api/gps/boundary/:landId
// @desc   Get GPS boundary polygon for a land
// @access Public
router.get('/boundary/:landId', async (req, res) => {
  try {
    const land = await Land.findById(req.params.landId).select('title boundary location sizeHectares');
    if (!land) return res.status(404).json({ success: false, message: 'Land not found.' });

    if (!land.boundary || !land.boundary.coordinates?.length) {
      // Generate approximate boundary from center point
      const [lng, lat] = land.location.coordinates;
      const offset = Math.sqrt(land.sizeHectares) * 0.005; // Rough offset in degrees
      const approxBoundary = {
        type: 'Polygon',
        coordinates: [[
          [lng - offset, lat - offset],
          [lng + offset, lat - offset],
          [lng + offset, lat + offset],
          [lng - offset, lat + offset],
          [lng - offset, lat - offset]
        ]]
      };
      return res.json({ success: true, boundary: approxBoundary, isApproximate: true });
    }

    res.json({ success: true, boundary: land.boundary, isApproximate: false });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error fetching boundary.' });
  }
});

// @route  PUT /api/gps/boundary/:landId
// @desc   Save GPS boundary for a land
// @access Private (Land owner)
router.put('/boundary/:landId', protect, async (req, res) => {
  try {
    const { coordinates } = req.body;
    const land = await Land.findById(req.params.landId);
    if (!land) return res.status(404).json({ success: false, message: 'Land not found.' });

    if (land.ownerId.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Not authorized.' });
    }

    land.boundary = { type: 'Polygon', coordinates };
    await land.save();

    res.json({ success: true, message: 'GPS boundary saved.', boundary: land.boundary });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error saving boundary.' });
  }
});

module.exports = router;
