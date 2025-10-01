'use server';
/**
 * @fileOverview PayPal payment processing flows.
 * - createPaypalOrder - Creates a PayPal order.
 * - capturePaypalOrder - Captures payment for a PayPal order.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';
import paypal from '@paypal/checkout-server-sdk';

function getPaypalClient() {
  const clientId = process.env.PAYPAL_CLIENT_ID;
  const clientSecret = process.env.PAYPAL_CLIENT_SECRET;

  if (!clientId || !clientSecret) {
    throw new Error('PayPal client ID or secret is not configured.');
  }
  
  // Forcing SandboxEnvironment to match the provided API keys.
  const environment = new paypal.core.SandboxEnvironment(clientId, clientSecret);
    
  return new paypal.core.PayPalHttpClient(environment);
}

const CreateOrderInputSchema = z.object({
  total: z.number().describe('The total order value.'),
  currency: z.string().default('USD').describe('The currency code.'),
});
export type CreateOrderInput = z.infer<typeof CreateOrderInputSchema>;

const CreateOrderOutputSchema = z.object({
  orderId: z.string().describe('The PayPal order ID.'),
});
export type CreateOrderOutput = z.infer<typeof CreateOrderOutputSchema>;


const CaptureOrderInputSchema = z.object({
  orderId: z.string().describe('The PayPal order ID to capture.'),
});
export type CaptureOrderInput = z.infer<typeof CaptureOrderInputSchema>;

const CaptureOrderOutputSchema = z.object({
  success: z.boolean(),
  transactionId: z.string().optional(),
});
export type CaptureOrderOutput = z.infer<typeof CaptureOrderOutputSchema>;
