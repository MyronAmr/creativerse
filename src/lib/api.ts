

'use server';

import { supabase, supabaseAdmin } from './supabase';
import type { Product, User, Order, Coupon, ContactMessage, SiteSettings, CartItem, AuditLog, Notification, CreateNotification } from '@/lib/types';
import { getAuthenticatedUser } from './auth';
import axios from 'axios';
import { createNewCoupon } from '@/app/actions/coupon';
import { fromSnakeCase, toSnakeCase } from './utils';

// --- Telegram Notification Logic ---
async function sendTelegramNotification(order: Order) {
    const botToken = process.env.TELEGRAM_BOT_TOKEN;
    const chatIdsStr = process.env.TELEGRAM_CHAT_IDS;

    if (!botToken || !chatIdsStr) {
        console.warn("Telegram credentials not found in environment variables. Skipping notification.");
        return;
    }

    const customer = await getUserByEmail(order.userEmail);
    const customerName = customer?.name || 'N/A';
    const viewOrderUrl = `https://creativerse.shop/admin/orders/${order.id}`;

    const escapeMarkdownV2 = (text: string | number | undefined | null) => {
        if (text === undefined || text === null) return '';
        return String(text).replace(/([_*`>#+=\|{}\.!\-~\[\]\(\)])/g, '\\$1');
    }

    // Create a detailed, itemized list of products
    const itemsList = order.items.map(item => 
        `\\- ${escapeMarkdownV2(item.name)} \\(x${escapeMarkdownV2(item.quantity)}\\) \\- ${escapeMarkdownV2(item.price.toFixed(2))} EGP`
    ).join('\n');

    let message = `📦 *New Order Received* 📦\n\n` +
                  `*Order ID:* \`${escapeMarkdownV2(order.id.slice(-6))}\`\n` +
                  `*Customer:* ${escapeMarkdownV2(customerName)} \\(${escapeMarkdownV2(order.userEmail)}\\)\n` +
                  `*Payment Method:* ${escapeMarkdownV2(order.paymentMethod)}\n\n` +
                  `*Items:*\n${itemsList}\n\n`;

    if (order.couponCode) {
        message += `*Coupon Used:* \`${escapeMarkdownV2(order.couponCode)}\`\n`;
    }
    
    message += `*Total:* *${escapeMarkdownV2(order.total.toFixed(2))} EGP*\n`;

    if (order.transactionId) {
        message += `*Transaction ID:* \`${escapeMarkdownV2(order.transactionId)}\`\n`;
    }

    message += `\n[View Full Order Details](${viewOrderUrl})`;
    
    const chatIds = chatIdsStr.split(',');
    const url = `https://api.telegram.org/bot${botToken}/sendMessage`;

    for (const chatId of chatIds) {
        try {
            await axios.post(url, {
                chat_id: chatId.trim(),
                text: message,
                parse_mode: 'MarkdownV2'
            });
        } catch (error: any) {
            console.error(`Failed to send Telegram notification to chat ID ${chatId}:`, error.response?.data || error.message);
        }
    }
}


// --- Audit Log ---
export async function createAuditLog(action: string, details: Record<string, any>) {
    const user = await getAuthenticatedUser();
    if (!user) {
        console.error("Attempted to create audit log without an authenticated user.");
        return;
    }

    const logEntry = {
        user_id: user.id,
        user_email: user.email,
        user_name: user.name,
        action: action,
        details: details
    };

    const { error } = await supabase.from('audit_logs').insert(logEntry);
    if (error) {
        console.error("Error creating audit log:", error);
    }
}

export async function getAuditLogs(limit = 50): Promise<AuditLog[]> {
    const { data, error } = await supabase
        .from('audit_logs')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(limit);

    if (error) {
        console.error('Error fetching audit logs:', error);
        return [];
    }
    return data.map(fromSnakeCase);
}


// --- Products ---
export async function getProducts(): Promise<Product[]> {
    const { data, error } = await supabase.from('products').select('*').order('name', { ascending: true });
    if (error) {
        console.error('Error fetching products:', error);
        return [];
    }
    return data.map(fromSnakeCase);
}

export async function getProductById(id: string): Promise<Product | undefined> {
    const { data, error } = await supabase.from('products').select('*').eq('id', id).single();
    if (error) {
        console.error('Error fetching product by id:', error);
        return undefined;
    }
    return fromSnakeCase(data);
}

export async function updateProduct(productData: Product): Promise<Product> {
    const { id, ...rest } = productData;
    const { data, error } = await supabaseAdmin
        .from('products')
        .update(toSnakeCase(rest))
        .eq('id', id)
        .select()
        .single();
    if (error) throw new Error(error.message);

    await createAuditLog('product_updated', { productId: id, productName: data.name });

    return fromSnakeCase(data);
}

export async function createProduct(productData: Omit<Product, 'id'>): Promise<Product> {
    const { data, error } = await supabaseAdmin
        .from('products')
        .insert(toSnakeCase(productData))
        .select()
        .single();
    if (error) throw new Error(error.message);
    
    await createAuditLog('product_created', { productId: data.id, productName: data.name });

    return fromSnakeCase(data);
}

export async function deleteProduct(id: string): Promise<{ success: boolean }> {
    const product = await getProductById(id);
    const productName = product?.name || 'Unknown';

    const { error } = await supabaseAdmin.from('products').delete().eq('id', id);
    if (error) {
        console.error('Error deleting product:', error);
        return { success: false };
    }

    await createAuditLog('product_deleted', { productId: id, productName });

    return { success: true };
}


// --- Users ---
export async function getUsers(): Promise<User[]> {
    const { data, error } = await supabaseAdmin.from('users').select('*');
    if (error) {
        console.error('Error fetching users:', error);
        return [];
    }
    return data.map(fromSnakeCase);
}

export async function getUserByEmail(email: string): Promise<User | undefined> {
    const { data, error } = await supabase.from('users').select('*').eq('email', email).single();
    if (error) {
        if (error.code !== 'PGRST116') { // Ignore "No rows found" error, as it's an expected outcome
             console.log('User profile not found for:', email);
        }
        return undefined;
    }
    return fromSnakeCase(data);
}

export async function createUser(userData: { id: string; name: string; email: string; avatar?: string }): Promise<User> {
    const { data: newUser, error } = await supabaseAdmin
        .from('users')
        .insert({ 
            id: userData.id,
            name: userData.name,
            email: userData.email,
            avatar: userData.avatar || '',
            role: 'customer' 
        })
        .select()
        .single();

    if (error) {
        console.error("Error creating user profile in DB:", error);
        throw new Error(error.message);
    }
    return fromSnakeCase(newUser);
}

export async function updateUserName(userId: string, name: string): Promise<User> {
    const { data, error } = await supabaseAdmin
        .from('users')
        .update({ name: name })
        .eq('id', userId)
        .select()
        .single();
    if (error) {
        console.error("Error updating user name:", error);
        throw new Error(error.message);
    }
    return fromSnakeCase(data);
}

export async function updateUserPassword(newPassword: string): Promise<void> {
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    if (error) {
        console.error("Error updating user password:", error);
        throw new Error(error.message);
    }
}


export async function updateUserRole(userId: string, newRole: 'admin' | 'customer'): Promise<User> {
    const { data, error } = await supabaseAdmin
        .from('users')
        .update({ role: newRole })
        .eq('id', userId)
        .select()
        .single();

    if (error) {
        console.error("Error updating user role:", error);
        throw new Error(error.message);
    }

    await createAuditLog('user_role_changed', { targetUserId: userId, targetUserEmail: data.email, newRole });
    
    return fromSnakeCase(data);
}

export async function updateUserAnalyticsAccess(userId: string, canViewAnalytics: boolean): Promise<User> {
    const { data, error } = await supabaseAdmin
        .from('users')
        .update({ can_view_analytics: canViewAnalytics })
        .eq('id', userId)
        .select()
        .single();

    if (error) {
        console.error("Error updating user analytics access:", error);
        throw new Error(error.message);
    }
    
    await createAuditLog('user_analytics_access_changed', { targetUserId: userId, targetUserEmail: data.email, canViewAnalytics });

    return fromSnakeCase(data);
}


// --- Orders ---
export async function getOrders(): Promise<Order[]> {
    const { data, error } = await supabaseAdmin.from('orders').select('*, user_id(email)').order('created_at', { ascending: false });
    if (error) {
        console.error('Error fetching orders:', error);
        return [];
    }
    return data.map(o => ({...fromSnakeCase(o), userEmail: o.user_id?.email || ''}));
}

export async function getOrdersByUser(userEmail: string): Promise<Order[]> {
    const userRes = await supabaseAdmin.from('users').select('id').eq('email', userEmail).single();
    if (userRes.error || !userRes.data) {
        console.error('Error fetching user for orders:', userRes.error);
        return [];
    }
    const userId = userRes.data.id;

    const { data, error } = await supabaseAdmin.from('orders').select('*').eq('user_id', userId).order('created_at', { ascending: false });
    if (error) {
        console.error('Error fetching orders by user:', error);
        return [];
    }
    return data.map(o => ({...fromSnakeCase(o), userEmail: userEmail }));
}

export async function getOrderById(id: string): Promise<Order | undefined> {
    const { data, error } = await supabaseAdmin.from('orders').select('*, user_id(email)').eq('id', id).single();
    if (error) {
        console.error('Error fetching order by id:', error);
        return undefined;
    }
    return {...fromSnakeCase(data), userEmail: data.user_id?.email || ''};
}

export async function createOrder(data: {
  userEmail: string;
  items: CartItem[];
  total: number;
  paymentMethod: 'Credit Card' | 'PayPal' | 'Vodafone Cash' | 'Instapay';
  transactionId?: string;
  transactionScreenshot?: string;
  couponCode?: string;
}): Promise<Order> {
    const userRes = await supabaseAdmin.from('users').select('id').eq('email', data.userEmail).single();
    if (userRes.error || !userRes.data) {
        throw new Error(`User not found to create order: ${userRes.error?.message}`);
    }
    const userId = userRes.data.id;

    const initialStatus = data.paymentMethod === 'Credit Card' || data.paymentMethod === 'PayPal' ? 'Paid' : 'Pending Payment';
    const now = new Date().toISOString();

    const statusHistory = [{ status: 'Order Placed', date: now }];
    if (initialStatus !== 'Order Placed') {
        statusHistory.push({ status: initialStatus, date: now });
    }
    
    const orderItems = data.items.map(item => ({
        productId: item.product.id,
        name: item.product.name,
        price: (item.product.salePrice || item.product.price),
        quantity: item.quantity,
    }));
    
    const orderToInsert = {
        user_id: userId,
        items: orderItems,
        total: data.total,
        status: initialStatus,
        payment_method: data.paymentMethod,
        transaction_id: data.transactionId,
        transaction_screenshot: data.transactionScreenshot,
        status_history: statusHistory,
        coupon_code: data.couponCode,
    };

    const { data: newOrderData, error } = await supabaseAdmin.from('orders').insert(orderToInsert).select().single();
    if (error) {
        console.error('Error creating order:', error);
        throw new Error(error.message);
    }
    
    const newOrder = fromSnakeCase(newOrderData) as Order;
    newOrder.userEmail = data.userEmail;

    if (data.couponCode) {
        await incrementCouponUsage(data.couponCode);
    }

    // Send notification after successful order creation
    await sendTelegramNotification(newOrder);

    return newOrder;
}


export async function updateOrderStatus(orderId: string, status: Order['status']): Promise<Order> {
    const { data: currentOrder, error: fetchError } = await supabaseAdmin.from('orders').select('status_history, transaction_screenshot').eq('id', orderId).single();
    if (fetchError || !currentOrder) throw new Error(fetchError?.message || 'Order not found');

    const newHistoryEntry = { status, date: new Date().toISOString() };
    const updatedHistory = [...(currentOrder.status_history as any[]), newHistoryEntry];
    
    const { data, error } = await supabaseAdmin.from('orders').update({ status, status_history: updatedHistory }).eq('id', orderId).select().single();
    if (error) throw new Error(error.message);

    await createAuditLog('order_status_updated', { orderId: orderId, newStatus: status });
    
    return fromSnakeCase(data);
}

export async function updateOrderItemContent(orderId: string, productId: string, content: string): Promise<Order> {
    const { data: currentOrder, error: fetchError } = await supabaseAdmin.from('orders').select('items').eq('id', orderId).single();
    if (fetchError || !currentOrder) throw new Error(fetchError?.message || 'Order not found');

    const updatedItems = (currentOrder.items as any[]).map(item => {
        if (item.productId === productId) {
            return { ...item, digitalContent: content };
        }
        return item;
    });

    const { data, error } = await supabaseAdmin.from('orders').update({ items: updatedItems }).eq('id', orderId).select().single();
    if (error) throw new Error(error.message);

    const productName = updatedItems.find(i => i.productId === productId)?.name || 'Unknown';
    await createAuditLog('order_item_content_updated', { orderId: orderId, productId: productId, productName: productName });

    return fromSnakeCase(data);
}


// --- Coupons ---
export async function getCoupons(): Promise<Coupon[]> {
    const { data, error } = await supabase.from('coupons').select('*').order('created_at', { ascending: false });
    if (error) {
        console.error('Error fetching coupons:', error);
        return [];
    }
    return data.map(fromSnakeCase);
}

export async function getCouponByCode(code: string): Promise<Coupon | undefined> {
    const { data, error } = await supabase.from('coupons').select('*').eq('code', code.toUpperCase()).single();
    if (error) {
        if (error.code !== 'PGRST116') { // Ignore "No rows found"
             console.error('Error fetching coupon by code:', error);
        }
        return undefined;
    }
    return fromSnakeCase(data);
}

export async function deleteCoupon(id: string): Promise<{ success: boolean }> {
    const coupon = await supabaseAdmin.from('coupons').select('code').eq('id', id).single();
    const couponCode = coupon.data?.code || 'Unknown';

    const { error } = await supabaseAdmin.from('coupons').delete().eq('id', id);
    if (error) {
        console.error('Error deleting coupon:', error);
        return { success: false };
    }
    
    await createAuditLog('coupon_deleted', { couponId: id, couponCode });

    return { success: true };
}

export async function incrementCouponUsage(code: string) {
    const { error } = await supabase.rpc('increment_coupon_usage', { c_code: code.toUpperCase() });
    if (error) {
        console.error("Failed to increment coupon usage:", error);
    }
}


// --- Contact Messages (Example of a table not implemented in the schema) ---
export async function createContactMessage(data: Omit<ContactMessage, 'id' | 'createdAt'>): Promise<ContactMessage> {
  console.log("Mock createContactMessage:", data);
  // This would be an insert into a `contact_messages` table if it existed.
  return { id: `msg_${Date.now()}`, createdAt: new Date().toISOString(), ...data };
}


// --- Site Settings ---
export async function getSiteSettings(): Promise<SiteSettings> {
    const { data, error } = await supabase.from('settings').select('*').eq('id', 1).single();
    if (error) {
        console.error('Error fetching settings:', error);
        // Return default settings on error
        return { featuredProductIds: [], featuredProductCount: 8 };
    }
    return fromSnakeCase(data);
}

export async function updateSiteSettings(newSettings: Partial<SiteSettings>): Promise<SiteSettings> {
    const { data, error } = await supabaseAdmin
        .from('settings')
        .update(toSnakeCase(newSettings))
        .eq('id', 1)
        .select()
        .single();
    if (error) throw new Error(error.message);
    return fromSnakeCase(data);
}


// --- Storage ---
export async function uploadPaymentScreenshot(base64Data: string, userId: string, fileName: string, fileType: string): Promise<{ publicUrl: string }> {
    const fileExt = fileName.split('.').pop();
    const uniqueFileName = `${userId}-${Date.now()}.${fileExt}`;
    
    // Convert base64 to a buffer
    const buffer = Buffer.from(base64Data.split(',')[1], 'base64');
    
    const { data, error } = await supabaseAdmin
        .storage
        .from('payment-screenshots')
        .upload(uniqueFileName, buffer, {
            contentType: fileType,
            upsert: true
        });

    if (error) {
        console.error("Server-side upload error:", error);
        throw new Error(`Failed to upload screenshot: ${error.message}`);
    }

    const { data: { publicUrl } } = supabase.storage.from('payment-screenshots').getPublicUrl(data.path);
    
    return { publicUrl };
}

export async function listPaymentScreenshots() {
    const { data, error } = await supabaseAdmin.storage.from('payment-screenshots').list();
    if (error) {
        console.error("Error listing payment screenshots:", error);
        return [];
    }
    return data;
}

export async function deletePaymentScreenshots(files: string[]) {
    const { data, error } = await supabaseAdmin.storage.from('payment-screenshots').remove(files);
    if (error) {
        console.error("Error deleting payment screenshots:", error);
        throw new Error(error.message);
    }

    await createAuditLog('storage_bucket_cleared', { bucket: 'payment-screenshots', count: files.length });

    return data;
}


// --- Notifications ---
export async function getNotifications(userId: string): Promise<Notification[]> {
    const { data, error } = await supabase
        .from('notifications')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false });
    if (error) {
        console.error('Error fetching notifications:', error);
        return [];
    }
    return data.map(fromSnakeCase);
}

export async function createAdminNotification(notification: { title: string, description?: string, href?: string }) {
    const { data: admins, error: adminError } = await supabaseAdmin
        .from('users')
        .select('id')
        .in('role', ['admin', 'owner']);

    if (adminError || !admins) {
        console.error('Error fetching admins for notification:', adminError);
        return;
    }
    
    const notificationsToInsert = admins.map(admin => ({
        user_id: admin.id,
        title: notification.title,
        description: notification.description,
        href: notification.href,
    }));

    const { error } = await supabase.from('notifications').insert(notificationsToInsert);
    if (error) {
        console.error("Error creating admin notifications:", error);
    }
}


export async function markNotificationAsRead(notificationId: number): Promise<Notification | null> {
    const { data, error } = await supabase
        .from('notifications')
        .update({ is_read: true })
        .eq('id', notificationId)
        .select()
        .single();
    
    if (error) {
        console.error('Error marking notification as read:', error);
        return null;
    }
    return fromSnakeCase(data);
}
