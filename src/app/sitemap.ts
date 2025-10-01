import { getProducts } from '@/lib/api';
import { MetadataRoute } from 'next';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  // It's best practice to use an environment variable for the base URL.
  const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || 'https://www.creativerse.shop';

  // 1. Get all products to generate dynamic product page URLs
  const products = await getProducts();
  const productUrls = products.map(product => {
    return {
      url: `${baseUrl}/product/${product.id}`,
      lastModified: new Date(), // Ideally, you'd use a 'updated_at' timestamp from your product data
      changeFrequency: 'weekly' as const,
      priority: 0.8,
    };
  });

  // 2. Define all your static page URLs
  const staticRoutes = [
    '/',
    '/products',
    '/cart',
    '/contact',
    '/policy',
    '/auth'
  ];

  const staticUrls = staticRoutes.map(route => {
    return {
      url: `${baseUrl}${route}`,
      lastModified: new Date(),
      changeFrequency: 'monthly' as const,
      priority: route === '/' ? 1.0 : 0.7,
    };
  });

  // 3. Combine static and dynamic URLs
  return [...staticUrls, ...productUrls];
}
