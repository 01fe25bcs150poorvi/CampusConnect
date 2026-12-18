const router = require('express').Router();
const bcrypt = require('bcryptjs'), jwt = require('jsonwebtoken');
const M = require('../models');
const { auth, admin } = require('../middleware/auth');
const w = f => (q, s, n) => Promise.resolve(f(q, s, n)).catch(n);
const bad = (m, status = 400) => Object.assign(new Error(m), { status });
const esc = s => String(s || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const list = s => (Array.isArray(s) ? s : String(s || '').split(',')).map(x => x.trim()).filter(Boolean);
const sign = u => jwt.sign({ id: u._id, role: u.role }, process.env.JWT_SECRET, { expiresIn: '7d' });
const pub = u => ({ id: u._id, name: u.name, email: u.email, role: u.role, department: u.department, year: u.year });
const notify = (user, text, type) => M.Notification.create({ user, text, type });

// ---- Auth
router.post('/auth/register', w(async (q, s) => {
  const { name, email, password, department, year } = q.body;
  if (!name || !email || !password) throw bad('Name, email and password are required');
  if (password.length < 8) throw bad('Password needs at least 8 characters');
  const u = await M.User.create({ name, email, department, year, password: await bcrypt.hash(password, 10) });
  s.status(201).json({ token: sign(u), user: pub(u) });
}));
router.post('/auth/login', w(async (q, s) => {
  const { email, password, asAdmin } = q.body;
  if (!email || !password) throw bad('Email and password are required');
  const u = await M.User.findOne({ email: String(email).toLowerCase() }).select('+password');
  if (!u || !(await bcrypt.compare(password, u.password))) throw bad('Wrong email or password', 401);
  if (asAdmin && u.role !== 'admin') throw bad('This account is not an admin', 403);
  s.json({ token: sign(u), user: pub(u) });
}));
router.get('/auth/me', auth, w(async (q, s) => s.json(pub(await M.User.findById(q.user.id)))));

// ---- Dashboard & notifications
router.get('/dashboard', auth, w(async (q, s) => {
  const id = q.user.id;
  const [clubs, partners, mentors, notifications] = await Promise.all([
    M.ClubMembership.countDocuments({ user: id }),
    M.StudyRequest.countDocuments({ status: 'accepted', $or: [{ from: id }, { to: id }] }),
    M.MentorshipRequest.countDocuments({ status: 'accepted', $or: [{ mentee: id }, { mentor: id }] }),
    M.Notification.find({ user: id }).sort('-createdAt').limit(8)
  ]);
  s.json({ clubs, partners, mentors, notifications });
}));

// ---- Clubs
router.get('/clubs', auth, w(async (q, s) => {
  const f = {};
  if (q.query.category) f.category = q.query.category;
  if (q.query.search) f.$or = [{ name: new RegExp(esc(q.query.search), 'i') }, { description: new RegExp(esc(q.query.search), 'i') }];
  const [clubs, mine, counts] = await Promise.all([
    M.Club.find(f).sort('name').lean(), M.ClubMembership.find({ user: q.user.id }).lean(),
    M.ClubMembership.aggregate([{ $group: { _id: '$club', n: { $sum: 1 } } }])
  ]);
  const joined = new Set(mine.map(m => String(m.club))), cm = Object.fromEntries(counts.map(c => [c._id, c.n]));
  s.json(clubs.map(c => ({ ...c, joined: joined.has(String(c._id)), members: cm[c._id] || 0 })));
}));
router.post('/clubs/:id/join', auth, w(async (q, s) => {
  const c = await M.Club.findById(q.params.id); if (!c) throw bad('Club not found', 404);
  await M.ClubMembership.updateOne({ user: q.user.id, club: c._id }, {}, { upsert: true });
  await notify(q.user.id, `You joined ${c.name}`, 'club'); s.json({ ok: true });
}));
router.delete('/clubs/:id/join', auth, w(async (q, s) => { await M.ClubMembership.deleteOne({ user: q.user.id, club: q.params.id }); s.json({ ok: true }); }));
router.post('/clubs', auth, admin, w(async (q, s) => s.status(201).json(await M.Club.create(q.body))));
router.delete('/clubs/:id', auth, admin, w(async (q, s) => { await M.Club.findByIdAndDelete(q.params.id); await M.ClubMembership.deleteMany({ club: q.params.id }); s.json({ ok: true }); }));

// ---- Study partners
router.get('/study/profiles', auth, w(async (q, s) => {
  const f = { user: { $ne: q.user.id } };
  if (q.query.subject) f.subjects = new RegExp(esc(q.query.subject), 'i');
  const [profiles, reqs] = await Promise.all([
    M.StudyPartnerProfile.find(f).populate('user', 'name department year').lean(),
    M.StudyRequest.find({ $or: [{ from: q.user.id }, { to: q.user.id }] }).lean()
  ]);
  const st = {}; reqs.forEach(r => { st[String(r.from) === q.user.id ? r.to : r.from] = r.status; });
  s.json(profiles.map(p => ({ ...p, requestStatus: st[p.user._id] || null })));
}));
router.get('/study/profile', auth, w(async (q, s) => s.json(await M.StudyPartnerProfile.findOne({ user: q.user.id }))));
router.put('/study/profile', auth, w(async (q, s) => {
  const { subjects, goals, availability, style } = q.body;
  s.json(await M.StudyPartnerProfile.findOneAndUpdate({ user: q.user.id }, { subjects: list(subjects), goals, availability, style }, { upsert: true, new: true, runValidators: true }));
}));
router.post('/study/requests', auth, w(async (q, s) => {
  if (q.body.to === q.user.id) throw bad('You cannot connect with yourself');
  const r = await M.StudyRequest.create({ from: q.user.id, to: q.body.to });
  const me = await M.User.findById(q.user.id); await notify(q.body.to, `${me.name} sent you a study request`, 'study');
  s.status(201).json(r);
}));
router.get('/study/requests', auth, w(async (q, s) => {
  const [incoming, outgoing] = await Promise.all([
    M.StudyRequest.find({ to: q.user.id }).populate('from', 'name').sort('-createdAt'),
    M.StudyRequest.find({ from: q.user.id }).populate('to', 'name').sort('-createdAt')]);
  s.json({ incoming, outgoing });
}));
router.patch('/study/requests/:id', auth, w(async (q, s) => {
  if (!['accepted', 'rejected'].includes(q.body.status)) throw bad('Invalid status');
  const r = await M.StudyRequest.findOneAndUpdate({ _id: q.params.id, to: q.user.id, status: 'pending' }, { status: q.body.status }, { new: true });
  if (!r) throw bad('Request not found', 404);
  await notify(r.from, `Your study request was ${r.status}`, 'study'); s.json(r);
}));

// ---- Mentors
router.get('/mentors', auth, w(async (q, s) => {
  const f = { user: { $ne: q.user.id } };
  if (q.query.search) f.expertise = new RegExp(esc(q.query.search), 'i');
  const [ms, reqs] = await Promise.all([M.MentorProfile.find(f).populate('user', 'name department year').lean(), M.MentorshipRequest.find({ mentee: q.user.id }).lean()]);
  const st = Object.fromEntries(reqs.map(r => [r.mentor, r.status]));
  s.json(ms.map(m => ({ ...m, requestStatus: st[m.user._id] || null })));
}));
router.get('/mentors/profile', auth, w(async (q, s) => s.json(await M.MentorProfile.findOne({ user: q.user.id }))));
router.put('/mentors/profile', auth, w(async (q, s) => {
  const { expertise, availability, bio } = q.body;
  s.json(await M.MentorProfile.findOneAndUpdate({ user: q.user.id }, { expertise: list(expertise), availability, bio }, { upsert: true, new: true, runValidators: true }));
}));
router.post('/mentors/requests', auth, w(async (q, s) => {
  if (q.body.mentor === q.user.id) throw bad('You cannot mentor yourself');
  const r = await M.MentorshipRequest.create({ mentee: q.user.id, mentor: q.body.mentor, message: q.body.message });
  const me = await M.User.findById(q.user.id); await notify(q.body.mentor, `${me.name} requested mentorship`, 'mentor');
  s.status(201).json(r);
}));
router.get('/mentors/requests', auth, w(async (q, s) => {
  const [incoming, outgoing] = await Promise.all([
    M.MentorshipRequest.find({ mentor: q.user.id }).populate('mentee', 'name').sort('-createdAt'),
    M.MentorshipRequest.find({ mentee: q.user.id }).populate('mentor', 'name').sort('-createdAt')]);
  s.json({ incoming, outgoing });
}));
router.patch('/mentors/requests/:id', auth, w(async (q, s) => {
  if (!['accepted', 'rejected'].includes(q.body.status)) throw bad('Invalid status');
  const r = await M.MentorshipRequest.findOneAndUpdate({ _id: q.params.id, mentor: q.user.id, status: 'pending' }, { status: q.body.status }, { new: true });
  if (!r) throw bad('Request not found', 404);
  await notify(r.mentee, `Your mentorship request was ${r.status}`, 'mentor'); s.json(r);
}));

// ---- Support directory
router.get('/support', auth, w(async (q, s) => {
  const f = {};
  if (q.query.category) f.category = q.query.category;
  if (q.query.search) f.$or = [{ title: new RegExp(esc(q.query.search), 'i') }, { description: new RegExp(esc(q.query.search), 'i') }];
  s.json(await M.SupportResource.find(f).sort('category title'));
}));
router.post('/support', auth, admin, w(async (q, s) => s.status(201).json(await M.SupportResource.create(q.body))));
router.delete('/support/:id', auth, admin, w(async (q, s) => { await M.SupportResource.findByIdAndDelete(q.params.id); s.json({ ok: true }); }));

// ---- Feedback (anonymous: only category + message are saved; req.user is never read)
router.post('/feedback', auth, w(async (q, s) => {
  await M.Feedback.create({ category: q.body.category, message: q.body.message });
  s.status(201).json({ message: 'Thanks. Your feedback was sent anonymously.' });
}));
router.get('/feedback', auth, admin, w(async (q, s) => s.json(await M.Feedback.find(q.query.status ? { status: q.query.status } : {}).sort('-createdAt'))));
router.patch('/feedback/:id', auth, admin, w(async (q, s) => s.json(await M.Feedback.findByIdAndUpdate(q.params.id, { status: 'resolved' }, { new: true }))));

// ---- Admin
router.get('/admin/stats', auth, admin, w(async (q, s) => {
  const [students, clubs, studyRequests, mentorshipRequests, feedbackNew] = await Promise.all([
    M.User.countDocuments({ role: 'student' }), M.Club.countDocuments(), M.StudyRequest.countDocuments(), M.MentorshipRequest.countDocuments(), M.Feedback.countDocuments({ status: 'new' })]);
  s.json({ students, clubs, studyRequests, mentorshipRequests, feedbackNew });
}));
router.get('/admin/users', auth, admin, w(async (q, s) => s.json(await M.User.find().sort('-createdAt'))));
router.delete('/admin/users/:id', auth, admin, w(async (q, s) => {
  if (q.params.id === q.user.id) throw bad('You cannot delete yourself');
  await M.User.findByIdAndDelete(q.params.id); await M.ClubMembership.deleteMany({ user: q.params.id }); s.json({ ok: true });
}));
module.exports = router;
