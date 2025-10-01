'use client';

import Image from 'next/image';
import Link from 'next/link';
import { Card, CardContent, CardFooter, CardHeader } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import type { Product } from '@/lib/types';
import { cn } from '@/lib/utils';
import { useCart } from '@/contexts/cart-context';
import { ShoppingCart } from 'lucide-react';
import { useI18n } from '@/contexts/i18n-context';

interface ProductCardProps {
  product: Product;
  animationDelay?: number;
}

export function ProductCard({ product, animationDelay = 0 }: ProductCardProps) {
  const { addToCart } = useCart();
  const { t } = useI18n();
  const hasSale = product.salePrice && product.salePrice < product.price;

  return (
    <Card 
        className="flex flex-col overflow-hidden transition-all duration-300 hover:shadow-lg hover:-translate-y-1 animate-fade-in-up group"
        style={{ animationDelay: `${animationDelay}ms` }}
    >
      <CardHeader className="p-0 relative">
        <Link href={`/product/${product.id}`} className="relative aspect-video block overflow-hidden">
          <Image
            src={product.image}
            alt={product.name}
            fill
            className="object-cover transition-transform duration-500 ease-in-out group-hover:scale-105"
            data-ai-hint={product.dataAiHint}
          />
        </Link>
      </CardHeader>
      <CardContent className="flex-1 p-4">
        <Badge variant="secondary" className="mb-2">{product.category}</Badge>
        <Link href={`/product/${product.id}`}>
            <h3 className="font-semibold text-lg line-clamp-2 hover:text-primary transition-colors">{product.name}</h3>
        </Link>
      </CardContent>
      <CardFooter className="flex justify-between items-center p-4 pt-0">
        <div className="flex flex-col items-start">
            <div className="flex items-baseline gap-2">
                <p className={cn(
                    "font-bold text-xl",
                    hasSale && "text-destructive line-through text-base font-normal"
                )}>
                    {product.price.toFixed(2)} EGP
                </p>
                {hasSale && (
                    <p className="font-bold text-xl text-primary">
                        {product.salePrice?.toFixed(2)} EGP
                    </p>
                )}
            </div>
            <Button 
                size="sm" 
                className="mt-2"
                variant="outline"
                onClick={(e) => {
                    e.preventDefault();
                    addToCart(product);
                }}
            >
                <ShoppingCart className="me-2 h-4 w-4" />
                {t('productCard.addToCart')}
            </Button>
        </div>
        <Button asChild size="sm">
          <Link href={`/product/${product.id}`}>{t('productCard.view')}</Link>
        </Button>
      </CardFooter>
    </Card>
  );
}
