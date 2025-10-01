'use client';

import { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { getCoupons, deleteCoupon } from '@/lib/api';
import { createNewCoupon } from '@/app/actions/coupon';
import type { Coupon } from '@/lib/types';
import { generateCoupon } from '@/ai/flows/generate-coupon-flow';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Sparkles, Loader2, Trash2, Tag, PlusCircle } from 'lucide-react';
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
    DialogDescription,
    DialogFooter
  } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { useI18n } from '@/contexts/i18n-context';

const aiCouponSchema = z.object({
  occasion: z.string().min(3, "Occasion must be at least 3 characters."),
});

const manualCouponSchema = z.object({
    code: z.string().min(3, "Code must be at least 3 characters."),
    discount: z.coerce.number().int().min(1, "Discount must be at least 1%.").max(100, "Discount cannot exceed 100%."),
    description: z.string().min(3, "Description is required."),
    usageLimit: z.coerce.number().int().min(0, "Usage limit must be a positive number.").optional(),
});

export default function AdminCouponsPage() {
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isAiLoading, setIsAiLoading] = useState(false);
  const [isManualFormOpen, setIsManualFormOpen] = useState(false);
  const { toast } = useToast();
  const { t } = useI18n();

  const aiForm = useForm<z.infer<typeof aiCouponSchema>>({
    resolver: zodResolver(aiCouponSchema),
    defaultValues: { occasion: '' },
  });

  const manualForm = useForm<z.infer<typeof manualCouponSchema>>({
    resolver: zodResolver(manualCouponSchema),
    defaultValues: {
      code: "",
      discount: 10,
      description: "",
      usageLimit: 100,
    },
  });

  const fetchCoupons = async () => {
    setIsLoading(true);
    try {
        const data = await getCoupons();
        setCoupons(data);
    } catch (e: any) {
        toast({ title: t('admin.common.error'), description: e.message, variant: 'destructive'});
    } finally {
        setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchCoupons();
  }, []);

  const handleGenerateCoupon = async (values: z.infer<typeof aiCouponSchema>) => {
    setIsAiLoading(true);
    try {
      const aiCoupon = await generateCoupon({ occasion: values.occasion });
      const newCoupon = await createNewCoupon({...aiCoupon, usageLimit: 100, timesUsed: 0});
      setCoupons([newCoupon, ...coupons]);
      toast({ title: t('admin.coupons.toast.aiSuccessTitle'), description: `${t('admin.coupons.toast.aiSuccessCode')} ${newCoupon.code}` });
      aiForm.reset();
    } catch (e: any) {
      toast({ title: t('admin.coupons.toast.aiErrorTitle'), description: e.message || t('admin.coupons.toast.aiErrorDescription'), variant: 'destructive' });
    } finally {
      setIsAiLoading(false);
    }
  };
  
  const handleCreateManualCoupon = async (values: z.infer<typeof manualCouponSchema>) => {
    try {
        const newCoupon = await createNewCoupon({...values, timesUsed: 0 });
        setCoupons([newCoupon, ...coupons]);
        toast({ title: t('admin.coupons.toast.manualSuccessTitle'), description: `${t('admin.coupons.toast.manualSuccessCode')} ${newCoupon.code}`});
        manualForm.reset();
        setIsManualFormOpen(false);
    } catch (e: any) {
        toast({ title: t('admin.coupons.toast.manualErrorTitle'), description: e.message || t('admin.coupons.toast.manualErrorDescription'), variant: 'destructive'});
    }
  }

  const handleDeleteCoupon = async (id: string) => {
    if (confirm(t('admin.coupons.deleteConfirm'))) {
        try {
            await deleteCoupon(id);
            setCoupons(coupons.filter(c => c.id !== id));
            toast({title: t('admin.coupons.toast.deleteSuccessTitle')});
        } catch (e: any) {
            toast({ title: t('admin.common.error'), description: e.message, variant: 'destructive'});
        }
    }
  }

  return (
    <div className="space-y-6">
        <h1 className="text-3xl font-bold">{t('admin.coupons.title')}</h1>
        <div className="grid gap-8 md:grid-cols-3">
            <Card className="md:col-span-1">
            <CardHeader>
                <CardTitle>{t('admin.coupons.ai.title')}</CardTitle>
                <CardDescription>{t('admin.coupons.ai.description')}</CardDescription>
            </CardHeader>
            <CardContent>
                <Form {...aiForm}>
                <form onSubmit={aiForm.handleSubmit(handleGenerateCoupon)} className="space-y-4">
                    <FormField
                    control={aiForm.control}
                    name="occasion"
                    render={({ field }) => (
                        <FormItem>
                        <FormLabel>{t('admin.coupons.ai.occasionLabel')}</FormLabel>
                        <FormControl>
                            <Input placeholder={t('admin.coupons.ai.occasionPlaceholder')} {...field} />
                        </FormControl>
                        <FormMessage />
                        </FormItem>
                    )}
                    />
                    <Button type="submit" disabled={isAiLoading} className="w-full">
                    {isAiLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Sparkles className="mr-2 h-4 w-4" />}
                    {t('admin.coupons.ai.generateButton')}
                    </Button>
                </form>
                </Form>
            </CardContent>
            </Card>

            <Card className="md:col-span-2">
            <CardHeader className="flex flex-row items-center justify-between">
                <div>
                    <CardTitle>{t('admin.coupons.existing.title')}</CardTitle>
                    <CardDescription>{t('admin.coupons.existing.description')}</CardDescription>
                </div>
                 <Dialog open={isManualFormOpen} onOpenChange={setIsManualFormOpen}>
                    <DialogTrigger asChild>
                        <Button>
                            <PlusCircle className="mr-2 h-4 w-4" /> {t('admin.coupons.existing.createButton')}
                        </Button>
                    </DialogTrigger>
                    <DialogContent>
                        <DialogHeader>
                            <DialogTitle>{t('admin.coupons.manualForm.title')}</DialogTitle>
                            <DialogDescription>{t('admin.coupons.manualForm.description')}</DialogDescription>
                        </DialogHeader>
                         <Form {...manualForm}>
                            <form onSubmit={manualForm.handleSubmit(handleCreateManualCoupon)} className="space-y-4">
                                <FormField control={manualForm.control} name="code" render={({ field }) => (
                                    <FormItem><FormLabel>{t('admin.coupons.manualForm.codeLabel')}</FormLabel><FormControl><Input placeholder={t('admin.coupons.manualForm.codePlaceholder')} {...field} /></FormControl><FormMessage /></FormItem>
                                )} />
                                <div className="grid grid-cols-2 gap-4">
                                    <FormField control={manualForm.control} name="discount" render={({ field }) => (
                                        <FormItem><FormLabel>{t('admin.coupons.manualForm.discountLabel')}</FormLabel><FormControl><Input type="number" placeholder="15" {...field} /></FormControl><FormMessage /></FormItem>
                                    )} />
                                    <FormField control={manualForm.control} name="usageLimit" render={({ field }) => (
                                        <FormItem><FormLabel>{t('admin.coupons.manualForm.usageLimitLabel')}</FormLabel><FormControl><Input type="number" placeholder="100" {...field} /></FormControl><FormMessage /></FormItem>
                                    )} />
                                </div>
                                <FormField control={manualForm.control} name="description" render={({ field }) => (
                                    <FormItem><FormLabel>{t('admin.coupons.manualForm.descriptionLabel')}</FormLabel><FormControl><Textarea placeholder={t('admin.coupons.manualForm.descriptionPlaceholder')} {...field} /></FormControl><FormMessage /></FormItem>
                                )} />

                                <DialogFooter>
                                    <Button type="button" variant="outline" onClick={() => setIsManualFormOpen(false)}>{t('admin.common.cancel')}</Button>
                                    <Button type="submit" disabled={manualForm.formState.isSubmitting}>
                                        {manualForm.formState.isSubmitting ? <Loader2 className="mr-2 h-4 w-4 animate-spin"/> : null}
                                        {t('admin.coupons.manualForm.createButton')}
                                    </Button>
                                </DialogFooter>
                            </form>
                         </Form>
                    </DialogContent>
                 </Dialog>
            </CardHeader>
            <CardContent>
                <Table>
                <TableHeader>
                    <TableRow>
                    <TableHead>{t('admin.coupons.table.code')}</TableHead>
                    <TableHead>{t('admin.coupons.table.discount')}</TableHead>
                    <TableHead>{t('admin.coupons.table.usage')}</TableHead>
                    <TableHead>{t('admin.coupons.table.description')}</TableHead>
                    <TableHead className="text-right">{t('admin.coupons.table.actions')}</TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {isLoading ? (
                        <TableRow><TableCell colSpan={5} className="text-center h-24">{t('admin.coupons.table.loading')}</TableCell></TableRow>
                    ) : coupons.length === 0 ? (
                        <TableRow><TableCell colSpan={5} className="text-center h-24">{t('admin.coupons.table.noneFound')}</TableCell></TableRow>
                    ) : (
                    coupons.map(coupon => (
                        <TableRow key={coupon.id}>
                            <TableCell className="font-medium flex items-center gap-2"><Tag className="h-4 w-4 text-muted-foreground"/>{coupon.code}</TableCell>
                            <TableCell>{coupon.discount}%</TableCell>
                            <TableCell>{coupon.timesUsed} / {coupon.usageLimit ?? '∞'}</TableCell>
                            <TableCell>{coupon.description}</TableCell>
                            <TableCell className="text-right">
                                <Button variant="ghost" size="icon" onClick={() => handleDeleteCoupon(coupon.id)}>
                                    <Trash2 className="h-4 w-4" />
                                </Button>
                            </TableCell>
                        </TableRow>
                    ))
                    )}
                </TableBody>
                </Table>
            </CardContent>
            </Card>
        </div>
    </div>
  );
}
