'use server';
/**
 * @fileOverview An AI flow to generate an image and a search hint for an inventory item.
 *
 * - generateImageForItem - A function that handles the image generation process.
 * - GenerateImageForItemInput - The input type for the generateImageForItem function.
 * - GenerateImageForItemOutput - The return type for the generateImageForItem function.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';

const GenerateImageForItemInputSchema = z.object({
  itemName: z.string().describe('The name of the inventory item.'),
  category: z.string().describe('The category of the inventory item.'),
});
export type GenerateImageForItemInput = z.infer<typeof GenerateImageForItemInputSchema>;

const GenerateImageForItemOutputSchema = z.object({
  imageDataUri: z.string().describe("The generated image as a data URI."),
  imageHint: z.string().describe("A two-word hint for searching for a replacement image."),
});
export type GenerateImageForItemOutput = z.infer<typeof GenerateImageForItemOutputSchema>;


const generationPrompt = ai.definePrompt({
    name: 'generateImagePrompt',
    input: { schema: GenerateImageForItemInputSchema },
    output: {
        schema: z.object({
            imageGenPrompt: z.string().describe("A detailed, descriptive prompt for an AI image generator to create a high-quality, professional, photorealistic product photograph of the item on a clean white background."),
            imageHint: z.string().describe("A concise, two-word search query for finding a real stock photo of this item. E.g., 'motor oil', 'car tire', 'brake disc'."),
        })
    },
    prompt: `You are an expert in inventory management systems. Based on the item name and category, you need to generate two things: a search hint and an image generation prompt.

Item Name: {{{itemName}}}
Category: {{{category}}}`,
});

const generateImageForItemFlow = ai.defineFlow(
  {
    name: 'generateImageForItemFlow',
    inputSchema: GenerateImageForItemInputSchema,
    outputSchema: GenerateImageForItemOutputSchema,
  },
  async (input) => {
    // Step 1: Use an LLM to generate a better prompt for the image model and a search hint.
    const { output: promptOutput } = await generationPrompt(input);

    if (!promptOutput) {
        throw new Error('Failed to generate image prompt and hint.');
    }

    // Step 2: Use the generated prompt to create an image with Imagen.
    const { media } = await ai.generate({
        model: 'googleai/imagen-4.0-fast-generate-001',
        prompt: promptOutput.imageGenPrompt,
    });
    
    if (!media.url) {
        throw new Error('Failed to generate image.');
    }
    
    // Step 3: Return the generated image and the hint.
    return {
        imageDataUri: media.url,
        imageHint: promptOutput.imageHint,
    };
  }
);

export async function generateImageForItem(input: GenerateImageForItemInput): Promise<GenerateImageForItemOutput> {
  return generateImageForItemFlow(input);
}
