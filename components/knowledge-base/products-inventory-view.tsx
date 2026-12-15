'use client';

import React, { useMemo, useState, useRef } from 'react';
import {
  Plus,
  Search,
  Upload,
  Download,
  FileSpreadsheet,
  Trash2,
  Edit2,
  CheckCircle2,
  XCircle,
  Package,
  Layers,
  Image as ImageIcon,
  DollarSign,
  Tag,
  AlertCircle,
  ExternalLink,
  Grid,
  List,
  Sparkles,
  X,
} from 'lucide-react';
import { useApp } from '@/components/providers/app-provider';
import { uploadProductImageToStorage } from '@/lib/services/workspace-service';
import { publishProductDataUrlToHostedHttps } from '@/lib/product-image-client';
import { Product } from '@/lib/types';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';

const PRODUCT_ICON_URL = 'https://cdn-icons-png.flaticon.com/512/10951/10951869.png';

const POPULAR_CATEGORIES = [
  'Electronics',
  'Apparel & Fashion',
  'Home & Kitchen',
  'Health & Beauty',
  'Food & Beverages',
  'Sports & Outdoors',
  'Books & Media',
  'Software & Services',
  'Accessories',
  'General',
];

const SAMPLE_DEMO_PRODUCTS = [
  {
    name: 'Wireless Noise-Canceling Headphones',
    sku: 'AUDIO-PRO-01',
    price: 199.99,
    currency: 'USD',
    category: 'Electronics',
    inStock: true,
    imageUrl: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=600&auto=format&fit=crop&q=80',
    description: 'High-fidelity audio with active noise cancellation, 30-hour battery life, and crystal-clear microphone.',
  },
  {
    name: 'Classic Ergonomic Office Chair',
    sku: 'FURN-CHAIR-08',
    price: 349.0,
    currency: 'USD',
    category: 'Home & Kitchen',
    inStock: true,
    imageUrl: 'https://images.unsplash.com/photo-1580481077195-c328a37ea71a?w=600&auto=format&fit=crop&q=80',
    description: 'Breathable mesh back with adjustable lumbar support, 3D armrests, and smooth gliding rollerblade wheels.',
  },
  {
    name: 'Smart Fitness GPS Smartwatch',
    sku: 'TECH-WATCH-44',
    price: 159.5,
    currency: 'USD',
    category: 'Electronics',
    inStock: true,
    imageUrl: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=600&auto=format&fit=crop&q=80',
    description: 'Real-time heart rate, blood oxygen tracking, GPS navigation, and 7-day battery life on a single charge.',
  },
  {
    name: 'Organic Artisanal Roast Coffee (1kg)',
    sku: 'CAFE-ROAST-99',
    price: 24.99,
    currency: 'USD',
    category: 'Food & Beverages',
    inStock: false,
    imageUrl: 'https://images.unsplash.com/photo-1559056199-641a0ac8b55e?w=600&auto=format&fit=crop&q=80',
    description: 'Single-origin Arabica beans roasted in small batches with notes of chocolate, caramel, and citrus.',
  },
];

interface ProductsInventoryViewProps {
  scopedAgentId?: string;
}

