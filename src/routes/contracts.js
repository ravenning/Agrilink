const express = require('express');
const { body, validationResult } = require('express-validator');
const Contract = require('../models/Contract');
const Land = require('../models/Land');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

// @route  GET /api/contracts
// @desc   Get contracts for current user (farmer sees theirs, owner sees theirs, admin sees all)
// @access Private
router.get('/', protect, async (req, res) => {
  try {
    const { status, page = 1, limit = 10 } = req.query;
    const filter = {};

    if (req.user.role === 'farmer') filter.farmerId = req.user.id;
    else if (req.user.role === 'landowner') filter.ownerId = req.user.id;
    // admin: no filter — sees everything

    if (status) filter.status = status;

    const skip = (parseInt(page) - 1) * parseInt(limit);

    const [contracts, total] = await Promise.all([
      Contract.find(filter)
        .populate('landId', 'title location sizeHectares soilType images')
        .populate('farmerId', 'name email phone')
        .populate('ownerId', 'name email phone')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(parseInt(limit)),
      Contract.countDocuments(filter)
    ]);

    res.json({
      success: true,
      count: contracts.length,
      total,
      pages: Math.ceil(total / parseInt(limit)),
      contracts
    });
  } catch (error) {
    console.error('Get contracts error:', error);
    res.status(500).json({ success: false, message: 'Error fetching contracts.' });
  }
});

// @route  GET /api/contracts/:id
// @desc   Get single contract
// @access Private (parties involved or admin)
router.get('/:id', protect, async (req, res) => {
  try {
    const contract = await Contract.findById(req.params.id)
      .populate('landId', 'title location sizeHectares soilType pricePerYear images boundary')
      .populate('farmerId', 'name email phone location')
      .populate('ownerId', 'name email phone location')
      .populate('activityLog.performedBy', 'name role');

    if (!contract) return res.status(404).json({ success: false, message: 'Contract not found.' });

    const isParty = [
      contract.farmerId._id.toString(),
      contract.ownerId._id.toString()
    ].includes(req.user.id);

    if (!isParty && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Not authorized to view this contract.' });
    }

    res.json({ success: true, contract });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error fetching contract.' });
  }
});

// @route  POST /api/contracts
// @desc   Create contract request (farmer requests land)
// @access Private (Farmer)
router.post('/', protect, authorize('farmer'), [
  body('landId').notEmpty().withMessage('Land ID is required'),
  body('startDate').isISO8601().withMessage('Valid start date required'),
  body('endDate').isISO8601().withMessage('Valid end date required'),
  body('paymentTerms').isIn(['full_upfront', 'half_upfront', 'quarterly', 'monthly'])
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, errors: errors.array() });
    }

    const { landId, startDate, endDate, paymentTerms, intendedCrop, specialConditions } = req.body;

    // Check land exists and is available
    const land = await Land.findById(landId);
    if (!land) return res.status(404).json({ success: false, message: 'Land not found.' });
    if (land.status !== 'available') {
      return res.status(400).json({ success: false, message: 'This land is not available for contract.' });
    }

    // Check farmer doesn't already have pending/active contract on this land
    const existingContract = await Contract.findOne({
      landId,
      farmerId: req.user.id,
      status: { $in: ['pending', 'active', 'approved'] }
    });
    if (existingContract) {
      return res.status(400).json({
        success: false,
        message: 'You already have an active/pending request for this land.'
      });
    }

    // Calculate duration and total amount
    const start = new Date(startDate);
    const end = new Date(endDate);
    const durationYears = (end - start) / (1000 * 60 * 60 * 24 * 365);
    const totalAmount = Math.round(land.pricePerYear * durationYears);

    const contract = await Contract.create({
      landId,
      farmerId: req.user.id,
      ownerId: land.ownerId,
      startDate: start,
      endDate: end,
      totalAmount,
      paymentTerms,
      intendedCrop,
      specialConditions,
      activityLog: [{
        action: 'Contract requested',
        performedBy: req.user.id,
        note: `Farmer requested land for ${intendedCrop || 'farming'}`
      }]
    });

    // Update land request count
    await Land.findByIdAndUpdate(landId, { $inc: { requestCount: 1 } });

    await contract.populate([
      { path: 'landId', select: 'title location sizeHectares' },
      { path: 'ownerId', select: 'name email phone' }
    ]);

    // Emit real-time notification (Socket.IO)
    const io = req.app.get('io');
    if (io) {
      io.to(`user_${land.ownerId}`).emit('new_contract_request', {
        message: `New contract request for ${land.title}`,
        contract
      });
    }

    res.status(201).json({
      success: true,
      message: 'Contract request sent! The landowner will review your request.',
      contract
    });
  } catch (error) {
    console.error('Create contract error:', error);
    res.status(500).json({ success: false, message: 'Error creating contract.' });
  }
});

