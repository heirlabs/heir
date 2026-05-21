import twilio from 'twilio';
import { maskPhoneNumber } from './mask.js';

// Lazy-initialize Twilio client to ensure env vars are loaded (ES modules load before dotenv.config())
let client = null;
let initialized = false;

const getClient = () => {
  if (!initialized) {
    initialized = true;
    const accountSid = process.env.TWILIO_ACCOUNT_SID;
    const authToken = process.env.TWILIO_AUTH_TOKEN;
    const fromNumber = process.env.TWILIO_PHONE_NUMBER;
    
    if (accountSid && authToken && fromNumber) {
      client = twilio(accountSid, authToken);
      console.log("Twilio client initialized successfully");
    } else {
      console.log("Twilio credentials missing. SMS service running in simulation mode.");
      console.log(`  TWILIO_ACCOUNT_SID: ${accountSid ? 'set' : 'missing'}`);
      console.log(`  TWILIO_AUTH_TOKEN: ${authToken ? 'set' : 'missing'}`);
      console.log(`  TWILIO_PHONE_NUMBER: ${fromNumber ? 'set' : 'missing'}`);
    }
  }
  return client;
};

/**
 * Sends an SMS notification.
 * @param {string} to - The recipient's phone number
 * @param {string} body - The message body
 */
export const sendSMS = async (to, body) => {
  const twilioClient = getClient();
  const fromNumber = process.env.TWILIO_PHONE_NUMBER;
  
  if (!twilioClient) {
    console.log(`[SIMULATION] Sending SMS to ${maskPhoneNumber(to)}: "${body}"`);
    return { success: true, sid: 'SIMULATED_SID' };
  }

  try {
    const message = await twilioClient.messages.create({
      body,
      from: fromNumber,
      to
    });
    console.log(`SMS sent successfully to ${maskPhoneNumber(to)}, SID: ${message.sid}`);
    return { success: true, sid: message.sid };
  } catch (error) {
    console.error('Twilio Error:', error);
    return { success: false, error: error.message };
  }
};

/**
 * Verifies if the incoming SMS body matches the user's PIN.
 * @param {string} incomingBody 
 * @param {string} storedPin 
 */
export const verifyProofOfLife = (incomingBody, storedPin) => {
  const cleanBody = incomingBody.trim();
  return cleanBody === storedPin;
};
