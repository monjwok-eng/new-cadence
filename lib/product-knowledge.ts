import { KnowledgeSource, Product } from '@/lib/types';

export interface ProductKnowledgeMeta {
  id?: string;
  name: string;
  sku?: string;
  priceText?: string;
  inStock?: boolean;
  category?: string;
  imageUrl?: string;
  description?: string;
}

export interface ProductKnowledgeItem {
  sourceName: string;
  sourceType: string;
  sourceUrl?: string;
  content: string;
  productMeta?: ProductKnowledgeMeta;
}

function cleanField(value: string | undefined, maxLen: number): string {
  if (!value) return '';
  return value.replace(/\s+/g, ' ').trim().slice(0, maxLen);
}

export function isSafeHttpUrl(rawUrl?: string): boolean {
  const clean = (rawUrl || '').trim();
  return Boolean(clean && /^https?:\/\//i.test(clean));
}

export function isSafeHttpsUrl(rawUrl?: string): boolean {
  const clean = (rawUrl || '').trim();
  if (!clean || clean.length > 2000) return false;
  try {
    const parsed = new URL(clean);
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function isSafeProductImageSrc(rawUrl?: string): boolean {
  const clean = (rawUrl || '').trim();
  if (!clean) return false;
  if (/^https?:\/\//i.test(clean) && clean.length <= 2000) return true;
  if (/^data:image\/(png|jpe?g|webp|gif);base64,[a-zA-Z0-9+/=]+$/i.test(clean) && clean.length <= 300000) {
    return true;
  }
  return false;
}

function getSafeHttpImageUrl(rawUrl?: string): string {
  const clean = (rawUrl || '').trim();
  if (!clean || clean.length > 500) return '';
  return /^https?:\/\//i.test(clean) ? clean : '';
}

function formatProductPrice(price: number | undefined, currency?: string): string {
  if (typeof price !== 'number' || !Number.isFinite(price)) return '';
  const curr = cleanField(currency, 10).toUpperCase() || 'USD';
  const amount = price.toFixed(2);
  if (curr === 'USD' || curr === '$') {
    return `$${amount} USD`;
  }
  return `${curr} ${amount}`;
}

export function formatProductKnowledgeItem(
  product: Product,
  options?: { includeDataUrl?: boolean }
): ProductKnowledgeItem | null {
  const name = cleanField(product.name, 160);
  if (!name) return null;

  const sku = cleanField(product.sku, 80);
  const priceText = formatProductPrice(product.price, product.currency);
  const category = cleanField(product.category, 80);
  const description = cleanField(product.description, 1000);
  const safeHttpImageUrl = getSafeHttpImageUrl(product.imageUrl);
  const includeDataUrl = Boolean(options?.includeDataUrl);
  const hasLocalDataUpload =
    !safeHttpImageUrl && isSafeProductImageSrc(product.imageUrl);
  const resolvedImageUrl =
    safeHttpImageUrl ||
    (includeDataUrl && hasLocalDataUpload ? product.imageUrl!.trim() : '');
  const hasAnyImage = Boolean(resolvedImageUrl);

  const parts = [
    `Product: ${name}`,
    sku ? `SKU: ${sku}` : '',
    priceText ? `Price: ${priceText}` : '',
    `Availability: ${product.inStock ? 'In Stock (Available)' : 'Out of Stock'}`,
    category ? `Category: ${category}` : '',
    safeHttpImageUrl
      ? `Image URL: ${safeHttpImageUrl}`
      : hasAnyImage
        ? 'Photo: Available (can be displayed as product image card)'
        : hasLocalDataUpload
          ? 'Photo: Local upload only (a public https:// image URL is needed for external channels like Google Chat)'
          : 'Photo: None uploaded',
    description ? `Description: ${description}` : '',
  ].filter(Boolean);

  return {
    sourceName: cleanField(`Product: ${name}`, 120) || 'Product',
    sourceType: 'product',
    ...(safeHttpImageUrl ? { sourceUrl: safeHttpImageUrl.slice(0, 200) } : {}),
    content: parts.join(' | '),
    productMeta: {
      ...(product.id ? { id: product.id } : {}),
      name,
      ...(sku ? { sku } : {}),
      ...(priceText ? { priceText } : {}),
      inStock: product.inStock !== false,
      ...(category ? { category } : {}),
      ...(resolvedImageUrl ? { imageUrl: resolvedImageUrl } : {}),
      ...(description ? { description: description.slice(0, 240) } : {}),
    },
  };
}

export function filterProductsForAgent(products: Product[], agentId?: string): Product[] {
  return products.filter((p) => {
    if (!p || !p.name?.trim()) return false;
    if (!agentId || agentId === 'all') return true;
    return !p.agentId || p.agentId === 'all' || p.agentId === agentId;
  });
}

export function buildAgentKnowledgeItems(
  knowledgeSources: KnowledgeSource[],
  products: Product[],
  agentId?: string
): ProductKnowledgeItem[] {
  const sourceItems: ProductKnowledgeItem[] = knowledgeSources
    .filter(
      (s) =>
        (!agentId || agentId === 'all' || s.agentId === agentId) &&
        s.processingStatus === 'ready' &&
        typeof s.content === 'string' &&
        s.content.trim().length > 0
    )
    .map((s) => ({
      sourceName: s.sourceName,
      sourceType: s.sourceType,
      ...(s.sourceUrl ? { sourceUrl: s.sourceUrl } : {}),
      content: s.content || '',
    }));

  const productItems = filterProductsForAgent(products, agentId)
    .map((p) => formatProductKnowledgeItem(p, { includeDataUrl: true }))
    .filter((item): item is ProductKnowledgeItem => Boolean(item));

  return [...sourceItems, ...productItems];
}
