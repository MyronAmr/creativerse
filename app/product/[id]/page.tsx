'use client'

import { getProductById } from '@/lib/api';
import { useEffect, useState } from 'react';
import type { Product } from '@/lib/types';
import { notFound, useRouter } from 'next/navigation';
import Image from 'next/image';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { useCart } from '@/contexts/cart-context';
import { useAuth } from '@/contexts/auth-context';
import { cn } from '@/lib/utils';
import { toast } from '@/hooks/use-toast';
import { ShoppingCart, Zap } from 'lucide-react';

export default function ProductPage({ params }: { params: { id: string } }) {
    const [product, setProduct] = useState<Product | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const router = useRouter();
    const { addToCart } = useCart();
    const { isAuthenticated } = useAuth();
    
    useEffect(() => {
        const fetchProduct = async () => {
            const fetchedProduct = await getProductById(params.id);
            if (!fetchedProduct) {
                notFound();
            }
            setProduct(fetchedProduct);
            setIsLoading(false);
        };
        fetchProduct();
    }, [params.id]);

    const handleAction = (action: 'addToCart' | 'buyNow') => {
        if (!isAuthenticated) {
            toast({
                title: "Authentication required",
                description: "Please log in to continue.",
                variant: "destructive",
            });
            router.push('/auth');
            return;
        }
        if(product) {
            addToCart(product);
            if(action === 'buyNow') {
                router.push('/checkout');
            }
        }
    }

    if (isLoading || !product) {
        return <ProductSkeleton />;
    }

    const hasSale = product.salePrice && product.salePrice < product.price;

    return (
        <div className="container py-10">
            <div className="grid md:grid-cols-2 gap-8 lg:gap-12">
                <div className="relative aspect-video rounded-lg overflow-hidden border">
                    <Image 
                        src={product.image}
                        alt={product.name}
                        fill
                        className="object-cover"
                        data-ai-hint={product.dataAiHint}
                    />
                </div>
                <div className="flex flex-col gap-4">
                    <Badge variant="secondary" className="w-fit">{product.category}</Badge>
                    <h1 className="text-3xl lg:text-4xl font-bold">{product.name}</h1>
                    <div className="flex items-baseline gap-3">
                        <p className={cn(
                            "font-bold text-3xl",
                            hasSale && "text-muted-foreground line-through text-2xl font-normal"
                        )}>
                            {product.price.toFixed(2)} EGP
                        </p>
                        {hasSale && (
                            <p className="font-bold text-3xl text-primary">
                                {product.salePrice?.toFixed(2)} EGP
                            </p>
                        )}
                    </div>
                    <p className="text-muted-foreground text-lg">{product.description}</p>
                    <div className="flex flex-col sm:flex-row gap-4 mt-4">
                        <Button size="lg" onClick={() => handleAction('addToCart')}>
                            <ShoppingCart className="me-2 h-5 w-5" />
                            Add to Cart
                        </Button>
                        <Button size="lg" variant="outline" onClick={() => handleAction('buyNow')}>
                            <Zap className="me-2 h-5 w-5" />
                            Buy Now
                        </Button>
                    </div>
                </div>
            </div>
        </div>
    );
}

function ProductSkeleton() {
    return (
        <div className="container py-10">
            <div className="grid md:grid-cols-2 gap-8 lg:gap-12">
                <Skeleton className="aspect-video rounded-lg" />
                <div className="flex flex-col gap-4">
                    <Skeleton className="h-6 w-24 rounded-full" />
                    <Skeleton className="h-10 w-full rounded-md" />
                    <Skeleton className="h-8 w-48 rounded-md" />
                    <Skeleton className="h-24 w-full rounded-md" />
                    <div className="flex gap-4 mt-4">
                        <Skeleton className="h-12 w-40 rounded-md" />
                        <Skeleton className="h-12 w-40 rounded-md" />
                    </div>
                </div>
            </div>
        </div>
    );
}
