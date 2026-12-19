
const mongoose = require('mongoose');

const { Schema, model } = mongoose;

const T = { timestamps: true };

const ref = (name) => ({
  type: Schema.Types.ObjectId,
  ref: name,
  required: true
});

const requestStatus = {
  type: String,
  enum: ['pending', 'accepted', 'rejected'],
  default: 'pending',
  index: true
};

// ==========================================
// 1. USER MODEL
// ==========================================

const User = model('User', new Schema({
  name: {
    type: String,
    required: true,
    trim: true,
    maxlength: 80
  },

  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true,
    match: [/^\S+@\S+\.\S+$/, 'Invalid email']
  },

  password: {
    type: String,
    required: true,
    select: false
  },

  role: {
    type: String,
    enum: ['student', 'club', 'mentor', 'admin'],
    default: 'student',
    index: true
  },

  department: {
    type: String,
    trim: true,
    default: ''
  },

  year: {
    type: Number,
    min: 1,
    max: 6,
    default: 1
  },

  interests: {
    type: [String],
    default: []
  },

  academicGoals: {
    type: String,
    maxlength: 500,
    default: ''
  },

  isActive: {
    type: Boolean,
    default: true
  }

}, T));

// ==========================================
// 2. CLUB MODEL
// ==========================================

const Club = model('Club', new Schema({
  name: {
    type: String,
    required: true,
    unique: true,
    trim: true
  },

  category: {
    type: String,
    required: true,
    index: true
  },

  description: {
    type: String,
    required: true,
    maxlength: 500
  },

  meeting: {
    type: String,
    default: ''
  },

  representative: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    default: null
  },

  eligibilityCriteria: {
    type: [String],
    default: []
  },

  maxMembers: {
    type: Number,
    min: 1,
    default: 100
  },

  isActive: {
    type: Boolean,
    default: true
  }

}, T));

// ==========================================
// 3. CLUB MEMBERSHIP REQUEST MODEL
// ==========================================

const membershipSchema = new Schema({

  user: ref('User'),

  club: ref('Club'),

  applicationMessage: {
    type: String,
    maxlength: 500,
    default: ''
  },

  answers: [{
    question: String,
    answer: String
  }],

  status: requestStatus,

  reviewedBy: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    default: null
  },

  reviewedAt: {
    type: Date,
    default: null
  },

  rejectionReason: {
    type: String,
    maxlength: 300,
    default: ''
  }

}, T);

membershipSchema.index(
  { user: 1, club: 1 },
  { unique: true }
);

const ClubMembership = model(
  'ClubMembership',
  membershipSchema
);

// ==========================================
// 4. STUDY PARTNER PROFILE MODEL
// ==========================================

const StudyPartnerProfile = model(
  'StudyPartnerProfile',
  new Schema({

    user: {
      ...ref('User'),
      unique: true
    },

    subjects: {
      type: [String],
      default: [],
      validate: [
        v => v.length > 0,
        'Add at least one subject'
      ]
    },

    goals: {
      type: String,
      maxlength: 300,
      default: ''
    },

    availability: {
      type: String,
      default: ''
    },

    style: {
      type: String,
      default: ''
    }

  }, T)
);

// ==========================================
// 5. STUDY PARTNER REQUEST MODEL
// ==========================================

const studyRequestSchema = new Schema({

  from: ref('User'),

  to: ref('User'),

  message: {
    type: String,
    maxlength: 300,
    default: ''
  },

  status: requestStatus,

  reviewedAt: {
    type: Date,
    default: null
  }

}, T);

studyRequestSchema.index(
  { from: 1, to: 1 },
  { unique: true }
);

const StudyRequest = model(
  'StudyRequest',
  studyRequestSchema
);

// ==========================================
// 6. MENTOR PROFILE MODEL
// ==========================================

const MentorProfile = model(
  'MentorProfile',
  new Schema({

    user: {
      ...ref('User'),
      unique: true
    },

    expertise: {
      type: [String],
      default: [],
      validate: [
        v => v.length > 0,
        'Add at least one expertise'
      ]
    },

    availability: {
      type: String,
      default: ''
    },

    bio: {
      type: String,
      maxlength: 400,
      default: ''
    },

    isAvailable: {
      type: Boolean,
      default: true
    }

  }, T)
);

// ==========================================
// 7. MENTORSHIP REQUEST MODEL
// ==========================================

const mentorshipSchema = new Schema({

  mentee: ref('User'),

  mentor: ref('User'),

  message: {
    type: String,
    required: true,
    maxlength: 400
  },

  status: requestStatus,

  reviewedAt: {
    type: Date,
    default: null
  },

  rejectionReason: {
    type: String,
    maxlength: 300,
    default: ''
  }

}, T);

mentorshipSchema.index(
  { mentee: 1, mentor: 1 },
  { unique: true }
);

const MentorshipRequest = model(
  'MentorshipRequest',
  mentorshipSchema
);

// ==========================================
// 8. SUPPORT RESOURCE MODEL
// ==========================================

const supportSchema = new Schema({

  title: {
    type: String,
    required: true,
    trim: true
  },

  category: {
    type: String,
    enum: ['academic', 'medical', 'counselling'],
    required: true,
    index: true
  },

  description: {
    type: String,
    default: ''
  },

  contact: {
    type: String,
    required: true
  },

  timings: {
    type: String,
    default: ''
  }

}, T);

supportSchema.index({
  title: 'text',
  description: 'text'
});

const SupportResource = model(
  'SupportResource',
  supportSchema
);

// ==========================================
// 9. ANONYMOUS FEEDBACK MODEL
// ==========================================

const Feedback = model(
  'Feedback',
  new Schema({

    category: {
      type: String,
      enum: [
        'Academics',
        'Facilities',
        'Safety',
        'Mental health',
        'Other'
      ],
      required: true
    },

    message: {
      type: String,
      required: true,
      minlength: 10,
      maxlength: 1000
    },

    status: {
      type: String,
      enum: ['new', 'resolved'],
      default: 'new',
      index: true
    }

  }, T)
);

// ==========================================
// 10. NOTIFICATION MODEL
// ==========================================

const Notification = model(
  'Notification',
  new Schema({

    user: ref('User'),

    text: {
      type: String,
      required: true
    },

    type: {
      type: String,
      default: 'info'
    },

    read: {
      type: Boolean,
      default: false
    }

  }, T)
);

Notification.schema.index({
  user: 1,
  createdAt: -1
});

// ==========================================
// EXPORT ALL MODELS
// ==========================================

module.exports = {
  User,
  Club,
  ClubMembership,
  StudyPartnerProfile,
  StudyRequest,
  MentorProfile,
  MentorshipRequest,
  SupportResource,
  Feedback,
  Notification
};
