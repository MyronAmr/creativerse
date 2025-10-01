

export type User = {
  id: string;
  email: string;
  name: string;
  avatar: string;
  role: 'admin' | 'customer' | 'owner';
  canViewAnalytics: boolean;
  hasReceivedWelcomeNotification?: boolean;
};

export type Product = {
  id: string;
  name: string;
  description: string;
  price: number;
  buyPrice?: number;
  salePrice?: number;
  stock: number;
  category: string;
  image: string;
  dataAiHint?: string;
  accountType?: 'private' | 'shared' | 'none';
};

export type CartItem = {
  id: string;
  product: Product;
  quantity: number;
};

// This represents the structure of an item within an order's `items` JSONB column.
export type OrderItem = {
  productId: string;
  name: string;
  price: number;
  quantity: number;
  digitalContent?: string;
};

export type OrderStatusHistory = {
  status: string;
  date: string;
};

export type Order = {
  id: string;
  userId: string; // The UUID of the user from the users table
  userEmail: string; // The user's email, denormalized for convenience
  items: OrderItem[];
  total: number;
  status: 'Order Placed' | 'Pending Payment' | 'Paid' | 'Processing' | 'Preparing' | 'Delivered' | 'Completed' | 'Cancelled' | 'Refunded';
  paymentMethod: 'Credit Card' | 'PayPal' | 'Vodafone Cash' | 'Instapay';
  transactionId?: string;
  transactionScreenshot?: string;
  statusHistory: OrderStatusHistory[];
  review?: {
    rating: number;
    comment: string;
  };
  createdAt: string;
  actions?: any[];
  couponCode?: string;
};

export type Coupon = {
  id: string;
  code: string;
  discount: number;
  description: string;
  usageLimit?: number;
  timesUsed: number;
};

export type ContactMessage = {
  id: string;
  name: string;
  email: string;
  message: string;
  createdAt: string;
};

export type SiteSettings = {
    featuredProductIds: string[];
    featuredProductCount: number;
}

export type AuditLog = {
  id: number;
  userId: string;
  userEmail: string;
  userName: string;
  action: string;
  details: Record<string, any>;
  createdAt: string;
};

export type Notification = {
  id: number;
  userId: string;
  title: string;
  description?: string;
  href?: string;
  isRead: boolean;
  createdAt: string;
};

export type CreateNotification = {
    userId: string;
    title: string;
    description?: string;
    href?: string;
};
