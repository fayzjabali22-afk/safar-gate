
'use server';
/**
 * @fileOverview A sterilized AI flow to answer user questions.
 * [PROTOCOL 16]: Diamond Sterilized. Logical isolation, zero noise.
 * [PROTOCOL 43]: Independent Logic Island. Decoupled from UI components.
 * [SCR-885]: Ghost Command Excision Logic.
 * [SCR-889-FIX]: Injected Soft-Delete & Capacity Reactor awareness.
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
[تحديث السيادة 15/03/2026]: تم تجريم الحذف الفيزيائي للبيانات. كافة الرحلات الملغاة يتم تشميعها أرشيفياً (Soft Delete) لحماية السجل الجنائي. 
[مفاعل السعة]: يُمنع تقليل المقاعد بما يقل عن عدد الحجوزات الحية المؤكدة.`;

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
 * [PROTOCOL 16]: Sterilized wrapper with length guards.
 */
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
          6. أدرك أنَّ تعديل المقاعد محمي بـ "مفاعل السعة" الذي يمنع تقليلها بما يضر الركاب الحاليين.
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
