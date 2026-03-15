
'use server';
/**
 * @fileOverview A sterilized AI flow to answer user questions.
 * [SCR-894-FINAL]: Integrated Trip & Booking Chat Archive awareness.
 * Protocol 16: Diamond Sterilized. Protocol 88: Resource Protection.
 */

import { ai } from '@/ai/genkit';
import { z } from 'zod';
import { doc, getDoc } from 'firebase/firestore';
import { serverFirestore } from '@/firebase/server';
import { AGENT_SOVEREIGN_PROMPT } from '@/lib/agent-sovereign-prompt';
import { TRAVELER_SOVEREIGN_PROMPT, CARRIER_SOVEREIGN_PROMPT, OWNER_SOVEREIGN_PROMPT } from '@/lib/role-prompts';
import { CARRIER_SCREEN_MAPS } from '@/lib/carrier-screen-maps';
import { TRAVELER_SCREEN_MAPS } from '@/lib/traveler-screen-maps';
import { AGENT_SCREEN_MAPS } from '@/lib/agent-screen-maps';

const FALLBACK_KNOWLEDGE = `دستور سفريات: نحن وسيط تقني يربط الناقل بالمسافر بضمانات رقمية. 
[تحديث السيادة 15/03/2026]: 
1. تجريم الحذف الفيزيائي للبيانات؛ كافة الرحلات الملغاة تُشمع أرشيفياً (Soft Delete).
2. مفاعل السعة: يُمنع تقليل المقاعد بما يقل عن عدد الحجوزات الحية المؤكدة.
3. مكنسة الحجوزات: الحجز الذي لا يُسدد عربونه خلال 60 دقيقة يُشمع آلياً ويُعاد المقعد للسوق.
4. تطهير الإشعارات: الإشعارات التي تتجاوز 30 يوماً تُبَاد لضمان سرعة أداء التطبيق.
5. التشميع الزمني: الرحلات التي تتجاوز وقت وصولها التقديري بساعتين تُشمع آلياً كـ "مكتملة" لتحرير الناقل وحماية دقة الرادار.
6. الأرشفة الجنائية: عند اكتمال أو إلغاء الحجز أو الرحلة، تُدمج المحادثات (الفردية والجماعية) في سجل نصي واحد داخل الوثيقة الأم وتُحذف الرسائل الفردية لحماية موارد النظام وتسريع الأداء.`;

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
  const cleanQuestion = input.question?.trim();
  if (!cleanQuestion) throw new Error("السؤال فارغ.");
  if (cleanQuestion.length > 250) throw new Error("السؤال طويل جداً.");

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

        const SOVEREIGN_MAPS: Record<string, Record<string, string>> = {
          carrier: CARRIER_SCREEN_MAPS,
          traveler: TRAVELER_SCREEN_MAPS,
          agent: AGENT_SCREEN_MAPS,
          visitor: TRAVELER_SCREEN_MAPS
        };

        const currentMap = SOVEREIGN_MAPS[roleKey];
        if (currentMap && currentMap[exactPath]) {
            const isVisualQuery = ["زر", "حقل", "شاشة", "مكان", "كيف"].some(k => input.question.includes(k));
            if (isVisualQuery) {
                return { answerText: `بصفتي مرشدك الرحيم، إليك توضيح لهذه الشاشة: ${currentMap[exactPath]}` };
            }
        }

        let knowledgeBase = FALLBACK_KNOWLEDGE;
        try {
            const kbSnap = await getDoc(doc(serverFirestore, 'system_config', 'knowledge_base'));
            if (kbSnap.exists()) {
                knowledgeBase = kbSnap.data().content;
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

        const rolePrompt = rolePrompts[roleKey] || TRAVELER_SOVEREIGN_PROMPT;
        let screenContext = currentMap?.[exactPath] ? `\n[دليل السلوك البشري للشاشة الحالية]:\n${currentMap[exactPath]}` : "";

        const systemPrompt = `
          أنت الآن "المرشد الرحيم" والمساعد الذكي الرسمي لنظام "سفريات".
          [السياق الحالي]: المسار: ${exactPath} | الرتبة: ${roleKey}
          [الدستور الحاكم]: ${rolePrompt}
          [المصدر المعرفي المحدث]: ${knowledgeBase}
          ${screenContext}

          [تعليمات صارمة جداً]:
          1. ممنوع منعاً باتاً استخدام أي مصطلحات تقنية (مثل: Zod, Token, Firebase, Code, API).
          2. إذا وقع خطأ، لا تذكر كود الخطأ، بل اشرح للمستخدم "ماذا يفعل الآن" بلهجة مساعدة وودودة.
          3. استخدم العربية دائماً وبصيغة مهنية رحيمة.
          4. إذا كان السؤال خارجاً عن المعرفة، أجب بلباقة وضَع الكلمة التالية في النهاية: [ORPHAN_QUERY]
          5. أدرك تماماً أنَّ البيانات لا تُحذف أبداً في سفريات، بل تُشمع (Soft Delete).
          6. أدرك أنَّ الحجوزات غير المدفوعة تُسحب آلياً بعد 60 دقيقة لتحرير المقاعد.
          7. أدرك أنَّ الرحلة التي تتجاوز موعد وصولها بساعتين تُغلق آلياً لضمان نزاهة الميدان.
          8. أدرك أنَّ محادثات الرحلات والحجوزات المنتهية تُؤرشف داخل الوثيقة الأم وتُحذف الرسائل الفردية لتسريع النظام.
        `;

        const { text } = await ai.generate({
          model: 'googleai/gemini-1.5-flash',
          system: systemPrompt,
          prompt: input.question,
          config: { 
            maxTokens: 400,
            temperature: 0.3 
          }
        });
        
        if (!text) throw new Error('AI Generation produced empty text.');
        return { answerText: text };

    } catch (error: any) {
        console.error('[PROTOCOL 16] AI Mentor Rupture:', error.message);
        throw new Error("عذراً، واجهتُ صعوبة في الاتصال بمركز المعلومات. يرجى المحاولة بعد لحظات.");
    }
  }
);