// @route  PUT /api/contracts/:id/approve
// @desc   Approve a contract (landowner action)
// @access Private (Landowner)
router.put('/:id/approve', protect, authorize('landowner', 'admin'), async (req, res) => {
  try {
    const contract = await Contract.findById(req.params.id);
    if (!contract) return res.status(404).json({ success: false, message: 'Contract not found.' });

    if (contract.ownerId.toString() !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Only the landowner can approve this contract.' });
    }

    if (contract.status !== 'pending') {
      return res.status(400).json({ success: false, message: `Cannot approve a ${contract.status} contract.` });
    }

    contract.status = 'active';
    contract.approvedAt = new Date();
    contract.approvedBy = req.user.id;
    contract.addActivity('Contract approved', req.user.id, 'Landowner approved the contract');
    await contract.save();

    // Update land status
    await Land.findByIdAndUpdate(contract.landId, { status: 'under_contract' });

    // Notify farmer via socket
    const io = req.app.get('io');
    if (io) {
      io.to(`user_${contract.farmerId}`).emit('contract_approved', {
        message: 'Your contract request has been approved!',
        contractId: contract._id,
        contractNumber: contract.contractNumber
      });
    }

    res.json({ success: true, message: 'Contract approved! The farmer has been notified.', contract });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error approving contract.' });
  }
});

// @route  PUT /api/contracts/:id/reject
// @desc   Reject a contract request
// @access Private (Landowner)
router.put('/:id/reject', protect, authorize('landowner', 'admin'), async (req, res) => {
  try {
    const { reason } = req.body;
    const contract = await Contract.findById(req.params.id);
    if (!contract) return res.status(404).json({ success: false, message: 'Contract not found.' });

    if (contract.ownerId.toString() !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Only the landowner can reject this contract.' });
    }

    contract.status = 'rejected';
    contract.rejectedAt = new Date();
    contract.rejectionReason = reason;
    contract.addActivity('Contract rejected', req.user.id, reason || 'No reason provided');
    await contract.save();

    const io = req.app.get('io');
    if (io) {
      io.to(`user_${contract.farmerId}`).emit('contract_rejected', {
        message: 'Your contract request was not approved.',
        reason,
        contractId: contract._id
      });
    }

    res.json({ success: true, message: 'Contract rejected.', contract });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error rejecting contract.' });
  }
});

// @route  PUT /api/contracts/:id/complete
// @desc   Mark contract as completed
// @access Private (Admin or involved party)
router.put('/:id/complete', protect, async (req, res) => {
  try {
    const contract = await Contract.findById(req.params.id);
    if (!contract) return res.status(404).json({ success: false, message: 'Contract not found.' });

    if (contract.status !== 'active') {
      return res.status(400).json({ success: false, message: 'Only active contracts can be completed.' });
    }

    contract.status = 'completed';
    contract.addActivity('Contract completed', req.user.id);
    await contract.save();

    // Free up the land
    await Land.findByIdAndUpdate(contract.landId, { status: 'available' });

    res.json({ success: true, message: 'Contract marked as completed.', contract });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error completing contract.' });
  }
});

// @route  POST /api/contracts/:id/dispute
// @desc   File a dispute on a contract
// @access Private (involved parties)
router.post('/:id/dispute', protect, async (req, res) => {
  try {
    const { reason } = req.body;
    if (!reason) return res.status(400).json({ success: false, message: 'Dispute reason is required.' });

    const contract = await Contract.findById(req.params.id);
    if (!contract) return res.status(404).json({ success: false, message: 'Contract not found.' });

    const isParty = [contract.farmerId.toString(), contract.ownerId.toString()].includes(req.user.id);
    if (!isParty) return res.status(403).json({ success: false, message: 'Not authorized to dispute this contract.' });

    contract.status = 'disputed';
    contract.dispute = {
      isDisputed: true,
      filedAt: new Date(),
      filedBy: req.user.id,
      reason
    };
    contract.addActivity('Dispute filed', req.user.id, reason);
    await contract.save();

    // Notify admin via socket
    const io = req.app.get('io');
    if (io) {
      io.to('admin_room').emit('dispute_filed', {
        message: 'A dispute has been filed and requires review.',
        contractId: contract._id,
        contractNumber: contract.contractNumber
      });
    }

    res.json({ success: true, message: 'Dispute filed. Admin will review within 48 hours.', contract });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error filing dispute.' });
  }
});

// @route  PUT /api/contracts/:id/resolve-dispute
// @desc   Resolve a dispute (Admin only)
// @access Private (Admin)
router.put('/:id/resolve-dispute', protect, authorize('admin'), async (req, res) => {
  try {
    const { resolution } = req.body;
    const contract = await Contract.findById(req.params.id);
    if (!contract) return res.status(404).json({ success: false, message: 'Contract not found.' });

    contract.dispute.resolution = resolution;
    contract.dispute.resolvedAt = new Date();
    contract.dispute.resolvedBy = req.user.id;
    contract.status = 'active'; // Reinstate contract after resolution
    contract.addActivity('Dispute resolved', req.user.id, resolution);
    await contract.save();

    res.json({ success: true, message: 'Dispute resolved.', contract });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error resolving dispute.' });
  }
});

// @route  POST /api/contracts/:id/payment
// @desc   Record a payment
// @access Private (Farmer)
router.post('/:id/payment', protect, authorize('farmer'), async (req, res) => {
  try {
    const { amount, method, reference } = req.body;
    const contract = await Contract.findById(req.params.id);
    if (!contract) return res.status(404).json({ success: false, message: 'Contract not found.' });

    if (contract.farmerId.toString() !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Not authorized.' });
    }

    contract.payments.push({ amount, method, reference });
    contract.addActivity('Payment recorded', req.user.id, `₦${amount.toLocaleString()} via ${method}`);
    await contract.save();

    res.json({ success: true, message: 'Payment recorded.', contract });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error recording payment.' });
  }
});

module.exports = router;
