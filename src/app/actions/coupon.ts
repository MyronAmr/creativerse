'use server';

import { supabaseAdmin } from '@/lib/supabase';
import { fromSnakeCase, toSnakeCase } from '@/lib/utils';
import { createAuditLog } from '@/lib/api';
import type { Coupon } from '@/lib/types';
import { z } from 'zod';

const couponSchema = z.object({
  code: z.string(),
  discount: z.number(),
  description: z.string(),
  usageLimit: z.number().optional(),
  timesUsed: z.number().optional(),
});

/**
 * Creates a new coupon in the database using admin privileges.
 * This is a dedicated server action to ensure the operation has the necessary permissions.
 * @param couponData - The data for the coupon to create.
 * @returns The newly created coupon.
 */
export async function createNewCoupon(couponData: Omit<Coupon, 'id'>): Promise<Coupon> {
  const parsedData = couponSchema.parse(couponData);

  const dataToInsert = {
    ...toSnakeCase(parsedData),
    code: parsedData.code.toUpperCase(), // Ensure code is always uppercase
  };

  const { data, error } = await supabaseAdmin
    .from('coupons')
    .insert(dataToInsert)
    .select()
    .single();

  if (error) {
    console.error('Coupon creation error in server action:', error);
    throw new Error(`Failed to create coupon: ${error.message}`);
  }

  try {
    await createAuditLog('coupon_created', { couponCode: data.code, discount: data.discount });
  } catch (auditError) {
    console.error('Failed to create audit log for coupon creation:', auditError);
    // Do not block coupon creation if audit log fails
  }

  return fromSnakeCase(data);
}