export function ProductsInventoryView({ scopedAgentId }: ProductsInventoryViewProps) {
  const { activeWorkspace, products, addProduct, updateProduct, deleteProduct, importProducts, pushToast } = useApp();

  const [searchQuery, setSearchQuery] = useState('');
  const [stockFilter, setStockFilter] = useState<'all' | 'in_stock' | 'out_of_stock'>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [viewMode, setViewMode] = useState<'table' | 'grid'>('table');

  // Modal states
  const [isAddEditModalOpen, setIsAddEditModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [productToDelete, setProductToDelete] = useState<Product | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [previewImageSrc, setPreviewImageSrc] = useState<string | null>(null);
  const [isSeeding, setIsSeeding] = useState(false);

  // Form State for Add / Edit
  const [formName, setFormName] = useState('');
  const [formSku, setFormSku] = useState('');
  const [formPrice, setFormPrice] = useState<number | ''>('');
  const [formCurrency, setFormCurrency] = useState('USD');
  const [formCategory, setFormCategory] = useState('General');
  const [formInStock, setFormInStock] = useState(true);
  const [formImageUrl, setFormImageUrl] = useState('');
  const [formDescription, setFormDescription] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // CSV Import State
  const [csvFile, setCsvFile] = useState<File | null>(null);
  const [csvParsedRows, setCsvParsedRows] = useState<Array<Partial<Product>>>([]);
  const [isImporting, setIsImporting] = useState(false);
  const csvInputRef = useRef<HTMLInputElement>(null);

  // Filter products scoped to agent if needed
  const agentProducts = useMemo(() => {
    return products.filter((p) => {
      if (!scopedAgentId || scopedAgentId === 'all') return true;
      return !p.agentId || p.agentId === 'all' || p.agentId === scopedAgentId;
    });
  }, [products, scopedAgentId]);

  // Distinct categories
  const categoriesList = useMemo(() => {
    const set = new Set<string>();
    agentProducts.forEach((p) => {
      if (p.category?.trim()) set.add(p.category.trim());
    });
    return Array.from(set).sort();
  }, [agentProducts]);

  // Metrics
  const totalCount = agentProducts.length;
  const inStockCount = agentProducts.filter((p) => p.inStock).length;
  const outOfStockCount = agentProducts.filter((p) => !p.inStock).length;
  const withImagesCount = agentProducts.filter((p) => !!p.imageUrl?.trim()).length;

  // Filtered products
  const filteredProducts = useMemo(() => {
    return agentProducts.filter((p) => {
      // Stock filter
      if (stockFilter === 'in_stock' && !p.inStock) return false;
      if (stockFilter === 'out_of_stock' && p.inStock) return false;

      // Category filter
      if (categoryFilter !== 'all' && p.category !== categoryFilter) return false;

      // Search query
      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase().trim();
        const matchName = p.name.toLowerCase().includes(query);
        const matchSku = p.sku?.toLowerCase().includes(query);
        const matchCat = p.category?.toLowerCase().includes(query);
        const matchDesc = p.description?.toLowerCase().includes(query);
        if (!matchName && !matchSku && !matchCat && !matchDesc) return false;
      }

      return true;
    });
  }, [agentProducts, stockFilter, categoryFilter, searchQuery]);

  // Reset form
  const openAddModal = () => {
    setEditingProduct(null);
    setFormName('');
    setFormSku('');
    setFormPrice('');
    setFormCurrency('USD');
    setFormCategory('General');
    setFormInStock(true);
    setFormImageUrl('');
    setFormDescription('');
    setIsAddEditModalOpen(true);
  };

  const openEditModal = (product: Product) => {
    setEditingProduct(product);
    setFormName(product.name);
    setFormSku(product.sku || '');
    setFormPrice(typeof product.price === 'number' ? product.price : '');
    setFormCurrency(product.currency || 'USD');
    setFormCategory(product.category || 'General');
    setFormInStock(product.inStock);
    setFormImageUrl(product.imageUrl || '');
    setFormDescription(product.description || '');
    setIsAddEditModalOpen(true);
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName.trim()) {
      pushToast({ title: 'Product name required', variant: 'error' });
      return;
    }

    setIsSaving(true);
    try {
      const numericPrice = typeof formPrice === 'number' ? formPrice : formPrice ? parseFloat(formPrice) : 0;

      if (editingProduct) {
        await updateProduct(editingProduct.id, {
          name: formName.trim(),
          sku: formSku.trim(),
          price: isNaN(numericPrice) ? 0 : numericPrice,
          currency: formCurrency.trim(),
          category: formCategory.trim(),
          inStock: formInStock,
          imageUrl: formImageUrl.trim(),
          description: formDescription.trim(),
        });
        pushToast({
          title: 'Product updated',
          description: `"${formName.trim()}" has been updated successfully.`,
          variant: 'success',
        });
      } else {
        await addProduct({
          name: formName.trim(),
          sku: formSku.trim(),
          price: isNaN(numericPrice) ? 0 : numericPrice,
          currency: formCurrency.trim(),
          category: formCategory.trim(),
          inStock: formInStock,
          imageUrl: formImageUrl.trim(),
          description: formDescription.trim(),
          agentId: scopedAgentId || 'all',
        });
        pushToast({
          title: 'Product added',
          description: `"${formName.trim()}" is now available in your catalog.`,
          variant: 'success',
        });
      }

      setIsAddEditModalOpen(false);
    } catch (err) {
      pushToast({
        title: 'Failed to save product',
        description: err instanceof Error ? err.message : 'Please try again.',
        variant: 'error',
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleToggleStock = async (product: Product, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      await updateProduct(product.id, { inStock: !product.inStock });
      pushToast({
        title: !product.inStock ? 'Marked In Stock' : 'Marked Out of Stock',
        description: `"${product.name}" stock status updated.`,
        variant: 'success',
      });
    } catch {
      pushToast({ title: 'Failed to update stock status', variant: 'error' });
    }
  };

  const handleDeleteProduct = async () => {
    if (!productToDelete) return;
    setIsDeleting(true);
    try {
      await deleteProduct(productToDelete.id);
      pushToast({
        title: 'Product deleted',
        description: `"${productToDelete.name}" was removed from the catalog.`,
        variant: 'success',
      });
      setProductToDelete(null);
    } catch (err) {
      pushToast({
        title: 'Failed to delete product',
        description: err instanceof Error ? err.message : 'Please try again.',
        variant: 'error',
      });
    } finally {
      setIsDeleting(false);
    }
  };

  // Image Upload Handler (uploads to Firebase Storage or HTTPS hosted store)
  const handleImageFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      pushToast({ title: 'Please select an image file', variant: 'error' }, );
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      pushToast({ title: 'Image must be under 5MB', variant: 'error' });
      return;
    }

    setIsUploadingImage(true);
    try {
      let downloadUrl = '';
      if (activeWorkspace?.id) {
        try {
          const tempId = editingProduct?.id || `prod_${Date.now()}`;
          downloadUrl = await uploadProductImageToStorage(
            activeWorkspace.id,
            tempId,
            file
          );
        } catch {
          // Fall back to canvas compression & HTTPS publishing
        }
      }

      if (!downloadUrl) {
        const reader = new FileReader();
        const dataUrl = await new Promise<string>((resolve, reject) => {
          reader.onload = (ev) => resolve((ev.target?.result as string) || '');
          reader.onerror = reject;
          reader.readAsDataURL(file);
        });
        if (dataUrl) {
          const hostedUrl = await publishProductDataUrlToHostedHttps(
            dataUrl,
            activeWorkspace?.id
          );
          downloadUrl = hostedUrl || dataUrl;
        }
      }

      if (downloadUrl) {
        setFormImageUrl(downloadUrl);
        pushToast({ title: 'Product image uploaded successfully', variant: 'success' });
      } else {
        throw new Error('Failed to upload image.');
      }
    } catch (err) {
      pushToast({
        title: 'Image upload failed',
        description: err instanceof Error ? err.message : 'Try again.',
        variant: 'error',
      });
    } finally {
      setIsUploadingImage(false);
    }
  };

  // CSV Export
  const handleExportCsv = () => {
    if (agentProducts.length === 0) {
      pushToast({ title: 'No products to export', variant: 'error' });
      return;
    }

    const headers = ['Name', 'SKU', 'Price', 'Currency', 'Category', 'InStock', 'ImageUrl', 'Description'];
    const rows = agentProducts.map((p) => [
      `"${p.name.replace(/"/g, '""')}"`,
      `"${(p.sku || '').replace(/"/g, '""')}"`,
      p.price ?? 0,
      `"${p.currency || 'USD'}"`,
      `"${(p.category || 'General').replace(/"/g, '""')}"`,
      p.inStock ? 'true' : 'false',
      `"${(p.imageUrl || '').replace(/"/g, '""')}"`,
      `"${(p.description || '').replace(/"/g, '""')}"`,
    ]);

    const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `products_catalog_${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    pushToast({ title: 'Products exported to CSV', variant: 'success' });
  };

  // Download Sample CSV
  const handleDownloadSampleCsv = () => {
    const sampleHeaders = 'Name,SKU,Price,Currency,Category,InStock,ImageUrl,Description\n';
    const sampleRows = [
      '"Wireless Headphones","AUDIO-01",199.99,"USD","Electronics",true,"https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=600","Active noise cancelling headphones"',
      '"Leather Backpack","BAG-12",89.50,"USD","Accessories",true,"https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=600","Durable waterproof leather pack"',
      '"Ceramic Coffee Mug","HOME-99",18.00,"USD","Home & Kitchen",false,"https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?w=600","Handcrafted 12oz ceramic coffee mug"',
    ].join('\n');

    const blob = new Blob([sampleHeaders + sampleRows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'sample_products_template.csv';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    pushToast({ title: 'Sample CSV downloaded', variant: 'success' });
  };

  // CSV Parsing
  const handleCsvFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setCsvFile(file);

    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target?.result as string;
      if (!text) return;

      const lines = text.split(/\r\n|\n/).filter((l) => l.trim().length > 0);
      if (lines.length < 2) {
        pushToast({ title: 'CSV has no data rows', variant: 'error' });
        return;
      }

      // Parse headers
      const rawHeaders = lines[0].split(',').map((h) => h.replace(/^"|"$/g, '').trim().toLowerCase());
      const nameIdx = rawHeaders.findIndex((h) => h === 'name' || h === 'product name' || h === 'title');
      const skuIdx = rawHeaders.findIndex((h) => h === 'sku' || h === 'code' || h === 'item code');
      const priceIdx = rawHeaders.findIndex((h) => h === 'price' || h === 'cost' || h === 'amount');
      const currencyIdx = rawHeaders.findIndex((h) => h === 'currency');
      const catIdx = rawHeaders.findIndex((h) => h === 'category');
      const stockIdx = rawHeaders.findIndex((h) => h === 'instock' || h === 'in stock' || h === 'stock' || h === 'available');
      const imgIdx = rawHeaders.findIndex((h) => h === 'imageurl' || h === 'image' || h === 'photo' || h === 'img');
      const descIdx = rawHeaders.findIndex((h) => h === 'description' || h === 'desc' || h === 'details');

      if (nameIdx === -1) {
        pushToast({ title: 'CSV must have a "Name" column', variant: 'error' });
        return;
      }

      // Simple CSV split accounting for quotes
      const parseCsvLine = (line: string): string[] => {
        const result: string[] = [];
        let cur = '';
        let insideQuote = false;
        for (let i = 0; i < line.length; i++) {
          const char = line[i];
          if (char === '"' && line[i + 1] === '"') {
            cur += '"';
            i++;
          } else if (char === '"') {
            insideQuote = !insideQuote;
          } else if (char === ',' && !insideQuote) {
            result.push(cur.trim());
            cur = '';
          } else {
            cur += char;
          }
        }
        result.push(cur.trim());
        return result;
      };

      const parsed: Array<Partial<Product>> = [];
      for (let i = 1; i < lines.length; i++) {
        const cols = parseCsvLine(lines[i]);
        const name = cols[nameIdx]?.replace(/^"|"$/g, '').trim();
        if (!name) continue;

        const rawPrice = priceIdx !== -1 ? cols[priceIdx]?.replace(/[$,]/g, '').trim() : '0';
        const price = parseFloat(rawPrice) || 0;
        const sku = skuIdx !== -1 ? cols[skuIdx]?.replace(/^"|"$/g, '').trim() : '';
        const currency = currencyIdx !== -1 ? cols[currencyIdx]?.replace(/^"|"$/g, '').trim() || 'USD' : 'USD';
        const category = catIdx !== -1 ? cols[catIdx]?.replace(/^"|"$/g, '').trim() || 'General' : 'General';
        const rawStock = stockIdx !== -1 ? cols[stockIdx]?.toLowerCase().replace(/^"|"$/g, '').trim() : 'true';
        const inStock = rawStock !== 'false' && rawStock !== '0' && rawStock !== 'no' && rawStock !== 'out of stock';
        const imageUrl = imgIdx !== -1 ? cols[imgIdx]?.replace(/^"|"$/g, '').trim() : '';
        const description = descIdx !== -1 ? cols[descIdx]?.replace(/^"|"$/g, '').trim() : '';

        parsed.push({
          name,
          sku,
          price,
          currency,
          category,
          inStock,
          imageUrl,
          description,
        });
      }

      setCsvParsedRows(parsed);
      pushToast({
        title: `Parsed ${parsed.length} products from CSV`,
        description: 'Review the preview below and click Confirm Import.',
        variant: 'success',
      });
    };
    reader.readAsText(file);
  };

  const handleConfirmImport = async () => {
    if (csvParsedRows.length === 0) return;
    setIsImporting(true);
    try {
      const count = await importProducts(
        csvParsedRows
          .filter((r) => Boolean(r.name?.trim()))
          .map((r) => ({
            ...r,
            name: r.name!.trim(),
            agentId: scopedAgentId || 'all',
          }))
      );
      pushToast({
        title: `Successfully imported ${count} products`,
        description: 'Your product catalog has been updated and indexed.',
        variant: 'success',
      });
      setIsImportModalOpen(false);
      setCsvFile(null);
      setCsvParsedRows([]);
    } catch (err) {
      pushToast({
        title: 'Import failed',
        description: err instanceof Error ? err.message : 'Please check your file and try again.',
        variant: 'error',
      });
    } finally {
      setIsImporting(false);
    }
  };

  // Seed Demo Products
  const handleSeedDemoProducts = async () => {
    setIsSeeding(true);
    try {
      const count = await importProducts(
        SAMPLE_DEMO_PRODUCTS.map((p) => ({
          ...p,
          agentId: scopedAgentId || 'all',
        }))
      );
      pushToast({
        title: `Loaded ${count} sample products`,
        description: 'Sample inventory loaded with images, prices, and SKUs.',
        variant: 'success',
      });
    } catch {
      pushToast({ title: 'Failed to load sample products', variant: 'error' });
    } finally {
      setIsSeeding(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Product Section Banner & Header */}
      <div className="rounded-2xl border border-blue-200 bg-gradient-to-r from-blue-50/80 via-indigo-50/50 to-white p-6 shadow-sm">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-4">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-white p-2.5 shadow-md ring-1 ring-blue-100">
              <img
                src={PRODUCT_ICON_URL}
                alt="Product Catalog"
                width={256}
                height={256}
                className="h-9 w-9 object-contain"
              />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-2xl font-bold text-gray-900 tracking-tight">Products &amp; Inventory</h2>
                <span className="inline-flex items-center gap-1 rounded-full bg-blue-100 px-2.5 py-0.5 text-xs font-semibold text-blue-700">
                  <Sparkles className="h-3 w-3" />
                  Visual Search Ready
                </span>
              </div>
              <p className="mt-1 text-sm text-gray-600 max-w-2xl">
                Add and manage your product catalog with pricing, SKU, photos, and stock status. Chatbots can visually search items, quote exact pricing, and send product photos in WhatsApp, Google Chat, and website chats.
              </p>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center gap-2 sm:shrink-0">
            <button
              type="button"
              onClick={handleExportCsv}
              disabled={agentProducts.length === 0}
              className="inline-flex items-center gap-1.5 rounded-xl border border-gray-300 bg-white px-3.5 py-2 text-sm font-semibold text-gray-700 shadow-sm transition hover:bg-gray-50 disabled:opacity-50"
              title="Export products to CSV"
            >
              <Download className="h-4 w-4 text-gray-500" />
              <span>Export CSV</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setCsvFile(null);
                setCsvParsedRows([]);
                setIsImportModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-gray-300 bg-white px-3.5 py-2 text-sm font-semibold text-gray-700 shadow-sm transition hover:bg-gray-50"
              title="Import products from spreadsheet"
            >
              <FileSpreadsheet className="h-4 w-4 text-emerald-600" />
              <span>Import CSV</span>
            </button>

            <button
              type="button"
              onClick={openAddModal}
              className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
            >
              <Plus className="h-4 w-4 stroke-[2.5]" />
              <span>Add Product</span>
            </button>
          </div>
        </div>
      </div>

      {/* Stat Cards Grid */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        {/* Total Products */}
        <button
          type="button"
          onClick={() => {
            setStockFilter('all');
            setCategoryFilter('all');
          }}
          className={`relative text-left transition-all duration-200 rounded-xl p-5 hover:shadow-md ${
            stockFilter === 'all'
              ? 'bg-blue-50/70 shadow-sm ring-2 ring-blue-500'
              : 'bg-white shadow-sm ring-1 ring-gray-200 hover:bg-gray-50'
          }`}
        >
          <div className="flex items-center gap-4">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-500 text-white shadow-sm">
              <Package className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-gray-500">Total Products</p>
              <p className="mt-1 text-2xl font-bold text-gray-900">{totalCount}</p>
            </div>
          </div>
        </button>

        {/* In Stock */}
        <button
          type="button"
          onClick={() => setStockFilter('in_stock')}
          className={`relative text-left transition-all duration-200 rounded-xl p-5 hover:shadow-md ${
            stockFilter === 'in_stock'
              ? 'bg-emerald-50/70 shadow-sm ring-2 ring-emerald-500'
              : 'bg-white shadow-sm ring-1 ring-gray-200 hover:bg-gray-50'
          }`}
        >
          <div className="flex items-center gap-4">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-500 text-white shadow-sm">
              <CheckCircle2 className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-gray-500">In Stock</p>
              <p className="mt-1 text-2xl font-bold text-emerald-700">{inStockCount}</p>
            </div>
          </div>
        </button>

        {/* Out of Stock */}
        <button
          type="button"
          onClick={() => setStockFilter('out_of_stock')}
          className={`relative text-left transition-all duration-200 rounded-xl p-5 hover:shadow-md ${
            stockFilter === 'out_of_stock'
              ? 'bg-rose-50/70 shadow-sm ring-2 ring-rose-500'
              : 'bg-white shadow-sm ring-1 ring-gray-200 hover:bg-gray-50'
          }`}
        >
          <div className="flex items-center gap-4">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-500 text-white shadow-sm">
              <XCircle className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-gray-500">Out of Stock</p>
              <p className="mt-1 text-2xl font-bold text-rose-700">{outOfStockCount}</p>
            </div>
          </div>
        </button>

        {/* With Images */}
        <div className="relative text-left rounded-xl p-5 bg-white shadow-sm ring-1 ring-gray-200">
          <div className="flex items-center gap-4">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-violet-500 text-white shadow-sm">
              <ImageIcon className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-gray-500">With Photos</p>
              <p className="mt-1 text-2xl font-bold text-gray-900">{withImagesCount}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col gap-4 rounded-xl border border-gray-200 bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-1 flex-col gap-3 sm:flex-row sm:items-center">
          {/* Search Input */}
          <div className="relative flex-1 max-w-md">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              placeholder="Search products by name, SKU, or category..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full rounded-lg border border-gray-300 bg-white py-2 pl-9 pr-3 text-sm placeholder:text-gray-400 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          {/* Stock Filter Pills */}
          <div className="inline-flex rounded-lg border border-gray-200 bg-gray-50 p-1 text-xs font-semibold">
            <button
              type="button"
              onClick={() => setStockFilter('all')}
              className={`rounded-md px-3 py-1.5 transition ${
                stockFilter === 'all'
                  ? 'bg-white text-gray-900 shadow-sm font-bold'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              All ({totalCount})
            </button>
            <button
              type="button"
              onClick={() => setStockFilter('in_stock')}
              className={`rounded-md px-3 py-1.5 transition ${
                stockFilter === 'in_stock'
                  ? 'bg-white text-emerald-700 shadow-sm font-bold'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              In Stock ({inStockCount})
            </button>
            <button
              type="button"
              onClick={() => setStockFilter('out_of_stock')}
              className={`rounded-md px-3 py-1.5 transition ${
                stockFilter === 'out_of_stock'
                  ? 'bg-white text-rose-700 shadow-sm font-bold'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              Out of Stock ({outOfStockCount})
            </button>
          </div>

          {/* Category Dropdown */}
          {categoriesList.length > 0 && (
            <div className="flex items-center gap-2">
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="rounded-lg border border-gray-300 bg-white py-2 pl-3 pr-8 text-xs font-semibold text-gray-700 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
              >
                <option value="all">All Categories ({categoriesList.length})</option>
                {categoriesList.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        {/* View mode toggle (Table / Grid) */}
        <div className="flex items-center gap-1 border-t pt-3 sm:border-t-0 sm:pt-0">
          <button
            type="button"
            onClick={() => setViewMode('table')}
            className={`rounded-lg p-2 transition ${
              viewMode === 'table' ? 'bg-blue-100 text-blue-700' : 'text-gray-400 hover:bg-gray-100 hover:text-gray-600'
            }`}
            title="Table View"
          >
            <List className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setViewMode('grid')}
            className={`rounded-lg p-2 transition ${
              viewMode === 'grid' ? 'bg-blue-100 text-blue-700' : 'text-gray-400 hover:bg-gray-100 hover:text-gray-600'
            }`}
            title="Grid View"
          >
            <Grid className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Main Content Area: Products List / Empty State */}
      {filteredProducts.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-gray-300 bg-white py-16 px-6 text-center shadow-sm">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-50 p-3 shadow-inner">
            <img
              src={PRODUCT_ICON_URL}
              alt="Empty Products"
              width={256}
              height={256}
              className="h-10 w-10 object-contain opacity-75"
            />
          </div>
          <h3 className="mt-4 text-lg font-semibold text-gray-900">
            {searchQuery || stockFilter !== 'all' || categoryFilter !== 'all'
              ? 'No matching products found'
              : 'No products in catalog yet'}
          </h3>
          <p className="mt-1.5 text-sm text-gray-500 max-w-md">
            {searchQuery || stockFilter !== 'all' || categoryFilter !== 'all'
              ? 'Try adjusting your search query, clearing filters, or adding a new product.'
              : 'Add your first product or import from a spreadsheet to enable AI chatbots to quote prices and share product photos.'}
          </p>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            {searchQuery || stockFilter !== 'all' || categoryFilter !== 'all' ? (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setStockFilter('all');
                  setCategoryFilter('all');
                }}
                className="rounded-xl border border-gray-300 bg-white px-4 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50 shadow-sm"
              >
                Clear Filters
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={openAddModal}
                  className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-500"
                >
                  <Plus className="h-4 w-4 stroke-[2.5]" />
                  <span>Add First Product</span>
                </button>

                <button
                  type="button"
                  onClick={() => setIsImportModalOpen(true)}
                  className="inline-flex items-center gap-2 rounded-xl border border-gray-300 bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 shadow-sm transition hover:bg-gray-50"
                >
                  <FileSpreadsheet className="h-4 w-4 text-emerald-600" />
                  <span>Import via CSV</span>
                </button>

                <button
                  type="button"
                  onClick={handleSeedDemoProducts}
                  disabled={isSeeding}
                  className="inline-flex items-center gap-2 rounded-xl border border-indigo-200 bg-indigo-50/70 px-4 py-2.5 text-sm font-semibold text-indigo-700 shadow-sm transition hover:bg-indigo-100 disabled:opacity-50"
                >
                  <Sparkles className="h-4 w-4 text-indigo-600" />
                  <span>{isSeeding ? 'Loading Sample...' : 'Load Sample Products'}</span>
                </button>
              </>
            )}
          </div>
        </div>
      ) : viewMode === 'table' ? (
        /* TABLE VIEW */
        <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200 text-left">
              <thead className="bg-gray-50 text-xs font-semibold uppercase tracking-wider text-gray-500">
                <tr>
                  <th scope="col" className="px-5 py-3.5">
                    Product
                  </th>
                  <th scope="col" className="px-4 py-3.5">
                    SKU
                  </th>
                  <th scope="col" className="px-4 py-3.5">
                    Category
                  </th>
                  <th scope="col" className="px-4 py-3.5">
                    Price
                  </th>
                  <th scope="col" className="px-4 py-3.5">
                    Status
                  </th>
                  <th scope="col" className="px-4 py-3.5 text-right">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 text-sm">
                {filteredProducts.map((product) => (
                  <tr key={product.id} className="transition-colors hover:bg-gray-50/80">
                    {/* Thumbnail & Name */}
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        <button
                          type="button"
                          onClick={() => product.imageUrl && setPreviewImageSrc(product.imageUrl)}
                          className={`relative flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-gray-200 bg-gray-50 transition hover:ring-2 hover:ring-blue-400 ${
                            product.imageUrl ? 'cursor-pointer' : 'cursor-default'
                          }`}
                          title={product.imageUrl ? 'Click to preview full image' : 'No image uploaded'}
                        >
                          {product.imageUrl ? (
                            <img
                              src={product.imageUrl}
                              alt={product.name}
                              className="h-full w-full object-cover"
                              onError={(e) => {
                                // Fallback if image fails to load
                                (e.target as HTMLElement).style.display = 'none';
                              }}
                            />
                          ) : (
                            <Package className="h-6 w-6 text-gray-400" />
                          )}
                        </button>
                        <div className="min-w-0 flex-1">
                          <p className="font-semibold text-gray-900 truncate" title={product.name}>
                            {product.name}
                          </p>
                          {product.description && (
                            <p className="text-xs text-gray-500 line-clamp-1 mt-0.5" title={product.description}>
                              {product.description}
                            </p>
                          )}
                        </div>
                      </div>
                    </td>

                    {/* SKU */}
                    <td className="px-4 py-3.5 font-mono text-xs text-gray-600">
                      {product.sku ? (
                        <span className="rounded bg-gray-100 px-2 py-0.5 font-medium">{product.sku}</span>
                      ) : (
                        <span className="text-gray-400 italic">None</span>
                      )}
                    </td>

                    {/* Category */}
                    <td className="px-4 py-3.5">
                      <span className="inline-flex items-center gap-1 rounded-full bg-gray-100 px-2.5 py-0.5 text-xs font-medium text-gray-700">
                        <Tag className="h-3 w-3 text-gray-400" />
                        {product.category || 'General'}
                      </span>
                    </td>

                    {/* Price */}
                    <td className="px-4 py-3.5 font-semibold text-gray-900">
                      {typeof product.price === 'number'
                        ? `${product.currency || '$'}${product.price.toFixed(2)}`
                        : '$0.00'}
                    </td>

                    {/* In Stock Status Button */}
                    <td className="px-4 py-3.5">
                      <button
                        type="button"
                        onClick={(e) => handleToggleStock(product, e)}
                        className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold transition cursor-pointer hover:opacity-80 ${
                          product.inStock
                            ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-600/20'
                            : 'bg-rose-50 text-rose-700 ring-1 ring-rose-600/20'
                        }`}
                        title="Click to toggle stock status"
                      >
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${product.inStock ? 'bg-emerald-500' : 'bg-rose-500'}`}
                        />
                        {product.inStock ? 'In Stock' : 'Out of Stock'}
                      </button>
                    </td>

                    {/* Actions */}
                    <td className="px-4 py-3.5 text-right whitespace-nowrap">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => openEditModal(product)}
                          className="rounded-lg p-1.5 text-gray-400 transition hover:bg-gray-100 hover:text-blue-600"
                          title="Edit Product"
                        >
                          <Edit2 className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setProductToDelete(product)}
                          className="rounded-lg p-1.5 text-gray-400 transition hover:bg-rose-50 hover:text-rose-600"
                          title="Delete Product"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        /* GRID VIEW */
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
          {filteredProducts.map((product) => (
            <div
              key={product.id}
              className="group flex flex-col justify-between overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm transition hover:shadow-md hover:border-blue-200"
            >
              {/* Product Image Cover */}
              <div className="relative aspect-video w-full overflow-hidden bg-gray-100">
                {product.imageUrl ? (
                  <img
                    src={product.imageUrl}
                    alt={product.name}
                    className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center bg-gray-50 text-gray-300">
                    <Package className="h-10 w-10" />
                  </div>
                )}
                {/* Stock badge overlay */}
                <button
                  type="button"
                  onClick={(e) => handleToggleStock(product, e)}
                  className={`absolute top-2.5 right-2.5 inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold shadow-sm backdrop-blur-md transition ${
                    product.inStock
                      ? 'bg-emerald-500/90 text-white hover:bg-emerald-600'
                      : 'bg-rose-500/90 text-white hover:bg-rose-600'
                  }`}
                  title="Click to toggle stock status"
                >
                  <span className="h-1.5 w-1.5 rounded-full bg-white" />
                  {product.inStock ? 'In Stock' : 'Out of Stock'}
                </button>
              </div>

              {/* Card Details */}
              <div className="flex flex-1 flex-col p-4">
                <div className="flex items-center justify-between text-xs text-gray-500">
                  <span className="inline-flex items-center gap-1 rounded bg-gray-100 px-2 py-0.5 font-medium">
                    {product.category || 'General'}
                  </span>
                  {product.sku && <span className="font-mono text-gray-400">SKU: {product.sku}</span>}
                </div>

                <h4 className="mt-2 font-semibold text-gray-900 line-clamp-1" title={product.name}>
                  {product.name}
                </h4>

                {product.description && (
                  <p className="mt-1 text-xs text-gray-500 line-clamp-2" title={product.description}>
                    {product.description}
                  </p>
                )}

                <div className="mt-4 flex items-center justify-between pt-3 border-t border-gray-100">
                  <span className="text-lg font-bold text-gray-900">
                    {typeof product.price === 'number'
                      ? `${product.currency || '$'}${product.price.toFixed(2)}`
                      : '$0.00'}
                  </span>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => openEditModal(product)}
                      className="rounded-lg p-1.5 text-gray-400 transition hover:bg-gray-100 hover:text-blue-600"
                      title="Edit Product"
                    >
                      <Edit2 className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setProductToDelete(product)}
                      className="rounded-lg p-1.5 text-gray-400 transition hover:bg-rose-50 hover:text-rose-600"
                      title="Delete Product"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ADD / EDIT PRODUCT MODAL */}
      {isAddEditModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in duration-150">
          <div className="relative w-full max-w-lg rounded-2xl bg-white shadow-2xl ring-1 ring-gray-900/10 overflow-hidden">
            {/* Header */}
            <div className="flex items-center justify-between border-b border-gray-100 px-6 py-4">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 p-2">
                  <img
                    src={PRODUCT_ICON_URL}
                    alt="Product"
                    width={256}
                    height={256}
                    className="h-6 w-6 object-contain"
                  />
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-gray-900">
                    {editingProduct ? 'Edit Product' : 'Add New Product'}
                  </h3>
                  <p className="text-xs text-gray-500">
                    {editingProduct
                      ? 'Update product details and pricing'
                      : 'Catalog item for AI voice and text search'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsAddEditModalOpen(false)}
                className="rounded-lg p-1.5 text-gray-400 hover:bg-gray-100 hover:text-gray-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Form */}
            <form onSubmit={handleSaveProduct} className="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
              {/* Product Name */}
              <div>
                <label className="block text-xs font-semibold text-gray-700 uppercase tracking-wider">
                  Product Name <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Ergonomic Office Chair"
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  className="mt-1 block w-full rounded-xl border border-gray-300 bg-white px-3.5 py-2.5 text-sm placeholder:text-gray-400 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
              </div>

              {/* Price & Currency */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 uppercase tracking-wider">
                    Price
                  </label>
                  <div className="relative mt-1">
                    <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-gray-500">
                      $
                    </span>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      placeholder="0.00"
                      value={formPrice}
                      onChange={(e) => setFormPrice(e.target.value === '' ? '' : parseFloat(e.target.value))}
                      className="block w-full rounded-xl border border-gray-300 bg-white py-2.5 pl-7 pr-3 text-sm placeholder:text-gray-400 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 uppercase tracking-wider">
                    Currency
                  </label>
                  <select
                    value={formCurrency}
                    onChange={(e) => setFormCurrency(e.target.value)}
                    className="mt-1 block w-full rounded-xl border border-gray-300 bg-white px-3 py-2.5 text-sm text-gray-700 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                  >
                    <option value="USD">USD ($)</option>
                    <option value="EUR">EUR (€)</option>
                    <option value="GBP">GBP (£)</option>
                    <option value="CAD">CAD ($)</option>
                    <option value="AUD">AUD ($)</option>
                    <option value="JPY">JPY (¥)</option>
                  </select>
                </div>
              </div>

              {/* SKU & Category */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 uppercase tracking-wider">
                    SKU / Code
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. FURN-CHAIR-01"
                    value={formSku}
                    onChange={(e) => setFormSku(e.target.value)}
                    className="mt-1 block w-full rounded-xl border border-gray-300 bg-white px-3.5 py-2.5 text-sm font-mono placeholder:text-gray-400 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 uppercase tracking-wider">
                    Category
                  </label>
                  <input
                    type="text"
                    list="category-suggestions"
                    placeholder="e.g. Electronics"
                    value={formCategory}
                    onChange={(e) => setFormCategory(e.target.value)}
                    className="mt-1 block w-full rounded-xl border border-gray-300 bg-white px-3.5 py-2.5 text-sm placeholder:text-gray-400 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                  />
                  <datalist id="category-suggestions">
                    {POPULAR_CATEGORIES.map((c) => (
                      <option key={c} value={c} />
                    ))}
                  </datalist>
                </div>
              </div>

              {/* Stock Status Toggle */}
              <div className="flex items-center justify-between rounded-xl border border-gray-200 bg-gray-50/50 p-3">
                <div>
                  <p className="text-sm font-semibold text-gray-900">Inventory Status</p>
                  <p className="text-xs text-gray-500">
                    {formInStock ? 'Item is available in stock for customers' : 'Item is currently sold out'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setFormInStock(!formInStock)}
                  className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                    formInStock ? 'bg-emerald-600' : 'bg-gray-300'
                  }`}
                >
                  <span
                    className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                      formInStock ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>

              {/* Product Photo */}
              <div>
                <label className="block text-xs font-semibold text-gray-700 uppercase tracking-wider">
                  Product Photo URL or Upload
                </label>
                <div className="mt-1 flex gap-2">
                  <input
                    type="url"
                    placeholder="https://example.com/product-photo.jpg"
                    value={formImageUrl}
                    onChange={(e) => setFormImageUrl(e.target.value)}
                    className="block flex-1 rounded-xl border border-gray-300 bg-white px-3.5 py-2 text-sm placeholder:text-gray-400 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                  />
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleImageFileChange}
                    className="hidden"
                  />
                  <button
                    type="button"
                    disabled={isUploadingImage}
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-gray-300 bg-white px-3 py-2 text-xs font-semibold text-gray-700 shadow-sm transition hover:bg-gray-50 disabled:opacity-60"
                  >
                    <Upload className="h-4 w-4" />
                    <span>{isUploadingImage ? 'Uploading...' : 'Upload'}</span>
                  </button>
                </div>
                <p className="mt-1 text-[11px] text-gray-500">
                  Uploaded photos and public https:// URLs can be sent in both the web widget and Google Chat.
                </p>

                {/* Image Preview */}
                {formImageUrl && (
                  <div className="mt-3 relative flex items-center gap-3 rounded-xl border border-gray-200 bg-gray-50 p-2">
                    <img
                      src={formImageUrl}
                      alt="Preview"
                      className="h-14 w-14 rounded-lg object-cover ring-1 ring-gray-200"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-semibold text-gray-900">Image attached</p>
                      <p className="text-xs text-gray-500 truncate">{formImageUrl}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setFormImageUrl('')}
                      className="p-1 text-gray-400 hover:text-rose-600 rounded"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                )}
              </div>

              {/* Description */}
              <div>
                <label className="block text-xs font-semibold text-gray-700 uppercase tracking-wider">
                  Description &amp; Specifications
                </label>
                <textarea
                  rows={3}
                  placeholder="Key features, dimensions, compatibility, and details the AI assistant can reference in customer conversations..."
                  value={formDescription}
                  onChange={(e) => setFormDescription(e.target.value)}
                  className="mt-1 block w-full rounded-xl border border-gray-300 bg-white px-3.5 py-2 text-sm placeholder:text-gray-400 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
              </div>

              {/* Submit Buttons */}
              <div className="flex items-center justify-end gap-3 pt-4 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => setIsAddEditModalOpen(false)}
                  className="rounded-xl border border-gray-300 bg-white px-4 py-2 text-sm font-semibold text-gray-700 shadow-sm hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2 text-sm font-semibold text-white shadow-sm hover:bg-blue-500 disabled:opacity-50"
                >
                  {isSaving ? 'Saving...' : editingProduct ? 'Update Product' : 'Add Product'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* CSV IMPORT MODAL */}
      {isImportModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in duration-150">
          <div className="relative w-full max-w-2xl rounded-2xl bg-white shadow-2xl ring-1 ring-gray-900/10 overflow-hidden">
            {/* Header */}
            <div className="flex items-center justify-between border-b border-gray-100 px-6 py-4">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 p-2">
                  <FileSpreadsheet className="h-6 w-6 text-emerald-600" />
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-gray-900">Import Products from CSV</h3>
                  <p className="text-xs text-gray-500">Upload a spreadsheet containing your products and inventory</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsImportModalOpen(false)}
                className="rounded-lg p-1.5 text-gray-400 hover:bg-gray-100 hover:text-gray-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="p-6 space-y-5">
              {/* Dropzone */}
              <div
                onClick={() => csvInputRef.current?.click()}
                className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-gray-300 bg-gray-50/50 p-8 text-center cursor-pointer transition hover:border-emerald-500 hover:bg-emerald-50/20"
              >
                <input
                  ref={csvInputRef}
                  type="file"
                  accept=".csv"
                  onChange={handleCsvFileSelect}
                  className="hidden"
                />
                <FileSpreadsheet className="h-10 w-10 text-emerald-600" />
                <p className="mt-2 text-sm font-semibold text-gray-900">
                  {csvFile ? csvFile.name : 'Click to select CSV file'}
                </p>
                <p className="text-xs text-gray-500 mt-1">Supported columns: Name, SKU, Price, Category, InStock, ImageUrl, Description</p>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleDownloadSampleCsv();
                  }}
                  className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 hover:text-blue-700"
                >
                  <Download className="h-3.5 w-3.5" />
                  Download Sample CSV Template
                </button>
              </div>

              {/* Preview Rows */}
              {csvParsedRows.length > 0 && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-semibold text-gray-700 uppercase tracking-wider">
                      Preview ({csvParsedRows.length} items ready to import)
                    </p>
                    <span className="text-xs text-emerald-600 font-semibold">Columns matched</span>
                  </div>
                  <div className="max-h-48 overflow-y-auto rounded-xl border border-gray-200">
                    <table className="min-w-full divide-y divide-gray-200 text-xs">
                      <thead className="bg-gray-50 text-gray-500 font-medium text-left">
                        <tr>
                          <th className="px-3 py-2">Name</th>
                          <th className="px-3 py-2">SKU</th>
                          <th className="px-3 py-2">Price</th>
                          <th className="px-3 py-2">Category</th>
                          <th className="px-3 py-2">Stock</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100 text-gray-700">
                        {csvParsedRows.slice(0, 5).map((row, i) => (
                          <tr key={i}>
                            <td className="px-3 py-2 font-medium text-gray-900">{row.name}</td>
                            <td className="px-3 py-2 font-mono text-gray-500">{row.sku || '-'}</td>
                            <td className="px-3 py-2">${row.price?.toFixed(2) || '0.00'}</td>
                            <td className="px-3 py-2">{row.category || 'General'}</td>
                            <td className="px-3 py-2">
                              <span
                                className={`inline-block px-1.5 py-0.5 rounded text-[10px] font-bold ${
                                  row.inStock ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'
                                }`}
                              >
                                {row.inStock ? 'In Stock' : 'Out'}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  {csvParsedRows.length > 5 && (
                    <p className="text-[11px] text-gray-400 italic">
                      + {csvParsedRows.length - 5} more items will be imported
                    </p>
                  )}
                </div>
              )}

              {/* Actions */}
              <div className="flex items-center justify-end gap-3 pt-3 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => setIsImportModalOpen(false)}
                  className="rounded-xl border border-gray-300 bg-white px-4 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={csvParsedRows.length === 0 || isImporting}
                  onClick={handleConfirmImport}
                  className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2 text-sm font-semibold text-white shadow-sm hover:bg-emerald-500 disabled:opacity-50"
                >
                  {isImporting ? 'Importing...' : `Confirm Import (${csvParsedRows.length})`}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* FULL IMAGE LIGHTBOX MODAL */}
      {previewImageSrc && (
        <div
          onClick={() => setPreviewImageSrc(null)}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in"
        >
          <div className="relative max-w-3xl overflow-hidden rounded-2xl bg-black p-2 shadow-2xl">
            <button
              type="button"
              onClick={() => setPreviewImageSrc(null)}
              className="absolute top-4 right-4 rounded-full bg-black/60 p-2 text-white hover:bg-black"
            >
              <X className="h-5 w-5" />
            </button>
            <img src={previewImageSrc} alt="Preview" className="max-h-[85vh] w-auto rounded-xl object-contain" />
          </div>
        </div>
      )}

      {/* CONFIRM DELETE DIALOG */}
      <ConfirmDialog
        open={!!productToDelete}
        title="Delete Product"
        description={`Are you sure you want to delete "${productToDelete?.name}"? This product will be removed from your catalog and voice chatbot recommendations.`}
        confirmLabel={isDeleting ? 'Deleting...' : 'Delete Product'}
        destructive
        loading={isDeleting}
        onConfirm={handleDeleteProduct}
        onCancel={() => setProductToDelete(null)}
      />
    </div>
  );
}
