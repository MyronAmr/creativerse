
'use client';

import { getProducts, deleteProduct } from "@/lib/api";
import { ProductForm } from "./product-form";
import { useEffect, useState } from "react";
import type { Product } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import Image from "next/image";
import { Badge } from "@/components/ui/badge";
import { MoreHorizontal, Trash2, Edit, PlusCircle, TrendingUp } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useToast } from "@/hooks/use-toast";
import { useRouter } from "next/navigation";
import { useI18n } from "@/contexts/i18n-context";
import { useAuth } from "@/contexts/auth-context";


export default function AdminProductsPage() {
    const [products, setProducts] = useState<Product[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isFormOpen, setIsFormOpen] = useState(false);
    const [editingProduct, setEditingProduct] = useState<Product | undefined>(undefined);
    const { toast } = useToast();
    const router = useRouter();
    const { t } = useI18n();
    const { user } = useAuth();
    const isOwner = user?.role === 'owner';

    const fetchProducts = async () => {
        setIsLoading(true);
        const data = await getProducts();
        setProducts(data);
        setIsLoading(false);
    };

    useEffect(() => {
        fetchProducts();
    }, []);

    const handleDelete = async (id: string) => {
        if(confirm(t('admin.products.deleteConfirm'))) {
            try {
                await deleteProduct(id);
                toast({title: t('admin.products.toast.deleteSuccessTitle')});
                fetchProducts(); // Re-fetch products
            } catch (e) {
                toast({title: t('admin.common.error'), description: t('admin.products.toast.deleteErrorDescription'), variant: 'destructive'})
            }
        }
    }

    const handleEdit = (product: Product) => {
        setEditingProduct(product);
        setIsFormOpen(true);
    }

    const handleAdd = () => {
        setEditingProduct(undefined);
        setIsFormOpen(true);
    }
    
    const handleFormClose = (open: boolean) => {
        if (!open) {
            setEditingProduct(undefined);
        }
        setIsFormOpen(open);
        fetchProducts();
    }

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <h1 className="text-3xl font-bold">{t('admin.products.title')}</h1>
                <Button onClick={handleAdd}>
                    <PlusCircle className="mr-2 h-4 w-4" />
                    {t('admin.products.addProductButton')}
                </Button>
            </div>

            <ProductForm isOpen={isFormOpen} onOpenChange={handleFormClose} product={editingProduct} />

            <Card>
                <CardHeader>
                    <CardTitle>{t('admin.products.allProducts.title')}</CardTitle>
                    <CardDescription>{t('admin.products.allProducts.description')}</CardDescription>
                </CardHeader>
                <CardContent>
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>{t('admin.products.table.image')}</TableHead>
                                <TableHead>{t('admin.products.table.name')}</TableHead>
                                <TableHead>{t('admin.products.table.category')}</TableHead>
                                {isOwner && <TableHead>{t('admin.products.table.buyPrice')}</TableHead>}
                                <TableHead>{t('admin.products.table.price')}</TableHead>
                                {isOwner && <TableHead>{t('admin.products.table.profit')}</TableHead>}
                                <TableHead>{t('admin.products.table.stock')}</TableHead>
                                <TableHead className="text-right">{t('admin.products.table.actions')}</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {isLoading ? (
                                <TableRow><TableCell colSpan={isOwner ? 8 : 6} className="text-center h-24">{t('admin.common.loading')}</TableCell></TableRow>
                            ) : products.length === 0 ? (
                                <TableRow><TableCell colSpan={isOwner ? 8 : 6} className="text-center h-24">No products found.</TableCell></TableRow>
                            ) : products.map(product => {
                                const sellPrice = product.salePrice ?? product.price;
                                const profit = product.buyPrice ? sellPrice - product.buyPrice : undefined;
                                const profitMargin = (profit !== undefined && product.buyPrice && product.buyPrice > 0) ? (profit / product.buyPrice) * 100 : undefined;
                                
                                return (
                                    <TableRow key={product.id}>
                                        <TableCell>
                                            <Image 
                                                src={product.image} 
                                                alt={product.name}
                                                width={64}
                                                height={64}
                                                className="rounded-md object-cover w-16 h-16"
                                            />
                                        </TableCell>
                                        <TableCell className="font-medium">{product.name}</TableCell>
                                        <TableCell><Badge variant="outline">{product.category}</Badge></TableCell>
                                        
                                        {isOwner && (
                                            <TableCell>{product.buyPrice ? `${product.buyPrice.toFixed(2)} EGP` : 'N/A'}</TableCell>
                                        )}
                                        
                                        <TableCell>{sellPrice.toFixed(2)} EGP</TableCell>

                                        {isOwner && (
                                            <TableCell>
                                                {profit !== undefined ? (
                                                    <div className="flex items-center gap-1">
                                                        <span className={profit > 0 ? 'text-green-600' : 'text-red-600'}>
                                                            {profit.toFixed(2)} EGP
                                                        </span>
                                                        {profitMargin !== undefined && (
                                                            <Badge variant={profitMargin > 0 ? "secondary" : "destructive"}>
                                                                <TrendingUp className="mr-1 h-3 w-3"/>
                                                                {profitMargin.toFixed(1)}%
                                                            </Badge>
                                                        )}
                                                    </div>
                                                ) : 'N/A'}
                                            </TableCell>
                                        )}

                                        <TableCell><Badge variant={product.stock > 0 ? 'secondary' : 'destructive'}>{product.stock > 0 ? product.stock : t('admin.products.table.outOfStock')}</Badge></TableCell>
                                        <TableCell className="text-right">
                                            <DropdownMenu>
                                              <DropdownMenuTrigger asChild>
                                                <Button variant="ghost" className="h-8 w-8 p-0">
                                                  <span className="sr-only">{t('admin.products.table.openMenu')}</span>
                                                  <MoreHorizontal className="h-4 w-4" />
                                                </Button>
                                              </DropdownMenuTrigger>
                                              <DropdownMenuContent align="end">
                                                <DropdownMenuLabel>{t('admin.products.table.actions')}</DropdownMenuLabel>
                                                <DropdownMenuItem onClick={() => handleEdit(product)}>
                                                    <Edit className="mr-2 h-4 w-4"/>
                                                    {t('admin.common.edit')}
                                                </DropdownMenuItem>
                                                <DropdownMenuItem className="text-destructive" onClick={() => handleDelete(product.id)}>
                                                    <Trash2 className="mr-2 h-4 w-4" />
                                                    {t('admin.common.delete')}
                                                </DropdownMenuItem>
                                              </DropdownMenuContent>
                                            </DropdownMenu>
                                        </TableCell>
                                    </TableRow>
                                )}
                            )}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>
        </div>
    );
}
