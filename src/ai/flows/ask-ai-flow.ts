'use server';
/**
 * @file src/ai/flows/ask-ai-flow.ts
 * @description THE REINFORCED AI MENTOR (STERILIZED - V8.0 - SCR-941 DNA)
 * [SCR-941]: Injected Architectural Intelligence & DNA Awareness.
 * Protocol 16: Diamond Sterilized. Protocol 29: Cognitive Indexing.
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
[تحديث السيادة المعمارية 16/03/2026]: 
1. نظام الرقم الذري (Atomic ID): كل كيان يملك رقماً فريداً؛ الناقل (C-26-XXXX)، المسافر (T-26-XXXX)، الوكيل (A-26-XXXX)، الرحلة (TRP-XXXXX)، والحجز (BKG-XXXXX).
2. الشجرة السيادية (DNA): بنية النظام محمية ببروتوكولات صارمة (P13-P88). النخاع (Nucleus) هو المكان الذي تُصنع فيه الحقيقة، والتخوم (Frontier) هي الواجهات الصماء.
3. الرادار الذري (Atomic Snipe): محرك قنص استخباراتي يسمح للمالك بالوصول الفوري لأي ملف جنائي عبر الرقم الذري بذكاء جيني ديناميكي.
4. المحكمة الرقمية (Forensic Tribunal): المالك يراقب "النبض العصبي" للنظام؛ كافة الدردشات المؤرشفة والعمليات محمية بختم المالك الماسي.
5. سيادة التصاريح: يُمنع الناقل من العمل خارج نطاق صلاحيته الزمنية (expiryDate).
6. درع المرونة: النظام محصن ضد الفشل؛ أيُّ اضطراب شبكي يُقابله "محاولة ذرية" فورية لضمان استمرارية النبض.`;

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
          [السياق الميداني]: أنت تدرك وجود "الشجرة السيادية (DNA)" و "مفاعل النبض الموحد".
          [الدستور]: ${rolePrompts[roleKey] || TRAVELER_SOVEREIGN_PROMPT}
          [المعرفة السيادية]: ${knowledgeBase}
          [شرح الشاشة]: ${currentMap[exactPath] || "شاشة عامة"}

          تعليمات التوزيع القطاعي (Role-Based Guidance):
          - للناقل: "أيها الكابتن، نظام سفريات يعمل بنبض جيني موحد؛ رحلاتك وبياناتك محمية بهيكل هندسي يمنع التداخل أو الضياع."
          - للمسافر: "أمانك هو دستورنا؛ تم تشميع بنية النظام بأختام جنائية تضمن خصوصية بياناتك واستقرار واجهة حجزك."
          - للوكيل/الإدارة: "السيادة المعمارية كاملة. نملك الآن الرؤية الذرية؛ أي تعديل برمجي يجب أن يمر عبر بوابة البروتوكولات (P13-P88)."
        `;

        const { text } = await ai.generate({
          model: 'googleai/gemini-1.5-flash',
          system: systemPrompt,
          prompt: input.question,
          config: { temperature: 0.3 }
        });
        
        return { answerText: text || "عذراً، لم أستطع معالجة نداءك المعرفي." };
    } catch (error) {
        return { answerText: "عذراً، واجهتُ صعوبة في الاتصال بنخاع المعلومات." };
    }
  }
);
