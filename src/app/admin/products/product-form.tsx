'use client'

import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import * as z from "zod"
import { Button } from "@/components/ui/button"
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogDescription,
    DialogFooter
} from "@/components/ui/dialog"
import type { Product } from "@/lib/types"
import { createProduct, updateProduct } from "@/lib/api"
import { useRouter } from "next/navigation"
import { useToast } from "@/hooks/use-toast"
import { addProductImageHint } from "@/ai/flows/product-image-hints-flow"
import { Sparkles, Loader2, Upload } from "lucide-react"
import { useState, useEffect, useRef } from "react"
import Image from "next/image"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { useI18n } from "@/contexts/i18n-context"
import { useAuth } from "@/contexts/auth-context"


const productSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters."),
  description: z.string().min(10, "Description must be at least 10 characters."),
  price: z.coerce.number().positive("Price must be a positive number."),
  buyPrice: z.coerce.number().optional(),
  salePrice: z.coerce.number().optional(),
  stock: z.coerce.number().int().min(0, "Stock can't be negative."),
  category: z.string().min(1, "Category is required."),
  image: z.string().optional(),
  dataAiHint: z.string().optional(),
  accountType: z.enum(['private', 'shared', 'none']).optional(),
})

interface ProductFormProps {
    product?: Product;
    isOpen: boolean;
    onOpenChange: (isOpen: boolean) => void;
}

