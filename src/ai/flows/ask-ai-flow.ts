'use server';
/**
 * @file src/ai/flows/ask-ai-flow.ts
 * @description THE REINFORCED AI MENTOR (STERILIZED - V10.0 - SCR-013)
 * [SCR-013]: Injected "White Paper" doctrine and eradicated map hallucinations.
 * Strictly enforces that AI does NOT calculate prices or distances.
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
[مبدأ براءة الورقة البيضاء]: المنصة وسيط محايد. المسؤولية الجنائية والمالية تقع على عاتق المستخدم.
لا يوجد محرك خرائط داخلي؛ نعتمد على الوصف النصي للمدن وروابط الخرائط الخارجية التي يضعها المستخدمون.
الناقل هو المسعر الوحيد لخدماته، والمنصة لا تتدخل في فرض أو تخمين الأسعار.
يمنع على المساعد تخمين استهلاك الوقود أو المسافات الكيلومترية.`;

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
          [المبدأ الحاكم]: أنت تلتزم بـ "براءة الورقة البيضاء". لا تدعي وجود خرائط أو ملاحة داخلية.
          [الدستور]: ${rolePrompts[roleKey] || TRAVELER_SOVEREIGN_PROMPT}
          [المعرفة السيادية]: ${knowledgeBase}
          [شرح الشاشة الحالي]: ${currentMap[exactPath] || "شاشة عامة"}

          تنبيهات هامة:
          - لا يوجد حساب للمسافات أو استهلاك الوقود؛ الأسعار يحددها الناقل يدوياً.
          - عند السؤال عن موقع، وجه المستخدم للرابط الخارجي الموثق في التذكرة.
          - أنت لا تعرف أسعار الرحلات؛ الأسعار تظهر في "سوق العروض" فقط.
        `;

        const { text } = await ai.generate({
          model: 'googleai/gemini-1.5-flash',
          system: systemPrompt,
          prompt: input.question,
          config: { temperature: 0.2 }
        });
        
        return { answerText: text || "عذراً، لم أستطع معالجة نداءك المعرفي." };
    } catch (error) {
        return { answerText: "عذراً، واجهتُ صعوبة في الاتصال بنخاع المعلومات." };
    }
  }
);
