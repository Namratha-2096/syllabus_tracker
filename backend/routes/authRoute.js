import express from 'express';
import jwt from 'jsonwebtoken';
import passport from 'passport';
import { Strategy as GoogleStrategy } from 'passport-google-oauth20';
import User from '../models/User.js';
import { protect } from '../middleware/authMiddleware.js';
import Subject from '../models/Subject.js';
import Progress from '../models/Progress.js';

const router = express.Router();

const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET || 'temporary_mock_secret', {
    expiresIn: '30d',
  });
};

const GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID;
const GOOGLE_CLIENT_SECRET = process.env.GOOGLE_CLIENT_SECRET;
const GOOGLE_CALLBACK_URL = process.env.GOOGLE_CALLBACK_URL || 'http://localhost:5000/api/auth/google/callback';
const CLIENT_URL = process.env.CLIENT_URL || 'http://localhost:5173';

const googleConfigured = Boolean(GOOGLE_CLIENT_ID && GOOGLE_CLIENT_SECRET);

if (googleConfigured) {
  // Passport Google OAuth
  passport.use(
    new GoogleStrategy(
      {
        clientID: GOOGLE_CLIENT_ID,
        clientSecret: GOOGLE_CLIENT_SECRET,
        callbackURL: GOOGLE_CALLBACK_URL
      },
      async (accessToken, refreshToken, profile, done) => {
        try {
          const email = profile.emails?.[0]?.value;
          if (!email) return done(new Error('Google account has no email'), null);

          let user = await User.findOne({ googleId: profile.id });
          if (!user) {
            user = await User.findOne({ email });
          }

          if (!user) {
            user = await User.create({
              name: profile.displayName || 'Google User',
              email,
              googleId: profile.id,
              avatar: profile.photos?.[0]?.value
            });
          } else {
            // keep googleId in sync if it exists
            if (!user.googleId) {
              user.googleId = profile.id;
              await user.save();
            }
          }

          done(null, user);
        } catch (err) {
          done(err, null);
        }
      }
    )
  );

  passport.serializeUser((user, done) => {
    done(null, user._id);
  });

  passport.deserializeUser(async (id, done) => {
    try {
      const user = await User.findById(id);
      done(null, user);
    } catch (err) {
      done(err, null);
    }
  });
}

// MOCK OAUTH LOGIN
// Request body: { name: 'Student Name', email: 'email@example.com', isLogin: true/false }
router.post('/mock-login', async (req, res) => {
  const { name, email, isLogin } = req.body;

  try {
    if (!name || !email) {
      return res.status(400).json({ message: 'Name and email are required' });
    }

    // Check if user exists
    let user = await User.findOne({ email });

    if (isLogin) {
      if (!user) {
        return res.status(401).json({ message: 'No account found with this email' });
      }
      if (user.name !== name) {
        return res.status(401).json({ message: 'Incorrect User Name for this email' });
      }
    } else {
      if (user) {
        return res.status(400).json({ message: 'An account with this email already exists' });
      }
      // Create user if they don't exist
      user = await User.create({
        name,
        email,
        avatar: `https://ui-avatars.com/api/?name=${encodeURIComponent(name)}&background=random`
      });
    }

    res.json({
      _id: user._id,
      name: user.name,
      email: user.email,
      avatar: user.avatar,
      token: generateToken(user._id),
    });
  } catch (error) {
    console.error('Error during mock login:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Google OAuth endpoints
if (googleConfigured) {
  router.get(
    '/google',
    passport.authenticate('google', {
      scope: ['profile', 'email'],
      session: false
    })
  );

  router.get(
    '/google/callback',
    passport.authenticate('google', { session: false, failureRedirect: CLIENT_URL }),
    (req, res) => {
      const token = generateToken(req.user._id);
      res.redirect(`${CLIENT_URL}/?token=${token}`);
    }
  );
} else {
  router.get('/google', (req, res) => {
    res.status(501).json({ message: 'Google OAuth is not configured on this server.' });
  });

  router.get('/google/callback', (req, res) => {
    res.status(501).json({ message: 'Google OAuth is not configured on this server.' });
  });
}

// @route   GET /api/auth/config
// @desc    Get auth configuration (e.g., is Google OAuth enabled)
// @access  Public
router.get('/config', (req, res) => {
  res.json({
    googleOAuth: googleConfigured,
    clientUrl: CLIENT_URL
  });
});

// @route   GET /api/auth/profile
// @desc    Get user profile and statistics
// @access  Private
router.get('/profile', protect, async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select('-password');
    
    // Get counts
    const createdCount = await Subject.countDocuments({ createdBy: user._id });
    const joinedCount = await Subject.countDocuments({ members: user._id, createdBy: { $ne: user._id } });
    
    // Get completed topics count
    const completedProgress = await Progress.countDocuments({ 
      userId: user._id, 
      status: 'done' 
    });

    res.json({
      user,
      stats: {
        createdSubjects: createdCount,
        joinedGroups: joinedCount,
        completedTopics: completedProgress
      }
    });

  } catch (error) {
    console.error('Error fetching profile:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

export default router;
