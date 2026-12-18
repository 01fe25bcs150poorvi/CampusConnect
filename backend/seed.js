require('dotenv').config();
const bcrypt = require('bcryptjs'), mongoose = require('mongoose'), M = require('./models');
(async () => {
  await mongoose.connect(process.env.MONGO_URI);
  await Promise.all(Object.values(M).map(m => m.deleteMany({})));
  const h = p => bcrypt.hashSync(p, 10);
  const [admin, a, b, c] = await M.User.create([
    { name: 'Campus Admin', email: 'admin@campus.edu', password: h('Admin@123'), role: 'admin' },
    { name: 'Chinmayi', email: 'chinmayi@campus.edu', password: h('Student@123'), department: 'CSE', year: 2 },
    { name: 'Ananya', email: 'ananya@campus.edu', password: h('Student@123'), department: 'CSE', year: 2 },
    { name: 'Karthik', email: 'karthik@campus.edu', password: h('Student@123'), department: 'CSE', year: 4 }]);
  await M.Club.create([
    { name: 'Robotics Society', category: 'Technology', description: 'Build bots, join open build nights.', meeting: 'Friday 6 PM, Lab 3' },
    { name: 'Drama Club', category: 'Arts', description: 'Stage plays, street theatre and workshops.', meeting: 'Wednesday 5 PM' },
    { name: 'Nature Trekkers', category: 'Sports', description: 'Weekend treks and fitness meetups.', meeting: 'Saturday 6 AM' }]);
  await M.StudyPartnerProfile.create({ user: b._id, subjects: ['DSA', 'DBMS'], goals: 'Crack placement rounds', availability: 'Evenings', style: 'Library group room' });
  await M.MentorProfile.create({ user: c._id, expertise: ['Placements', 'Resume review'], availability: '4 slots this week', bio: 'Final-year CSE. Ask me about placements.' });
  await M.SupportResource.create([
    { title: 'Academic Advising Cell', category: 'academic', description: 'Course planning and exam help.', contact: 'advising@campus.edu', timings: 'Mon-Fri 10-4' },
    { title: 'Campus Health Centre', category: 'medical', description: 'First aid and doctor visits.', contact: '+91 98765 43210', timings: 'Daily 9-6' },
    { title: 'Student Counselling Centre', category: 'counselling', description: 'Free, confidential counselling.', contact: 'counselling@campus.edu', timings: 'Mon-Sat 10-5' }]);
  await M.Feedback.create([{ category: 'Facilities', message: 'Lab timings are too short.' }, { category: 'Safety', message: 'Streetlight broken near hostel.' }]);
  console.log('Seeded. Admin: admin@campus.edu / Admin@123  Student: chinmayi@campus.edu / Student@123'); process.exit(0);
})();
