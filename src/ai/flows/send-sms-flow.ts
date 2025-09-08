
'use server';

/**
 * @fileOverview A flow for sending SMS messages via the Hubtel API.
 * 
 * - sendSms - A function that handles the SMS sending process.
 * - SendSmsInput - The input type for the sendSms function.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';

export const SendSmsInputSchema = z.object({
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
    
    // Hubtel's API sends one message per request for simplicity here.
    // In a production scenario, you might use their batch sending endpoint.
    for (const recipient of input.to) {
      const response = await fetch('https://smsc.hubtel.com/v1/messages/send', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Basic ${auth}`,
        },
        body: JSON.stringify({
          from: input.from,
          to: recipient,
          content: input.content,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        console.error(`Failed to send SMS to ${recipient}:`, errorData);
        // If one fails, we'll consider the whole batch failed for this example.
        return false; 
      }
    }
    
    return true;
  } catch (error) {
    console.error('Error sending SMS via Hubtel:', error);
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
