'use client';

import { getProducts, getSiteSettings } from '@/lib/api';
import { ProductCard } from '@/components/product-card';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { useI18n } from '@/contexts/i18n-context';
import { useEffect, useState } from 'react';
import type { Product, SiteSettings } from '@/lib/types';
import { cn } from '@/lib/utils';
import { Skeleton } from '@/components/ui/skeleton';

function HomeSkeleton() {
  return (
    <>
      <section className="container grid lg:grid-cols-1 place-items-center py-20 md:py-32 gap-10">
        <div className="text-center lg:text-start space-y-6">
          <main className="text-5xl md:text-6xl font-bold">
            <Skeleton className="h-14 w-96 mx-auto lg:mx-0" />
            <Skeleton className="h-14 w-80 mt-2 mx-auto lg:mx-0" />
          </main>
          <Skeleton className="h-6 w-10/12 mx-auto lg:mx-0" />
          <div className="space-y-4 md:space-y-0 md:space-x-4">
            <Skeleton className="h-12 w-full md:w-1/3 mx-auto lg:mx-0" />
          </div>
        </div>
      </section>
      <section id="products" className="container py-12">
        <div className="flex justify-between items-center mb-8">
          <Skeleton className="h-10 w-48" />
          <Skeleton className="h-10 w-32" />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
          {Array.from({ length: 4 }).map((_, i) => (
             <div key={i} className="flex flex-col space-y-3">
                <Skeleton className="h-[150px] w-full rounded-xl" />
                <div className="space-y-2">
                    <Skeleton className="h-4 w-3/4" />
                    <Skeleton className="h-4 w-1/2" />
                </div>
            </div>
          ))}
        </div>
      </section>
    </>
  )
}


export default function Home() {
  const { t } = useI18n();
  const [allProducts, setAllProducts] = useState<Product[]>([]);
  const [settings, setSettings] = useState<SiteSettings | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    async function fetchData() {
      setIsLoading(true);
      const [productsData, settingsData] = await Promise.all([
        getProducts(),
        getSiteSettings(),
      ]);
      setAllProducts(productsData);
      setSettings(settingsData);
      setIsLoading(false);
    }
    fetchData();
  }, []);
  
  if (isLoading || !settings) {
    return <HomeSkeleton />;
  }

  const featuredProducts = settings.featuredProductIds
    .map(id => allProducts.find(p => p.id === id))
    .filter((p): p is NonNullable<typeof p> => p !== undefined)
    .slice(0, settings.featuredProductCount);

  return (
    <>
      <section className="container grid lg:grid-cols-1 place-items-center py-20 md:py-32 gap-10">
        <div className="text-center lg:text-start space-y-6">
          <main className="text-5xl md:text-6xl font-bold animate-fade-in-up">
            <h1 className="inline">
              <span className="inline bg-gradient-to-r from-primary via-accent to-primary bg-clip-text text-transparent animated-gradient-text">
                {t('home.hero.brand')}
              </span>{' '}
              {t('home.hero.store')}
            </h1>
            <h2>{t('home.hero.title')}</h2>
          </main>

          <p className="text-xl text-muted-foreground md:w-10/12 mx-auto lg:mx-0 animate-fade-in-up" style={{ animationDelay: '200ms' }}>
            {t('home.hero.subtitle')}
          </p>

          <div className="space-y-4 md:space-y-0 md:space-x-4 animate-fade-in-up" style={{ animationDelay: '400ms' }}>
            <Button className={cn("w-full md:w-1/3 btn-shine")} asChild>
              <Link href="/products">{t('home.hero.explore')}</Link>
            </Button>
          </div>
        </div>
      </section>

      <section id="products" className="container py-12">
        <div className="flex justify-between items-center mb-8">
            <h2 className="text-3xl font-bold">{t('home.featured.title')}</h2>
            <Button variant="outline" asChild>
                <Link href="/products">
                    {t('home.featured.viewAll')}
                    <ArrowRight className="ms-2 h-4 w-4" />
                </Link>
            </Button>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
          {featuredProducts.map((product, index) => (
            <ProductCard key={product.id} product={product} animationDelay={index * 100} />
          ))}
        </div>
      </section>
    </>
  );
}