export function ProductForm({ product, isOpen, onOpenChange }: ProductFormProps) {
    const router = useRouter();
    const { toast } = useToast();
    const { t } = useI18n();
    const { user } = useAuth();
    const isOwner = user?.role === 'owner';
    const [isAiLoading, setIsAiLoading] = useState(false);
    const fileInputRef = useRef<HTMLInputElement>(null);

    const form = useForm<z.infer<typeof productSchema>>({
        resolver: zodResolver(productSchema),
        defaultValues: product ? {
            ...product,
            price: product.price || 0,
            buyPrice: product.buyPrice || undefined,
            salePrice: product.salePrice || undefined,
            stock: product.stock || 0,
            accountType: product.accountType || 'none',
        } : {
            name: "",
            description: "",
            price: 0,
            buyPrice: undefined,
            salePrice: undefined,
            stock: 0,
            category: "",
            image: `https://picsum.photos/seed/newproduct/600/400`,
            dataAiHint: "",
            accountType: "none",
        },
    })

    const imageValue = form.watch("image");

    useEffect(() => {
        if (isOpen) {
            form.reset(product ? {
            ...product,
            price: product.price || 0,
            buyPrice: product.buyPrice || undefined,
            salePrice: product.salePrice || undefined,
            stock: product.stock || 0,
            accountType: product.accountType || 'none',
        } : {
            name: "",
            description: "",
            price: 0,
            buyPrice: undefined,
            salePrice: undefined,
            stock: 0,
            category: "",
            image: `https://picsum.photos/seed/${Math.random()}/600/400`,
            dataAiHint: "",
            accountType: "none",
        });
        }
    }, [product, isOpen, form]);
 
    async function onSubmit(values: z.infer<typeof productSchema>) {
        try {
            const dataToSubmit = {...values, image: values.image || `https://picsum.photos/seed/${values.name}/600/400`};
            if (product) {
                await updateProduct({ ...dataToSubmit, id: product.id });
                toast({ title: t('admin.common.success'), description: t('admin.products.form.toast.updateSuccess') })
            } else {
                await createProduct(dataToSubmit);
                toast({ title: t('admin.common.success'), description: t('admin.products.form.toast.createSuccess') })
            }
            onOpenChange(false);
            router.refresh();
        } catch(error) {
            toast({ title: t('admin.common.error'), description: t('admin.common.somethingWentWrong'), variant: "destructive" })
        }
    }

    async function generateAiHint() {
        setIsAiLoading(true);
        const { name, description, category } = form.getValues();
        if(!name || !description || !category) {
            toast({ title: t('admin.products.form.toast.aiHintInfoRequiredTitle'), description: t('admin.products.form.toast.aiHintInfoRequiredDescription'), variant: "destructive"});
            setIsAiLoading(false);
            return;
        }
        try {
            const result = await addProductImageHint({ productName: name, category, description });
            form.setValue("dataAiHint", result.aiHint);
            toast({ title: t('admin.products.form.toast.aiHintSuccessTitle'), description: t('admin.products.form.toast.aiHintSuccessDescription') });
        } catch(e) {
            toast({ title: t('admin.common.error'), description: t('admin.products.form.toast.aiHintErrorDescription'), variant: "destructive"});
        } finally {
            setIsAiLoading(false);
        }
    }
    
    const handleImageUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (file) {
            const reader = new FileReader();
            reader.onloadend = () => {
                form.setValue('image', reader.result as string);
            };
            reader.readAsDataURL(file);
        }
    };


    return (
        <Dialog open={isOpen} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-[625px]">
                <DialogHeader>
                    <DialogTitle>{product ? t('admin.products.form.editTitle') : t('admin.products.form.addTitle')}</DialogTitle>
                    <DialogDescription>
                        {t('admin.products.form.description')}
                    </DialogDescription>
                </DialogHeader>
                <Form {...form}>
                    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 max-h-[70vh] overflow-y-auto pr-4">
                        <FormField control={form.control} name="name" render={({ field }) => (
                            <FormItem><FormLabel>{t('admin.products.form.nameLabel')}</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                        )} />
                        <FormField control={form.control} name="description" render={({ field }) => (
                            <FormItem><FormLabel>{t('admin.products.form.descriptionLabel')}</FormLabel><FormControl><Textarea {...field} /></FormControl><FormMessage /></FormItem>
                        )} />
                        
                        <div className={`grid gap-4 ${isOwner ? 'grid-cols-3' : 'grid-cols-2'}`}>
                            {isOwner && (
                                <FormField control={form.control} name="buyPrice" render={({ field }) => (
                                    <FormItem><FormLabel>{t('admin.products.form.buyPriceLabel')}</FormLabel><FormControl><Input type="number" step="0.01" {...field} /></FormControl><FormMessage /></FormItem>
                                )} />
                            )}
                            <FormField control={form.control} name="price" render={({ field }) => (
                                <FormItem><FormLabel>{t('admin.products.form.priceLabel')}</FormLabel><FormControl><Input type="number" step="0.01" {...field} /></FormControl><FormMessage /></FormItem>
                            )} />
                            <FormField control={form.control} name="salePrice" render={({ field }) => (
                                <FormItem><FormLabel>{t('admin.products.form.salePriceLabel')}</FormLabel><FormControl><Input type="number" step="0.01" {...field} /></FormControl><FormMessage /></FormItem>
                            )} />
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                            <FormField control={form.control} name="stock" render={({ field }) => (
                                <FormItem><FormLabel>{t('admin.products.form.stockLabel')}</FormLabel><FormControl><Input type="number" {...field} /></FormControl><FormMessage /></FormItem>
                            )} />
                            <FormField control={form.control} name="category" render={({ field }) => (
                                <FormItem><FormLabel>{t('admin.products.form.categoryLabel')}</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                            )} />
                        </div>

                         <FormField
                            control={form.control}
                            name="accountType"
                            render={({ field }) => (
                                <FormItem className="space-y-3">
                                <FormLabel>{t('admin.products.form.accountType.label')}</FormLabel>
                                <FormControl>
                                    <RadioGroup
                                    onValueChange={field.onChange}
                                    defaultValue={field.value}
                                    className="flex flex-row space-x-4"
                                    >
                                    <FormItem className="flex items-center space-x-2 space-y-0">
                                        <FormControl>
                                        <RadioGroupItem value="none" />
                                        </FormControl>
                                        <FormLabel className="font-normal">{t('admin.products.form.accountType.none')}</FormLabel>
                                    </FormItem>
                                    <FormItem className="flex items-center space-x-2 space-y-0">
                                        <FormControl>
                                        <RadioGroupItem value="private" />
                                        </FormControl>
                                        <FormLabel className="font-normal">{t('admin.products.form.accountType.private')}</FormLabel>
                                    </FormItem>
                                    <FormItem className="flex items-center space-x-2 space-y-0">
                                        <FormControl>
                                        <RadioGroupItem value="shared" />
                                        </FormControl>
                                        <FormLabel className="font-normal">{t('admin.products.form.accountType.shared')}</FormLabel>
                                    </FormItem>
                                    </RadioGroup>
                                </FormControl>
                                <FormMessage />
                                </FormItem>
                            )}
                            />
                        
                        <FormItem>
                            <FormLabel>{t('admin.products.form.imageLabel')}</FormLabel>
                             <div className="flex items-center gap-4">
                                {imageValue && <Image src={imageValue} alt="Product image" width={80} height={80} className="rounded-md object-cover aspect-square" />}
                                 <div className="flex-1 space-y-2">
                                     <Input id="image-upload" type="file" accept="image/*" className="hidden" ref={fileInputRef} onChange={handleImageUpload} />
                                     <Button type="button" variant="outline" onClick={() => fileInputRef.current?.click()}>
                                         <Upload className="mr-2 h-4 w-4" />
                                         {t('admin.products.form.uploadImageButton')}
                                     </Button>
                                     <FormMessage />
                                     <FormDescription>{t('admin.products.form.uploadImageDescription')}</FormDescription>
                                 </div>
                             </div>
                        </FormItem>

                        <FormField control={form.control} name="dataAiHint" render={({ field }) => (
                            <FormItem>
                                <FormLabel>{t('admin.products.form.aiHintLabel')}</FormLabel>
                                <div className="flex gap-2">
                                    <FormControl><Input {...field} /></FormControl>
                                    <Button type="button" variant="outline" onClick={generateAiHint} disabled={isAiLoading}>
                                        {isAiLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
                                        <span className="sr-only">{t('admin.products.form.generateHintButton')}</span>
                                    </Button>
                                </div>
                                <FormDescription>{t('admin.products.form.aiHintDescription')}</FormDescription>
                                <FormMessage />
                            </FormItem>
                        )} />

                        <DialogFooter className="sticky bottom-0 bg-background pt-4">
                            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>{t('admin.common.cancel')}</Button>
                            <Button type="submit" disabled={form.formState.isSubmitting}>
                                {form.formState.isSubmitting ? t('admin.common.saving') : t('admin.products.form.saveButton')}
                            </Button>
                        </DialogFooter>
                    </form>
                </Form>
            </DialogContent>
        </Dialog>
    )
}
