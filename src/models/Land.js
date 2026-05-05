const mongoose = require('mongoose');

const landSchema = new mongoose.Schema({
  title: {
    type: String,
    required: [true, 'Land title is required'],
    trim: true,
    maxlength: [150, 'Title cannot exceed 150 characters']
  },
  description: {
    type: String,
    required: [true, 'Description is required'],
    maxlength: [2000, 'Description cannot exceed 2000 characters']
  },
  ownerId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  // GPS & Location
  location: {
    type: {
      type: String,
      enum: ['Point'],
      default: 'Point'
    },
    coordinates: {
      type: [Number], // [longitude, latitude]
      required: [true, 'GPS coordinates are required'],
      validate: {
        validator: function(v) {
          return v.length === 2 &&
            v[0] >= -180 && v[0] <= 180 && // longitude
            v[1] >= -90 && v[1] <= 90;     // latitude
        },
        message: 'Invalid GPS coordinates'
      }
    },
    address: String,
    state: String,
    lga: String,
    village: String
  },
  // Land details
  sizeHectares: {
    type: Number,
    required: [true, 'Land size is required'],
    min: [0.1, 'Land size must be at least 0.1 hectares']
  },
  soilType: {
    type: String,
    enum: ['Loamy', 'Sandy Loam', 'Clay', 'Alluvial', 'Red Earth', 'Sandy', 'Silty', 'Peaty'],
    required: true
  },
  terrain: {
    type: String,
    enum: ['Flat', 'Gently Sloping', 'Hilly', 'Valley', 'Highland', 'Wetland'],
    default: 'Flat'
  },
  waterAccess: {
    hasIrrigation: { type: Boolean, default: false },
    hasRiver: { type: Boolean, default: false },
    hasBorehole: { type: Boolean, default: false },
    hasRainwater: { type: Boolean, default: true }
  },
  // Pricing
  pricePerYear: {
    type: Number,
    required: [true, 'Annual price is required'],
    min: [0, 'Price cannot be negative']
  },
  currency: {
    type: String,
    default: 'NGN'
  },
  isNegotiable: {
    type: Boolean,
    default: false
  },
  // Status
  status: {
    type: String,
    enum: ['available', 'under_contract', 'reserved', 'inactive'],
    default: 'available'
  },
  isVerified: {
    type: Boolean,
    default: false
  },
  // Media
  images: [String],
  videos: [String],
  // Features/tags
  features: [String],
  // GPS boundary polygon (array of [lng, lat] pairs)
  boundary: {
    type: {
      type: String,
      enum: ['Polygon'],
      default: 'Polygon'
    },
    coordinates: [[[Number]]] // GeoJSON polygon
  },
  // Analytics
  viewCount: { type: Number, default: 0 },
  requestCount: { type: Number, default: 0 }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Geospatial index for GPS queries
landSchema.index({ location: '2dsphere' });
landSchema.index({ status: 1, ownerId: 1 });
landSchema.index({ pricePerYear: 1 });

// Virtual: active contract
landSchema.virtual('activeContract', {
  ref: 'Contract',
  localField: '_id',
  foreignField: 'landId',
  justOne: true,
  match: { status: 'active' }
});

// Method: find nearby lands within radius (km)
landSchema.statics.findNearby = function(longitude, latitude, radiusKm = 50) {
  return this.find({
    location: {
      $near: {
        $geometry: { type: 'Point', coordinates: [longitude, latitude] },
        $maxDistance: radiusKm * 1000 // Convert to meters
      }
    },
    status: 'available'
  }).populate('ownerId', 'name phone email');
};

module.exports = mongoose.model('Land', landSchema);
