require('dotenv').config();

const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const M = require('./models');

const DEMO_PASSWORD = process.env.DEMO_PASSWORD || 'Campus@123';

async function getCounts() {
  const entries = await Promise.all(
    Object.entries(M).map(async ([name, model]) => [name, await model.countDocuments()])
  );
  return Object.fromEntries(entries);
}

async function ensureUser({ name, email, role, department, year, interests, academicGoals }) {
  const normalizedEmail = email.toLowerCase().trim();
  const existing = await M.User.findOne({ email: normalizedEmail });

  if (existing) {
    return { doc: existing, created: false };
  }

  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);
  const doc = await M.User.create({
    name,
    email: normalizedEmail,
    password: passwordHash,
    role,
    department: department || '',
    year: year || 1,
    interests: interests || [],
    academicGoals: academicGoals || '',
    isActive: true
  });

  return { doc, created: true };
}

async function ensureClub({ name, category, description, meeting, representative, eligibilityCriteria, maxMembers }) {
  let existing = await M.Club.findOne({ name });

  if (existing) {
    // Only assign representative if the club currently has none; never overwrite an existing assignment
    if (!existing.representative && representative) {
      existing.representative = representative;
      await existing.save();
    }
    return { doc: existing, created: false };
  }

  const doc = await M.Club.create({
    name,
    category,
    description,
    meeting,
    representative: representative || null,
    eligibilityCriteria: eligibilityCriteria || [],
    maxMembers: maxMembers || 100,
    isActive: true
  });

  return { doc, created: true };
}

async function ensureNotification(userId, text, type) {
  const exists = await M.Notification.findOne({ user: userId, text });
  if (!exists) {
    await M.Notification.create({ user: userId, text, type, read: false });
  }
}

