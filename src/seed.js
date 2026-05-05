require('dotenv').config();
const mongoose = require('mongoose');
const User = require('./models/User');
const Land = require('./models/Land');
const Contract = require('./models/Contract');

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/agrilink';

const seed = async () => {
  try {
    await mongoose.connect(MONGODB_URI);
    console.log('✅ Connected to MongoDB');

    // Clear existing data
    await Promise.all([User.deleteMany(), Land.deleteMany(), Contract.deleteMany()]);
    console.log('🗑️  Cleared existing data');

    // ── USERS ──────────────────────────────────────────────────────
    const users = await User.create([
      {
        name: 'System Admin',
        email: 'admin@agrilink.ng',
        password: 'Admin1234',
        role: 'admin',
        isVerified: true,
        location: { state: 'FCT', address: 'Abuja' }
      },
      {
        name: 'Chukwuemeka Nwachukwu',
        email: 'emeka@agrilink.ng',
        password: 'Farmer1234',
        role: 'landowner',
        phone: '08012345678',
        isVerified: true,
        location: { state: 'Enugu', lga: 'Enugu North' },
        totalLandsListed: 3
      },
      {
        name: 'Fatima Abdullahi',
        email: 'fatima@agrilink.ng',
        password: 'Owner1234',
        role: 'landowner',
        phone: '08098765432',
        isVerified: true,
        location: { state: 'Kano', lga: 'Kano Municipal' }
      },
      {
        name: 'Ibrahim Musa',
        email: 'ibrahim@agrilink.ng',
        password: 'Farmer1234',
        role: 'farmer',
        phone: '07031234567',
        isVerified: true,
        location: { state: 'Kano', lga: 'Kano Municipal' },
        farmingExperience: 8,
        cropsSpecialty: ['Maize', 'Sorghum', 'Millet']
      },
      {
        name: 'Amina Yusuf',
        email: 'amina@agrilink.ng',
        password: 'Farmer1234',
        role: 'farmer',
        phone: '08123456789',
        isVerified: true,
        location: { state: 'Kaduna', lga: 'Zaria' },
        farmingExperience: 5,
        cropsSpecialty: ['Rice', 'Cassava']
      },
      {
        name: 'Blessing Obi',
        email: 'blessing@agrilink.ng',
        password: 'Farmer1234',
        role: 'farmer',
        phone: '09087654321',
        location: { state: 'Delta', lga: 'Warri South' },
        farmingExperience: 3,
        cropsSpecialty: ['Yam', 'Cassava', 'Plantain']
      }
    ]);
    console.log(`👥 Created ${users.length} users`);

    const [admin, emeka, fatima, ibrahim, amina, blessing] = users;

    // ── LANDS ──────────────────────────────────────────────────────
    const lands = await Land.create([
      {
        title: 'Benue Valley Farmland',
        description: 'Rich alluvial soil land in the heart of Benue. Perfect for yam, maize, and sorghum. Close to River Benue with excellent water access year-round.',
        ownerId: emeka._id,
        location: {
          type: 'Point',
          coordinates: [8.9, 7.3], // [lng, lat]
          address: 'Gboko, Benue State',
          state: 'Benue',
          lga: 'Gboko',
          village: 'Tse Agberagba'
        },
        sizeHectares: 8.2,
        soilType: 'Alluvial',
        terrain: 'Valley',
        waterAccess: { hasIrrigation: true, hasRiver: true, hasRainwater: true },
        pricePerYear: 180000,
        isNegotiable: true,
        status: 'under_contract',
        isVerified: true,
        features: ['Irrigated', 'River Access', 'Fertile', 'Road Access'],
        viewCount: 47,
        requestCount: 5
      },
      {
        title: 'Kano Dryland Plots',
        description: 'Well-maintained dry season farmland in Kano with excellent borehole access. Sandy loam soil ideal for groundnut, millet and sorghum cultivation.',
        ownerId: fatima._id,
        location: {
          type: 'Point',
          coordinates: [8.5167, 12.0022],
          address: 'Wudil, Kano State',
          state: 'Kano',
          lga: 'Wudil',
          village: 'Wudil Town'
        },
        sizeHectares: 3.5,
        soilType: 'Sandy Loam',
        terrain: 'Flat',
        waterAccess: { hasBorehole: true, hasRainwater: true },
        pricePerYear: 65000,
        isNegotiable: false,
        status: 'available',
        isVerified: true,
        features: ['Drip-ready', 'Flat', 'Road Access', 'Borehole'],
        viewCount: 23,
        requestCount: 2
      },
      {
        title: 'Ogun River Basin Land',
        description: 'Premium farmland next to Ogun River. Ideal for rice cultivation, cassava, and vegetable farming. Flood-controlled irrigation system installed.',
        ownerId: emeka._id,
        location: {
          type: 'Point',
          coordinates: [3.4, 7.0],
          address: 'Abeokuta, Ogun State',
          state: 'Ogun',
          lga: 'Abeokuta North',
          village: 'Oke Ona'
        },
        sizeHectares: 12.0,
        soilType: 'Loamy',
        terrain: 'Flat',
        waterAccess: { hasIrrigation: true, hasRiver: true, hasRainwater: true },
        pricePerYear: 340000,
        isNegotiable: true,
        status: 'available',
        isVerified: true,
        features: ['Large', 'Premium', 'Water Table', 'Irrigation System'],
        viewCount: 61,
        requestCount: 8
      },
      {
        title: 'Plateau Highlands Farm',
        description: 'Scenic highland farm in Jos Plateau. Cool climate excellent for Irish potato, tomato, and cabbage. Organic farming certified land.',
        ownerId: emeka._id,
        location: {
          type: 'Point',
          coordinates: [8.8921, 9.8965],
          address: 'Shendam, Plateau State',
          state: 'Plateau',
          lga: 'Shendam',
          village: 'Mikang'
        },
        sizeHectares: 5.0,
        soilType: 'Red Earth',
        terrain: 'Highland',
        waterAccess: { hasRainwater: true, hasBorehole: true },
        pricePerYear: 95000,
        status: 'available',
        isVerified: true,
        features: ['Highland', 'Cool Climate', 'Organic', 'Tourist Area'],
        viewCount: 34,
        requestCount: 3
      },
      {
        title: 'Niger Delta Wetlands',
        description: 'Productive wetland farmland ideal for rice and aquaculture. Located in the heart of Delta State with rich mineral deposits in the soil.',
        ownerId: fatima._id,
        location: {
          type: 'Point',
          coordinates: [5.9231, 5.5333],
          address: 'Asaba, Delta State',
          state: 'Delta',
          lga: 'Oshimili South',
          village: 'Illah'
        },
        sizeHectares: 6.8,
        soilType: 'Clay',
        terrain: 'Wetland',
        waterAccess: { hasRiver: true, hasIrrigation: true, hasRainwater: true },
        pricePerYear: 220000,
        status: 'available',
        isVerified: false,
        features: ['Wetland', 'Rice-ideal', 'Riverine', 'Mineral Rich'],
        viewCount: 18,
        requestCount: 1
      }
    ]);
    console.log(`🌾 Created ${lands.length} land listings`);

    // ── CONTRACTS ──────────────────────────────────────────────────
    const contracts = await Contract.create([
      {
        landId: lands[0]._id, // Benue Valley
        farmerId: ibrahim._id,
        ownerId: emeka._id,
        startDate: new Date('2025-01-15'),
        endDate: new Date('2025-12-31'),
        totalAmount: 180000,
        paymentTerms: 'full_upfront',
        intendedCrop: 'Yam and Maize',
        status: 'active',
        approvedAt: new Date('2025-01-10'),
        approvedBy: emeka._id,
        payments: [{
          amount: 180000,
          method: 'bank_transfer',
          reference: 'TXN-AGR-001-2025',
          confirmedBy: emeka._id
        }],
        activityLog: [
          { action: 'Contract requested', performedBy: ibrahim._id, note: 'Requested for yam farming' },
          { action: 'Contract approved', performedBy: emeka._id, note: 'Payment confirmed' },
          { action: 'Payment recorded', performedBy: ibrahim._id, note: '₦180,000 via bank transfer' }
        ]
      },
      {
        landId: lands[1]._id, // Kano Plots
        farmerId: amina._id,
        ownerId: fatima._id,
        startDate: new Date('2025-03-01'),
        endDate: new Date('2026-03-01'),
        totalAmount: 65000,
        paymentTerms: 'half_upfront',
        intendedCrop: 'Rice and Groundnut',
        status: 'pending',
        activityLog: [
          { action: 'Contract requested', performedBy: amina._id, note: 'Interested in rice cultivation' }
        ]
      },
      {
        landId: lands[4]._id, // Niger Delta
        farmerId: blessing._id,
        ownerId: fatima._id,
        startDate: new Date('2025-04-01'),
        endDate: new Date('2026-04-01'),
        totalAmount: 220000,
        paymentTerms: 'quarterly',
        intendedCrop: 'Rice and Cassava',
        status: 'active',
        approvedAt: new Date('2025-03-28'),
        approvedBy: fatima._id,
        activityLog: [
          { action: 'Contract requested', performedBy: blessing._id },
          { action: 'Contract approved', performedBy: fatima._id }
        ]
      }
    ]);
    console.log(`📋 Created ${contracts.length} contracts`);

    console.log('\n═══════════════════════════════════════════════');
    console.log('  ✅ AgriLink database seeded successfully!');
    console.log('═══════════════════════════════════════════════');
    console.log('\n  🔑 LOGIN CREDENTIALS:');
    console.log('  ─────────────────────────────────────────────');
    console.log('  Admin:     admin@agrilink.ng   / Admin1234');
    console.log('  Landowner: emeka@agrilink.ng   / Farmer1234');
    console.log('  Farmer:    ibrahim@agrilink.ng / Farmer1234');
    console.log('═══════════════════════════════════════════════\n');

    await mongoose.connection.close();
    process.exit(0);
  } catch (error) {
    console.error('❌ Seed error:', error.message);
    process.exit(1);
  }
};

seed();
