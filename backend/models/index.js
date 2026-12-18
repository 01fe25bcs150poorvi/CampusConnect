const { Schema, model, Types } = require('mongoose');
const ref = n => ({ type: Schema.Types.ObjectId, ref: n, required: true });
const T = { timestamps: true };
const status = { type: String, enum: ['pending', 'accepted', 'rejected'], default: 'pending' };

const User = model('User', new Schema({
  name: { type: String, required: [true, 'Name is required'], trim: true, maxlength: 80 },
  email: { type: String, required: [true, 'Email is required'], unique: true, lowercase: true, trim: true, match: [/^\S+@\S+\.\S+$/, 'Invalid email'] },
  password: { type: String, required: true, select: false },
  role: { type: String, enum: ['student', 'admin'], default: 'student' },
  department: { type: String, trim: true, default: '' },
  year: { type: Number, min: 1, max: 6, default: 1 }
}, T));

const Club = model('Club', new Schema({
  name: { type: String, required: [true, 'Club name is required'], unique: true, trim: true },
  category: { type: String, required: [true, 'Category is required'], trim: true, index: true },
  description: { type: String, required: [true, 'Description is required'], maxlength: 500 },
  meeting: { type: String, default: '' }
}, T));

const mem = new Schema({ user: ref('User'), club: ref('Club') }, T);
mem.index({ user: 1, club: 1 }, { unique: true });
const ClubMembership = model('ClubMembership', mem);

const StudyPartnerProfile = model('StudyPartnerProfile', new Schema({
  user: { ...ref('User'), unique: true },
  subjects: { type: [String], index: true, validate: [v => v.length > 0, 'Add at least one subject'] },
  goals: { type: String, default: '', maxlength: 300 },
  availability: { type: String, default: '' },
  style: { type: String, default: '' }
}, T));

const sr = new Schema({ from: ref('User'), to: ref('User'), status }, T);
sr.index({ from: 1, to: 1 }, { unique: true });
const StudyRequest = model('StudyRequest', sr);

const MentorProfile = model('MentorProfile', new Schema({
  user: { ...ref('User'), unique: true },
  expertise: { type: [String], index: true, validate: [v => v.length > 0, 'Add at least one expertise'] },
  availability: { type: String, default: '' },
  bio: { type: String, default: '', maxlength: 400 }
}, T));

const mr = new Schema({ mentee: ref('User'), mentor: ref('User'), message: { type: String, required: [true, 'Add a message'], maxlength: 400 }, status }, T);
mr.index({ mentee: 1, mentor: 1 }, { unique: true });
const MentorshipRequest = model('MentorshipRequest', mr);

const sup = new Schema({
  title: { type: String, required: [true, 'Title is required'], trim: true },
  category: { type: String, enum: ['academic', 'medical', 'counselling'], required: true, index: true },
  description: { type: String, default: '' }, contact: { type: String, required: [true, 'Contact is required'] }, timings: { type: String, default: '' }
}, T);
sup.index({ title: 'text', description: 'text' });
const SupportResource = model('SupportResource', sup);

// Feedback intentionally has NO user field: submitter identity is never stored.
const Feedback = model('Feedback', new Schema({
  category: { type: String, enum: ['Academics', 'Facilities', 'Safety', 'Mental health', 'Other'], required: true },
  message: { type: String, required: [true, 'Message is required'], minlength: [10, 'Message needs at least 10 characters'], maxlength: 1000 },
  status: { type: String, enum: ['new', 'resolved'], default: 'new', index: true }
}, T));

const nt = new Schema({ user: ref('User'), text: { type: String, required: true }, type: { type: String, default: 'info' }, read: { type: Boolean, default: false } }, T);
nt.index({ user: 1, createdAt: -1 });
const Notification = model('Notification', nt);

module.exports = { User, Club, ClubMembership, StudyPartnerProfile, StudyRequest, MentorProfile, MentorshipRequest, SupportResource, Feedback, Notification };
