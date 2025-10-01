'use client';

import { useEffect, useState, useMemo } from 'react';
import { getOrders, getProducts } from '@/lib/api';
import type { Order, Product } from '@/lib/types';
import { useAuth } from '@/contexts/auth-context';
import { useI18n } from '@/contexts/i18n-context';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { DollarSign, ShoppingBag, TrendingUp } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, XAxis, YAxis, Legend, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { ChartContainer, ChartTooltip, ChartTooltipContent } from '@/components/ui/chart';
import { subMonths, format, startOfMonth, endOfMonth } from 'date-fns';

type MonthlyData = {
  month: string;
  revenue: number;
  profit: number;
};

type CategoryData = {
  name: string;
  sales: number;
  revenue: number;
};

const COLORS = ["#8884d8", "#82ca9d", "#ffc658", "#ff8042", "#0088fe", "#00c49f"];


export default function AnalyticsPage() {
  const { user } = useAuth();
  const { t } = useI18n();
  const isOwner = user?.role === 'owner';

  const [orders, setOrders] = useState<Order[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    async function fetchData() {
      setIsLoading(true);
      const [ordersData, productsData] = await Promise.all([getOrders(), getProducts()]);
      setOrders(ordersData);
      setProducts(productsData);
      setIsLoading(false);
    }
    fetchData();
  }, []);

  const { monthlyData, categoryData, totalRevenue, totalProfit, totalSales, revenueChange, profitChange, salesChange } = useMemo(() => {
    if (isLoading || !isOwner) return { monthlyData: [], categoryData: [], totalRevenue: 0, totalProfit: 0, totalSales: 0, revenueChange: 0, profitChange: 0, salesChange: 0 };
    
    const now = new Date();
    const lastMonth = subMonths(now, 1);
    const thisMonthStart = startOfMonth(now);
    const lastMonthStart = startOfMonth(lastMonth);
    const lastMonthEnd = endOfMonth(lastMonth);

    let currentMonthRevenue = 0;
    let currentMonthProfit = 0;
    let currentMonthSales = 0;
    let lastMonthRevenue = 0;
    let lastMonthProfit = 0;
    let lastMonthSales = 0;
    
    const completedOrders = orders.filter(o => o.status === 'Completed' || o.status === 'Delivered');

    const monthly: MonthlyData[] = Array.from({ length: 12 }, (_, i) => {
        const d = subMonths(now, i);
        return { month: format(d, 'MMM'), revenue: 0, profit: 0 };
    }).reverse();

    const categories: { [key: string]: CategoryData } = {};

    completedOrders.forEach(order => {
        const orderDate = new Date(order.createdAt);
        
        // Monthly Revenue & Profit
        const monthIndex = 11 - (now.getFullYear() * 12 + now.getMonth() - (orderDate.getFullYear() * 12 + orderDate.getMonth()));
        if (monthIndex >= 0 && monthIndex < 12) {
            monthly[monthIndex].revenue += order.total;
        }

        let orderProfit = 0;
        order.items.forEach(item => {
            const product = products.find(p => p.id === item.productId);
            if(product && product.buyPrice) {
                const sellPrice = product.salePrice ?? product.price;
                orderProfit += (sellPrice - product.buyPrice) * item.quantity;
            }
        });
        if (monthIndex >= 0 && monthIndex < 12) {
            monthly[monthIndex].profit += orderProfit;
        }
        
        // This Month vs Last Month
        if (orderDate >= thisMonthStart) {
            currentMonthRevenue += order.total;
            currentMonthSales += order.items.reduce((sum, i) => sum + i.quantity, 0);
            currentMonthProfit += orderProfit;
        } else if (orderDate >= lastMonthStart && orderDate <= lastMonthEnd) {
            lastMonthRevenue += order.total;
            lastMonthSales += order.items.reduce((sum, i) => sum + i.quantity, 0);
            lastMonthProfit += orderProfit;
        }
        
        // Category data (for this month)
        if (orderDate >= thisMonthStart) {
             order.items.forEach(item => {
                const product = products.find(p => p.id === item.productId);
                if (product) {
                    if (!categories[product.category]) {
                        categories[product.category] = { name: product.category, sales: 0, revenue: 0 };
                    }
                    categories[product.category].sales += item.quantity;
                    categories[product.category].revenue += item.price * item.quantity;
                }
             });
        }
    });

    const calculateChange = (current: number, previous: number) => {
        if (previous === 0) return current > 0 ? 100 : 0;
        return ((current - previous) / previous) * 100;
    };
    
    return {
      monthlyData: monthly,
      categoryData: Object.values(categories),
      totalRevenue: currentMonthRevenue,
      totalProfit: currentMonthProfit,
      totalSales: currentMonthSales,
      revenueChange: calculateChange(currentMonthRevenue, lastMonthRevenue),
      profitChange: calculateChange(currentMonthProfit, lastMonthProfit),
      salesChange: calculateChange(currentMonthSales, lastMonthSales),
    };

  }, [orders, products, isLoading, isOwner]);


  if (isLoading) {
    return <div>{t('admin.common.loading')}</div>
  }

  const renderChange = (change: number) => {
    const color = change >= 0 ? 'text-green-600' : 'text-red-600';
    const formattedChange = change.toFixed(1);
    const translationKey = 'admin.analytics.revenueCard.change_other';
    return <span className={`text-xs ${color}`}>{t(translationKey, { change: formattedChange })}</span>
  }

  const chartConfig = {
    revenue: {
      label: 'Revenue',
      color: 'hsl(var(--chart-1))',
    },
    profit: {
      label: 'Profit',
      color: 'hsl(var(--chart-2))',
    },
    sales: {
        label: 'Sales'
    }
  }

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold">{t('admin.analytics.title')}</h1>
      <p className="text-muted-foreground">{t('admin.analytics.description')}</p>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">{t('admin.analytics.revenueCard.title')}</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalRevenue.toFixed(2)} EGP</div>
            <p className="text-xs text-muted-foreground">{renderChange(revenueChange)}</p>
          </CardContent>
        </Card>
        {isOwner && (
            <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">{t('admin.analytics.profitCard.title')}</CardTitle>
                <TrendingUp className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
                <div className="text-2xl font-bold">{totalProfit.toFixed(2)} EGP</div>
                <p className="text-xs text-muted-foreground">{renderChange(profitChange)}</p>
            </CardContent>
            </Card>
        )}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">{t('admin.analytics.salesCard.title')}</CardTitle>
            <ShoppingBag className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">+{totalSales}</div>
             <p className="text-xs text-muted-foreground">{renderChange(salesChange)}</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-8 md:grid-cols-2">
        <Card>
            <CardHeader>
                <CardTitle>{t('admin.analytics.revenueChart.title')}</CardTitle>
                <CardDescription>{t('admin.analytics.revenueChart.description')}</CardDescription>
            </CardHeader>
            <CardContent>
                <ChartContainer config={chartConfig}>
                    <ResponsiveContainer width="100%" height={300}>
                        <BarChart data={monthlyData}>
                            <CartesianGrid strokeDasharray="3 3" />
                            <XAxis dataKey="month" />
                            <YAxis />
                            <ChartTooltip content={<ChartTooltipContent />} />
                            <Legend />
                            <Bar dataKey="revenue" fill="var(--color-revenue)" radius={[4, 4, 0, 0]} />
                            {isOwner && <Bar dataKey="profit" fill="var(--color-profit)" radius={[4, 4, 0, 0]} />}
                        </BarChart>
                    </ResponsiveContainer>
                </ChartContainer>
            </CardContent>
        </Card>
         <Card>
            <CardHeader>
                <CardTitle>{t('admin.analytics.salesChart.title')}</CardTitle>
                <CardDescription>{t('admin.analytics.salesChart.description')}</CardDescription>
            </CardHeader>
            <CardContent>
                <ChartContainer config={chartConfig} className="mx-auto aspect-square max-h-[300px]">
                    <ResponsiveContainer width="100%" height={300}>
                        <PieChart>
                             <ChartTooltip content={<ChartTooltipContent nameKey="name" hideLabel />} />
                            <Pie
                                data={categoryData}
                                dataKey="sales"
                                label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                                labelLine={false}
                                nameKey="name"
                                cx="50%"
                                cy="50%"
                                outerRadius={80}
                            >
                                {categoryData.map((entry, index) => (
                                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                ))}
                            </Pie>
                        </PieChart>
                    </ResponsiveContainer>
                </ChartContainer>
            </CardContent>
        </Card>
      </div>
    </div>
  );
}
