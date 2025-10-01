'use client';

import { OrderDetailsClient } from "./order-details-client";
import { use } from 'react';

export default function CustomerOrderDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  return <OrderDetailsClient orderId={id} />;
}
