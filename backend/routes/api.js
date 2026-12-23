
const router = require('express').Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const M = require('../models');
const {
  auth,
  admin,
  student,
  club,
  mentor
} = require('../middleware/auth');

const w = (f) => (q, s, n) =>
  Promise.resolve(f(q, s, n)).catch(n);

const bad = (message, status = 400) =>
  Object.assign(new Error(message), { status });

const esc = (value) =>
  String(value || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const list = (value) =>
  (Array.isArray(value) ? value : String(value || '').split(','))
    .map(x => String(x).trim())
    .filter(Boolean);

const sign = (u) =>
  jwt.sign(
    { id: u._id, role: u.role },
    process.env.JWT_SECRET,
    { expiresIn: '7d' }
  );

const pub = (u) => ({
  id: u._id,
  name: u.name,
  email: u.email,
  role: u.role,
  department: u.department,
  year: u.year,
  interests: u.interests,
  academicGoals: u.academicGoals
});

const notify = (user, text, type) =>
  M.Notification.create({ user, text, type });

const sameId = (a, b) => String(a) === String(b);

// ==========================================
// 1. AUTHENTICATION
// ==========================================

router.post('/auth/register', w(async (q, s) => {
  const { name, email, password, department, year } = q.body;

  if (!name || !email || !password) {
    throw bad('Name, email and password are required');
  }

  if (password.length < 8) {
    throw bad('Password needs at least 8 characters');
  }

  const existing = await M.User.findOne({
    email: String(email).toLowerCase().trim()
  });

  if (existing) {
    throw bad('An account with this email already exists', 409);
  }

  const u = await M.User.create({
    name,
    email,
    department,
    year,
    role: 'student',
    password: await bcrypt.hash(password, 10)
  });

  s.status(201).json({
    token: sign(u),
    user: pub(u)
  });
}));

router.post('/auth/login', w(async (q, s) => {
  const { email, password, portal, asAdmin } = q.body;

  if (!email || !password) {
    throw bad('Email and password are required');
  }

  const u = await M.User.findOne({
    email: String(email).toLowerCase().trim()
  }).select('+password');

  if (!u || !(await bcrypt.compare(password, u.password))) {
    throw bad('Wrong email or password', 401);
  }

  if (!u.isActive) {
    throw bad('This account has been disabled', 403);
  }

  const requestedPortal = portal || (asAdmin ? 'admin' : null);

  if (requestedPortal && requestedPortal !== u.role) {
    throw bad(
      `This account does not belong to the ${requestedPortal} portal`,
      403
    );
  }

  s.json({
    token: sign(u),
    user: pub(u)
  });
}));

router.get('/auth/me', auth, w(async (q, s) => {
  const u = await M.User.findById(q.user.id);

  if (!u || !u.isActive) {
    throw bad('Account not found or disabled', 401);
  }

  s.json(pub(u));
}));

// ==========================================
// 2. STUDENT PROFILE
// ==========================================

router.get('/profile', auth, student, w(async (q, s) => {
  const u = await M.User.findById(q.user.id);
  s.json(pub(u));
}));

router.put('/profile', auth, student, w(async (q, s) => {
  const { name, department, year, interests, academicGoals } = q.body;

  const u = await M.User.findByIdAndUpdate(
    q.user.id,
    {
      name,
      department,
      year,
      interests: list(interests),
      academicGoals
    },
    { new: true, runValidators: true }
  );

  if (!u) throw bad('Student not found', 404);

  s.json(pub(u));
}));

// ==========================================
// 3. DASHBOARD AND NOTIFICATIONS
// ==========================================

router.get('/dashboard', auth, w(async (q, s) => {
  const id = q.user.id;
  const role = q.user.role;

  let clubs = 0;
  let partners = 0;
  let mentors = 0;

  if (role === 'student') {
    [clubs, partners, mentors] = await Promise.all([
      M.ClubMembership.countDocuments({
        user: id,
        status: 'accepted'
      }),
      M.StudyRequest.countDocuments({
        status: 'accepted',
        $or: [{ from: id }, { to: id }]
      }),
      M.MentorshipRequest.countDocuments({
        status: 'accepted',
        mentee: id
      })
    ]);
  }

  const notifications = await M.Notification.find({
    user: id
  }).sort('-createdAt').limit(10);

  s.json({ role, clubs, partners, mentors, notifications });
}));

router.get('/notifications', auth, w(async (q, s) => {
  const notifications = await M.Notification.find({
    user: q.user.id
  }).sort('-createdAt');

  s.json(notifications);
}));

router.patch('/notifications/:id/read', auth, w(async (q, s) => {
  const n = await M.Notification.findOneAndUpdate(
    { _id: q.params.id, user: q.user.id },
    { read: true },
    { new: true }
  );

  if (!n) throw bad('Notification not found', 404);

  s.json(n);
}));

// ==========================================
// 4. CLUBS
// ==========================================

// CORRECTED: Students AND admins can view clubs.

router.get('/clubs', auth, w(async (q, s) => {
  if (!['student', 'admin'].includes(q.user.role)) {
    throw bad('Access restricted', 403);
  }

  const f = { isActive: true };

  if (q.query.category) {
    f.category = q.query.category;
  }

  if (q.query.search) {
    f.$or = [
      { name: new RegExp(esc(q.query.search), 'i') },
      { description: new RegExp(esc(q.query.search), 'i') }
    ];
  }

  const [clubs, mine, counts] = await Promise.all([
    M.Club.find(f).sort('name').lean(),
    M.ClubMembership.find({
      user: q.user.id
    }).lean(),
    M.ClubMembership.aggregate([
      { $match: { status: 'accepted' } },
      {
        $group: {
          _id: '$club',
          n: { $sum: 1 }
        }
      }
    ])
  ]);

  const requests = Object.fromEntries(
    mine.map(m => [String(m.club), m.status])
  );

  const memberCounts = Object.fromEntries(
    counts.map(c => [String(c._id), c.n])
  );

  s.json(clubs.map(c => ({
    ...c,
    requestStatus: requests[String(c._id)] || null,
    joined: requests[String(c._id)] === 'accepted',
    members: memberCounts[String(c._id)] || 0
  })));
}));

router.get('/clubs/:id', auth, student, w(async (q, s) => {
  const c = await M.Club.findById(q.params.id);

  if (!c || !c.isActive) {
    throw bad('Club not found', 404);
  }

  const request = await M.ClubMembership.findOne({
    user: q.user.id,
    club: c._id
  });

  s.json({
    ...c.toObject(),
    requestStatus: request ? request.status : null,
    joined: request?.status === 'accepted'
  });
}));

router.post('/clubs/:id/join', auth, student, w(async (q, s) => {
  const c = await M.Club.findById(q.params.id);

  if (!c || !c.isActive) {
    throw bad('Club not found or unavailable', 404);
  }

  const acceptedCount = await M.ClubMembership.countDocuments({
    club: c._id,
    status: 'accepted'
  });

  if (acceptedCount >= c.maxMembers) {
    throw bad('This club has reached its membership capacity');
  }

  let request = await M.ClubMembership.findOne({
    user: q.user.id,
    club: c._id
  });

  if (request && request.status === 'accepted') {
    throw bad('You are already a member of this club');
  }

  if (request && request.status === 'pending') {
    throw bad('Your club request is already pending');
  }

  if (request) {
    request.status = 'pending';
    request.applicationMessage = q.body.message || '';
    request.answers = Array.isArray(q.body.answers) ? q.body.answers : [];
    request.reviewedBy = null;
    request.reviewedAt = null;
    request.rejectionReason = '';
    await request.save();
  } else {
    request = await M.ClubMembership.create({
      user: q.user.id,
      club: c._id,
      applicationMessage: q.body.message || '',
      answers: Array.isArray(q.body.answers) ? q.body.answers : [],
      status: 'pending'
    });
  }

  if (c.representative) {
    await notify(
      c.representative,
      `A new membership request was received for ${c.name}`,
      'club'
    );
  }

  s.status(201).json({
    message: 'Your club application has been submitted. Wait for club approval.',
    request
  });
}));

router.get('/clubs/my/requests', auth, student, w(async (q, s) => {
  const requests = await M.ClubMembership.find({
    user: q.user.id
  })
    .populate('club', 'name category')
    .sort('-createdAt');

  s.json(requests);
}));

// ==========================================
// 5. CLUB REPRESENTATIVE PORTAL
// ==========================================

router.get('/club/my-clubs', auth, club, w(async (q, s) => {
  const clubs = await M.Club.find({
    representative: q.user.id
  }).sort('name');

  s.json(clubs);
}));

router.get('/club/requests', auth, club, w(async (q, s) => {
  const assigned = await M.Club.find({
    representative: q.user.id
  }).select('_id');

  const ids = assigned.map(c => c._id);

  const requests = await M.ClubMembership.find({
    club: { $in: ids }
  })
    .populate('user', 'name email department year interests academicGoals')
    .populate('club', 'name eligibilityCriteria maxMembers')
    .sort('-createdAt');

  s.json(requests);
}));

router.patch('/club/requests/:id', auth, club, w(async (q, s) => {
  const { status, rejectionReason } = q.body;

  if (!['accepted', 'rejected'].includes(status)) {
    throw bad('Status must be accepted or rejected');
  }

  const request = await M.ClubMembership.findById(q.params.id)
    .populate('club');

  if (!request) {
    throw bad('Club request not found', 404);
  }

  if (!request.club || !sameId(request.club.representative, q.user.id)) {
    throw bad('You cannot manage requests for this club', 403);
  }

  if (request.status !== 'pending') {
    throw bad('This request has already been reviewed');
  }

  if (status === 'accepted') {
    const count = await M.ClubMembership.countDocuments({
      club: request.club._id,
      status: 'accepted'
    });

    if (count >= request.club.maxMembers) {
      throw bad('Club membership capacity has been reached');
    }

    const criteria = request.club.eligibilityCriteria || [];
    const departmentCriteria = criteria.find(
      x => /^department:/i.test(x)
    );

    if (departmentCriteria) {
      const requiredDepartment =
        departmentCriteria.split(':').slice(1).join(':').trim();

      const user = await M.User.findById(request.user);

      if (
        requiredDepartment &&
        String(user.department).toLowerCase() !==
        requiredDepartment.toLowerCase()
      ) {
        throw bad('Student does not meet the department eligibility criteria');
      }
    }
  }

  request.status = status;
  request.reviewedBy = q.user.id;
  request.reviewedAt = new Date();
  request.rejectionReason =
    status === 'rejected' ? (rejectionReason || '') : '';

  await request.save();

  await notify(
    request.user,
    status === 'accepted'
      ? `Your application to ${request.club.name} was accepted!`
      : `Your application to ${request.club.name} was rejected.`,
    'club'
  );

  s.json({ message: `Club request ${status}`, request });
}));

// ==========================================
// 6. ADMIN CLUB MANAGEMENT
// ==========================================

router.post('/clubs', auth, admin, w(async (q, s) => {
  const data = { ...q.body };

  if (data.representative === '') {
    data.representative = null;
  }

  if (data.representative) {
    const rep = await M.User.findOne({
      _id: data.representative,
      role: 'club',
      isActive: true
    });

    if (!rep) {
      throw bad('A valid active club representative is required');
    }
  }

  data.eligibilityCriteria = list(data.eligibilityCriteria);

  const c = await M.Club.create(data);

  s.status(201).json(c);
}));

router.patch('/clubs/:id', auth, admin, w(async (q, s) => {
  const data = { ...q.body };

  if (data.representative === '') {
    data.representative = null;
  }

  if (data.representative) {
    const rep = await M.User.findOne({
      _id: data.representative,
      role: 'club',
      isActive: true
    });

    if (!rep) throw bad('Invalid club representative');
  }

  if (data.eligibilityCriteria) {
    data.eligibilityCriteria = list(data.eligibilityCriteria);
  }

  const c = await M.Club.findByIdAndUpdate(
    q.params.id,
    data,
    { new: true, runValidators: true }
  );

  if (!c) throw bad('Club not found', 404);

  s.json(c);
}));

router.delete('/clubs/:id', auth, admin, w(async (q, s) => {
  await M.Club.findByIdAndDelete(q.params.id);
  await M.ClubMembership.deleteMany({ club: q.params.id });
  s.json({ ok: true });
}));

// ==========================================
// 7. STUDY PARTNER PROFILES
// ==========================================

router.get('/study/profiles', auth, student, w(async (q, s) => {
  const f = { user: { $ne: q.user.id } };

  if (q.query.subject) {
    f.subjects = new RegExp(esc(q.query.subject), 'i');
  }

  const [profiles, reqs] = await Promise.all([
    M.StudyPartnerProfile.find(f)
      .populate('user', 'name department year interests academicGoals')
      .lean(),
    M.StudyRequest.find({
      $or: [{ from: q.user.id }, { to: q.user.id }]
    }).lean()
  ]);

  const status = {};

  reqs.forEach(r => {
    const other = sameId(r.from, q.user.id) ? r.to : r.from;
    status[String(other)] = r.status;
  });

  s.json(profiles.filter(p => p.user).map(p => ({
    ...p,
    requestStatus: status[String(p.user._id)] || null
  })));
}));

router.get('/study/profile', auth, student, w(async (q, s) => {
  s.json(await M.StudyPartnerProfile.findOne({ user: q.user.id }));
}));

router.put('/study/profile', auth, student, w(async (q, s) => {
  const { subjects, goals, availability, style } = q.body;

  const profile = await M.StudyPartnerProfile.findOneAndUpdate(
    { user: q.user.id },
    {
      subjects: list(subjects),
      goals,
      availability,
      style
    },
    { upsert: true, new: true, runValidators: true }
  );

  s.json(profile);
}));

// ==========================================
// 8. STUDY PARTNER REQUESTS
// ==========================================

router.post('/study/requests', auth, student, w(async (q, s) => {
  const target = await M.User.findOne({
    _id: q.body.to,
    role: 'student',
    isActive: true
  });

  if (!target) throw bad('Student not found', 404);

  if (sameId(q.body.to, q.user.id)) {
    throw bad('You cannot connect with yourself');
  }

  const targetProfile = await M.StudyPartnerProfile.findOne({
    user: target._id
  });

  if (!targetProfile) {
    throw bad('This student does not have a study partner profile');
  }

  let request = await M.StudyRequest.findOne({
    from: q.user.id,
    to: target._id
  });

  if (request && request.status === 'accepted') {
    throw bad('You are already connected');
  }

  if (request && request.status === 'pending') {
    throw bad('A request is already pending');
  }

  if (request) {
    request.status = 'pending';
    request.message = q.body.message || '';
    request.reviewedAt = null;
    await request.save();
  } else {
    request = await M.StudyRequest.create({
      from: q.user.id,
      to: target._id,
      message: q.body.message || '',
      status: 'pending'
    });
  }

  const me = await M.User.findById(q.user.id);

  await notify(
    target._id,
    `${me.name} sent you a study partner request`,
    'study'
  );

  s.status(201).json({
    message: 'Study partner request sent. Waiting for approval.',
    request
  });
}));

router.get('/study/requests', auth, student, w(async (q, s) => {
  const [incoming, outgoing] = await Promise.all([
    M.StudyRequest.find({ to: q.user.id })
      .populate('from', 'name department year')
      .sort('-createdAt'),
    M.StudyRequest.find({ from: q.user.id })
      .populate('to', 'name department year')
      .sort('-createdAt')
  ]);

  s.json({ incoming, outgoing });
}));

router.patch('/study/requests/:id', auth, student, w(async (q, s) => {
  const { status } = q.body;

  if (!['accepted', 'rejected'].includes(status)) {
    throw bad('Invalid status');
  }

  const r = await M.StudyRequest.findOneAndUpdate(
    {
      _id: q.params.id,
      to: q.user.id,
      status: 'pending'
    },
    { status, reviewedAt: new Date() },
    { new: true }
  );

  if (!r) throw bad('Pending study request not found', 404);

  await notify(r.from, `Your study partner request was ${status}`, 'study');

  s.json(r);
}));

// ==========================================
// 9. MENTOR PROFILES
// ==========================================

router.get('/mentors', auth, student, w(async (q, s) => {
  const f = { isAvailable: true };

  if (q.query.search) {
    f.expertise = new RegExp(esc(q.query.search), 'i');
  }

  const [profiles, reqs] = await Promise.all([
    M.MentorProfile.find(f)
      .populate('user', 'name department year')
      .lean(),
    M.MentorshipRequest.find({ mentee: q.user.id }).lean()
  ]);

  const status = Object.fromEntries(
    reqs.map(r => [String(r.mentor), r.status])
  );

  s.json(profiles.filter(m => m.user).map(m => ({
    ...m,
    requestStatus: status[String(m.user._id)] || null
  })));
}));

router.get('/mentors/profile', auth, mentor, w(async (q, s) => {
  s.json(await M.MentorProfile.findOne({ user: q.user.id }));
}));

router.put('/mentors/profile', auth, mentor, w(async (q, s) => {
  const { expertise, availability, bio, isAvailable } = q.body;

  const profile = await M.MentorProfile.findOneAndUpdate(
    { user: q.user.id },
    {
      expertise: list(expertise),
      availability,
      bio,
      isAvailable
    },
    { upsert: true, new: true, runValidators: true }
  );

  s.json(profile);
}));

// ==========================================
// 10. MENTORSHIP REQUESTS
// ==========================================

router.post('/mentors/requests', auth, student, w(async (q, s) => {
  const target = await M.User.findOne({
    _id: q.body.mentor,
    role: 'mentor',
    isActive: true
  });

  if (!target) throw bad('Mentor not found', 404);

  if (sameId(q.body.mentor, q.user.id)) {
    throw bad('You cannot request mentorship from yourself');
  }

  const profile = await M.MentorProfile.findOne({
    user: target._id,
    isAvailable: true
  });

  if (!profile) throw bad('This mentor is currently unavailable');

  if (!q.body.message || !q.body.message.trim()) {
    throw bad('Please explain why you need mentorship');
  }

  let request = await M.MentorshipRequest.findOne({
    mentee: q.user.id,
    mentor: target._id
  });

  if (request && request.status === 'accepted') {
    throw bad('Your mentorship request has already been accepted');
  }

  if (request && request.status === 'pending') {
    throw bad('Your mentorship request is already pending');
  }

  if (request) {
    request.status = 'pending';
    request.message = q.body.message;
    request.reviewedAt = null;
    request.rejectionReason = '';
    await request.save();
  } else {
    request = await M.MentorshipRequest.create({
      mentee: q.user.id,
      mentor: target._id,
      message: q.body.message,
      status: 'pending'
    });
  }

  const me = await M.User.findById(q.user.id);

  await notify(
    target._id,
    `${me.name} sent you a mentorship request`,
    'mentor'
  );

  s.status(201).json({
    message: 'Mentorship request sent. Waiting for mentor approval.',
    request
  });
}));

router.get('/mentors/requests', auth, w(async (q, s) => {
  let incoming = [];
  let outgoing = [];

  if (q.user.role === 'mentor') {
    incoming = await M.MentorshipRequest.find({
      mentor: q.user.id
    })
      .populate('mentee', 'name department year')
      .sort('-createdAt');
  }

  if (q.user.role === 'student') {
    outgoing = await M.MentorshipRequest.find({
      mentee: q.user.id
    })
      .populate('mentor', 'name department year')
      .sort('-createdAt');
  }

  if (!['mentor', 'student'].includes(q.user.role)) {
    throw bad('Access restricted', 403);
  }

  s.json({ incoming, outgoing });
}));

router.patch('/mentors/requests/:id', auth, mentor, w(async (q, s) => {
  const { status, rejectionReason } = q.body;

  if (!['accepted', 'rejected'].includes(status)) {
    throw bad('Invalid status');
  }

  const r = await M.MentorshipRequest.findOneAndUpdate(
    {
      _id: q.params.id,
      mentor: q.user.id,
      status: 'pending'
    },
    {
      status,
      reviewedAt: new Date(),
      rejectionReason:
        status === 'rejected' ? (rejectionReason || '') : ''
    },
    { new: true }
  );

  if (!r) throw bad('Pending mentorship request not found', 404);

  await notify(r.mentee, `Your mentorship request was ${status}`, 'mentor');

  s.json(r);
}));

// ==========================================
// 11. SUPPORT DIRECTORY
// ==========================================

router.get('/support', auth, w(async (q, s) => {
  const f = {};

  if (q.query.category) {
    f.category = q.query.category;
  }

  if (q.query.search) {
    f.$or = [
      { title: new RegExp(esc(q.query.search), 'i') },
      { description: new RegExp(esc(q.query.search), 'i') }
    ];
  }

  s.json(await M.SupportResource.find(f).sort('category title'));
}));

router.post('/support', auth, admin, w(async (q, s) => {
  s.status(201).json(await M.SupportResource.create(q.body));
}));

router.delete('/support/:id', auth, admin, w(async (q, s) => {
  await M.SupportResource.findByIdAndDelete(q.params.id);
  s.json({ ok: true });
}));

// ==========================================
// 12. ANONYMOUS FEEDBACK
// ==========================================

router.post('/feedback', auth, student, w(async (q, s) => {
  await M.Feedback.create({
    category: q.body.category,
    message: q.body.message
  });

  s.status(201).json({
    message: 'Thanks. Your feedback was sent anonymously.'
  });
}));

router.get('/feedback', auth, admin, w(async (q, s) => {
  const f = q.query.status ? { status: q.query.status } : {};

  s.json(await M.Feedback.find(f).sort('-createdAt'));
}));

router.patch('/feedback/:id', auth, admin, w(async (q, s) => {
  const f = await M.Feedback.findByIdAndUpdate(
    q.params.id,
    { status: 'resolved' },
    { new: true }
  );

  if (!f) throw bad('Feedback not found', 404);

  s.json(f);
}));

// ==========================================
// 13. ADMIN DASHBOARD
// ==========================================

router.get('/admin/stats', auth, admin, w(async (q, s) => {
  const [
    students,
    clubRepresentatives,
    mentors,
    admins,
    clubs,
    pendingClubRequests,
    pendingStudyRequests,
    pendingMentorshipRequests,
    feedbackNew
  ] = await Promise.all([
    M.User.countDocuments({ role: 'student' }),
    M.User.countDocuments({ role: 'club' }),
    M.User.countDocuments({ role: 'mentor' }),
    M.User.countDocuments({ role: 'admin' }),
    M.Club.countDocuments(),
    M.ClubMembership.countDocuments({ status: 'pending' }),
    M.StudyRequest.countDocuments({ status: 'pending' }),
    M.MentorshipRequest.countDocuments({ status: 'pending' }),
    M.Feedback.countDocuments({ status: 'new' })
  ]);

  s.json({
    students,
    clubRepresentatives,
    mentors,
    admins,
    clubs,
    pendingClubRequests,
    pendingStudyRequests,
    pendingMentorshipRequests,
    feedbackNew
  });
}));

router.get('/admin/users', auth, admin, w(async (q, s) => {
  const users = await M.User.find()
    .select('-password')
    .sort('-createdAt');

  s.json(users);
}));

router.post('/admin/users', auth, admin, w(async (q, s) => {
  const { name, email, password, role, department, year } = q.body;

  if (!['club', 'mentor', 'admin'].includes(role)) {
    throw bad('Invalid staff role');
  }

  if (!name || !email || !password || password.length < 8) {
    throw bad('Provide valid name, email and password (minimum 8 characters)');
  }

  const existing = await M.User.findOne({
    email: String(email).toLowerCase().trim()
  });

  if (existing) throw bad('Email already exists', 409);

  const u = await M.User.create({
    name,
    email,
    password: await bcrypt.hash(password, 10),
    role,
    department,
    year
  });

  s.status(201).json(pub(u));
}));

router.patch('/admin/users/:id', auth, admin, w(async (q, s) => {
  const allowed = ['name', 'department', 'year', 'isActive'];
  const updates = {};

  allowed.forEach(key => {
    if (q.body[key] !== undefined) {
      updates[key] = q.body[key];
    }
  });

  const u = await M.User.findByIdAndUpdate(
    q.params.id,
    updates,
    { new: true, runValidators: true }
  );

  if (!u) throw bad('User not found', 404);

  s.json(pub(u));
}));

router.delete('/admin/users/:id', auth, admin, w(async (q, s) => {
  if (sameId(q.params.id, q.user.id)) {
    throw bad('You cannot delete yourself');
  }

  await M.User.findByIdAndDelete(q.params.id);

  await Promise.all([
    M.ClubMembership.deleteMany({ user: q.params.id }),
    M.StudyPartnerProfile.deleteOne({ user: q.params.id }),
    M.StudyRequest.deleteMany({
      $or: [{ from: q.params.id }, { to: q.params.id }]
    }),
    M.MentorProfile.deleteOne({ user: q.params.id }),
    M.MentorshipRequest.deleteMany({
      $or: [{ mentee: q.params.id }, { mentor: q.params.id }]
    }),
    M.Notification.deleteMany({ user: q.params.id }),
    M.Club.updateMany(
      { representative: q.params.id },
      { representative: null }
    )
  ]);

  s.json({ ok: true });
}));

// ==========================================
// END
// ==========================================

module.exports = router;
