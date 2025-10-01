'use client';

import type { OrderStatusHistory } from "@/lib/types";

export function OrderTimeline({ history }: { history: OrderStatusHistory[] }) {
    if (history.length === 0) {
        return <p className="text-sm text-muted-foreground">No history available for this order.</p>;
    }
    
    return (
        <div className="space-y-6">
            {history.slice().reverse().map((event, index) => (
                <div key={index} className="flex gap-4">
                    <div className="flex flex-col items-center">
                        <div className="w-3 h-3 bg-primary rounded-full"></div>
                        {index !== history.length - 1 && <div className="w-px flex-1 bg-border"></div>}
                    </div>
                    <div>
                        <p className="font-semibold">{event.status}</p>
                        <p className="text-xs text-muted-foreground">{new Date(event.date).toLocaleString()}</p>
                    </div>
                </div>
            ))}
        </div>
    );
}
