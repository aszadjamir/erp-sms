import express from 'express';
import path from 'path';
import twilio from 'twilio';
import { createServer as createViteServer } from 'vite';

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
