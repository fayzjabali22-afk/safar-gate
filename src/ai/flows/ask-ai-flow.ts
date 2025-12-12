'use server';
/**
 * @fileOverview An AI flow to answer user questions with text and speech.
 *
 * - askAi - A function that calls the Genkit flow.
 * - AskAiInput - The input type for the flow.
 * - AskAiOutput - The return type for the flow.
 */

import { ai } from '@/ai/genkit';
import { z } from 'zod';
import wav from 'wav';

// --- Input and Output Schemas ---
const AskAiInputSchema = z.object({
  question: z.string().min(1, 'Question cannot be empty.'),
  context: z.string().optional().describe('The page or component context from which the question is asked.'),
});
export type AskAiInput = z.infer<typeof AskAiInputSchema>;

const AskAiOutputSchema = z.object({
  answerText: z.string().describe('The text-based answer to the user\'s question.'),
  answerAudioUri: z.string().describe('The generated audio of the answer as a data URI in WAV format.'),
});
export type AskAiOutput = z.infer<typeof AskAiOutputSchema>;

// --- Public-facing function to be called from the UI ---
export async function askAi(input: AskAiInput): Promise<AskAiOutput> {
  return askAiFlow(input);
}


// --- Helper function to convert PCM audio to WAV format ---
async function toWav(pcmData: Buffer, channels = 1, rate = 24000, sampleWidth = 2): Promise<string> {
  return new Promise((resolve, reject) => {
    const writer = new wav.Writer({ channels, sampleRate: rate, bitDepth: sampleWidth * 8 });
    const bufs: any[] = [];
    writer.on('error', reject);
    writer.on('data', (d) => bufs.push(d));
    writer.on('end', () => resolve(Buffer.concat(bufs).toString('base64')));
    writer.write(pcmData);
    writer.end();
  });
}

// --- The Genkit Flow Definition ---
const askAiFlow = ai.defineFlow(
  {
    name: 'askAiFlow',
    inputSchema: AskAiInputSchema,
    outputSchema: AskAiOutputSchema,
  },
  async (input) => {
    // 1. Generate the text answer
    const textGenerationPrompt = `You are a helpful assistant for the Safar Gate app. Answer the user's question concisely and clearly in Arabic.
    User question: "${input.question}"
    Context: The user is on the "${input.context || 'general'}" page.`;
    
    const { text } = await ai.generate({
        prompt: textGenerationPrompt,
        model: 'googleai/gemini-2.5-flash',
    });
    
    const answerText = text;
    if (!answerText) {
      throw new Error('Failed to generate a text answer from the AI model.');
    }

    // 2. Generate the audio from the text answer
    const { media } = await ai.generate({
      model: 'googleai/gemini-2.5-flash-preview-tts',
      config: {
        responseModalities: ['AUDIO'],
        speechConfig: {
          voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Algenib' } },
        },
      },
      prompt: answerText,
    });

    if (!media?.url) {
      throw new Error('No audio media was returned from the AI model.');
    }

    // 3. Convert PCM to WAV
    const pcmBase64 = media.url.substring(media.url.indexOf(',') + 1);
    const audioBuffer = Buffer.from(pcmBase64, 'base64');
    const wavBase64 = await toWav(audioBuffer);

    // 4. Return both text and audio URI
    return {
      answerText: answerText,
      answerAudioUri: 'data:audio/wav;base64,' + wavBase64,
    };
  }
);
