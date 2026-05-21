import mongoose from 'mongoose';
import crypto from 'crypto';

const attendeeSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'WaitlistEntry',
    required: true
  },
  checkedInAt: {
    type: Date,
    default: Date.now
  },
  method: {
    type: String,
    enum: ['qr', 'gps', 'manual'],
    default: 'qr'
  },
  pointsAwarded: {
    type: Number,
    default: 0
  },
  // For GPS check-ins
  location: {
    lat: Number,
    lng: Number
  }
}, { _id: false });

const eventSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true,
    maxLength: 100
  },
  description: {
    type: String,
    trim: true,
    maxLength: 500
  },
  type: {
    type: String,
    enum: ['meetup', 'workshop', 'conference', 'hackathon', 'launch'],
    required: true
  },
  // Points awarded for attendance (based on type)
  points: {
    type: Number,
    required: true
  },
  // Location info
  location: {
    name: {
      type: String,
      required: true,
      trim: true
    },
    address: {
      type: String,
      trim: true
    },
    coordinates: {
      lat: { type: Number },
      lng: { type: Number }
    },
    // Radius in meters for GPS check-in verification
    radius: {
      type: Number,
      default: 100  // 100 meters default
    }
  },
  // Event timing
  date: {
    type: Date,
    required: true,
    index: true
  },
  endDate: {
    type: Date,
    required: true
  },
  // Timezone for display
  timezone: {
    type: String,
    default: 'America/Los_Angeles'
  },
  // QR code for check-in
  qrCode: {
    type: String,
    unique: true,
    sparse: true,
    index: true
  },
  // Capacity
  maxAttendees: {
    type: Number,
    default: 0  // 0 = unlimited
  },
  // Who can see/attend
  isPublic: {
    type: Boolean,
    default: true
  },
  // Restrict to specific squads
  allowedSquads: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Squad'
  }],
  // Event organizers
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'WaitlistEntry',
    required: true
  },
  organizers: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'WaitlistEntry'
  }],
  // Attendees who checked in
  attendees: [attendeeSchema],
  // Event status
  status: {
    type: String,
    enum: ['draft', 'published', 'ongoing', 'completed', 'cancelled'],
    default: 'draft',
    index: true
  },
  // Optional image/banner
  image: String,
  // External links
  links: {
    website: String,
    tickets: String,
    livestream: String
  },
  // Squad bonus - extra points if squad members attend together
  squadBonus: {
    enabled: { type: Boolean, default: true },
    minMembers: { type: Number, default: 3 },  // Minimum squad members needed
    bonusPercent: { type: Number, default: 50 }  // Extra % points
  }
}, { timestamps: true });

// Get default points for event type
eventSchema.statics.getDefaultPoints = function(type) {
  const pointsMap = {
    meetup: 200,
    workshop: 300,
    conference: 500,
    hackathon: 750,
    launch: 1000
  };
  return pointsMap[type] || 200;
};

// Generate unique QR code
eventSchema.methods.generateQRCode = function() {
  const hash = crypto.randomBytes(16).toString('hex');
  this.qrCode = `HEIR-${this._id.toString().slice(-8).toUpperCase()}-${hash.slice(0, 8).toUpperCase()}`;
  return this.qrCode;
};

// Check if user already checked in
eventSchema.methods.hasUserCheckedIn = function(userId) {
  return this.attendees.some(
    attendee => attendee.userId.toString() === userId.toString()
  );
};

// Check if event is at capacity
eventSchema.methods.isAtCapacity = function() {
  if (this.maxAttendees === 0) return false;
  return this.attendees.length >= this.maxAttendees;
};

// Check if event is currently active (can check in)
eventSchema.methods.isActive = function() {
  const now = new Date();
  // Allow check-in 30 minutes before start and until end
  const earlyCheckIn = new Date(this.date.getTime() - 30 * 60 * 1000);
  return now >= earlyCheckIn && now <= this.endDate && this.status !== 'cancelled';
};

// Verify GPS coordinates are within radius
eventSchema.methods.verifyLocation = function(lat, lng) {
  if (!this.location.coordinates.lat || !this.location.coordinates.lng) {
    return false;
  }

  // Haversine formula for distance
  const R = 6371e3; // Earth radius in meters
  const φ1 = this.location.coordinates.lat * Math.PI / 180;
  const φ2 = lat * Math.PI / 180;
  const Δφ = (lat - this.location.coordinates.lat) * Math.PI / 180;
  const Δλ = (lng - this.location.coordinates.lng) * Math.PI / 180;

  const a = Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
            Math.cos(φ1) * Math.cos(φ2) *
            Math.sin(Δλ / 2) * Math.sin(Δλ / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  const distance = R * c;  // Distance in meters

  return distance <= this.location.radius;
};

// Indexes
eventSchema.index({ date: 1, status: 1 });
eventSchema.index({ 'location.coordinates': '2dsphere' });
eventSchema.index({ createdBy: 1 });
eventSchema.index({ type: 1, date: 1 });

export default mongoose.model('Event', eventSchema);
