
'use client';

import { useState, useEffect } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { getProducts, getSiteSettings, updateSiteSettings } from '@/lib/api';
import type { Product, SiteSettings } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { useToast } from '@/hooks/use-toast';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Check, ChevronsUpDown } from 'lucide-react';
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem } from '@/components/ui/command';
import { cn } from '@/lib/utils';
import { Skeleton } from '@/components/ui/skeleton';
import { useI18n } from '@/contexts/i18n-context';

const settingsSchema = z.object({
    featuredProductIds: z.array(z.string()).min(1, "Please select at least one featured product."),
    featuredProductCount: z.coerce.number().min(1, "Please show at least 1 product.").max(12, "You can show a maximum of 12 products."),
});

export default function AdminSettingsPage() {
    const [products, setProducts] = useState<Product[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const { toast } = useToast();
    const { t } = useI18n();

    const form = useForm<z.infer<typeof settingsSchema>>({
        resolver: zodResolver(settingsSchema),
        defaultValues: {
            featuredProductIds: [],
            featuredProductCount: 4,
        }
    });

    useEffect(() => {
        async function loadData() {
            setIsLoading(true);
            const [productsData, settingsData] = await Promise.all([
                getProducts(),
                getSiteSettings()
            ]);
            setProducts(productsData);
            if (settingsData) {
                // Filter out any IDs that no longer correspond to an existing product
                const existingProductIds = productsData.map(p => p.id);
                const validFeaturedIds = settingsData.featuredProductIds.filter(id => existingProductIds.includes(id));

                form.reset({
                    featuredProductIds: validFeaturedIds,
                    featuredProductCount: settingsData.featuredProductCount,
                });
            }
            setIsLoading(false);
        }
        loadData();
    }, [form]);

    const onSubmit = async (data: z.infer<typeof settingsSchema>) => {
        try {
            await updateSiteSettings(data);
            toast({ title: t('admin.settings.toast.saveSuccessTitle'), description: t('admin.settings.toast.saveSuccessDescription') });
        } catch (error) {
            toast({ title: t('admin.common.error'), description: t('admin.settings.toast.saveErrorDescription'), variant: 'destructive' });
        }
    };
    
    if (isLoading) {
        return (
            <div className="space-y-6">
                <Skeleton className="h-10 w-48" />
                <Card>
                    <CardHeader>
                        <Skeleton className="h-8 w-64" />
                        <Skeleton className="h-5 w-96" />
                    </CardHeader>
                    <CardContent className="space-y-6">
                        <div className="space-y-2">
                           <Skeleton className="h-5 w-32" />
                           <Skeleton className="h-10 w-full" />
                        </div>
                        <div className="space-y-2">
                           <Skeleton className="h-5 w-32" />
                           <Skeleton className="h-10 w-64" />
                        </div>
                         <Skeleton className="h-10 w-24" />
                    </CardContent>
                </Card>
            </div>
        )
    }

    return (
        <div className="space-y-6">
            <h1 className="text-3xl font-bold">{t('admin.settings.title')}</h1>
            <Card>
                <CardHeader>
                    <CardTitle>{t('admin.settings.homepage.title')}</CardTitle>
                    <CardDescription>{t('admin.settings.homepage.description')}</CardDescription>
                </CardHeader>
                <CardContent>
                    <Form {...form}>
                        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                            <Controller
                                control={form.control}
                                name="featuredProductIds"
                                render={({ field }) => (
                                    <FormItem className="flex flex-col">
                                        <FormLabel>{t('admin.settings.homepage.featuredProductsLabel')}</FormLabel>
                                        <Popover>
                                            <PopoverTrigger asChild>
                                                <FormControl>
                                                    <Button
                                                        variant="outline"
                                                        role="combobox"
                                                        className={cn(
                                                            "w-full justify-between",
                                                            !field.value?.length && "text-muted-foreground"
                                                        )}
                                                    >
                                                       {field.value?.length > 0
                                                          ? t('admin.settings.homepage.productsSelected', { count: field.value.length })
                                                          : t('admin.settings.homepage.selectProductsPlaceholder')}
                                                        <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                                                    </Button>
                                                </FormControl>
                                            </PopoverTrigger>
                                            <PopoverContent className="w-[--radix-popover-trigger-width] p-0">
                                                <Command>
                                                    <CommandInput placeholder={t('admin.settings.homepage.searchProductsPlaceholder')} />
                                                    <CommandEmpty>{t('admin.settings.homepage.noProductsFound')}</CommandEmpty>
                                                    <CommandGroup>
                                                        {products.map((product) => (
                                                            <CommandItem
                                                                value={product.name}
                                                                key={product.id}
                                                                onSelect={() => {
                                                                    const currentValue = field.value || [];
                                                                    const isSelected = currentValue.includes(product.id);
                                                                    const newValue = isSelected
                                                                        ? currentValue.filter(id => id !== product.id)
                                                                        : [...currentValue, product.id];
                                                                    field.onChange(newValue);
                                                                }}
                                                            >
                                                                <Check
                                                                    className={cn(
                                                                        "mr-2 h-4 w-4",
                                                                        (field.value || []).includes(product.id) ? "opacity-100" : "opacity-0"
                                                                    )}
                                                                />
                                                                {product.name}
                                                            </CommandItem>
                                                        ))}
                                                    </CommandGroup>
                                                </Command>
                                            </PopoverContent>
                                        </Popover>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />

                            <FormField
                                control={form.control}
                                name="featuredProductCount"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>{t('admin.settings.homepage.productCountLabel')}</FormLabel>
                                        <FormControl>
                                            <Input type="number" {...field} className="max-w-xs" />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                            <Button type="submit" disabled={form.formState.isSubmitting}>
                                {form.formState.isSubmitting ? t('admin.common.saving') : t('admin.settings.homepage.saveButton')}
                            </Button>
                        </form>
                    </Form>
                </CardContent>
            </Card>
        </div>
    );
}
