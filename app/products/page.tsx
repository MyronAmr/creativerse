'use client';

import { getProducts } from '@/lib/api';
import { ProductCard } from '@/components/product-card';
import { useEffect, useMemo, useState } from 'react';
import type { Product } from '@/lib/types';
import { Skeleton } from '@/components/ui/skeleton';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { Search } from 'lucide-react';
import { useI18n } from '@/contexts/i18n-context';

export default function ProductsPage() {
  const { t, language } = useI18n();
  const [products, setProducts] = useState<Product[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [selectedAccountType, setSelectedAccountType] = useState<string>('all');
  
  useEffect(() => {
    const fetchProducts = async () => {
      setIsLoading(true);
      const data = await getProducts();
      setProducts(data);
      setIsLoading(false);
    };
    fetchProducts();
  }, []);

  const categories = useMemo(() => {
    const allCategories = products.map(p => p.category);
    return ['All', ...Array.from(new Set(allCategories))];
  }, [products]);

  const filteredProducts = useMemo(() => {
    return products
      .filter(product => {
        // Search filter
        return product.name.toLowerCase().includes(searchQuery.toLowerCase());
      })
      .filter(product => {
        // Category filter
        return selectedCategory === 'All' || product.category === selectedCategory;
      })
      .filter(product => {
        // Account Type filter
        if (selectedAccountType === 'all') return true;
        if (selectedAccountType === 'private') return product.accountType === 'private';
        if (selectedAccountType === 'shared') return product.accountType === 'shared';
        return true;
      });
  }, [products, searchQuery, selectedCategory, selectedAccountType]);
  
  const ProductGrid = () => {
    if (isLoading) {
      return (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
          {Array.from({ length: 8 }).map((_, i) => (
             <div key={i} className="flex flex-col space-y-3">
                <Skeleton className="h-[225px] w-full rounded-xl" />
                <div className="space-y-2">
                    <Skeleton className="h-4 w-3/4" />
                    <Skeleton className="h-4 w-1/2" />
                </div>
            </div>
          ))}
        </div>
      );
    }

    if (filteredProducts.length === 0) {
      return (
        <div className="text-center col-span-full py-20 animate-fade-in-up">
          <h2 className="text-2xl font-semibold">{t('productsPage.noProducts.title')}</h2>
          <p className="text-muted-foreground mt-2">{t('productsPage.noProducts.subtitle')}</p>
        </div>
      );
    }
    
    return (
         <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
            {filteredProducts.map((product, index) => (
                <ProductCard key={product.id} product={product} animationDelay={index * 100} />
            ))}
        </div>
    )
  }

  const accountTypes = [
    { key: 'all', label: t('productsPage.filters.all') },
    { key: 'private', label: t('productsPage.filters.private') },
    { key: 'shared', label: t('productsPage.filters.shared') },
  ];
  
  return (
    <div className="container py-12">
      <h1 className="text-4xl font-bold text-center mb-4">{t('productsPage.title')}</h1>
      <p className="text-center text-muted-foreground mb-10">
        {t('productsPage.subtitle')}
      </p>

      <div className="grid md:grid-cols-4 gap-8">
        {/* Filters Sidebar */}
        <aside className="md:col-span-1 space-y-8">
          <div>
            <h3 className="text-lg font-semibold mb-4">{t('productsPage.filters.search')}</h3>
             <div className="relative">
                <Search className="absolute start-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input 
                    placeholder={t('productsPage.searchPlaceholder')}
                    className="ps-10"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                />
            </div>
          </div>
          <Separator/>
          <div>
            <h3 className="text-lg font-semibold mb-4">{t('productsPage.filters.category')}</h3>
            <div className="flex flex-wrap gap-2">
              {categories.map(category => (
                <Button
                  key={category}
                  variant={selectedCategory === category ? 'default' : 'outline'}
                  onClick={() => setSelectedCategory(category)}
                >
                  {category === 'All' ? t('productsPage.filters.all') : category}
                </Button>
              ))}
            </div>
          </div>
          <Separator/>
          <div>
            <h3 className="text-lg font-semibold mb-4">{t('productsPage.filters.accountType')}</h3>
            <div className="flex flex-wrap gap-2">
              {accountTypes.map(type => (
                <Button
                  key={type.key}
                  variant={selectedAccountType === type.key.toLowerCase() ? 'default' : 'outline'}
                  onClick={() => setSelectedAccountType(type.key.toLowerCase())}
                >
                  {type.label}
                </Button>
              ))}
            </div>
          </div>
        </aside>

        {/* Products Grid */}
        <main className="md:col-span-3">
          <ProductGrid />
        </main>
      </div>
    </div>
  );
}
