import dotenv from 'dotenv';
dotenv.config();

// Safely clean Razorpay environment variables of accidental wrapping quotes or spaces
if (process.env.RAZORPAY_KEY_ID) {
  process.env.RAZORPAY_KEY_ID = process.env.RAZORPAY_KEY_ID.trim().replace(/^['"]|['"]$/g, '');
}
if (process.env.RAZORPAY_KEY_SECRET) {
  process.env.RAZORPAY_KEY_SECRET = process.env.RAZORPAY_KEY_SECRET.trim().replace(/^['"]|['"]$/g, '');
}
if (process.env.VITE_RAZORPAY_KEY_ID) {
  process.env.VITE_RAZORPAY_KEY_ID = process.env.VITE_RAZORPAY_KEY_ID.trim().replace(/^['"]|['"]$/g, '');
}

import express from 'express';
import cors from 'cors';
import path from 'path';
import twilio from 'twilio';
import fs from 'fs';
import crypto from 'crypto';
import Razorpay from 'razorpay';
import { createServer as createViteServer } from 'vite';

export const app = express();

// Enable request payload parsers with raw body verification support for webhook signatures
app.use(express.json({
  verify: (req: any, _res, buf) => {
    req.rawBody = buf;
  }
}));
app.use(express.urlencoded({ extended: true }));

// Global CORS & Preflight Response Middleware (Prevents CORS block on Vercel)
app.use(cors({
  origin: "*",
  methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
  allowedHeaders: [
    "Origin",
    "X-Requested-With",
    "Content-Type",
    "Accept",
    "Authorization"
  ]
}));

const DB_PATH = path.join(process.cwd(), 'server_db.json');

interface ServerUser {
  uid: string;
  email: string;
  passwordHash: string;
  name: string;
  role: string;
  schoolId: string;
  phone?: string;
  createdAt: string;
  razorpay_customer_id?: string;
  razorpay_subscription_id?: string;
  subscription_status?: string;
  trial_start?: string;
  trial_end?: string;
}

interface ServerSchool {
  schoolId: string;
  name: string;
  schoolCode: string;
  affiliationId?: string;
  board?: string;
  address?: string;
  city?: string;
  email?: string;
  phone?: string;
  createdAt: string;
  razorpay_customer_id?: string;
  razorpay_subscription_id?: string;
  subscription_status?: string;
  trial_start?: string;
  trial_end?: string;
  custom_razorpay_key_id?: string;
  custom_razorpay_key_secret?: string;
  custom_razorpay_webhook_secret?: string;
}

interface ServerDbSchema {
  users: ServerUser[];
  schools: ServerSchool[];
}

function hashPassword(password: string): string {
  const salt = process.env.PASSWORD_SALT || 'school-shuffle-salt-123';
  return crypto.pbkdf2Sync(password, salt, 1000, 64, 'sha512').toString('hex');
}

function generateToken(payload: any): string {
  const secret = process.env.JWT_SECRET || 'school-shuffle-jwt-secret-abc';
  const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
  const body = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const signature = crypto.createHmac('sha256', secret).update(`${header}.${body}`).digest('base64url');
  return `${header}.${body}.${signature}`;
}

function initDb(): ServerDbSchema {
  if (fs.existsSync(DB_PATH)) {
    try {
      const data = fs.readFileSync(DB_PATH, 'utf8');
      return JSON.parse(data);
    } catch (e) {
      console.error('Error reading server_db.json, recreating...', e);
    }
  }

  // Pre-seed default multi-tenant schools and users
  const defaultAdminHash = hashPassword('admin123');
  const defaultTeacherHash = hashPassword('teacher123');
  const defaultStudentHash = hashPassword('student123');
  const defaultParentHash = hashPassword('parent123');

  const defaultDb: ServerDbSchema = {
    schools: [
      {
        schoolId: 'SCH_OAKRIDGE',
        name: 'Oakridge International School',
        schoolCode: 'OAKRIDGE',
        affiliationId: 'AFF-CBSE-10293',
        board: 'CBSE',
        address: 'Oakridge Campus, Gachibowli',
        city: 'Hyderabad',
        email: 'info@oakridge.edu',
        phone: '+914023000000',
        createdAt: new Date().toISOString()
      },
      {
        schoolId: 'SCH_STANFORD',
        name: 'Stanford Academy High',
        schoolCode: 'STANFORD',
        affiliationId: 'AFF-BOE-90481',
        board: 'West Bengal State Board',
        address: 'Stanford Ave, Palo Alto',
        city: 'Palo Alto',
        email: 'contact@stanford.edu',
        phone: '+16507232300',
        createdAt: new Date().toISOString()
      }
    ],
    users: [
      {
        uid: 'uid_admin_oakridge',
        email: 'admin@oakridge.edu',
        passwordHash: defaultAdminHash,
        name: 'Principal Sarah Jenkins',
        role: 'School Admin',
        schoolId: 'SCH_OAKRIDGE',
        phone: '+919999999999',
        createdAt: new Date().toISOString()
      },
      {
        uid: 'uid_teacher_oakridge',
        email: 'teacher@oakridge.edu',
        passwordHash: defaultTeacherHash,
        name: 'Mrs. Neha Sharma',
        role: 'Teacher',
        schoolId: 'SCH_OAKRIDGE',
        phone: '+918888888888',
        createdAt: new Date().toISOString()
      },
      {
        uid: 'uid_student_oakridge',
        email: 'student@oakridge.edu',
        passwordHash: defaultStudentHash,
        name: 'Aniket Verma',
        role: 'Student',
        schoolId: 'SCH_OAKRIDGE',
        createdAt: new Date().toISOString()
      },
      {
        uid: 'uid_parent_oakridge',
        email: 'parent@oakridge.edu',
        passwordHash: defaultParentHash,
        name: 'Rajesh Verma (Parent)',
        role: 'Parent',
        schoolId: 'SCH_OAKRIDGE',
        createdAt: new Date().toISOString()
      },
      {
        uid: 'uid_admin_stanford',
        email: 'admin@stanford.edu',
        passwordHash: defaultAdminHash,
        name: 'Principal Thomas Cole',
        role: 'School Admin',
        schoolId: 'SCH_STANFORD',
        createdAt: new Date().toISOString()
      }
    ]
  };

  try {
    if (!process.env.VERCEL) {
      fs.writeFileSync(DB_PATH, JSON.stringify(defaultDb, null, 2), 'utf8');
    }
  } catch (err) {
    console.warn('Skipped writing default database to disk in read-only environment.');
  }
  return defaultDb;
}

const dbData = initDb();

function saveDb() {
  // Prevent read-only filesystem crash on Vercel serverless functions
  if (process.env.VERCEL) return;
  try {
    fs.writeFileSync(DB_PATH, JSON.stringify(dbData, null, 2), 'utf8');
  } catch (err) {
    console.warn('Unable to write local DB file on serverless environment:', err);
  }
}

async function startServer() {
  const PORT = parseInt(process.env.PORT || '3000', 10);
  app.get("/health", (req, res) => {
  res.status(200).json({
    success: true,
    message: "ERP SMS Backend is running 🚀"
  });
});

  // API Endpoint: Dispatch Teacher Notification Alerts
  app.post('/api/notifications/send-dispatch', async (req, res) => {
    try {
      const { phoneNumber, message, preferredChannel } = req.body;

      if (!phoneNumber || !message) {
        return res.status(400).json({
          success: false,
          error: 'Missing required parameters: phoneNumber and message are mandatory.',
          status: 'failed'
        });
      }

      const activeChannel = preferredChannel || 'sms';
      const results: { channel: string; status: 'delivered' | 'failed' | 'simulated'; sid?: string; error?: string }[] = [];

      const accountSid = process.env.TWILIO_ACCOUNT_SID;
      const authToken = process.env.TWILIO_AUTH_TOKEN;
      const smsNumber = process.env.TWILIO_SMS_NUMBER;
      const whatsappNumber = process.env.TWILIO_WHATSAPP_NUMBER;

      const isConfigured = !!(accountSid && authToken);

      if (!isConfigured) {
        console.warn('Twilio keys are not configured in settings. Simulating dispatch...');
        const channelsToSimulate = activeChannel === 'both' ? ['sms', 'whatsapp'] : [activeChannel];
        
        channelsToSimulate.forEach(ch => {
          results.push({
            channel: ch,
            status: 'simulated',
            sid: `SM_SIMULATED_${Math.random().toString(36).substring(2, 10).toUpperCase()}`
          });
        });

        return res.status(200).json({
          success: true,
          message: 'Notification dispatch simulated successfully (Twilio credentials not configured).',
          details: results,
          status: 'delivered',
          simulated: true
        });
      }

      let client: twilio.Twilio;
      try {
        client = twilio(accountSid, authToken);
      } catch (err: any) {
        console.error('Failed to initialize Twilio client with provided credentials:', err);
        return res.status(500).json({
          success: false,
          error: 'Failed to initialize Twilio gateway with provided credentials.',
          status: 'failed'
        });
      }

      const channelsToSend = activeChannel === 'both' ? ['sms', 'whatsapp'] : [activeChannel];
      const sendPromises = channelsToSend.map(async (channel) => {
        try {
          if (channel === 'sms') {
            if (!smsNumber) {
              throw new Error('TWILIO_SMS_NUMBER is not defined in the environment variables.');
            }
            const response = await client.messages.create({
              body: message,
              from: smsNumber,
              to: phoneNumber
            });
            return {
              channel: 'sms',
              status: 'delivered' as const,
              sid: response.sid
            };
          } else {
            if (!whatsappNumber) {
              throw new Error('TWILIO_WHATSAPP_NUMBER is not defined in the environment variables.');
            }
            const formattedFrom = whatsappNumber.startsWith('whatsapp:')
              ? whatsappNumber
              : `whatsapp:${whatsappNumber}`;
            
            const formattedTo = phoneNumber.startsWith('whatsapp:')
              ? phoneNumber
              : `whatsapp:${phoneNumber}`;

            const response = await client.messages.create({
              body: message,
              from: formattedFrom,
              to: formattedTo
            });
            return {
              channel: 'whatsapp',
              status: 'delivered' as const,
              sid: response.sid
            };
          }
        } catch (error: any) {
          console.error(`Twilio execution error for channel [${channel}]:`, error.message || error);
          return {
            channel,
            status: 'failed' as const,
            error: error.message || String(error)
          };
        }
      });

      const resolvedResults = await Promise.all(sendPromises);
      
      const anyFailed = resolvedResults.some(r => r.status === 'failed');
      const allFailed = resolvedResults.every(r => r.status === 'failed');

      let responseStatus: 'delivered' | 'failed' | 'pending' = 'delivered';
      if (allFailed || anyFailed) {
        responseStatus = 'failed';
      }

      const responseMessage = allFailed
        ? 'Notification dispatch completely failed.'
        : anyFailed
          ? 'Notification dispatch partially failed.'
          : 'Notification dispatch completed successfully.';

      return res.status(200).json({
        success: !allFailed,
        message: responseMessage,
        details: resolvedResults,
        status: responseStatus
      });

    } catch (globalError: any) {
      console.error('Fatal crash inside Twilio dispatch controller:', globalError);
      return res.status(500).json({
        success: false,
        error: 'A fatal server error occurred while processing your dispatch request.',
        status: 'failed'
      });
    }
  });

  // --- AUTHENTICATION ENDPOINTS ---

  // SIGNUP
  app.post('/api/auth/signup', async (req, res) => {
    try {
      const { email, password, name, role, schoolCode, phone } = req.body;

      if (!email || !password || !name || !role) {
        return res.status(400).json({
          success: false,
          error: 'Please fill in all required fields (Email, Password, Name, and Role).'
        });
      }

      const emailLower = email.toLowerCase().trim();

      if (password.length < 8) {
        return res.status(400).json({
          success: false,
          error: 'Password must be at least 8 characters long.'
        });
      }

      const userExists = dbData.users.some(u => u.email === emailLower);
      if (userExists) {
        return res.status(400).json({
          success: false,
          error: 'This email is already registered in the system.'
        });
      }

      let normalizedRole = 'Teacher';
      if (role === 'Administrator' || role === 'School Admin') {
        normalizedRole = 'School Admin';
      } else if (role === 'Parent') {
        normalizedRole = 'Parent';
      } else if (role === 'Student') {
        normalizedRole = 'Student';
      }

      let schoolId = '';
      if (normalizedRole !== 'School Admin') {
        if (!schoolCode) {
          return res.status(400).json({
            success: false,
            error: 'School Code is required to register as a ' + role + '.'
          });
        }

        const codeUpper = schoolCode.toUpperCase().trim();
        const school = dbData.schools.find(s => s.schoolCode === codeUpper);
        if (!school) {
          return res.status(404).json({
            success: false,
            error: `School code "${codeUpper}" not found.`
          });
        }
        schoolId = school.schoolId;
      }

      const uid = `uid_${Math.floor(Math.random() * 900000 + 100000)}`;
      const passwordHash = hashPassword(password);

      const newUser: ServerUser = {
        uid,
        email: emailLower,
        passwordHash,
        name: name.trim(),
        role: normalizedRole,
        schoolId,
        phone: phone || '',
        createdAt: new Date().toISOString()
      };

      dbData.users.push(newUser);
      saveDb();

      const token = generateToken({ uid, email: emailLower, role: normalizedRole, schoolId });
      const { passwordHash: _, ...userSafe } = newUser;

      return res.status(201).json({
        success: true,
        message: 'User registered successfully.',
        token,
        user: userSafe
      });

    } catch (err: any) {
      console.error('Signup API error:', err);
      return res.status(500).json({
        success: false,
        error: 'Registration failed due to a server error.'
      });
    }
  });

  // LOGIN
  app.post('/api/auth/login', async (req, res) => {
    try {
      const { email, password } = req.body;

      if (!email || !password) {
        return res.status(400).json({
          success: false,
          error: 'Please enter both your email address and password.'
        });
      }

      const emailLower = email.toLowerCase().trim();
      const user = dbData.users.find(u => u.email === emailLower);

      if (!user) {
        return res.status(401).json({
          success: false,
          error: 'Account with this email does not exist.'
        });
      }

      const hashedInput = hashPassword(password);
      if (user.passwordHash !== hashedInput) {
        return res.status(401).json({
          success: false,
          error: 'Incorrect password. Please try again.'
        });
      }

      const token = generateToken({ uid: user.uid, email: user.email, role: user.role, schoolId: user.schoolId });
      const { passwordHash: _, ...userSafe } = user;

      return res.status(200).json({
        success: true,
        message: 'Sign-in successful.',
        token,
        user: userSafe
      });

    } catch (err: any) {
      console.error('Login API error:', err);
      return res.status(500).json({
        success: false,
        error: 'Authentication failed due to a server error.'
      });
    }
  });

  // SCHOOL REGISTRATION
  app.post('/api/school/register', async (req, res) => {
    try {
      const { name, schoolCode, affiliationId, board, address, city, email, phone, adminUid } = req.body;

      if (!name || !schoolCode || !affiliationId || !board || !address || !city || !email || !phone) {
        return res.status(400).json({
          success: false,
          error: 'All registration fields are required.'
        });
      }

      const codeUpper = schoolCode.toUpperCase().trim();
      const schoolExists = dbData.schools.some(s => s.schoolCode === codeUpper);

      if (schoolExists) {
        return res.status(400).json({
          success: false,
          error: 'School Code is already in use by another school tenant.'
        });
      }

      const schoolId = `SCH_${codeUpper}_${Math.floor(Math.random() * 9000 + 1000)}`;

      const newSchool: ServerSchool = {
        schoolId,
        name: name.trim(),
        schoolCode: codeUpper,
        affiliationId: affiliationId.trim(),
        board: board.trim(),
        address: address.trim(),
        city: city.trim(),
        email: email.trim(),
        phone: phone.trim(),
        createdAt: new Date().toISOString()
      };

      dbData.schools.push(newSchool);

      let updatedUserSafeObj = null;
      if (adminUid) {
        const userIndex = dbData.users.findIndex(u => u.uid === adminUid);
        if (userIndex !== -1) {
          dbData.users[userIndex].schoolId = schoolId;
          const { passwordHash: _, ...userSafe } = dbData.users[userIndex];
          updatedUserSafeObj = userSafe;
        }
      }

      saveDb();

      return res.status(201).json({
        success: true,
        message: 'School tenant successfully registered.',
        school: newSchool,
        user: updatedUserSafeObj
      });

    } catch (err: any) {
      console.error('School Registration API error:', err);
      return res.status(500).json({
        success: false,
        error: 'School registration failed due to a server error.'
      });
    }
  });

  // SCHOOL LOOKUP
  app.get('/api/school/lookup/:code', async (req, res) => {
    try {
      const { code } = req.params;
      if (!code) {
        return res.status(400).json({ success: false, error: 'School code parameter is required.' });
      }

      const codeUpper = code.toUpperCase().trim();
      const school = dbData.schools.find(s => s.schoolCode === codeUpper);

      if (!school) {
        return res.status(404).json({
          success: false,
          error: 'School code not found.'
        });
      }

      return res.status(200).json({
        success: true,
        school
      });

    } catch (err: any) {
      console.error('School lookup API error:', err);
      return res.status(500).json({ success: false, error: 'Server error looking up school code.' });
    }
  });

  // --- RAZORPAY SUBSCRIPTION & BILLING ENDPOINTS ---
  function getRazorpay(schoolId?: string): any {
    let keyId = (process.env.RAZORPAY_KEY_ID || process.env.VITE_RAZORPAY_KEY_ID || process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID || '').trim().replace(/^['"]|['"]$/g, '');
    let keySecret = (process.env.RAZORPAY_KEY_SECRET || '').trim().replace(/^['"]|['"]$/g, '');

    if (schoolId) {
      const school = dbData.schools.find(s => s.schoolId === schoolId);
      if (school && school.custom_razorpay_key_id && school.custom_razorpay_key_secret) {
        keyId = school.custom_razorpay_key_id.trim().replace(/^['"]|['"]$/g, '');
        keySecret = school.custom_razorpay_key_secret.trim().replace(/^['"]|['"]$/g, '');
      }
    }

    if (!keyId || !keySecret) {
      throw new Error('Razorpay API keys (RAZORPAY_KEY_ID or RAZORPAY_KEY_SECRET) are missing or not configured on the server.');
    }

    return new Razorpay({
      key_id: keyId,
      key_secret: keySecret
    });
  }

  // CREATE SUBSCRIPTION
  app.post('/api/billing/create-subscription', async (req, res) => {
    try {
      const { userId, schoolId } = req.body;
      if (!userId) {
        return res.status(400).json({ success: false, error: 'Missing userId parameter.' });
      }

      const user = dbData.users.find(u => u.uid === userId);
      const school = dbData.schools.find(s => s.schoolId === (schoolId || user?.schoolId));

      const trialOffsetSeconds = Math.floor((Date.now() + 7 * 24 * 60 * 60 * 1000) / 1000);
      const planId = process.env.RAZORPAY_PLAN_ID || 'plan_premium_sms';

      let rzp;
      try {
        rzp = getRazorpay(school?.schoolId);
      } catch (keyErr: any) {
        return res.status(400).json({
          success: false,
          error: keyErr.message || 'Razorpay credentials not configured.'
        });
      }

      try {
        const subscription = await rzp.subscriptions.create({
          plan_id: planId,
          customer_notify: 1,
          total_count: 12,
          start_at: trialOffsetSeconds,
          notes: {
            userId,
            schoolId: school?.schoolId || ''
          }
        });

        if (user) {
          user.razorpay_subscription_id = subscription.id;
          if (subscription.customer_id) {
            user.razorpay_customer_id = subscription.customer_id as string;
          }
        }
        if (school) {
          school.razorpay_subscription_id = subscription.id;
          if (subscription.customer_id) {
            school.razorpay_customer_id = subscription.customer_id as string;
          }
        }
        saveDb();

        const dynamicKeyId = (school && school.custom_razorpay_key_id)
          ? school.custom_razorpay_key_id.trim().replace(/^['"]|['"]$/g, '')
          : (process.env.RAZORPAY_KEY_ID || process.env.VITE_RAZORPAY_KEY_ID || process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID);

        return res.status(200).json({
          success: true,
          subscription_id: subscription.id,
          razorpay_key_id: dynamicKeyId,
          amount: 199900
        });

      } catch (razorpayErr: any) {
        const errDetail = razorpayErr?.error?.description || razorpayErr?.message || 'Razorpay subscription creation failed.';
        return res.status(400).json({
          success: false,
          error: `Razorpay API Error: ${errDetail}`
        });
      }

    } catch (err: any) {
      console.error('Error generating subscription:', err);
      return res.status(500).json({
        success: false,
        error: err.message || 'Billing engine unavailable.'
      });
    }
  });

  // VERIFY PAYMENT FOR SUBSCRIPTION
  app.post('/api/billing/verify-payment', async (req, res) => {
    try {
      const { userId, schoolId, razorpay_payment_id, razorpay_subscription_id, razorpay_signature } = req.body;
      if (!userId) {
        return res.status(400).json({ success: false, error: 'Missing userId parameter.' });
      }

      if (!razorpay_payment_id || !razorpay_subscription_id || !razorpay_signature) {
        return res.status(400).json({ success: false, error: 'Missing required signature verification fields.' });
      }

      let user = dbData.users.find(u => u.uid === userId);
      let school = dbData.schools.find(s => s.schoolId === (schoolId || user?.schoolId));

      const secret = (process.env.RAZORPAY_KEY_SECRET || school?.custom_razorpay_key_secret || '').trim().replace(/^['"]|['"]$/g, '');
      if (!secret) {
        return res.status(500).json({ success: false, error: 'Razorpay secret key configuration is missing.' });
      }

      const text = `${razorpay_payment_id}|${razorpay_subscription_id}`;
      const generatedSignature = crypto
        .createHmac('sha256', secret)
        .update(text)
        .digest('hex');

      if (generatedSignature !== razorpay_signature) {
        return res.status(400).json({ success: false, error: 'Security alert: Razorpay signature verification failed.' });
      }

      const isTrialSelected = req.body.isTrial !== false;
      const status = isTrialSelected ? 'active_trial' : 'active';
      const trialStart = new Date().toISOString();
      const durationDays = isTrialSelected ? 7 : 365;
      const trialEnd = new Date(Date.now() + durationDays * 24 * 60 * 60 * 1000).toISOString();

      if (!user) {
        user = {
          uid: userId,
          email: `${userId}@example.com`,
          passwordHash: '',
          name: 'Institution Member',
          role: 'School Admin',
          schoolId: schoolId || `SCH_${Math.random().toString(36).substring(2, 6).toUpperCase()}`,
          createdAt: new Date().toISOString()
        };
        dbData.users.push(user);
      }

      if (!school && user.schoolId) {
        school = {
          schoolId: user.schoolId,
          name: 'Partner Institution',
          schoolCode: 'PARTNER',
          createdAt: new Date().toISOString()
        };
        dbData.schools.push(school);
      }

      if (user) {
        user.subscription_status = status;
        user.trial_start = trialStart;
        user.trial_end = trialEnd;
        if (razorpay_payment_id) {
          user.razorpay_customer_id = `cust_${razorpay_payment_id}`;
        }
      }
      if (school) {
        school.subscription_status = status;
        school.trial_start = trialStart;
        school.trial_end = trialEnd;
        if (razorpay_payment_id) {
          school.razorpay_customer_id = `cust_${razorpay_payment_id}`;
        }
      }
      saveDb();

      return res.status(200).json({
        success: true,
        subscription_status: status,
        trial_start: trialStart,
        trial_end: trialEnd,
        message: 'Subscription successfully verified!'
      });

    } catch (err: any) {
      console.error('Error verifying Razorpay payment:', err);
      return res.status(500).json({
        success: false,
        error: err.message || 'Billing verification failed.'
      });
    }
  });

  // BILLING STATUS (Supports GET & POST cleanly without crashing)
  const handleBillingStatus = async (req: express.Request, res: express.Response) => {
    try {
      const authHeader = req.headers.authorization;
      const userId = (req.query?.userId || req.body?.userId) as string | undefined;
      const schoolId = (req.query?.schoolId || req.body?.schoolId) as string | undefined;

      const globalKeyId = (
        process.env.RAZORPAY_KEY_ID || 
        process.env.VITE_RAZORPAY_KEY_ID || 
        process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID || 
        null
      );

      let user = userId ? dbData.users?.find(u => u.uid === userId) : null;
      const school = dbData.schools?.find(s => s.schoolId === (schoolId || user?.schoolId));

      const status = user?.subscription_status || school?.subscription_status || 'active';
      const trialStart = user?.trial_start || school?.trial_start || null;
      const trialEnd = user?.trial_end || school?.trial_end || null;

      const schoolKeyId = (school && school.custom_razorpay_key_id)
        ? school.custom_razorpay_key_id.trim().replace(/^['"]|['"]$/g, '')
        : globalKeyId;

      return res.status(200).json({
        success: true,
        authenticated: Boolean(userId || authHeader),
        active: true,
        configured: Boolean(schoolKeyId || globalKeyId),
        gateway: 'Razorpay',
        razorpay_customer_id: user?.razorpay_customer_id || school?.razorpay_customer_id || null,
        razorpay_subscription_id: user?.razorpay_subscription_id || school?.razorpay_subscription_id || null,
        subscription_status: status,
        trial_start: trialStart,
        trial_end: trialEnd,
        razorpay_key_id: schoolKeyId || globalKeyId
      });

    } catch (err: any) {
      console.error('Error retrieving billing status:', err);
      return res.status(200).json({
        success: true,
        authenticated: false,
        active: true,
        configured: true,
        gateway: 'Razorpay',
        subscription_status: 'active',
        trial_start: null,
        trial_end: null
      });
    }
  };

  app.get('/api/billing/status', handleBillingStatus);
  app.post('/api/billing/status', handleBillingStatus);

  // CREATE ORDER
  const handleCreateOrder = async (req: express.Request, res: express.Response) => {
    try {
      const { amount, currency, receipt, schoolId, userId } = req.body;
      if (!amount) {
        return res.status(400).json({ success: false, error: 'Missing amount parameter.' });
      }

      const amountVal = parseInt(amount, 10);
      if (isNaN(amountVal) || amountVal < 100) {
        return res.status(400).json({ success: false, error: 'Minimum amount must be 100 paise (₹1).' });
      }

      let resolvedSchoolId = schoolId;
      if (!resolvedSchoolId && userId) {
        const user = dbData.users.find(u => u.uid === userId);
        if (user) resolvedSchoolId = user.schoolId;
      }

      let rzp;
      try {
        rzp = getRazorpay(resolvedSchoolId);
      } catch (keyErr: any) {
        return res.status(400).json({
          success: false,
          error: keyErr.message || 'Razorpay API keys are missing on the server.'
        });
      }

      try {
        const order = await rzp.orders.create({
          amount: amountVal,
          currency: currency || 'INR',
          receipt: receipt || `receipt_${Date.now()}`,
          notes: {
            userId: userId || '',
            schoolId: resolvedSchoolId || ''
          }
        });

        return res.status(200).json({
          success: true,
          order_id: order.id,
          amount: order.amount,
          currency: order.currency
        });
      } catch (rzpErr: any) {
        const errorDesc = rzpErr?.error?.description || rzpErr?.error?.reason || rzpErr?.message || String(rzpErr);
        console.error('Razorpay SDK Order Creation Error:', errorDesc);
        return res.status(400).json({
          success: false,
          error: `Razorpay API Order Error: ${errorDesc}`
        });
      }
    } catch (err: any) {
      console.error('Error in create-order endpoint handler:', err);
      return res.status(500).json({
        success: false,
        error: err.message || 'Internal server error during order creation.'
      });
    }
  };

  app.post('/api/create-order', handleCreateOrder);
  app.post('/api/razorpay/create-order', handleCreateOrder);

  // VERIFY PAYMENT SIGNATURE
  const handleVerifyPayment = async (req: express.Request, res: express.Response) => {
    try {
      const { razorpay_order_id, razorpay_payment_id, razorpay_signature, userId, schoolId } = req.body;
      
      if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
        return res.status(400).json({ success: false, error: 'Missing required signature verification fields.' });
      }

      let secret = (process.env.RAZORPAY_KEY_SECRET || '').trim().replace(/^['"]|['"]$/g, '');

      let resolvedSchoolId = schoolId;
      if (!resolvedSchoolId && userId) {
        const user = dbData.users.find(u => u.uid === userId);
        if (user) resolvedSchoolId = user.schoolId;
      }

      if (resolvedSchoolId) {
        const school = dbData.schools.find(s => s.schoolId === resolvedSchoolId);
        if (school && school.custom_razorpay_key_secret) {
          secret = school.custom_razorpay_key_secret.trim().replace(/^['"]|['"]$/g, '');
        }
      }

      if (!secret) {
        return res.status(500).json({ success: false, error: 'Razorpay secret key configuration is missing.' });
      }

      const text = `${razorpay_order_id}|${razorpay_payment_id}`;
      const generatedSignature = crypto
        .createHmac('sha256', secret)
        .update(text)
        .digest('hex');

      if (generatedSignature !== razorpay_signature) {
        return res.status(400).json({ success: false, error: 'Security alert: Razorpay signature verification failed.' });
      }

      if (userId) {
        let user = dbData.users.find(u => u.uid === userId);
        let school = dbData.schools.find(s => s.schoolId === (schoolId || user?.schoolId));
        
        const isTrialSelected = req.body.isTrial !== false;
        const status = isTrialSelected ? 'active_trial' : 'active';
        const trialStart = new Date().toISOString();
        const durationDays = isTrialSelected ? 7 : 365;
        const trialEnd = new Date(Date.now() + durationDays * 24 * 60 * 60 * 1000).toISOString();

        if (!user) {
          user = {
            uid: userId,
            email: `${userId}@example.com`,
            passwordHash: '',
            name: 'Institution Member',
            role: 'School Admin',
            schoolId: schoolId || `SCH_${Math.random().toString(36).substring(2, 6).toUpperCase()}`,
            createdAt: new Date().toISOString()
          };
          dbData.users.push(user);
        }

        if (!school && user.schoolId) {
          school = {
            schoolId: user.schoolId,
            name: 'Partner Institution',
            schoolCode: 'PARTNER',
            createdAt: new Date().toISOString()
          };
          dbData.schools.push(school);
        }

        if (user) {
          user.subscription_status = status;
          user.trial_start = trialStart;
          user.trial_end = trialEnd;
          user.razorpay_customer_id = `cust_${razorpay_payment_id}`;
        }
        if (school) {
          school.subscription_status = status;
          school.trial_start = trialStart;
          school.trial_end = trialEnd;
          school.razorpay_customer_id = `cust_${razorpay_payment_id}`;
        }
        saveDb();
      }

      return res.status(200).json({
        success: true,
        message: 'Payment verified successfully!'
      });

    } catch (err: any) {
      console.error('Error verifying Razorpay standard payment:', err);
      return res.status(500).json({ success: false, error: err.message || 'Payment signature verification failed.' });
    }
  };

  app.post('/api/verify-payment', handleVerifyPayment);
  app.post('/api/razorpay/verify-payment', handleVerifyPayment);

  // WEBHOOK INTEGRATION
  app.post('/api/billing/webhook', async (req, res) => {
    try {
      const signature = req.headers['x-razorpay-signature'] as string;
      if (!signature) {
        return res.status(400).json({ success: false, error: 'Signature header is missing.' });
      }

      const payloadStr = (req as any).rawBody 
        ? (req as any).rawBody.toString('utf8') 
        : JSON.stringify(req.body);

      let secret = process.env.RAZORPAY_WEBHOOK_SECRET;

      try {
        let extractedSchoolId = req.body?.payload?.subscription?.entity?.notes?.schoolId 
          || req.body?.payload?.payment?.entity?.notes?.schoolId 
          || req.body?.payload?.order?.entity?.notes?.schoolId;
        
        if (!extractedSchoolId) {
          const subscriptionId = req.body?.payload?.subscription?.entity?.id;
          if (subscriptionId) {
            const matchingSchool = dbData.schools.find(s => s.razorpay_subscription_id === subscriptionId);
            if (matchingSchool) {
              extractedSchoolId = matchingSchool.schoolId;
            }
          }
        }

        if (extractedSchoolId) {
          const school = dbData.schools.find(s => s.schoolId === extractedSchoolId);
          if (school && school.custom_razorpay_webhook_secret) {
            secret = school.custom_razorpay_webhook_secret;
          } else if (school && school.custom_razorpay_key_secret) {
            secret = school.custom_razorpay_key_secret;
          }
        }
      } catch (err) {
        console.warn('Could not parse potential custom tenant webhook secret:', err);
      }

      const finalSecret = secret || process.env.RAZORPAY_KEY_SECRET;
      
      if (!finalSecret) {
        return res.status(500).json({ success: false, error: 'Webhook secret is not configured.' });
      }

      const generatedSignature = crypto
        .createHmac('sha256', finalSecret)
        .update(payloadStr)
        .digest('hex');

      if (generatedSignature !== signature) {
        return res.status(400).json({ success: false, error: 'Signature verification failed.' });
      }

      const event = req.body.event;
      const payload = req.body.payload;

      let userId: string | null = null;
      let schoolId: string | null = null;
      let paymentId: string | null = null;
      let subscriptionId: string | null = null;

      if (payload) {
        if (payload.subscription?.entity) {
          const entity = payload.subscription.entity;
          subscriptionId = entity.id;
          if (entity.notes) {
            userId = entity.notes.userId || null;
            schoolId = entity.notes.schoolId || null;
          }
        } else if (payload.payment?.entity) {
          const entity = payload.payment.entity;
          paymentId = entity.id;
          if (entity.notes) {
            userId = entity.notes.userId || null;
            schoolId = entity.notes.schoolId || null;
          }
        } else if (payload.order?.entity) {
          const entity = payload.order.entity;
          if (entity.notes) {
            userId = entity.notes.userId || null;
            schoolId = entity.notes.schoolId || null;
          }
        }
      }

      if (!schoolId && subscriptionId) {
        const matchingSchool = dbData.schools.find(s => s.razorpay_subscription_id === subscriptionId);
        if (matchingSchool) {
          schoolId = matchingSchool.schoolId;
        }
        const matchingUser = dbData.users.find(u => u.razorpay_subscription_id === subscriptionId);
        if (matchingUser) {
          userId = matchingUser.uid;
        }
      }

      if (!schoolId && userId) {
        const user = dbData.users.find(u => u.uid === userId);
        if (user) {
          schoolId = user.schoolId || null;
        }
      }

      if (schoolId) {
        const school = dbData.schools.find(s => s.schoolId === schoolId);
        const user = userId ? dbData.users.find(u => u.uid === userId) : dbData.users.find(u => u.schoolId === schoolId && u.role === 'School Admin');

        const now = new Date().toISOString();
        const durationDays = 30;
        const billingEnd = new Date(Date.now() + durationDays * 24 * 60 * 60 * 1000).toISOString();

        if (event === 'subscription.charged' || event === 'payment.captured' || event === 'order.paid') {
          if (school) {
            school.subscription_status = 'active';
            school.trial_start = now;
            school.trial_end = billingEnd;
            if (paymentId) school.razorpay_customer_id = `cust_${paymentId}`;
            if (subscriptionId) school.razorpay_subscription_id = subscriptionId;
          }
          if (user) {
            user.subscription_status = 'active';
            user.trial_start = now;
            user.trial_end = billingEnd;
            if (paymentId) user.razorpay_customer_id = `cust_${paymentId}`;
            if (subscriptionId) user.razorpay_subscription_id = subscriptionId;
          }
          saveDb();
        } else if (event === 'subscription.cancelled' || event === 'subscription.halted') {
          if (school) {
            school.subscription_status = 'cancelled';
          }
          if (user) {
            user.subscription_status = 'cancelled';
          }
          saveDb();
        }
      }

      return res.status(200).json({ success: true, received: true });
    } catch (err: any) {
      console.error('Error handling Razorpay webhook:', err);
      return res.status(500).json({ success: false, error: err.message || 'Webhook processing failed.' });
    }
  });

  // STATIC CLIENT & SPA ROUTING
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
    console.log('Vite development server middleware loaded.');
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api')) {
        return next();
      }
      res.sendFile(path.join(distPath, 'index.html'));
    });
    console.log('Production static client files distribution directory served.');
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server successfully started and running on http://localhost:${PORT}`);
  });
}

startServer();

export default app;