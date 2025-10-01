'use server';

import axios from 'axios';
import { z } from 'zod';

const PAYPAL_CLIENT_ID = process.env.PAYPAL_CLIENT_ID;
const PAYPAL_CLIENT_SECRET = process.env.PAYPAL_CLIENT_SECRET;
const PAYPAL_API_BASE = 'https://api.sandbox.paypal.com'; // Forcing sandbox

if (!PAYPAL_CLIENT_ID || !PAYPAL_CLIENT_SECRET) {
  throw new Error('PayPal client ID or secret is not configured in environment variables.');
}

// --- Function to get PayPal Access Token ---
async function getPayPalAccessToken() {
  const auth = Buffer.from(`${PAYPAL_CLIENT_ID}:${PAYPAL_CLIENT_SECRET}`).toString('base64');
  try {
    const response = await axios.post(`${PAYPAL_API_BASE}/v1/oauth2/token`, 'grant_type=client_credentials', {
      headers: {
        'Authorization': `Basic ${auth}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
    });
    return response.data.access_token;
  } catch (err: any) {
    console.error('Failed to get PayPal access token:', err.response?.data || err.message);
    throw new Error('Failed to authenticate with PayPal.');
  }
}

// --- Create Order Server Action ---
const CreateOrderInputSchema = z.object({
  total: z.number(),
  currency: z.string().default('USD'),
});

export async function createPaypalOrder(input: z.infer<typeof CreateOrderInputSchema>) {
  const { total, currency } = CreateOrderInputSchema.parse(input);
  const accessToken = await getPayPalAccessToken();
  
  const payload = {
    intent: 'CAPTURE',
    purchase_units: [
      {
        amount: {
          currency_code: currency,
          value: total.toFixed(2), // Ensure value is a string with two decimal places
        },
      },
    ],
  };

  try {
    const response = await axios.post(`${PAYPAL_API_BASE}/v2/checkout/orders`, payload, {
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${accessToken}`,
      },
    });
    return { orderId: response.data.id };
  } catch (err: any) {
    console.error('PayPal Create Order API Error:', err.response?.data || err.message);
    const errorDetails = err.response?.data?.details;
    if(errorDetails && Array.isArray(errorDetails) && errorDetails.length > 0) {
        console.error('Details:', errorDetails[0].description);
    }
    throw new Error('Failed to create PayPal order.');
  }
}

// --- Capture Order Server Action ---
const CaptureOrderInputSchema = z.object({
  orderId: z.string(),
});

export async function capturePaypalOrder(input: z.infer<typeof CaptureOrderInputSchema>) {
  const { orderId } = CaptureOrderInputSchema.parse(input);
  const accessToken = await getPayPalAccessToken();

  try {
    const response = await axios.post(`${PAYPAL_API_BASE}/v2/checkout/orders/${orderId}/capture`, {}, {
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${accessToken}`,
      },
    });
    
    const capture = response.data.purchase_units[0].payments.captures[0];
    return {
      success: true,
      transactionId: capture.id,
    };
  } catch (err: any) {
    console.error('PayPal Capture Order API Error:', err.response?.data || err.message);
    throw new Error(`Failed to capture PayPal order: ${err.message}`);
  }
}
