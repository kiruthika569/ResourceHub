import mongoose from 'mongoose';

const bookingSchema = new mongoose.Schema(
  {
    resourceId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Resource',
      required: true,
    },
    requestedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    startAt: {
      type: Date,
      required: true,
    },
    endAt: {
      type: Date,
      required: true,
      validate: {
        validator(endAt) {
          return (
            this.startAt instanceof Date &&
            endAt instanceof Date &&
            endAt > this.startAt
          );
        },
        message: 'endAt must be later than startAt',
      },
    },
    purpose: {
      type: String,
      required: true,
      trim: true,
    },
    attendeeCount: {
      type: Number,
      min: 1,
      validate: {
        validator: Number.isInteger,
        message: 'Attendee count must be a whole number',
      },
    },
    status: {
      type: String,
      enum: ['pending', 'approved', 'rejected', 'cancelled'],
      default: 'pending',
      required: true,
    },
    reviewedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    reviewedAt: {
      type: Date,
    },
    rejectionReason: {
      type: String,
      trim: true,
    },
    cancelledAt: {
      type: Date,
    },
  },
  { timestamps: true }
);

bookingSchema.index({ resourceId: 1, status: 1, startAt: 1, endAt: 1 });
bookingSchema.index({ requestedBy: 1, startAt: 1 });

const Booking = mongoose.models.Booking || mongoose.model('Booking', bookingSchema);

export default Booking;
