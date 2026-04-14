'use client';

/**
 * @hook useSovereignAI
 * @description المفاعل المنطقي للمساعد الذكي [SCR-943 - DIAMOND]
 * [SCR-070]: Injected Protocol 20 (Immune System) and robust result parsing.
 */

import { useState, useCallback } from 'react';
import { triggerHaptic } from '@/lib/utils';
import { SovereignBlackBox } from '@/lib/sovereign-monitor';

export function useSovereignAI<T, I>(aiCallFunction: (input: I) => Promise<T>) {
    const [response, setResponse] = useState<string>('');
    const [isStreaming, setIsStreaming] = useState<boolean>(false);
    const [error, setError] = useState<string | null>(null);

    const executePrompt = useCallback(async (input: I) => {
        setIsStreaming(true);
        setError(null);
        setResponse('');
        triggerHaptic('light');

        try {
            const result = await aiCallFunction(input);
            
            // [SCR-070]: Robust Parsing Artery
            const answer = (result as any)?.answerText || (result as any)?.text || (result as string) || 'عذراً، لم أتمكن من استخلاص إجابة واضحة.';
            
            setResponse(answer);
            triggerHaptic('success');
            return answer;
        } catch (err: any) {
            const traceId = `ERR-AI-${Math.floor(Math.random() * 10000)}-${Date.now().toString().slice(-4)}`;
            
            // [PROTOCOL 20]: Digital Immune System Injection
            console.error(`[Sovereign AI] Rupture: ${traceId}`, err);
            SovereignBlackBox.reportLethalCrash(err, 'HOOK_AI_PROMPT_FAILURE', { input, traceId });
            
            const userFriendlyError = `عذراً أيها القائد، حدث اضطراب في مصفوفة الذكاء. تم رصد الانهيار برقم تتبع: ${traceId}`;
            setError(userFriendlyError);
            triggerHaptic('heavy');
            return userFriendlyError;
        } finally {
            setIsStreaming(false);
        }
    }, [aiCallFunction]);

    return { response, isStreaming, error, executePrompt, setResponse, setError };
}
