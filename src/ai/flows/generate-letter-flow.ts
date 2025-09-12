
'use server';

/**
 * @fileOverview A flow for generating letter content using an AI model.
 *
 * - generateLetter - A function that takes a prompt and returns generated letter content.
 * - GenerateLetterInput - The input type for the generateLetter function.
 * - GenerateLetterOutput - The return type for the generateLetter function.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';

const GenerateLetterInputSchema = z.object({
  prompt: z.string().describe('The user prompt for generating the letter content.'),
});

const GenerateLetterOutputSchema = z.object({
  htmlContent: z.string().describe('The generated letter content in HTML format.'),
});

export type GenerateLetterInput = z.infer<typeof GenerateLetterInputSchema>;
export type GenerateLetterOutput = z.infer<typeof GenerateLetterOutputSchema>;

export async function generateLetter(input: GenerateLetterInput): Promise<GenerateLetterOutput> {
  return generateLetterFlow(input);
}

const generationPrompt = ai.definePrompt({
  name: 'generateLetterPrompt',
  input: { schema: GenerateLetterInputSchema },
  output: { schema: GenerateLetterOutputSchema },
  prompt: `You are an assistant for a church administrator. Your task is to generate the content for a letter based on the user's prompt.
The output should be a single block of well-formatted HTML. Do not include <!DOCTYPE>, <html>, <head>, or <body> tags.
Use appropriate HTML tags like <p>, <h2>, <ul>, <li>, and <strong> to structure the content professionally.
Ensure the tone is appropriate for a church context.

User Prompt:
{{{prompt}}}
`,
});

const generateLetterFlow = ai.defineFlow(
  {
    name: 'generateLetterFlow',
    inputSchema: GenerateLetterInputSchema,
    outputSchema: GenerateLetterOutputSchema,
  },
  async (input) => {
    const { output } = await generationPrompt(input);
    return output!;
  }
);
