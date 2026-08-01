const mongoose = require('mongoose');

const locationSchema = new mongoose.Schema(
  {
    technician: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Technician reference is required'],
      index: true,
    },
    location: {
      type: {
        type: String,
        enum: ['Point'],
        default: 'Point',
      },
      coordinates: {
        type: [Number], // [longitude, latitude]
        required: [true, 'Coordinates are required'],
      },
    },
    accuracy: {
      type: Number, // GPS accuracy in meters
    },
    speed: {
      type: Number, // Speed in m/s
    },
    heading: {
      type: Number, // Direction in degrees (0-360)
    },
    activity: {
      type: String,
      enum: ['stationary', 'walking', 'driving', 'unknown'],
      default: 'unknown',
    },
    battery: {
      type: Number, // Battery percentage 0-100
    },
    recordedAt: {
      type: Date,
      default: Date.now,
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

// Geospatial index for location queries
locationSchema.index({ location: '2dsphere' });

// Compound index for querying a technician's location history by time
locationSchema.index({ technician: 1, recordedAt: -1 });

// TTL index - auto-delete location records older than 30 days
locationSchema.index({ recordedAt: 1 }, { expireAfterSeconds: 30 * 24 * 60 * 60 });

module.exports = mongoose.model('Location', locationSchema);
