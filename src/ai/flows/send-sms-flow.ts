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
    const auth = Buffer.from(`${input.clientId}:${input.clientSecret}`).toString('base64');

    // Hubtel bulk endpoint expects comma-separated numbers
    const recipients = input.to.join(',');

    const response = await fetch('https://smsc.hubtel.com/v1/messages/send', {
      method: 'POST',
      headers: {
        'Authorization': `Basic ${auth}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({
        From: input.from,
        To: recipients,
        Content: input.content,
      }).toString(),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error(`Hubtel API Error:`, errorText);
      return false;
    }

    const result = await response.json();
    console.log(`Message sent:`, result);

    return true;
  } catch (error) {
    console.error('Unexpected error sending SMS:', error);
    return false;
  }
}

const sendSmsFlow = ai.defineFlow(
  {
    name: 'sendSmsFlow',
    inputSchema: SendSmsInputSchema,
    outputSchema: z.boolean(),
  },
  async (input) => {
    return await sendHubtelSms(input);
  }
);


export async function sendSms(input: SendSmsInput): Promise<boolean> {
    return sendSmsFlow(input);
}