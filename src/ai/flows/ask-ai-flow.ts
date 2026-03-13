'use server';
/**
 * @fileOverview A sterilized AI flow to answer user questions.
 * [PROTOCOL 16]: Diamond Sterilized. Logical isolation, zero noise.
 * [V3.6]: Added robust safety fallback for missing knowledge base.
 */

import { ai } from '@/ai/genkit';
import { z } from 'zod';
import { doc, getDoc } from 'firebase/firestore';
import { serverFirestore } from '@/firebase/server';
import { AGENT_SOVEREIGN_PROMPT } from '@/lib/agent-sovereign-prompt';
import { TRAVELER_SOVEREIGN_PROMPT, CARRIER_SOVEREIGN_PROMPT, OWNER_SOVEREIGN_PROMPT } from '@/lib/role-prompts';

const AiContextSchema = z.object({
  path: z.string(),
  role: z.string().optional(),
});

const AskAiInputSchema = z.object({
  question: z.string().min(1, 'Question cannot be empty.'),
  context: AiContextSchema,
});
export type AskAiInput = z.infer<typeof AskAiInputSchema>;

const AskAiOutputSchema = z.object({
  answerText: z.string().describe("The text-based answer to the user's question."),
});
export type AskAiOutput = z.infer<typeof AskAiOutputSchema>;

/**
 * @function askAi
 * [PROTOCOL 88]: Validation & Resource Shielding.
 */
export async function askAi(input: AskAiInput): Promise<AskAiOutput> {
  if (!input.question?.trim()) throw new Error("السؤال فارغ.");
  if (input.question.length > 200) throw new Error("السؤال طويل جداً.");

  return askAiFlow(input);
}

const askAiFlow = ai.defineFlow(
  {
    name: 'askAiFlowWithContext',
    inputSchema: AskAiInputSchema,
    outputSchema: AskAiOutputSchema,
  },
  async (input) => {
    try {
        // [SSOT]: Fetch Knowledge Base with Safe Fallback
        let KNOWLEDGE_BASE = "قاعدة المعرفة تحت الصيانة السيادية حالياً.";
        try {
            const kbSnap = await getDoc(doc(serverFirestore, 'system_config', 'knowledge_base'));
            if (kbSnap.exists()) {
                KNOWLEDGE_BASE = kbSnap.data().content;
            }
        } catch (dbError) {
            console.warn("[AI Flow] Database inaccessible, using prompt-only logic.");
        }

        // [PROTOCOL 16]: Pure logical mapping
        const rolePrompts: Record<string, string> = {
          agent: AGENT_SOVEREIGN_PROMPT,
          carrier: CARRIER_SOVEREIGN_PROMPT,
          traveler: TRAVELER_SOVEREIGN_PROMPT,
          owner: OWNER_SOVEREIGN_PROMPT,
          admin: OWNER_SOVEREIGN_PROMPT
        };

        const roleKey = input.context.role?.toLowerCase() || 'visitor';
        const rolePrompt = rolePrompts[roleKey] || TRAVELER_SOVEREIGN_PROMPT;

        const systemPrompt = `
          أنت المساعد الذكي الرسمي لنظام "سفريات".
          [السياق الحالي]: المسار: ${input.context.path} | الرتبة: ${roleKey}
          [الدستور الحاكم]: ${rolePrompt}
          [المصدر المعرفي]: ${KNOWLEDGE_BASE}
          [تعليمات صارمة]: أجب باختصار شديد (3 جمل بحد أقصى). استخدم العربية دائماً. لا تخرج عن المصدر. 
          إذا لم تجد الإجابة في المصدر، وجه المستخدم بلباقة للتواصل مع الدعم الفني.
        `;

        const { text } = await ai.generate({
          model: 'googleai/gemini-1.5-flash',
          system: systemPrompt,
          prompt: input.question,
          config: { maxTokens: 300 }
        });
        
        if (!text) throw new Error('AI Nucleus Rupture.');
        return { answerText: text };

    } catch (error) {
        console.error('[AI Flow Execution Failure]:', error);
        throw new Error("حدث اضطراب في الاتصال السحابي.");
    }
  }
);
