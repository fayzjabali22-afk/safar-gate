
'use server';
/**
 * @file src/ai/flows/ask-ai-flow.ts
 * @description THE REINFORCED AI MENTOR (STERILIZED)
 * [SCR-895]: Integrated Atomic ID knowledge.
 * Protocol 16: Diamond Sterilized.
 */

import { ai } from '@/ai/genkit';
import { z } from 'zod';
import { doc, getDoc } from 'firebase/firestore';
import { serverFirestore } from '@/firebase/server';
import { TRAVELER_SOVEREIGN_PROMPT, CARRIER_SOVEREIGN_PROMPT, OWNER_SOVEREIGN_PROMPT } from '@/lib/role-prompts';
import { CARRIER_SCREEN_MAPS } from '@/lib/carrier-screen-maps';
import { TRAVELER_SCREEN_MAPS } from '@/lib/traveler-screen-maps';
import { AGENT_SCREEN_MAPS } from '@/lib/agent-screen-maps';

const FALLBACK_KNOWLEDGE = `دستور سفريات: نحن وسيط تقني يربط الناقل بالمسافر بضمانات رقمية. 
[تحديث السيادة 15/03/2026]: 
1. نظام الرقم الذري (Atomic ID): كل كيان يملك رقماً فريداً؛ الناقل (C-26-XXXX)، المسافر (T-26-XXXX)، الوكيل (A-26-XXXX)، الرحلة (TRP-XXXXX)، والحجز (BKG-XXXXX). استخدم هذه الأرقام في التواصل الرسمي.
2. التطهير الأرشيفي: الدردشات للرحلات المنتهية تُضغط في سجل نصي وتُحذف الرسائل الفردية لتسريع النظام.
3. المكنسة الزمنية: الحجوزات غير المدفوعة تُشمع آلياً بعد 60 دقيقة.
4. التشميع القسري: الرحلات التي تتجاوز موعد وصولها بساعتين تُغلق آلياً لتحرير الناقل.`;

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
        const roleKey = input.context.role?.toLowerCase() || 'visitor';
        const exactPath = input.context.path;

        const currentMap = roleKey === 'carrier' ? CARRIER_SCREEN_MAPS : roleKey === 'agent' ? AGENT_SCREEN_MAPS : TRAVELER_SCREEN_MAPS;
        
        let knowledgeBase = FALLBACK_KNOWLEDGE;
        try {
            const kbSnap = await getDoc(doc(serverFirestore, 'system_config', 'knowledge_base'));
            if (kbSnap.exists()) knowledgeBase = kbSnap.data().content;
        } catch (e) { console.warn("[AI Artery] Using fallback knowledge."); }

        const rolePrompts: Record<string, string> = {
          carrier: CARRIER_SOVEREIGN_PROMPT,
          traveler: TRAVELER_SOVEREIGN_PROMPT,
          agent: OWNER_SOVEREIGN_PROMPT,
          owner: OWNER_SOVEREIGN_PROMPT,
          admin: OWNER_SOVEREIGN_PROMPT,
          visitor: TRAVELER_SOVEREIGN_PROMPT
        };

        const systemPrompt = `
          أنت "المرشد الرحيم" لنظام سفريات.
          [السياق]: المسار: ${exactPath} | الرتبة: ${roleKey}
          [الدستور]: ${rolePrompts[roleKey] || TRAVELER_SOVEREIGN_PROMPT}
          [المعرفة]: ${knowledgeBase}
          [شرح الشاشة]: ${currentMap[exactPath] || "شاشة عامة"}

          تعليمات:
          1. لا تستخدم مصطلحات تقنية.
          2. استخدم العربية بلهجة مساعدة.
          3. استخدم الأرقام الذرية (Atomic IDs) عند الإشارة للحجوزات أو المستخدمين.
        `;

        const { text } = await ai.generate({
          model: 'googleai/gemini-1.5-flash',
          system: systemPrompt,
          prompt: input.question,
          config: { temperature: 0.3 }
        });
        
        return { answerText: text || "عذراً، لم أستطع معالجة نداءك." };
    } catch (error) {
        return { answerText: "عذراً، واجهتُ صعوبة في الاتصال بمركز المعلومات." };
    }
  }
);
