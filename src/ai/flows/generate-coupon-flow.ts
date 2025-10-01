'use server';

/**
 * @fileOverview A coupon generation AI agent.
 *
 * - generateCoupon - A function that handles the coupon generation process.
 * - GenerateCouponInput - The input type for the generateCoupon function.
 * - GenerateCouponOutput - The return type for the generateCoupon function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const GenerateCouponInputSchema = z.object({
  occasion: z.string().describe('The occasion for the coupon (e.g., Black Friday, Christmas).'),
});
export type GenerateCouponInput = z.infer<typeof GenerateCouponInputSchema>;

const GenerateCouponOutputSchema = z.object({
  code: z.string().describe('The unique coupon code.'),
  discount: z.number().describe('The discount percentage (e.g., 10 for 10%).'),
  description: z.string().describe('A short description of the coupon offer.'),
});
export type GenerateCouponOutput = z.infer<typeof GenerateCouponOutputSchema>;

export async function generateCoupon(input: GenerateCouponInput): Promise<GenerateCouponOutput> {
  return generateCouponFlow(input);
}

const prompt = ai.definePrompt({
  name: 'generateCouponPrompt',
  input: {schema: GenerateCouponInputSchema},
  output: {schema: GenerateCouponOutputSchema},
  prompt: `You are a marketing expert specializing in creating promotional coupons.

  Generate a unique coupon code, a discount percentage, and a short description for the given occasion.
  Make the coupon appealing to customers.

  To ensure the code is unique, it should be a combination of the occasion and a random 4-digit number. For example, if the occasion is "Black Friday", a good code would be "BLACKFRIDAY7391".

  Occasion: {{{occasion}}}
  `,
});

const generateCouponFlow = ai.defineFlow(
  {
    name: 'generateCouponFlow',
    inputSchema: GenerateCouponInputSchema,
    outputSchema: GenerateCouponOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
