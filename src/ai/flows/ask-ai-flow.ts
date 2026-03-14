'use server';
/**
 * @fileOverview A sterilized AI flow to answer user questions.
 * [PROTOCOL 16]: Diamond Sterilized. Logical isolation, zero noise.
 * [V5.0]: [SCR-873] Injected Screen Sniping for Carriers and AI Sweeper Trap.
 */

import { ai } from '@/ai/genkit';
import { z } from 'zod';
import { doc, getDoc } from 'firebase/firestore';
import { serverFirestore } from '@/firebase/server';
import { AGENT_SOVEREIGN_PROMPT } from '@/lib/agent-sovereign-prompt';
import { TRAVELER_SOVEREIGN_PROMPT, CARRIER_SOVEREIGN_PROMPT, OWNER_SOVEREIGN_PROMPT } from '@/lib/role-prompts';
import { getScreenContext } from '@/lib/screen-maps';
import { CARRIER_SCREEN_MAPS } from '@/lib/carrier-screen-maps';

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
        let KNOWLEDGE_BASE = "دستور سفريات: نحن وسيط تقني يربط الناقل بالمسافر بضمانات رقمية.";
        
        try {
            const kbSnap = await getDoc(doc(serverFirestore, 'system_config', 'knowledge_base'));
            if (kbSnap.exists()) {
                KNOWLEDGE_BASE = kbSnap.data().content;
            }
        } catch (dbError) {
            console.warn("[AI Neural Artery] Knowledge Base inaccessible, using embedded core.");
        }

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

        // [SCR-873]: الحقن البصري لقطاع الناقل (Screen Sniping)
        let screenContext = "";
        if (roleKey === 'carrier') {
            const exactPath = input.context.path;
            const mappedScreenKey = Object.keys(CARRIER_SCREEN_MAPS).find(p => exactPath.includes(p));
            if (mappedScreenKey) {
                screenContext = `\n[الخريطة البصرية للشاشة الحالية]:\n${CARRIER_SCREEN_MAPS[mappedScreenKey]}`;
            }
        } else {
            // Fallback to generic context for other roles
            screenContext = `\n[وعي الشاشة]: المستخدم يرى حالياً: ${getScreenContext(input.context.path)}`;
        }

        const systemPrompt = `
          أنت المساعد الذكي الرسمي لنظام "سفريات".
          [السياق الحالي]: المسار: ${input.context.path} | الرتبة: ${roleKey}
          [الدستور الحاكم]: ${rolePrompt}
          [المصدر المعرفي المحدث]: ${KNOWLEDGE_BASE}
          ${screenContext}

          [تعليمات صارمة جداً]:
          1. أجب باختصار شديد (3 جمل بحد أقصى). استخدم العربية دائماً وبصيغة مهنية حازمة.
          2. إذا سألك المستخدم عن زر أو حقل موجود في [الخريطة البصرية للشاشة الحالية]، اشرحه له بدقة بناءً على الوصف المرفق.
          3. إذا سألك عن استفسار غير موجود في الخريطة البصرية أو قاعدة المعرفة، أجب بلباقة (مثال: "هذا استفسار جديد، سأرفعه للقيادة لتوضيحه")، ويجب أن تضع هذه الكلمة بالضبط في نهاية إجابتك: [ORPHAN_QUERY]
        `;

        const { text } = await ai.generate({
          model: 'googleai/gemini-1.5-flash',
          system: systemPrompt,
          prompt: input.question,
          config: { 
            maxTokens: 400,
            temperature: 0.2 
          }
        });
        
        if (!text) throw new Error('AI Generation produced empty text.');
        return { answerText: text };

    } catch (error: any) {
        console.error('[SCR-873] AI Nucleus Rupture:', error.message);
        throw new Error("حدث اضطراب في الاتصال بالنواة الذكية. يرجى التأكد من مفاتيح السحابة.");
    }
  }
);
