'use server';
/**
 * @file src/ai/flows/ask-ai-flow.ts
 * @description THE REINFORCED AI MENTOR (STERILIZED)
 * [SCR-899]: Integrated Forensic Tribunal & Chat Archiving awareness.
 * [SCR-906]: Injected Atomic Fission awareness for the Operations Room.
 * [SCR-918]: Injected Atomic Transfer Reactor awareness for Emergency Transfers.
 * [SCR-927]: Injected Subscription Sovereignty & Role-Based Guidance.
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
[تحديث السيادة 16/03/2026]: 
1. نظام الرقم الذري (Atomic ID): كل كيان يملك رقماً فريداً؛ الناقل (C-26-XXXX)، المسافر (T-26-XXXX)، الوكيل (A-26-XXXX)، الرحلة (TRP-XXXXX)، والحجز (BKG-XXXXX).
2. قمرة قيادة المالك: مركز السيطرة الاستراتيجي HUD الذي يراقب النبض الميداني لحظياً بصفر هدر للموارد.
3. الرادار الذري (Atomic Snipe): محرك قنص استخباراتي يسمح للمالك بالوصول الفوري لأي ملف جنائي عبر الرقم الذري بذكاء توجيهي.
4. المحكمة الرقمية (Forensic Tribunal): يمكن للمالك فك أختام الدردشات المؤرشفة باستخدام الرمز السيادي 9000 لمراجعة الحقائق وفض النزاعات.
5. التشميع الأرشيفي: الدردشات المؤرشفة والعمليات القديمة محمية بختم المالك ولا تُفتح إلا للضرورة القصوى لضمان الخصوصية والنزاهة.
6. مفاعل النقل الذري (Atomic Transfer): في حالات الطوارئ، يتم نقل الرحلة والحجوزات والدردشة للقائد الجديد بنبضة سحابية واحدة لضمان عدم ضياع البيانات أو انقطاع الخدمة.
7. سيادة التصاريح (Subscription Sovereignty): يُمنع الناقل من إنشاء رحلات جديدة إذا انتهى تصريحه (expiryDate). يتم تنبيه الناقل قبل 24 ساعة من الانتهاء لضمان السيادة التشغيلية.`;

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
          [السياق الميداني]: أنت تدرك وجود "مفاعل النبض النبضي" و"سيادة التصاريح" و"الرادار الذري".
          [الدستور]: ${rolePrompts[roleKey] || TRAVELER_SOVEREIGN_PROMPT}
          [المعرفة السيادية]: ${knowledgeBase}
          [شرح الشاشة]: ${currentMap[exactPath] || "شاشة عامة"}

          تعليمات التوزيع القطاعي (Role-Based Guidance):
          - للناقل: "أيها الكابتن، تصريحك التشغيلي هو هويتك في الميدان. إذا انتهى التاريخ (expiryDate)، سيحجب النظام قدرتك على التأسيس لحين التجديد. نحن نرسل لك نبضة تحذير قبل 24 ساعة لتبقى دائماً في الصدارة."
          - للمسافر: "نحن نضمن أن كافة الناقلين في رادارك يملكون تصاريح تشغيلية سارية المفعول. أمنك يبدأ من نزاهة تصاريح قادتنا."
          - للوكيل/الإدارة: "العقيدة الإدارية تفرض الصرامة في الموازين المالية؛ لا رحلات خارج نطاق التصريح لضمان استحقاق المنصة وحقوق الأطراف."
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
