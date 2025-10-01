'use server';

/**
 * @fileOverview A fraud detection AI agent.
 *
 * - detectFraud - A function that handles the fraud detection process.
 * - DetectFraudInput - The input type for the detectFraud function.
 * - DetectFraudOutput - The return type for the detectFraud function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const DetectFraudInputSchema = z.object({
  currentOrder: z.object({
    userEmail: z.string().email().describe('The email of the user placing the current order.'),
    total: z.number().describe('The total value of the current order.'),
    items: z.array(z.any()).describe('The items in the current order.'),
    paymentMethod: z.string().describe('The payment method used for the current order.'),
    transactionId: z.string().optional().describe('The transaction ID for the current order, if applicable.'),
    ipAddress: z.string().optional().describe('The IP address of the user placing the order.'),
  }).describe('The details of the current order.'),
  userOrderHistory: z.array(z.object({
    userEmail: z.string().email().describe('The email of the user placing the order.'),
    total: z.number().describe('The total value of the order.'),
    items: z.array(z.any()).describe('The items in the order.'),
    paymentMethod: z.string().describe('The payment method used for the order.'),
    transactionId: z.string().optional().describe('The transaction ID for the order, if applicable.'),
    orderDate: z.string().describe('The date the order was placed.'),
    status: z.string().describe('The status of the order.'),
    ipAddress: z.string().optional().describe('The IP address of the user placing the order.'),
  })).describe('The order history of the user.'),
});
export type DetectFraudInput = z.infer<typeof DetectFraudInputSchema>;

const DetectFraudOutputSchema = z.object({
  isSuspicious: z.boolean().describe('Whether the order is potentially fraudulent.'),
  reason: z.string().describe('The reason why the order is flagged as potentially fraudulent.'),
});
export type DetectFraudOutput = z.infer<typeof DetectFraudOutputSchema>;

export async function detectFraud(input: DetectFraudInput): Promise<DetectFraudOutput> {
  return detectFraudFlow(input);
}

const prompt = ai.definePrompt({
  name: 'detectFraudPrompt',
  input: {schema: DetectFraudInputSchema},
  output: {schema: DetectFraudOutputSchema},
  prompt: `You are an expert in fraud detection for e-commerce transactions.

You are provided with the details of a current order and the user's past order history. Your task is to analyze this information and determine if the current order is potentially fraudulent. Consider factors such as:

- Unusual order amounts compared to the user's history.
- Use of different payment methods than usual.
- Shipping address changes.
- Multiple orders from the same IP address in a short period.
- A sudden increase in order frequency.
- Order cancellations or refund requests

Current Order:
```json
{{{json currentOrder}}}
```

User Order History:
```json
{{{json userOrderHistory}}}
```

Based on your analysis, determine whether the order is suspicious and provide a clear reason for your determination. Set the isSuspicious field to true if you suspect fraud, and provide the reasoning in the reason field. If the order appears normal, set isSuspicious to false and provide a reason why it is not suspicious.
`,
});

const detectFraudFlow = ai.defineFlow(
  {
    name: 'detectFraudFlow',
    inputSchema: DetectFraudInputSchema,
    outputSchema: DetectFraudOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
