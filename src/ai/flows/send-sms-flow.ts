'use server';

/**
 * @fileOverview A flow for sending SMS messages via the Hubtel API.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';

const SendSmsInputSchema = z.object({
  clientId: z.string().describe('The Hubtel API Client ID.'),
  clientSecret: z.string().describe('The Hubtel API Client Secret.'),
  from: z.string().describe('The sender ID for the SMS.'),
  to: z.array(z.string()).describe('A list of recipient phone numbers.'),
  content: z.string().describe('The text content of the SMS message.'),
});

export type SendSmsInput = z.infer<typeof SendSmsInputSchema>;

async function sendHubtelSms(input: SendSmsInput): Promise<boolean> {
  try {
    const recipients = input.to.join(',');
    const url = new URL('https://smsc.hubtel.com/v1/messages/send');
    url.searchParams.append('From', input.from);
    url.searchParams.append('To', recipients);
    url.searchParams.append('Content', input.content);
    url.searchParams.append('ClientId', input.clientId);
    url.searchParams.append('ClientSecret', input.clientSecret);

    const response = await fetch(url.toString(), {
      method: 'GET',
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error(`Hubtel API Error (${response.status}):`, errorText);
      return false;
    }

    const result = await response.json();
    console.log(`Message sent successfully:`, result);
    return true;
    
  } catch (error) {
    console.error('Unexpected error sending SMS:', error);
    return false;
  }
}

export const sendSms = ai.defineFlow(
  {
    name: 'sendSms',
    inputSchema: SendSmsInputSchema,
    outputSchema: z.boolean(),
  },
  async (input) => {
    return await sendHubtelSms(input);
  }
);
