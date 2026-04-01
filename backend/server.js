import './env.js';
import express from 'express';
import mongoose from 'mongoose';
import cors from 'cors';
import http from 'http';
import passport from 'passport';
import session from 'express-session';
import { initSocket } from './socket.js';
import authRoutes from './routes/authRoute.js';
import subjectRoutes from './routes/subjectRoute.js';
import progressRoutes from './routes/progressRoute.js';

const app = express();
const server = http.createServer(app);

const io = initSocket(server, {
  cors: {
    origin: process.env.CLIENT_URL || 'http://localhost:5173',
    methods: ['GET', 'POST'],
    credentials: true
  }
});

const PORT = process.env.PORT || 5000;
const CLIENT_URL = process.env.CLIENT_URL || 'http://localhost:5173';

app.use(cors({ origin: CLIENT_URL, credentials: true }));
app.use(express.json());

// Passport setup (for Google OAuth)
app.use(session({
  secret: process.env.SESSION_SECRET || 'keyboard_cat',
  resave: false,
  saveUninitialized: false,
  cookie: { secure: false }
}));
app.use(passport.initialize());
app.use(passport.session());

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/subjects', subjectRoutes);
app.use('/api/subjects/:subjectId/progress', progressRoutes);

// MongoDB Connection
mongoose.connect(process.env.MONGODB_URI)
  .then(() => console.log('Connected to MongoDB'))
  .catch((error) => console.error('MongoDB connection error:', error));

app.get('/', (req, res) => {
  res.send('Syllabus Tracker API is running');
});



server.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});
