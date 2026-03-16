'use client';

/**
 * @file src/hooks/use-sovereign-ai.ts
 * @description THE SHIELDED COGNITIVE ARMOR [SCR-938]
 * [PROTOCOL 20]: Digital Immune System. Catches stream parsing & safety errors.
 * [PROTOCOL 88]: Atomic Retry implemented to save context on failure.
 */

import { useState, useCallback } from 'react';

export function useSovereignAI<T, I>(aiCallFunction: (input: I) => Promise<T>) {
    const [response, setResponse] = useState<string>('');
    const [isStreaming, setIsStreaming] = useState<boolean>(false);
    const [error, setError] = useState<string | null>(null);
    const [savedInput, setSavedInput] = useState<I | null>(null);

    const executePrompt = useCallback(async (input: I) => {
        setIsStreaming(true);
        setError(null);
        setResponse('');
        setSavedInput(input);

        try {
            const result = await aiCallFunction(input);
            // Result is expected to be { answerText: string } from AskAiOutput
            const answer = (result as any)?.answerText || (result as any)?.text || (result as string);
            setResponse(answer);
            return answer;
        } catch (err: any) {
            const errStr = err?.message?.toLowerCase() || '';
            const traceId = `ERR-AI-${Math.floor(Math.random() * 10000)}`;
            console.error(`[Sovereign AI] Rupture Trace: ${traceId}`, err);

            // [PROTOCOL 20]: Human-centric guidance for technical collapses
            if (errStr.includes('parse stream') || errStr.includes('fetch') || errStr.includes('network') || errStr.includes('429') || errStr.includes('exhausted')) {
                setError('حدث تشويش في قناة الاتصال الفضائية أو ضغط عالي على المولد. يرجى إعادة المحاولة بعد لحظات.');
            } else if (errStr.includes('safety') || errStr.includes('blocked')) {
                setError('تدخلت فلاتر الحماية السيادية. يرجى إعادة صياغة السؤال وتجنب المصطلحات الحساسة.');
            } else {
                setError(`عطل جزيئي في المعالج الذكي. (الرمز الجنائي: ${traceId})`);
            }
            throw err;
        } finally {
            setIsStreaming(false);
        }
    }, [aiCallFunction]);

    const retryAtomic = useCallback(() => {
        if (savedInput) return executePrompt(savedInput);
    }, [savedInput, executePrompt]);

    return { response, isStreaming, error, executePrompt, retryAtomic, setError };
}
