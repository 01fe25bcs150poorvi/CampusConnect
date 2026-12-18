# CampusConnect
Student belonging, peer learning and support platform (React + Express + MongoDB). Supports SDG 3, SDG 4, SDG 10.

## Run (Windows CMD)
1. Start MongoDB locally (or use an Atlas URI).
2. Backend:
   cd backend && copy .env.example .env && npm install && npm run seed && npm run dev
3. Frontend (new CMD window):
   cd frontend && npm install && npm run dev
4. Open http://localhost:5173

Demo logins (from seed): admin@campus.edu / Admin@123 (use "Admin sign in"), chinmayi@campus.edu / Student@123

## Anonymity
The Feedback model has no user field and the POST /api/feedback route never reads the signed-in user, so identities are not stored anywhere.
