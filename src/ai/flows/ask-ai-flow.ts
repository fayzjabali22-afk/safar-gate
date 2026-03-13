'use server';
/**
 * @fileOverview A sterilized AI flow to answer user questions.
 * [PROTOCOL 16]: Diamond Sterilized. Logical isolation, zero noise.
 * [V3.7]: [SCR-871] Added ultra-robust error handling and logging for diagnostic transparency.
 */

import { ai } from '@/ai/genkit';
import { z } from 'zod';
import { doc, getDoc } from 'firebase/firestore';
import { serverFirestore } from '@/firebase/server';
import { AGENT_SOVEREIGN_PROMPT } from '@/lib/agent-sovereign-prompt';
import { TRAVELER_SOVEREIGN_PROMPT, CARRIER_SOVEREIGN_PROMPT, OWNER_SOVEREIGN_PROMPT } from '@/lib/role-prompts';

const AiContextSchema = z.object({
  path: z.string().default('/'),
  role: z.string().optional().default('visitor'),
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
  if (input.question.length > 250) throw new Error("السؤال طويل جداً.");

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
        // [SSOT]: Fetch Knowledge Base with Nuclear Fallback
        let KNOWLEDGE_BASE = "دستور سفريات: نحن وسيط تقني يربط الناقل بالمسافر بضمانات رقمية.";
        
        try {
            const kbSnap = await getDoc(doc(serverFirestore, 'system_config', 'knowledge_base'));
            if (kbSnap.exists()) {
                KNOWLEDGE_BASE = kbSnap.data().content;
            }
        } catch (dbError) {
            // [PROTOCOL 20]: Silent fail for database, ensure AI still functions
            console.warn("[AI Neural Artery] Knowledge Base inaccessible, using embedded core.");
        }

        // [PROTOCOL 16]: Pure logical mapping
        const rolePrompts: Record<string, string> = {
          agent: AGENT_SOVEREIGN_PROMPT,
          carrier: CARRIER_SOVEREIGN_PROMPT,
          traveler: TRAVELER_SOVEREIGN_PROMPT,
          owner: OWNER_SOVEREIGN_PROMPT,
          admin: OWNER_SOVEREIGN_PROMPT,
          visitor: TRAVELER_SOVEREIGN_PROMPT
        };

        const roleKey = input.context.role?.toLowerCase() || 'visitor';
        const rolePrompt = rolePrompts[roleKey] || TRAVELER_SOVEREIGN_PROMPT;

        const systemPrompt = `
          أنت المساعد الذكي الرسمي لنظام "سفريات".
          [السياق الحالي]: المسار: ${input.context.path} | الرتبة: ${roleKey}
          [الدستور الحاكم]: ${rolePrompt}
          [المصدر المعرفي المحدث]: ${KNOWLEDGE_BASE}
          [تعليمات صارمة]: أجب باختصار شديد وبصيغة مهنية حازمة. استخدم العربية دائماً.
          إذا سألك المستخدم عن مشكلة في الاتصال، طمئنه بأنَّ النخاع السحابي قيد المعايرة.
        `;

        const { text } = await ai.generate({
          model: 'googleai/gemini-1.5-flash',
          system: systemPrompt,
          prompt: input.question,
          config: { 
            maxTokens: 400,
            temperature: 0.2 // Reduced for higher precision/lower hallucination
          }
        });
        
        if (!text) throw new Error('AI Generation produced empty text.');
        return { answerText: text };

    } catch (error: any) {
        // [PROTOCOL 20]: Internal Diagnostic
        console.error('[SCR-871] AI Nucleus Rupture:', error.message);
        throw new Error("حدث اضطراب في الاتصال بالنواة الذكية. يرجى التأكد من مفاتيح السحابة.");
    }
  }
);
