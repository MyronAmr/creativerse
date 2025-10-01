'use client';

import { getOrdersByUser } from "@/lib/api";
import { useAuth } from "@/contexts/auth-context";
import { useRouter } from "next/navigation";
import { useEffect, useState, useMemo } from "react";
import type { Order } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import Link from "next/link";
import { Eye, Search, Calendar as CalendarIcon, History } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { DateRange } from "react-day-picker";
import { format } from "date-fns";
import { Skeleton } from "@/components/ui/skeleton";
import { useI18n } from "@/contexts/i18n-context";

type StatusTab = "All" | Order['status'];

const TABS: StatusTab[] = ["All", "Pending Payment", "Paid", "Preparing", "Delivered", "Completed", "Cancelled", "Refunded"];

function getStatusBadgeVariant(status: Order['status']) {
    switch (status) {
        case 'Completed':
        case 'Delivered':
            return 'default';
        case 'Processing':
        case 'Preparing':
        case 'Paid':
            return 'secondary';
        case 'Cancelled':
        case 'Refunded':
            return 'destructive';
        case 'Pending Payment':
        case 'Order Placed':
            return 'outline';
        default:
            return 'secondary';
    }
};

export default function OrderHistoryPage() {
    const { user, isAuthenticated, isLoading: isAuthLoading } = useAuth();
    const router = useRouter();
    const { t } = useI18n();
    
    const [orders, setOrders] = useState<Order[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [activeTab, setActiveTab] = useState<StatusTab>("All");
    const [searchQuery, setSearchQuery] = useState("");
    const [dateRange, setDateRange] = useState<DateRange | undefined>();

    useEffect(() => {
        if (!isAuthLoading && !isAuthenticated) {
            router.push('/auth');
        }
    }, [isAuthenticated, isAuthLoading, router]);

    useEffect(() => {
        if (user) {
            const fetchOrders = async () => {
                setIsLoading(true);
                const userOrders = await getOrdersByUser(user.email);
                setOrders(userOrders);
                setIsLoading(false);
            };
            fetchOrders();
        }
    }, [user]);

    const filteredOrders = useMemo(() => {
        return orders
            .filter(order => activeTab === 'All' || order.status === activeTab)
            .filter(order => order.id.toLowerCase().includes(searchQuery.toLowerCase().replace("#", "")))
            .filter(order => {
                if (!dateRange?.from) return true;
                const orderDate = new Date(order.createdAt);
                if (dateRange.from && !dateRange.to) return orderDate >= dateRange.from;
                if (dateRange.from && dateRange.to) {
                    return orderDate >= dateRange.from && orderDate <= dateRange.to;
                }
                return true;
            });
    }, [orders, activeTab, searchQuery, dateRange]);
    
    if (isAuthLoading || !isAuthenticated) {
        return (
            <div className="container py-12">
                <div className="space-y-4">
                    <Skeleton className="h-10 w-48" />
                    <Skeleton className="h-6 w-72" />
                    <Skeleton className="h-96 w-full" />
                </div>
            </div>
        );
    }

    return (
        <div className="container py-12">
            <div className="space-y-6">
                <div>
                    <h1 className="text-3xl font-bold">{t('orderHistory.title')}</h1>
                    <p className="text-muted-foreground">{t('orderHistory.subtitle')}</p>
                </div>
                
                <Card>
                    <CardHeader>
                        <Tabs value={activeTab} onValueChange={(value) => setActiveTab(value as StatusTab)}>
                            <TabsList className="grid w-full grid-cols-3 sm:grid-cols-4 md:grid-cols-8">
                                {TABS.map(tab => (
                                    <TabsTrigger key={tab} value={tab}>{t(`orderHistory.tabs.${tab.toLowerCase().replace(' ', '')}`)}</TabsTrigger>
                                ))}
                            </TabsList>
                        </Tabs>
                        <div className="flex flex-col md:flex-row gap-4 pt-4">
                            <div className="relative flex-1">
                                <Search className="absolute start-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                                <Input 
                                    placeholder={t('orderHistory.searchPlaceholder')}
                                    className="ps-10"
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                />
                            </div>
                            <Popover>
                                <PopoverTrigger asChild>
                                <Button
                                    variant={"outline"}
                                    className="w-full md:w-auto justify-start text-left font-normal"
                                >
                                    <CalendarIcon className="me-2 h-4 w-4" />
                                    {dateRange?.from ? (
                                    dateRange.to ? (
                                        <>
                                        {format(dateRange.from, "LLL dd, y")} -{" "}
                                        {format(dateRange.to, "LLL dd, y")}
                                        </>
                                    ) : (
                                        format(dateRange.from, "LLL dd, y")
                                    )
                                    ) : (
                                    <span>{t('orderHistory.dateRangePlaceholder')}</span>
                                    )}
                                </Button>
                                </PopoverTrigger>
                                <PopoverContent className="w-auto p-0" align="start">
                                    <Calendar
                                        initialFocus
                                        mode="range"
                                        defaultMonth={dateRange?.from}
                                        selected={dateRange}
                                        onSelect={setDateRange}
                                        numberOfMonths={2}
                                    />
                                </PopoverContent>
                            </Popover>
                        </div>
                    </CardHeader>
                    <CardContent>
                        {isLoading ? (
                            <div className="h-48 flex items-center justify-center">{t('admin.common.loading')}</div>
                        ) : filteredOrders.length === 0 ? (
                            <div className="h-48 flex flex-col items-center justify-center text-center">
                                <h3 className="text-xl font-semibold">{t('orderHistory.noOrders.title')}</h3>
                                <p className="text-muted-foreground mt-2">{t('orderHistory.noOrders.subtitle')}</p>
                                <Button asChild className="mt-4">
                                    <Link href="/products">{t('orderHistory.noOrders.button')}</Link>
                                </Button>
                            </div>
                        ) : (
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>{t('orderHistory.table.order')}</TableHead>
                                        <TableHead>{t('orderHistory.table.status')}</TableHead>
                                        <TableHead>{t('orderHistory.table.date')}</TableHead>
                                        <TableHead className="text-right">{t('orderHistory.table.total')}</TableHead>
                                        <TableHead className="text-right">{t('orderHistory.table.actions')}</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {filteredOrders.map(order => (
                                        <TableRow key={order.id}>
                                            <TableCell className="font-medium">#{order.id.slice(-6)}</TableCell>
                                            <TableCell><Badge variant={getStatusBadgeVariant(order.status)}>{t(`orderHistory.tabs.${order.status.toLowerCase().replace(' ', '')}`)}</Badge></TableCell>
                                            <TableCell>{new Date(order.createdAt).toLocaleDateString()}</TableCell>
                                            <TableCell className="text-right">{order.total.toFixed(2)} EGP</TableCell>
                                            <TableCell className="text-right">
                                                <Button asChild variant="ghost" size="icon">
                                                    <Link href={`/order-history/${order.id}`}>
                                                        <Eye className="h-4 w-4" />
                                                    </Link>
                                                </Button>
                                            </TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        )}
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}
