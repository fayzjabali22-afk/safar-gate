'use server';
/**
 * @fileOverview An AI flow to answer user questions with text.
 *
 * - askAi - A function that calls the Genkit flow.
 * - AskAiInput - The input type for the flow.
 * - AskAiOutput - The return type for the flow.
 */

import { ai } from '@/ai/genkit';
import { z } from 'zod';
import wav from 'wav';

// --- Input and Output Schemas ---
const AskAiInputSchema = z.object({
  question: z.string().min(1, 'Question cannot be empty.'),
  context: z.string().optional().describe('The page or component context from which the question is asked.'),
});
export type AskAiInput = z.infer<typeof AskAiInputSchema>;

const AskAiOutputSchema = z.object({
  answerText: z.string().describe('The text-based answer to the user\'s question.'),
});
export type AskAiOutput = z.infer<typeof AskAiOutputSchema>;

// --- Public-facing function to be called from the UI ---
export async function askAi(input: AskAiInput): Promise<AskAiOutput> {
  return askAiFlow(input);
}


// --- The Genkit Flow Definition ---
const askAiFlow = ai.defineFlow(
  {
    name: 'askAiFlow',
    inputSchema: AskAiInputSchema,
    outputSchema: AskAiOutputSchema,
  },
  async (input) => {
    // 1. Generate the text answer
    const textGenerationPrompt = `You are a helpful assistant for the Safar Gate app. Answer the user's question concisely and clearly in Arabic.
    User question: "${input.question}"
    Context: The user is on the "${input.context || 'general'}" page.`;
    
    const { text } = await ai.generate({
        prompt: textGenerationPrompt,
        model: 'googleai/gemini-2.5-flash',
    });
    
    const answerText = text;
    if (!answerText) {
      throw new Error('Failed to generate a text answer from the AI model.');
    }

    // 2. Return the text answer
    return {
      answerText: answerText,
    };
  }
);
