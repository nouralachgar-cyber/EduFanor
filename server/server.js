const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const path = require('path');

// Always load server/.env regardless of the directory the process is started from.
dotenv.config({ path: path.join(__dirname, '.env') });

const requiredEnvVars = ['MONGO_URI', 'JWT_SECRET'];
const missingEnvVars = requiredEnvVars.filter((key) => !process.env[key]?.trim());

if (missingEnvVars.length > 0) {
  console.error(`Missing required environment variable(s): ${missingEnvVars.join(', ')}`);
  console.error('Create server/.env from server/.env.example and fill in the required values.');
  process.exit(1);
}

const emailEnvConfigured =
  Boolean((process.env.SMTP_USER || process.env.EMAIL_USER)?.trim()) &&
  Boolean(process.env.SMTP_PASS || process.env.EMAIL_PASS);
if (!emailEnvConfigured) {
  console.warn(
    'Email delivery is not configured (SMTP_USER/SMTP_PASS or EMAIL_USER/EMAIL_PASS). ' +
      'In development verification codes are printed to the server console; in production registration and password-reset emails will fail.'
  );
}

const demoModeRequested = String(process.env.DEMO_MODE || '').trim().toLowerCase() === 'true';
if (demoModeRequested) {
  if (process.env.NODE_ENV === 'production') {
    console.warn(
      'DEMO_MODE is ignored because NODE_ENV=production. Real email delivery is required in production.'
    );
  } else {
    console.warn(
      'DEMO_MODE is enabled: verification OTP codes are shown on the page instead of being emailed. Local demos only.'
    );
  }
}

const connectDB = require('./config/db.js');
const authRoutes = require('./routes/authRoutes.js');
const courseRoutes = require('./routes/courseRoutes.js');
const quizRoutes = require('./routes/quizRoutes.js');
const progressRoutes = require('./routes/progressRoutes.js');
const certificateRoutes = require('./routes/certificateRoutes.js');
const achievementRoutes = require('./routes/achievementRoutes.js');
const adminRoutes = require('./routes/adminRoutes.js');
const aiRoutes = require('./routes/aiRoutes.js');

const app = express();

const allowedOrigins = new Set(['https://edu-fanor-client.vercel.app']);

function isLocalhostOrigin(origin) {
  try {
    const { protocol, hostname } = new URL(origin);
    return protocol === 'http:' && (hostname === 'localhost' || hostname === '127.0.0.1');
  } catch {
    return false;
  }
}

function isAllowedOrigin(origin) {
  return !origin || allowedOrigins.has(origin) || isLocalhostOrigin(origin);
}

app.use(
  cors({
    origin: (origin, callback) => {
      callback(null, isAllowedOrigin(origin));
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With', 'Accept'],
    preflightContinue: false,
    optionsSuccessStatus: 204,
  })
);

app.use(express.json({ limit: '12mb' }));
app.use('/uploads', express.static(path.join(__dirname, 'uploads'), { maxAge: '7d' }));

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/courses', courseRoutes);
app.use('/api/quizzes', quizRoutes);
app.use('/api/progress', progressRoutes);
app.use('/api/certificates', certificateRoutes);
app.use('/api/achievements', achievementRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/ai', aiRoutes);

app.get('/', (req, res) => {
  res.send('EduFanor API is running...');
});

app.use((req, res) => {
  res.status(404).json({ message: 'Endpoint not found' });
});

app.use((err, req, res, next) => {
  if (res.headersSent) return next(err);
  const status =
    Number.isInteger(err.status) && err.status >= 400 && err.status < 600 ? err.status : 500;
  res.status(status).json({ message: status === 500 ? 'Internal server error' : err.message });
});

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  await connectDB();
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on port ${PORT}`);
  });
};

startServer();
