import express from 'express';
import path from 'path';
import twilio from 'twilio';
import fs from 'fs';
import crypto from 'crypto';
import { createServer as createViteServer } from 'vite';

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
  const salt = process.env.PASSWORD_SALT || 'school-shuffle-salt-123';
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

  fs.writeFileSync(DB_PATH, JSON.stringify(defaultDb, null, 2), 'utf8');
  return defaultDb;
}

const dbData = initDb();

function saveDb() {
  fs.writeFileSync(DB_PATH, JSON.stringify(dbData, null, 2), 'utf8');
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Enable request payload parsers
  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));

  // API Endpoint: Dispatch Teacher Notification Alerts
  app.post('/api/notifications/send-dispatch', async (req, res) => {
    try {
      const { teacherId, teacherName, phoneNumber, message, preferredChannel } = req.body;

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

      // Handle simulation if credentials are not configured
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

      // Lazy-initialize Twilio client safely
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
            console.log(`Sending Twilio SMS to: ${phoneNumber}`);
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
            // WhatsApp routing
            if (!whatsappNumber) {
              throw new Error('TWILIO_WHATSAPP_NUMBER is not defined in the environment variables.');
            }
            // Normalize sender number format
            const formattedFrom = whatsappNumber.startsWith('whatsapp:')
              ? whatsappNumber
              : `whatsapp:${whatsappNumber}`;
            
            // Normalize receiver number format
            const formattedTo = phoneNumber.startsWith('whatsapp:')
              ? phoneNumber
              : `whatsapp:${phoneNumber}`;

            console.log(`Sending Twilio WhatsApp from ${formattedFrom} to: ${formattedTo}`);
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

      // Await all notification attempts safely
      const resolvedResults = await Promise.all(sendPromises);
      
      const anyFailed = resolvedResults.some(r => r.status === 'failed');
      const allFailed = resolvedResults.every(r => r.status === 'failed');

      let responseStatus: 'delivered' | 'failed' | 'pending' = 'delivered';
      if (allFailed) {
        responseStatus = 'failed';
      } else if (anyFailed) {
        responseStatus = 'failed'; // Report partial dispatch failure as a failure/warning in compliance with guidelines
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

  // --- SCHOOL SHUFFLE AUTHENTICATION & ONBOARDING ENDPOINTS ---

  // 1. SIGNUP ENDPOINT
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

      // Enforce hard password validation rule (min 8 characters)
      if (password.length < 8) {
        return res.status(400).json({
          success: false,
          error: 'Password must be at least 8 characters long.'
        });
      }

      // Check if email already registered
      const userExists = dbData.users.some(u => u.email === emailLower);
      if (userExists) {
        return res.status(400).json({
          success: false,
          error: 'This email is already registered in the multi-tenant system.'
        });
      }

      // Map roles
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
            error: `School code "${codeUpper}" not found. Please verify with your administration.`
          });
        }
        schoolId = school.schoolId;
      }

      // Create new user record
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

      // Sign JWT Token
      const token = generateToken({ uid, email: emailLower, role: normalizedRole, schoolId });

      // Exclude password hash from response payload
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
        error: 'Registration failed due to a server error. Please try again.'
      });
    }
  });

  // 2. LOGIN ENDPOINT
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

      // Sign JWT Token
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

  // 3. SCHOOL REGISTRATION ENDPOINT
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

      // Check if school code exists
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

      // Link Administrator account to this school tenant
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
        message: 'School tenant successfully registered and provisioned.',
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

  // 4. SCHOOL LOOKUP ENDPOINT (for validation during signup)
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

  // Vite middleware for development vs static asset serving for production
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
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
    console.log('Production static client files distribution directory served.');
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server successfully started and running on http://localhost:${PORT}`);
  });
}

startServer();
