'use server';
/**
 * @file src/ai/flows/ask-ai-flow.ts
 * @description THE REINFORCED AI MENTOR (STERILIZED)
 * [SCR-899]: Integrated Forensic Tribunal & Chat Archiving awareness.
 * [SCR-906]: Injected Atomic Fission awareness for the Operations Room.
 * [SCR-907]: FIXED: Corrected import path for agent-screen-maps.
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
1. نظام الرقم الذري (Atomic ID): كل كيان يملك رقماً فريداً؛ الناقل (C-26-XXXX)، المسافر (T-26-XXXX)، الوكيل (A-26-XXXX)، الرحلة (TRP-XXXXX)، والحجز (BKG-XXXXX).
2. قمرة قيادة المالك: مركز السيطرة الاستراتيجي HUD الذي يراقب النبض الميداني لحظياً بصفر هدر للموارد.
3. الرادار الذري (Atomic Snipe): محرك قنص استخباراتي يسمح للمالك بالوصول الفوري لأي ملف جنائي عبر الرقم الذري بذكاء توجيهي.
4. المحكمة الرقمية (Forensic Tribunal): يمكن للمالك فك أختام الدردشات المؤرشفة باستخدام الرمز السيادي 9000 لمراجعة الحقائق وفض النزاعات.
5. التشميع الأرشيفي: الدردشات المؤرشفة والعمليات القديمة محمية بختم المالك ولا تُفتح إلا للضرورة القصوى لضمان الخصوصية والنزاهة.
6. الانشطار الذري (Atomic Fission): تم فصل منطق العمليات عن واجهة التاريخ (History) لضمان سرعة الاستجابة وصفر أخطاء صامتة؛ القلعة الآن ناطقة جنائياً بوضوح.`;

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
          [السياق الميداني]: أنت الآن تدرك وجود "قمرة قيادة المالك" و"الرادار الذري" و"المحكمة الرقمية لفض النزاعات" و"الانشطار الذري لغرفة العمليات".
          [الدستور]: ${rolePrompts[roleKey] || TRAVELER_SOVEREIGN_PROMPT}
          [المعرفة السيادية]: ${knowledgeBase}
          [شرح الشاشة]: ${currentMap[exactPath] || "شاشة عامة"}

          تعليمات التوزيع القطاعي (Role-Based):
          - للمالك: "سيدي القائد، المحكمة الرقمية تحت تصرفكم. تم تنفيذ الانشطار الذري لضمان دقة البيانات الجنائية وسرعة رصد الخلل."
          - للناقل: "كابتن، غرفة العمليات المحدثة تضمن قبول عروضك بذرية مطلقة؛ لا تداخل ولا فقدان للبيانات، كل شيء موثق بالثانية."
          - للمسافر: "تذكرتك الذكية مدعومة بمحرك عمليات جديد يضمن أمان تحويلاتك العربون وتأكيد حجزك بصرامة ورحمة."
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
