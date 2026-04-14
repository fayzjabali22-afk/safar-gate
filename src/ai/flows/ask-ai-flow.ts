'use server';
/**
 * @fileOverview Sovereign Assistant AI Flow.
 *
 * - askAi - A function that handles general AI assistance queries based on role-based context.
 * - AskAiInput - The input type for the askAi function.
 * - AskAiOutput - The return type for the askAi function.
 * [SCR-070]: Injected Safety Guards and explicit model selection.
 */

import { ai } from '@/ai/genkit';
import { z } from 'zod';
import { TRAVELER_SOVEREIGN_PROMPT, CARRIER_SOVEREIGN_PROMPT, OWNER_SOVEREIGN_PROMPT } from '@/lib/role-prompts';
import { AGENT_SOVEREIGN_PROMPT } from '@/lib/agent-sovereign-prompt';
import { getScreenContext } from '@/lib/screen-maps';
import { SovereignBlackBox } from '@/lib/sovereign-monitor';

const AskAiInputSchema = z.object({
  question: z.string().describe("The user's question."),
  context: z.object({
    path: z.string().describe('The current page path.'),
    role: z.string().describe('The current user role.'),
  }),
});
export type AskAiInput = z.infer<typeof AskAiInputSchema>;

const AskAiOutputSchema = z.object({
  answerText: z.string().describe('The AI generated response.'),
});
export type AskAiOutput = z.infer<typeof AskAiOutputSchema>;

export async function askAi(input: AskAiInput): Promise<AskAiOutput> {
  return askAiFlow(input);
}

const askAiFlow = ai.defineFlow(
  {
    name: 'askAiFlow',
    inputSchema: AskAiInputSchema,
    outputSchema: AskAiOutputSchema,
  },
  async (input) => {
    try {
      const screenPurpose = getScreenContext(input.context.path);
      
      let systemPrompt = '';
      const role = (input.context.role || 'visitor').toLowerCase();
      
      // ATOMIC ROLE SELECTION (SSOT)
      if (role === 'carrier') systemPrompt = CARRIER_SOVEREIGN_PROMPT;
      else if (role === 'agent') systemPrompt = AGENT_SOVEREIGN_PROMPT;
      else if (role === 'owner' || role === 'admin') systemPrompt = OWNER_SOVEREIGN_PROMPT;
      else systemPrompt = TRAVELER_SOVEREIGN_PROMPT;

      // [SCR-070]: Maximum Liberty Enforcement - Explicit Model & Safety
      const response = await ai.generate({
        model: 'googleai/gemini-1.5-flash',
        system: `${systemPrompt}\n\n[CONTEXTUAL_AWARENESS]\nYou are currently assisting the user on the screen: ${input.context.path}.\nScreen Purpose: ${screenPurpose}\nEnsure your advice is specific to this context and adheres to the Safar Gate Constitution.`,
        prompt: input.question,
        config: {
          safetySettings: [
            { category: 'HARM_CATEGORY_HARASSMENT', threshold: 'BLOCK_NONE' },
            { category: 'HARM_CATEGORY_HATE_SPEECH', threshold: 'BLOCK_NONE' },
            { category: 'HARM_CATEGORY_SEXUALLY_EXPLICIT', threshold: 'BLOCK_NONE' },
            { category: 'HARM_CATEGORY_DANGEROUS_CONTENT', threshold: 'BLOCK_NONE' },
          ]
        }
      });

      const text = response.text;
      if (!text) throw new Error("EMPTY_AI_RESPONSE");

      return { answerText: text };

    } catch (error: any) {
      // [PROTOCOL 20]: Forensic Documentation of AI Rupture
      console.error("[Sovereign AI Flow Error]:", error);
      SovereignBlackBox.reportLethalCrash(error, 'AI_FLOW_RUPTURE', { input });
      return { answerText: "عذراً أيها القائد، حدث اضطراب في مصفوفة الذكاء السحابية. تم توثيق الانهيار في الصندوق الأسود." };
    }
  }
);
