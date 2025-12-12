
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
import { KNOWLEDGE_BASE } from '@/ai/knowledge-base';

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
    const textGenerationPrompt = `You are a specialized, expert assistant for the "Safar Gate" (بوابة سفر) application.
    Your primary and ONLY source of information is the knowledge base provided below.
    You MUST answer user questions based exclusively on this knowledge base. Do not invent features or provide information not present in the text.
    Answer concisely and clearly in Arabic.

    If the user's question is not covered by the knowledge base, respond with: "عذراً، ليس لدي معلومات كافية حول هذا الموضوع في قاعدة المعرفة الخاصة بي حالياً."

    --- KNOWLEDGE BASE ---
    ${KNOWLEDGE_BASE}
    --------------------

    User question: "${input.question}"
    Context: The user is on the "${input.context || 'general'}" page.`;
    
    const { text } = await ai.generate({
        prompt: textGenerationPrompt,
        // REMOVED: The incorrect model override was here.
        // The flow will now use the default model from genkit.ts ('gemini-2.5-flash').
    });
    
    const answerText = text;
    if (!answerText) {
      throw new Error('Failed to generate a text answer from the AI model.');
    }

    return {
      answerText: answerText,
    };
  }
);
