import { db } from '@/lib/firebase';
import { doc, getDoc } from 'firebase/firestore';
import type { HubtelSettings } from '@/lib/types';

export interface SendSmsResult {
  recipient: string;
  success: boolean;
  error?: string;
  response?: string;
}

export async function sendHubtelSms(
  recipients: string[],
  message: string
): Promise<SendSmsResult[]> {
  // Get Hubtel settings from Firestore
  const settingsDoc = await getDoc(doc(db, 'settings', 'hubtel-credentials'));
  
  if (!settingsDoc.exists()) {
    throw new Error('Hubtel API settings not found. Please configure them in Settings.');
  }

  const settings = settingsDoc.data() as HubtelSettings;
  const { clientId, clientSecret, senderId } = settings;

  if (!clientId || !clientSecret || !senderId) {
    throw new Error('Hubtel API credentials are incomplete. Please check your settings.');
  }

  const auth = btoa(`${clientId}:${clientSecret}`);
  const results: SendSmsResult[] = [];

  // Send SMS to each recipient individually
  for (const recipient of recipients) {
    try {
      const response = await fetch('https://smsc.hubtel.com/v1/messages/send', {
        method: 'POST',
        headers: {
          'Authorization': `Basic ${auth}`,
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: new URLSearchParams({
          From: senderId,
          To: recipient,
          Content: message,
        }).toString(),
      });

      const responseText = await response.text();

      if (!response.ok) {
        console.error(`Hubtel API Error for ${recipient}:`, responseText);
        results.push({
          recipient,
          success: false,
          error: `HTTP ${response.status}: ${responseText}`,
        });
      } else {
        console.log(`SMS sent successfully to ${recipient}:`, responseText);
        results.push({
          recipient,
          success: true,
          response: responseText,
        });
      }
    } catch (error: any) {
      console.error(`Failed to send SMS to ${recipient}:`, error);
      results.push({
        recipient,
        success: false,
        error: error.message || 'Network error occurred',
      });
    }
  }

  return results;
}