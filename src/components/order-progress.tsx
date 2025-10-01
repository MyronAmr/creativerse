'use client';

import { cn } from "@/lib/utils";
import type { Order } from "@/lib/types";
import { CheckCircle, Circle } from 'lucide-react';

const orderSteps: Order['status'][] = ['Order Placed', 'Paid', 'Preparing', 'Delivered', 'Completed'];

interface OrderProgressProps {
    currentStatus: Order['status'];
}

export function OrderProgress({ currentStatus }: OrderProgressProps) {
    const isCancelled = currentStatus === 'Cancelled' || currentStatus === 'Refunded';
    let currentStepIndex = orderSteps.indexOf(currentStatus);
    
    // Handle non-linear statuses
    if (currentStatus === 'Processing' || currentStatus === 'Pending Payment') {
        currentStepIndex = orderSteps.indexOf('Paid') - 1;
    }


    return (
        <div className="w-full py-6">
            <div className="flex items-center justify-between">
                {orderSteps.map((step, index) => {
                    const isActive = index <= currentStepIndex;
                    const isLastStep = index === orderSteps.length - 1;
                    
                    return (
                        <div key={step} className="flex items-center w-full">
                            <div className="flex flex-col items-center">
                                <div className={cn(
                                    "flex items-center justify-center w-8 h-8 rounded-full border-2",
                                    isActive ? "bg-primary border-primary text-primary-foreground" : "bg-muted border-border",
                                    isCancelled && "bg-destructive border-destructive"
                                )}>
                                    {isActive ? <CheckCircle className="w-5 h-5" /> : <Circle className="w-5 h-5 text-muted-foreground/50"/>}
                                </div>
                                <p className="text-xs mt-2 text-center">{step}</p>
                            </div>
                            {!isLastStep && (
                                <div className={cn(
                                    "flex-1 h-1",
                                    isActive ? "bg-primary" : "bg-border",
                                    isCancelled && "bg-destructive"
                                )}></div>
                            )}
                        </div>
                    );
                })}
            </div>
             {isCancelled && (
                <p className="text-center text-destructive font-medium mt-4">Order {currentStatus}</p>
            )}
        </div>
    );
}
