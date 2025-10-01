'use server';
/**
 * @fileOverview Defines a flow for adding textual AI prompt hints for product image generation.
 *
 * - addProductImageHint - A function that handles the addition of AI prompt hints to a product.
 * - AddProductImageHintInput - The input type for the addProductImageHint function.
 * - AddProductImageHintOutput - The return type for the addProductImageHint function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const AddProductImageHintInputSchema = z.object({
  productName: z.string().describe('The name of the product.'),
  category: z.string().describe('The category of the product.'),
  description: z.string().describe('The description of the product.'),
});
export type AddProductImageHintInput = z.infer<
  typeof AddProductImageHintInputSchema
>;

const AddProductImageHintOutputSchema = z.object({
  aiHint: z.string().describe('The generated AI prompt hint.'),
});
export type AddProductImageHintOutput = z.infer<
  typeof AddProductImageHintOutputSchema
>;

export async function addProductImageHint(
  input: AddProductImageHintInput
): Promise<AddProductImageHintOutput> {
  return addProductImageHintFlow(input);
}

const prompt = ai.definePrompt({
  name: 'addProductImageHintPrompt',
  input: {schema: AddProductImageHintInputSchema},
  output: {schema: AddProductImageHintOutputSchema},
  prompt: `You are an expert in generating AI prompt hints for product images.

  Based on the following product information, generate a concise and effective AI prompt hint that can be used to generate a visually appealing image of the product.

  Product Name: {{{productName}}}
  Category: {{{category}}}
  Description: {{{description}}}

  AI Prompt Hint:`,
});

const addProductImageHintFlow = ai.defineFlow(
  {
    name: 'addProductImageHintFlow',
    inputSchema: AddProductImageHintInputSchema,
    outputSchema: AddProductImageHintOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return {aiHint: output!.aiHint};
  }
);