async function run() {
  const uri = process.env.MONGODB_URI || process.env.MONGO_URI;
  if (!uri) {
    throw new Error('Missing MONGODB_URI (or MONGO_URI) environment variable.');
  }

  await mongoose.connect(uri);
  console.log('Connected to MongoDB database:', mongoose.connection.name);
  console.log('Counts BEFORE seeding:', JSON.stringify(await getCounts()));

  const summary = {
    usersCreated: 0,
    clubsCreated: 0,
    membershipsCreated: 0,
    studyProfilesCreated: 0,
    studyRequestsCreated: 0,
    mentorProfilesCreated: 0,
    mentorshipRequestsCreated: 0,
    supportCreated: 0,
    feedbackCreated: 0
  };

  // ==========================================
  // 1. ADMIN (1)
  // ==========================================
  const adminRes = await ensureUser({
    name: 'Campus Admin',
    email: 'admin@campus.edu',
    role: 'admin',
    department: 'Administration',
    year: 1,
    interests: ['Student Welfare', 'Campus Management'],
    academicGoals: 'Support a healthy, inclusive campus community.'
  });
  if (adminRes.created) summary.usersCreated++;

  // ==========================================
  // 2. STUDENTS (5)
  // ==========================================
  const studentDefs = [
    {
      name: 'Aarav Sharma',
      email: 'student1@campus.edu',
      role: 'student',
      department: 'CSE',
      year: 2,
      interests: ['Web Development', 'JavaScript'],
      academicGoals: 'Master full-stack JavaScript and contribute to open-source projects.'
    },
    {
      name: 'Ananya Rao',
      email: 'student2@campus.edu',
      role: 'student',
      department: 'AI & ML',
      year: 1,
      interests: ['Python', 'AI'],
      academicGoals: 'Build a strong foundation in Python and introductory machine learning.'
    },
    {
      name: 'Rohan Patil',
      email: 'student3@campus.edu',
      role: 'student',
      department: 'CSE',
      year: 3,
      interests: ['Java', 'DSA'],
      academicGoals: 'Crack technical placement rounds with strong problem-solving skills.'
    },
    {
      name: 'Sneha Kulkarni',
      email: 'student4@campus.edu',
      role: 'student',
      department: 'ECE',
      year: 2,
      interests: ['UI/UX', 'React'],
      academicGoals: 'Design intuitive user interfaces and build responsive React applications.'
    },
    {
      name: 'Aditya Joshi',
      email: 'student5@campus.edu',
      role: 'student',
      department: 'ISE',
      year: 4,
      interests: ['Machine Learning', 'Cloud Computing'],
      academicGoals: 'Deploy scalable ML services on cloud infrastructure for final-year capstone.'
    }
  ];

  const students = [];
  for (const def of studentDefs) {
    const res = await ensureUser(def);
    if (res.created) summary.usersCreated++;
    students.push(res.doc);
  }
  const [s1, s2, s3, s4, s5] = students;

  // ==========================================
  // 3. CLUB REPRESENTATIVES (3)
  // ==========================================
  const repDefs = [
    {
      name: 'Kiran Desai',
      email: 'clubrep1@campus.edu',
      role: 'club',
      department: 'CSE',
      year: 3,
      interests: ['Competitive Programming', 'Community Building'],
      academicGoals: 'Lead hands-on coding sessions and peer hackathons.'
    },
    {
      name: 'Meera Shah',
      email: 'clubrep2@campus.edu',
      role: 'club',
      department: 'ISE',
      year: 3,
      interests: ['Web Development', 'Open Source'],
      academicGoals: 'Grow a collaborative community of student web builders.'
    },
    {
      name: 'Rahul Hegde',
      email: 'clubrep3@campus.edu',
      role: 'club',
      department: 'AI & ML',
      year: 4,
      interests: ['Artificial Intelligence', 'Research'],
      academicGoals: 'Encourage interdisciplinary AI innovation projects on campus.'
    }
  ];

  const reps = [];
  for (const def of repDefs) {
    const res = await ensureUser(def);
    if (res.created) summary.usersCreated++;
    reps.push(res.doc);
  }
  const [rep1, rep2, rep3] = reps;

  // ==========================================
  // 4. MENTORS (3)
  // ==========================================
  const mentorDefs = [
    {
      name: 'Priya Kulkarni',
      email: 'mentor1@campus.edu',
      role: 'mentor',
      department: 'CSE',
      year: 4,
      interests: ['React.js', 'JavaScript', 'Web Development'],
      expertise: ['React.js', 'JavaScript', 'Web Development'],
      availability: 'Mon & Wed, 5 PM - 7 PM',
      bio: 'Experienced student mentor interested in helping juniors improve their programming and web development skills.'
    },
    {
      name: 'Nikhil Rao',
      email: 'mentor2@campus.edu',
      role: 'mentor',
      department: 'AI & ML',
      year: 4,
      interests: ['Python', 'Artificial Intelligence', 'Machine Learning'],
      expertise: ['Python', 'Artificial Intelligence', 'Machine Learning'],
      availability: 'Tue & Thu, 4 PM - 6 PM',
      bio: 'Passionate about artificial intelligence, Python programming and helping students explore machine learning.'
    },
    {
      name: 'Sneha Patil',
      email: 'mentor3@campus.edu',
      role: 'mentor',
      department: 'CSE',
      year: 4,
      interests: ['Java', 'Data Structures', 'Backend Development'],
      expertise: ['Java', 'Data Structures', 'Backend Development'],
      availability: 'Fri & Sat, 3 PM - 5 PM',
      bio: 'Interested in backend development, problem solving and helping students strengthen their programming fundamentals.'
    }
  ];

  const mentors = [];
  for (const def of mentorDefs) {
    const res = await ensureUser(def);
    if (res.created) summary.usersCreated++;
    mentors.push(res.doc);

    const existingProfile = await M.MentorProfile.findOne({ user: res.doc._id });
    if (!existingProfile) {
      await M.MentorProfile.create({
        user: res.doc._id,
        expertise: def.expertise,
        availability: def.availability,
        bio: def.bio,
        isAvailable: true
      });
      summary.mentorProfilesCreated++;
    }
  }
  const [m1, m2, m3] = mentors;

  // ==========================================
  // 5. CLUBS (8)
  // ==========================================
  const clubDefs = [
    {
      name: 'CodeCrafters',
      category: 'Technology',
      description: 'A community for students interested in coding, algorithms, programming challenges and software development.',
      meeting: 'Tuesdays 5:30 PM, CS Lab 2',
      representative: rep1._id
    },
    {
      name: 'Web Development Club',
      category: 'Technology',
      description: 'A club focused on frontend development, backend development, React, JavaScript and website creation.',
      meeting: 'Thursdays 5:00 PM, Seminar Hall B',
      representative: rep2._id
    },
    {
      name: 'AI and Innovation Club',
      category: 'Artificial Intelligence',
      description: 'A community exploring artificial intelligence, machine learning and innovative technology projects.',
      meeting: 'Fridays 4:30 PM, Innovation Hub',
      representative: rep3._id
    },
    {
      name: 'Robotics Club',
      category: 'Robotics',
      description: 'A club focused on robotics, automation and practical engineering projects.',
      meeting: 'Wednesdays 6:00 PM, Robotics Workshop',
      representative: null
    },
    {
      name: 'Photography Club',
      category: 'Arts and Creativity',
      description: 'A creative community for photography, visual storytelling and photo editing.',
      meeting: 'Saturdays 4:00 PM, Amphitheatre',
      representative: null
    },
    {
      name: 'Literary Club',
      category: 'Literature',
      description: 'A community for reading, creative writing, poetry and literary discussions.',
      meeting: 'Mondays 5:00 PM, Library Reading Room',
      representative: null
    },
    {
      name: 'Entrepreneurship Club',
      category: 'Entrepreneurship',
      description: 'A club focused on startups, business ideas, leadership and innovation.',
      meeting: 'Fridays 6:00 PM, Incubation Centre',
      representative: null
    },
    {
      name: 'Sports and Fitness Club',
      category: 'Sports',
      description: 'A community promoting sports, physical fitness, teamwork and student wellness.',
      meeting: 'Daily 6:30 AM, Campus Ground',
      representative: null
    }
  ];

  const clubs = [];
  for (const def of clubDefs) {
    const res = await ensureClub(def);
    if (res.created) summary.clubsCreated++;
    clubs.push(res.doc);
  }
  const [cCode, cWeb, cAI, cRobo] = clubs;

  // ==========================================
  // 6. CLUB MEMBERSHIP / APPLICATIONS (12)
  // ==========================================
  const membershipDefs = [
    // CodeCrafters (Kiran Desai)
    { user: s1, club: cCode, status: 'accepted', reviewer: rep1, msg: 'Excited to sharpen my algorithms and build software with peers.' },
    { user: s3, club: cCode, status: 'pending', reviewer: null, msg: 'I practice Java and DSA daily and would love to join weekly contests.' },
    { user: s5, club: cCode, status: 'pending', reviewer: null, msg: 'Interested in collaborating on system design and backend challenges.' },
    { user: s2, club: cCode, status: 'rejected', reviewer: rep1, msg: 'Looking to join competitive coding tracks.', reason: 'Please complete the introductory programming workshop before reapplying.' },
    // Web Development Club (Meera Shah)
    { user: s4, club: cWeb, status: 'accepted', reviewer: rep2, msg: 'I love React and UI/UX and want to help build club web projects.' },
    { user: s1, club: cWeb, status: 'pending', reviewer: null, msg: 'Building MERN apps and keen to join the frontend team.' },
    { user: s2, club: cWeb, status: 'pending', reviewer: null, msg: 'Want to learn modern JavaScript and responsive web design.' },
    { user: s3, club: cWeb, status: 'rejected', reviewer: rep2, msg: 'Interested in exploring frontend basics.', reason: 'Current cohort is full; please reapply next semester.' },
    // AI and Innovation Club (Rahul Hegde)
    { user: s2, club: cAI, status: 'accepted', reviewer: rep3, msg: 'Passionate about Python and AI — eager to contribute to study groups.' },
    { user: s5, club: cAI, status: 'accepted', reviewer: rep3, msg: 'Working on ML deployment projects and would love to mentor juniors.' },
    { user: s4, club: cAI, status: 'pending', reviewer: null, msg: 'Curious about human-centered AI and interactive demos.' },
    // Robotics Club
    { user: s3, club: cRobo, status: 'accepted', reviewer: null, msg: 'Interested in embedded systems and weekend robotics builds.' }
  ];

  for (const d of membershipDefs) {
    const existing = await M.ClubMembership.findOne({ user: d.user._id, club: d.club._id });
    if (existing) continue;

    await M.ClubMembership.create({
      user: d.user._id,
      club: d.club._id,
      applicationMessage: d.msg,
      status: d.status,
      reviewedBy: d.reviewer ? d.reviewer._id : null,
      reviewedAt: d.status === 'pending' ? null : new Date(),
      rejectionReason: d.reason || ''
    });
    summary.membershipsCreated++;

    if (d.status === 'accepted') {
      await ensureNotification(d.user._id, `Your application to ${d.club.name} was accepted!`, 'club');
    } else if (d.status === 'rejected') {
      await ensureNotification(d.user._id, `Your application to ${d.club.name} was rejected.`, 'club');
    } else if (d.club.representative) {
      await ensureNotification(d.club.representative, `New membership request from ${d.user.name} for ${d.club.name}`, 'club');
    }
  }

  // ==========================================
  // 7. MENTORSHIP REQUESTS (9)
  // ==========================================
  const mentorshipDefs = [
    // Priya Kulkarni (mentor1)
    { mentee: s1, mentor: m1, status: 'accepted', msg: 'Need guidance on React state management and building a portfolio project.' },
    { mentee: s4, mentor: m1, status: 'pending', msg: 'Would love feedback on my React UI components and CSS architecture.' },
    { mentee: s2, mentor: m1, status: 'pending', msg: 'Planning to learn JavaScript fundamentals alongside Python this semester.' },
    // Nikhil Rao (mentor2)
    { mentee: s2, mentor: m2, status: 'accepted', msg: 'Looking for a beginner roadmap for Python and machine learning projects.' },
    { mentee: s5, mentor: m2, status: 'accepted', msg: 'Seeking advice on deploying ML models and preparing a research paper.' },
    { mentee: s1, mentor: m2, status: 'rejected', msg: 'Want to switch focus to deep learning right away.', reason: 'Slots for this topic are full this week; try again next cycle.' },
    // Sneha Patil (mentor3)
    { mentee: s3, mentor: m3, status: 'accepted', msg: 'Preparing for Java backend interviews and need help with DSA revision.' },
    { mentee: s5, mentor: m3, status: 'pending', msg: 'Want to review REST API design patterns and database indexing.' },
    { mentee: s4, mentor: m3, status: 'rejected', msg: 'Looking for quick exam tips for Java.', reason: 'Schedule conflict during exam week — feel free to reapply next month.' }
  ];

  for (const d of mentorshipDefs) {
    const existing = await M.MentorshipRequest.findOne({ mentee: d.mentee._id, mentor: d.mentor._id });
    if (existing) continue;

    await M.MentorshipRequest.create({
      mentee: d.mentee._id,
      mentor: d.mentor._id,
      message: d.msg,
      status: d.status,
      reviewedAt: d.status === 'pending' ? null : new Date(),
      rejectionReason: d.reason || ''
    });
    summary.mentorshipRequestsCreated++;

    if (d.status === 'pending') {
      await ensureNotification(d.mentor._id, `${d.mentee.name} sent you a mentorship request`, 'mentor');
    } else {
      await ensureNotification(d.mentee._id, `Your mentorship request to ${d.mentor.name} was ${d.status}.`, 'mentor');
    }
  }

  // ==========================================
  // 8. STUDY PARTNER PROFILES (5) & REQUESTS (5)
  // ==========================================
  const studyProfileDefs = [
    { user: s1, subjects: ['JavaScript', 'React', 'DBMS'], goals: 'Build a full-stack project and revise DBMS', availability: 'Weekday evenings', style: 'Pair programming' },
    { user: s2, subjects: ['Python', 'Linear Algebra', 'AI Basics'], goals: 'Finish Python problem sets and explore ML', availability: 'Mornings & weekends', style: 'Concept discussion' },
    { user: s3, subjects: ['Java', 'DSA', 'OS'], goals: 'Crack upcoming placement coding tests', availability: 'Evenings 6-8 PM', style: 'Library group room' },
    { user: s4, subjects: ['UI/UX', 'React', 'HTML/CSS'], goals: 'Improve frontend portfolio and accessibility', availability: 'Afternoons', style: 'Quiet collaborative' },
    { user: s5, subjects: ['Machine Learning', 'Cloud Computing', 'Docker'], goals: 'Deploy final-year capstone project', availability: 'Late evenings', style: 'Remote video sessions' }
  ];

  for (const def of studyProfileDefs) {
    const existing = await M.StudyPartnerProfile.findOne({ user: def.user._id });
    if (!existing) {
      await M.StudyPartnerProfile.create({
        user: def.user._id,
        subjects: def.subjects,
        goals: def.goals,
        availability: def.availability,
        style: def.style
      });
      summary.studyProfilesCreated++;
    }
  }

  const studyRequestDefs = [
    { from: s1, to: s4, status: 'accepted', msg: 'Want to collaborate on React UI building sessions?' },
    { from: s1, to: s3, status: 'pending', msg: 'Let us revise DBMS and DSA together before internals.' },
    { from: s2, to: s5, status: 'accepted', msg: 'Looking for someone to review my introductory ML notebooks.' },
    { from: s3, to: s5, status: 'pending', msg: 'Interested in practising system design fundamentals together.' },
    { from: s4, to: s2, status: 'rejected', msg: 'Would love to co-study Python basics.' }
  ];

  for (const d of studyRequestDefs) {
    const existing = await M.StudyRequest.findOne({ from: d.from._id, to: d.to._id });
    if (existing) continue;

    await M.StudyRequest.create({
      from: d.from._id,
      to: d.to._id,
      message: d.msg,
      status: d.status,
      reviewedAt: d.status === 'pending' ? null : new Date()
    });
    summary.studyRequestsCreated++;

    if (d.status === 'pending') {
      await ensureNotification(d.to._id, `${d.from.name} sent you a study partner request`, 'study');
    } else {
      await ensureNotification(d.from._id, `Your study partner request to ${d.to.name} was ${d.status}.`, 'study');
    }
  }

  // ==========================================
  // 9. SUPPORT RESOURCES (6)
  // ==========================================
  const supportDefs = [
    { title: 'Academic Advising Cell', category: 'academic', description: 'Course planning, credit guidance and exam preparation support.', contact: 'advising@campus.edu', timings: 'Mon-Fri 10 AM - 4 PM' },
    { title: 'Peer Tutoring Hub', category: 'academic', description: 'Drop-in tutoring sessions for programming, math and core engineering subjects.', contact: 'tutoring@campus.edu', timings: 'Mon-Sat 3 PM - 6 PM' },
    { title: 'Campus Health Centre', category: 'medical', description: 'First aid, general consultations and emergency medical referral.', contact: '+91 98765 43210', timings: 'Daily 9 AM - 6 PM' },
    { title: '24/7 Emergency Medical Desk', category: 'medical', description: 'Round-the-clock ambulance dispatch and on-call nurse assistance.', contact: '+91 98765 43999', timings: 'Open 24 hours' },
    { title: 'Student Counselling Centre', category: 'counselling', description: 'Free, confidential one-on-one mental health and stress counselling.', contact: 'counselling@campus.edu', timings: 'Mon-Sat 10 AM - 5 PM' },
    { title: 'Wellness & Mindfulness Circle', category: 'counselling', description: 'Weekly guided breathing, sleep hygiene and exam-stress workshops.', contact: 'wellness@campus.edu', timings: 'Wednesdays 5 PM - 6 PM' }
  ];

  for (const def of supportDefs) {
    const existing = await M.SupportResource.findOne({ title: def.title });
    if (!existing) {
      await M.SupportResource.create(def);
      summary.supportCreated++;
    }
  }

  // ==========================================
  // 10. ANONYMOUS FEEDBACK (4)
  // ==========================================
  const feedbackDefs = [
    { category: 'Facilities', message: 'Extending computer lab timings during project submission week would really help students.', status: 'new' },
    { category: 'Safety', message: 'Please repair the dim streetlight near the main library walkway.', status: 'new' },
    { category: 'Academics', message: 'More recorded review sessions before semester exams would be very useful.', status: 'resolved' },
    { category: 'Mental health', message: 'Thank you for introducing quiet stress-relief sessions before finals.', status: 'resolved' }
  ];

  for (const def of feedbackDefs) {
    const existing = await M.Feedback.findOne({ category: def.category, message: def.message });
    if (!existing) {
      await M.Feedback.create(def);
      summary.feedbackCreated++;
    }
  }

  console.log('Seed summary (created new records):', JSON.stringify(summary));
  console.log('Counts AFTER seeding:', JSON.stringify(await getCounts()));
  await mongoose.disconnect();
}

run().catch((err) => {
  console.error('Demo seed failed:', err.message);
  process.exit(1);
});
