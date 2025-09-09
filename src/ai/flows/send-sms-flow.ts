'use server';

/**
 * @fileOverview A flow for sending SMS messages via the Hubtel API.
 * This version sends messages individually to provide detailed results.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import type { HubtelSettings } from '@/lib/types';

const SendSmsInputSchema = z.object({
  from: z.string().describe('The sender ID for the SMS.'),
  to: z.array(z.string()).describe('A list of recipient phone numbers.'),
  content: z.string().describe('The text content of the SMS message.'),
});

const SendSmsOutputSchema = z.array(
  z.object({
    recipient: z.string(),
    success: z.boolean(),
    error: z.string().optional(),
    response: z.string().optional(),
  })
);

export type SendSmsInput = z.infer<typeof SendSmsInputSchema>;
export type SendSmsOutput = z.infer<typeof SendSmsOutputSchema>;


async function sendHubtelSmsIndividually(input: SendSmsInput): Promise<SendSmsOutput> {
  const settingsDoc = await getDoc(doc(db, 'settings', 'hubtel-credentials'));

  if (!settingsDoc.exists()) {
    throw new Error('Hubtel API settings not found in database. Please configure them on the Settings page.');
  }
  const settings = settingsDoc.data() as HubtelSettings;
  const { clientId, clientSecret } = settings;

  if (!clientId || !clientSecret) {
    throw new Error('Hubtel Client ID or Client Secret is missing in the database.');
  }

  const auth = Buffer.from(`${clientId}:${clientSecret}`).toString('base64');
  const results: SendSmsOutput = [];

  for (const recipient of input.to) {
    try {
      const response = await fetch('https://smsc.hubtel.com/v1/messages/send', {
        method: 'POST',
        headers: {
          'Authorization': `Basic ${auth}`,
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: new URLSearchParams({
          From: input.from,
          To: recipient,
          Content: input.content,
        }).toString(),
      });

      const text = await response.text();

      if (!response.ok) {
        console.error(`Hubtel API Error for ${recipient}:`, text);
        results.push({
          recipient,
          success: false,
          error: `Hubtel error: ${response.status} - ${text}`,
        });
      } else {
         console.log(`Hubtel API Success for ${recipient}:`, text);
        results.push({
          recipient,
          success: true,
          response: text,
        });
      }
    } catch (err: any) {
      console.error(`Failed to send SMS to ${recipient}:`, err);
      results.push({
        recipient,
        success: false,
        error: err.message || 'An unknown error occurred during fetch.',
      });
    }
  }

  return results;
}


export const sendSms = ai.defineFlow(
  {
    name: 'sendSms',
    inputSchema: SendSmsInputSchema,
    outputSchema: SendSmsOutputSchema,
  },
  async (input) => {
    return await sendHubtelSmsIndividually(input);
  }
);
