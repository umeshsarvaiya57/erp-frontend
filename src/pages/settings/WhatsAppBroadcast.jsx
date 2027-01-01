import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Megaphone,
  Send,
  Upload,
  X,
  Users,
  Package,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Clock,
  StopCircle,
  Eye,
  RefreshCw,
  ShieldCheck,
  Search,
  Check,
  Plus,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  Tag,
  Boxes,
  PenLine,
  Image as ImageIcon,
  CheckCheck,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { whatsappApi } from '../../api/whatsappApi';
import { productApi } from '../../api/productApi';
import { useAuth } from '../../hooks/useAuth';
import { useDebounce } from '../../hooks/useDebounce';
import { resolveAssetUrl, formatCurrency } from '../../utils/formatters';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Modal } from '../../components/ui/Modal';
import { TextField } from '../../components/ui/TextField';
import { TableEmptyRow } from '../../components/ui/Table';
import { Pagination } from '../../components/ui/Pagination';
import { ActionIconButton } from '../../components/ui/ActionIconButton';
import { toast } from '../../components/ui/toast/toastService';

const MAX_IMAGES = 5;
const MAX_PRODUCTS = 15;

const TEMPLATES = [
  { key: 'NEW_PRODUCT', label: 'New Product', desc: 'Launch alert', icon: Sparkles },
  { key: 'NEW_STOCK', label: 'New Stock', desc: 'Restock update', icon: Boxes },
  { key: 'OFFER', label: 'Special Offer', desc: 'Deal / discount', icon: Tag },
  { key: 'CUSTOM', label: 'Custom', desc: 'Freeform note', icon: PenLine },
];

const buildMultiProductMessage = (templateType, selectedProducts, shopName) => {
  const store = shopName || 'Our Store';

  if (!Array.isArray(selectedProducts) || selectedProducts.length === 0) {
    if (templateType === 'NEW_STOCK') {
      return `Hello {{customerName}},\n\n*Fresh Stock Arrived at ${store}!*\n\nLatest items are now available. Reply to this message to reserve yours today.\n\nThank you,\n*${store}*\n_Reply STOP to opt out._`;
    }
    if (templateType === 'OFFER') {
      return `Hello {{customerName}},\n\n*Special Offer at ${store}!*\n\nExciting discounts available for a limited time. Visit us soon!\n\nThank you,\n*${store}*\n_Reply STOP to opt out._`;
    }
    if (templateType === 'CUSTOM') {
      return `Hello {{customerName}},\n\nUpdate from *${store}*:\n\n`;
    }
    return `Hello {{customerName}},\n\n*New Products Available at ${store}!*\n\nVisit our store or reply to this message for price and availability.\n\nThank you,\n*${store}*\n_Reply STOP to opt out._`;
  }

  const headerMap = {
    NEW_PRODUCT: selectedProducts.length === 1 ? '*New Product Available!*' : `*${selectedProducts.length} New Products Available!*`,
    NEW_STOCK: selectedProducts.length === 1 ? '*Back in Stock / New Stock Arrived!*' : `*Fresh Stock Arrived (${selectedProducts.length} Items)!*`,
    OFFER: selectedProducts.length === 1 ? '*Special Offer Available!*' : `*Special Offers on ${selectedProducts.length} Items!*`,
    CUSTOM: `*Featured Items from ${store}:*`,
  };

  const productBlocks = selectedProducts.map((product, idx) => {
    const prefix = selectedProducts.length > 1 ? `${idx + 1}. ` : '';
    const mrpPart = product.mrp && product.mrp > product.sellingPrice ? ` (MRP: ₹${formatCurrency(product.mrp)})` : '';
    const lines = [
      `${prefix}*${product.name}*`,
      `   Price: ₹${formatCurrency(product.sellingPrice)}${mrpPart}`,
      `   Stock: ${product.quantity ?? 0} ${product.unit || 'PCS'}${product.sku ? ` | SKU: ${product.sku}` : ''}`,
    ];
    if (selectedProducts.length <= 2 && product.description?.trim()) {
      lines.push(`   ${product.description.trim()}`);
    }
    return lines.join('\n');
  });

  const ctaLine =
    templateType === 'OFFER'
      ? 'Limited stock — reply now to book yours!'
      : 'Reply to this message for more details or to place your order.';

  return `Hello {{customerName}},\n\n${headerMap[templateType] || headerMap.NEW_PRODUCT}\n\n${productBlocks.join('\n\n')}\n\n${ctaLine}\n\nThank you,\n*${store}*\n_Reply STOP to opt out._`;
};

const getStatusBadgeVariant = (status) => {
  if (status === 'COMPLETED') return 'success';
  if (status === 'SENDING' || status === 'QUEUED') return 'warning';
  if (status === 'FAILED') return 'danger';
  return 'neutral';
};

// Lightweight formatter for *bold* and _italic_ inside the WhatsApp preview bubble
const renderFormattedPreview = (text) => {
  const parts = String(text || '').split(/(\*[^*\n]+\*|_[^_\n]+_)/g);
  return parts.map((part, i) => {
    if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
      return <strong key={i} className="font-bold">{part.slice(1, -1)}</strong>;
    }
    if (part.startsWith('_') && part.endsWith('_') && part.length > 2) {
      return <em key={i} className="italic text-slate-600">{part.slice(1, -1)}</em>;
    }
    return <React.Fragment key={i}>{part}</React.Fragment>;
  });
};

export const WhatsAppBroadcast = () => {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [searchParams] = useSearchParams();
  const preselectedProductId = searchParams.get('productId') || '';
  const fileInputRef = useRef(null);
  const prefillAppliedRef = useRef(false);
  const mediaGalleryRef = useRef([]);

  const shopName = user?.business?.name || 'Our Store';

  const [templateType, setTemplateType] = useState('NEW_PRODUCT');
  const [title, setTitle] = useState('');
  const [productSearch, setProductSearch] = useState('');
  const [selectedProducts, setSelectedProducts] = useState([]);
  const [message, setMessage] = useState(() => buildMultiProductMessage('NEW_PRODUCT', [], shopName));
  const [messageManuallyEdited, setMessageManuallyEdited] = useState(false);

  // Unified gallery: { id, source: 'product' | 'upload', url?, file?, previewUrl, label? }
  const [mediaItems, setMediaItems] = useState([]);
  const [isDragging, setIsDragging] = useState(false);

  const [audienceType, setAudienceType] = useState('ALL');
  const [customerSearch, setCustomerSearch] = useState('');
  const debouncedCustomerSearch = useDebounce(customerSearch, 250);
  const [selectedCustomerIds, setSelectedCustomerIds] = useState([]);

  const [isConfirmOpen, setIsConfirmOpen] = useState(false);
  const [activeCampaignId, setActiveCampaignId] = useState(null);
  const [detailCampaignId, setDetailCampaignId] = useState(null);

  mediaGalleryRef.current = mediaItems;

  // Cleanup all created blob preview URLs on unmount only
  useEffect(() => {
    return () => {
      for (const item of mediaGalleryRef.current) {
        if (item.source === 'upload' && item.previewUrl?.startsWith('blob:')) {
          URL.revokeObjectURL(item.previewUrl);
        }
      }
    };
  }, []);

  // WhatsApp connection status (shares cache with Settings; no unnecessary 15s polling)
  const { data: waStatus } = useQuery({
    queryKey: ['whatsapp-status'],
    queryFn: async () => (await whatsappApi.getStatus()).data,
    staleTime: 30000,
    refetchIntervalInBackground: false,
  });

  // Catalog products
  const { data: products = [], isLoading: isProductsLoading } = useQuery({
    queryKey: ['broadcast-products'],
    queryFn: async () => {
      const res = await productApi.getProducts({ page: 1, limit: 100 });
      return res.data || [];
    },
  });

  // Audience query
  const audienceParams = useMemo(
    () => ({
      audienceType: audienceType === 'SELECTED' ? 'ALL' : audienceType,
      search: audienceType === 'SELECTED' ? debouncedCustomerSearch : '',
      includeList: audienceType === 'SELECTED' ? 'true' : 'false',
    }),
    [audienceType, debouncedCustomerSearch]
  );

  const { data: audienceData, isFetching: isAudienceLoading } = useQuery({
    queryKey: ['whatsapp-broadcast-audience', audienceParams],
    queryFn: async () => (await whatsappApi.getBroadcastAudience(audienceParams)).data,
  });

  // Broadcast history (avoid double-polling when activeCampaign detail is already polling)
  const [historyPage, setHistoryPage] = useState(1);
  const { data: broadcastsRes, refetch: refetchBroadcasts } = useQuery({
    queryKey: ['whatsapp-broadcasts', historyPage],
    queryFn: () => whatsappApi.getBroadcasts({ page: historyPage, limit: 10 }),
    refetchInterval: (query) => {
      if (activeCampaignId) return false;
      const list = query.state.data?.data || [];
      return list.some((c) => c.status === 'QUEUED' || c.status === 'SENDING') ? 5000 : false;
    },
    refetchIntervalInBackground: false,
  });

  const campaigns = broadcastsRes?.data || [];
  const broadcastsPagination = broadcastsRes?.pagination || { page: 1, limit: 10, total: 0, totalPages: 1 };
  const dailyUsage = broadcastsRes?.dailyUsage || audienceData?.dailyUsage || { sentLast24h: 0, limit: 200, remaining: 200 };

  // Detect active running campaign
  useEffect(() => {
    const running = campaigns.find((c) => c.status === 'QUEUED' || c.status === 'SENDING');
    if (running) {
      setActiveCampaignId(running._id);
    } else if (activeCampaignId) {
      const found = campaigns.find((c) => c._id === activeCampaignId);
      if (found && found.status !== 'QUEUED' && found.status !== 'SENDING') {
        setActiveCampaignId(null);
      }
    }
  }, [campaigns, activeCampaignId]);

  const { data: activeCampaign } = useQuery({
    queryKey: ['whatsapp-broadcast-detail', activeCampaignId],
    queryFn: async () => (await whatsappApi.getBroadcastById(activeCampaignId)).data,
    enabled: Boolean(activeCampaignId),
    refetchInterval: (query) => {
      const status = query.state.data?.status;
      return status === 'QUEUED' || status === 'SENDING' || !status ? 4000 : false;
    },
    refetchIntervalInBackground: false,
  });

  // Sync history list once when active campaign finishes
  useEffect(() => {
    if (activeCampaign && activeCampaign.status !== 'QUEUED' && activeCampaign.status !== 'SENDING') {
      setActiveCampaignId(null);
      queryClient.invalidateQueries({ queryKey: ['whatsapp-broadcasts'] });
      queryClient.invalidateQueries({ queryKey: ['whatsapp-broadcast-audience'] });
    }
  }, [activeCampaign?.status, queryClient]);

  const { data: detailCampaign, isLoading: isDetailLoading } = useQuery({
    queryKey: ['whatsapp-broadcast-detail', detailCampaignId],
    queryFn: async () => (await whatsappApi.getBroadcastById(detailCampaignId)).data,
    enabled: Boolean(detailCampaignId),
  });

  const filteredProducts = useMemo(() => {
    const q = productSearch.trim().toLowerCase();
    if (!q) return products;
    return products.filter(
      (p) =>
        p.name?.toLowerCase().includes(q) ||
        p.sku?.toLowerCase().includes(q)
    );
  }, [products, productSearch]);

  const selectedProductIdSet = useMemo(
    () => new Set(selectedProducts.map((p) => p._id)),
    [selectedProducts]
  );

  const syncTitleAndMessage = (nextProducts, nextTemplate, force = false) => {
    if (nextProducts.length === 1) {
      const prefix = nextTemplate === 'NEW_STOCK' ? 'New Stock' : nextTemplate === 'OFFER' ? 'Offer' : 'New Product';
      setTitle(`${prefix}: ${nextProducts[0].name}`);
    } else if (nextProducts.length > 1) {
      const prefix = nextTemplate === 'NEW_STOCK' ? 'New Stock' : nextTemplate === 'OFFER' ? 'Offers' : 'New Products';
      setTitle(`${prefix} (${nextProducts.length} Items)`);
    }
    if (force || !messageManuallyEdited) {
      setMessage(buildMultiProductMessage(nextTemplate, nextProducts, shopName));
      if (force) setMessageManuallyEdited(false);
    }
  };

  // Add/remove product images automatically when toggling a product
  const toggleProduct = (product) => {
    const exists = selectedProductIdSet.has(product._id);
    if (exists) {
      const nextProducts = selectedProducts.filter((p) => p._id !== product._id);
      setSelectedProducts(nextProducts);
      setMediaItems((prev) => prev.filter((item) => !(item.source === 'product' && item.productId === product._id)));
      syncTitleAndMessage(nextProducts, templateType);
      return;
    }

    if (selectedProducts.length >= MAX_PRODUCTS) {
      toast.error(`You can select up to ${MAX_PRODUCTS} products per broadcast.`);
      return;
    }

    const nextProducts = [...selectedProducts, product];
    setSelectedProducts(nextProducts);
    syncTitleAndMessage(nextProducts, templateType);

    // Attach product's primary image if room remains in gallery (max 5)
    const primaryImg = Array.isArray(product.images) ? product.images[0] : null;
    if (primaryImg) {
      setMediaItems((prev) => {
        if (prev.length >= MAX_IMAGES) return prev;
        if (prev.some((m) => m.source === 'product' && m.url === primaryImg)) return prev;
        return [
          ...prev,
          {
            id: `prod-${product._id}-${primaryImg}`,
            source: 'product',
            productId: product._id,
            url: primaryImg,
            previewUrl: resolveAssetUrl(primaryImg),
            label: product.name,
          },
        ];
      });
    }
  };

  // Support 1-click ?productId= shortcut from ProductList
  useEffect(() => {
    if (!preselectedProductId || prefillAppliedRef.current || products.length === 0) return;
    const prod = products.find((p) => p._id === preselectedProductId);
    if (!prod) return;
    prefillAppliedRef.current = true;
    toggleProduct(prod);
  }, [preselectedProductId, products]);

  const handleTemplateChange = (nextTemplate) => {
    setTemplateType(nextTemplate);
    if (nextTemplate !== 'CUSTOM') {
      syncTitleAndMessage(selectedProducts, nextTemplate, true);
    }
  };

  const addFilesToGallery = (fileList) => {
    const incoming = Array.from(fileList || []);
    if (incoming.length === 0) return;

    const availableSlots = MAX_IMAGES - mediaItems.length;
    if (availableSlots <= 0) {
      toast.error(`Maximum ${MAX_IMAGES} images allowed per broadcast.`);
      return;
    }

    const accepted = [];
    for (const file of incoming) {
      if (accepted.length >= availableSlots) {
        toast.info(`Only the first ${availableSlots} image(s) were added (max ${MAX_IMAGES} total).`);
        break;
      }
      if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
        toast.error(`Skipped "${file.name}" — only JPG, PNG, or WEBP allowed.`);
        continue;
      }
      if (file.size > 5 * 1024 * 1024) {
        toast.error(`Skipped "${file.name}" — max size is 5 MB.`);
        continue;
      }
      accepted.push({
        id: `up-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        source: 'upload',
        file,
        previewUrl: URL.createObjectURL(file),
        label: file.name,
      });
    }

    if (accepted.length > 0) {
      setMediaItems((prev) => [...prev, ...accepted]);
    }
  };

  const handleRemoveMedia = (id) => {
    setMediaItems((prev) => {
      const target = prev.find((m) => m.id === id);
      if (target?.source === 'upload' && target.previewUrl?.startsWith('blob:')) {
        URL.revokeObjectURL(target.previewUrl);
      }
      return prev.filter((m) => m.id !== id);
    });
  };

  const moveMedia = (index, direction) => {
    setMediaItems((prev) => {
      const targetIndex = index + direction;
      if (targetIndex < 0 || targetIndex >= prev.length) return prev;
      const copy = [...prev];
      const [moved] = copy.splice(index, 1);
      copy.splice(targetIndex, 0, moved);
      return copy;
    });
  };

  const toggleCustomerId = (id) => {
    setSelectedCustomerIds((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]));
  };

  const visibleCustomers = audienceData?.customers || [];
  const selectAllVisibleCustomers = () => {
    const visibleIds = visibleCustomers.map((c) => c._id);
    setSelectedCustomerIds((prev) => [...new Set([...prev, ...visibleIds])]);
  };

  const targetCount = audienceType === 'SELECTED' ? selectedCustomerIds.length : audienceData?.total || 0;
  const estMinutes = Math.max(1, Math.ceil((targetCount * (6.5 + Math.max(0, mediaItems.length - 1)) + Math.floor(targetCount / 25) * 37) / 60));

  const createMutation = useMutation({
    mutationFn: (formData) => whatsappApi.createBroadcast(formData),
    onSuccess: (res) => {
      toast.success(res.message || 'Broadcast queued!');
      setIsConfirmOpen(false);
      setActiveCampaignId(res.data?._id || null);
      queryClient.invalidateQueries({ queryKey: ['whatsapp-broadcasts'] });
      queryClient.invalidateQueries({ queryKey: ['whatsapp-broadcast-audience'] });
    },
    onError: (err) => {
      toast.error(err.message || 'Failed to start broadcast.');
      setIsConfirmOpen(false);
    },
  });

  const cancelMutation = useMutation({
    mutationFn: (id) => whatsappApi.cancelBroadcast(id),
    onSuccess: () => {
      toast.info('Broadcast stopped.');
      queryClient.invalidateQueries({ queryKey: ['whatsapp-broadcasts'] });
      if (activeCampaignId) {
        queryClient.invalidateQueries({ queryKey: ['whatsapp-broadcast-detail', activeCampaignId] });
      }
    },
    onError: (err) => {
      toast.error(err.message || 'Failed to stop broadcast.');
    },
  });

  const handleOpenConfirm = () => {
    if (!waStatus?.isConnected) {
      toast.error('Please connect WhatsApp first in WhatsApp Automation settings.');
      return;
    }
    if (!message.trim()) {
      toast.error('Please enter a message to send.');
      return;
    }
    if (targetCount === 0) {
      toast.error('Please select at least one eligible customer.');
      return;
    }
    if (targetCount > dailyUsage.remaining) {
      toast.error(`Only ${dailyUsage.remaining} safe broadcast message(s) left in today's 24-hour quota.`);
      return;
    }
    setIsConfirmOpen(true);
  };

  const handleConfirmSend = () => {
    const formData = new FormData();
    const fallbackTitle =
      selectedProducts.length === 1
        ? `New Product: ${selectedProducts[0].name}`
        : selectedProducts.length > 1
        ? `Product Update (${selectedProducts.length} Items)`
        : `${TEMPLATES.find((t) => t.key === templateType)?.label || 'Broadcast'} - ${shopName}`;

    formData.append('title', title.trim() || fallbackTitle);
    formData.append('templateType', templateType);
    formData.append('audienceType', audienceType);
    formData.append('message', message.trim());

    if (selectedProducts.length > 0) {
      formData.append('productIds', JSON.stringify(selectedProducts.map((p) => p._id)));
    }
    if (audienceType === 'SELECTED') {
      formData.append('customerIds', JSON.stringify(selectedCustomerIds));
    }

    // Preserve exact cover/gallery order across both product URLs & newly uploaded files
    const imageOrder = [];
    const productImageUrls = [];
    let fileIdx = 0;

    for (const item of mediaItems) {
      if (item.source === 'product' && item.url) {
        productImageUrls.push(item.url);
        imageOrder.push(`u:${item.url}`);
      } else if (item.source === 'upload' && item.file) {
        formData.append('images', item.file);
        imageOrder.push(`f:${fileIdx}`);
        fileIdx += 1;
      }
    }

    if (productImageUrls.length > 0) {
      formData.append('imageUrls', JSON.stringify(productImageUrls));
    }
    if (imageOrder.length > 0) {
      formData.append('imageOrder', JSON.stringify(imageOrder));
    }

    createMutation.mutate(formData);
  };

  const previewText = message
    .replace(/\{\{\s*customerName\s*\}\}/gi, 'Rahul Patel')
    .replace(/\{\{\s*shopName\s*\}\}/gi, shopName);

  const runningCampaign =
    activeCampaign && (activeCampaign.status === 'QUEUED' || activeCampaign.status === 'SENDING')
      ? activeCampaign
      : campaigns.find((c) => c.status === 'QUEUED' || c.status === 'SENDING');

  const progressPct =
    runningCampaign && runningCampaign.totalCount > 0
      ? Math.min(
          100,
          Math.round(
            ((runningCampaign.sentCount + runningCampaign.failedCount + runningCampaign.skippedCount) /
              runningCampaign.totalCount) *
              100
          )
        )
      : 0;

  const isConnected = Boolean(waStatus?.isConnected);

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-8">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="h-12 w-12 rounded-2xl bg-gradient-to-br from-emerald-500 to-emerald-700 text-white flex items-center justify-center shadow-lg shadow-emerald-600/20 shrink-0">
            <Megaphone className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight leading-tight">
              WhatsApp Broadcast
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
              Send new product launches, stock arrivals &amp; offers to customers in one click
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <Link
            to="/settings/whatsapp"
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors ${
              isConnected
                ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                : 'bg-amber-50 text-amber-800 border-amber-200 hover:bg-amber-100'
            }`}
          >
            {isConnected ? <Wifi className="h-3.5 w-3.5" /> : <WifiOff className="h-3.5 w-3.5" />}
            {isConnected ? 'WhatsApp Connected' : 'Not Connected'}
          </Link>

          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white text-slate-700 border border-slate-200 rounded-xl text-xs font-semibold shadow-sm">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
            Quota: <b className="text-slate-900">{dailyUsage.remaining}</b> / {dailyUsage.limit}
          </span>

          <Button
            variant="outline"
            size="sm"
            onClick={() => refetchBroadcasts()}
            startIcon={<RefreshCw className="h-3.5 w-3.5" />}
          >
            Refresh
          </Button>
        </div>
      </div>

      {/* Disconnected Banner */}
      {waStatus && !isConnected && (
        <div className="p-4 bg-amber-50 border border-amber-200 rounded-2xl flex items-center justify-between gap-4 flex-wrap">
          <div className="flex items-center gap-3 text-amber-900">
            <AlertTriangle className="h-5 w-5 text-amber-600 shrink-0" />
            <div className="text-xs sm:text-sm">
              <p className="font-bold">WhatsApp is not linked yet.</p>
              <p className="text-amber-800">Scan your QR code first before sending customer broadcasts.</p>
            </div>
          </div>
          <Link to="/settings/whatsapp">
            <Button variant="primary" size="sm" className="bg-emerald-600 hover:bg-emerald-700 text-white">
              Connect WhatsApp
            </Button>
          </Link>
        </div>
      )}

      {/* Active Broadcast Live Progress */}
      {runningCampaign && (
        <div className="rounded-2xl border border-emerald-200 bg-gradient-to-r from-emerald-50 to-teal-50 p-5 shadow-sm">
          <div className="flex items-center justify-between gap-4 flex-wrap mb-3">
            <div>
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-emerald-700">
                <span className="h-2 w-2 rounded-full bg-emerald-500 animate-ping" />
                Sending safely with anti-ban pacing
              </span>
              <h3 className="text-base font-bold text-slate-900 mt-0.5">{runningCampaign.title}</h3>
            </div>
            <Button
              variant="outline"
              size="sm"
              className="text-red-600 border-red-200 bg-white hover:bg-red-50"
              loading={cancelMutation.isPending}
              startIcon={<StopCircle className="h-4 w-4" />}
              onClick={() => cancelMutation.mutate(runningCampaign._id)}
            >
              Stop Campaign
            </Button>
          </div>
          <div className="w-full h-3 bg-white rounded-full overflow-hidden border border-emerald-200">
            <div
              className="h-full bg-emerald-600 transition-all duration-500"
              style={{ width: `${progressPct}%` }}
            />
          </div>
          <div className="flex items-center gap-5 text-xs font-semibold text-slate-700 mt-3 flex-wrap">
            <span>Progress: <b className="text-slate-900">{progressPct}%</b></span>
            <span className="text-emerald-700">Sent: {runningCampaign.sentCount}</span>
            <span className="text-red-600">Failed: {runningCampaign.failedCount}</span>
            <span className="text-slate-500">Total: {runningCampaign.totalCount}</span>
          </div>
        </div>
      )}

      {/* Main 12-Column Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Composer Column (8 cols) */}
        <div className="lg:col-span-8 space-y-6">
          {/* 1. Campaign Type & Title */}
          <Card
            title="1. Campaign Type & Title"
            subtitle="Choose a message style and give this broadcast a short name for history tracking"
            bodyClassName="space-y-4"
          >
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {TEMPLATES.map((tpl) => {
                const Icon = tpl.icon;
                const active = templateType === tpl.key;
                return (
                  <button
                    key={tpl.key}
                    type="button"
                    onClick={() => handleTemplateChange(tpl.key)}
                    className={`p-3 rounded-xl border text-left transition-all flex items-start gap-2.5 ${
                      active
                        ? 'border-emerald-500 bg-emerald-50 ring-1 ring-emerald-500 shadow-sm'
                        : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    <div
                      className={`p-1.5 rounded-lg shrink-0 ${
                        active ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-slate-900 truncate">{tpl.label}</p>
                      <p className="text-[11px] text-slate-500 truncate">{tpl.desc}</p>
                    </div>
                  </button>
                );
              })}
            </div>

            <TextField
              label="Campaign Title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. New Stock Arrival — Festive Collection"
            />
          </Card>

          {/* 2. Multi-Product Picker */}
          <Card
            title="2. Add Products (Multiple Supported)"
            subtitle="Select one or more items — prices, stock & product photos are added automatically"
            extra={
              <div className="flex items-center gap-2">
                <Badge variant={selectedProducts.length > 0 ? 'success' : 'neutral'}>
                  {selectedProducts.length} / {MAX_PRODUCTS} selected
                </Badge>
                {selectedProducts.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedProducts([]);
                      setMediaItems((prev) => prev.filter((m) => m.source !== 'product'));
                    }}
                    className="text-xs font-semibold text-red-600 hover:text-red-700"
                  >
                    Clear all
                  </button>
                )}
              </div>
            }
            bodyClassName="space-y-4"
          >
            {/* Selected Products Chips */}
            {selectedProducts.length > 0 && (
              <div className="flex flex-wrap gap-2 p-3 rounded-xl bg-emerald-50/70 border border-emerald-200">
                {selectedProducts.map((p) => {
                  const thumb = Array.isArray(p.images) && p.images[0] ? resolveAssetUrl(p.images[0]) : null;
                  return (
                    <div
                      key={p._id}
                      className="inline-flex items-center gap-2 pl-1.5 pr-2 py-1 bg-white rounded-lg border border-emerald-200 shadow-sm text-xs"
                    >
                      {thumb ? (
                        <img src={thumb} alt={p.name} className="h-6 w-6 rounded object-cover border border-slate-200" />
                      ) : (
                        <div className="h-6 w-6 rounded bg-slate-100 flex items-center justify-center text-slate-400">
                          <Package className="h-3.5 w-3.5" />
                        </div>
                      )}
                      <span className="font-semibold text-slate-900 max-w-[160px] truncate">{p.name}</span>
                      <span className="text-slate-400">₹{formatCurrency(p.sellingPrice)}</span>
                      <button
                        type="button"
                        onClick={() => toggleProduct(p)}
                        className="text-slate-400 hover:text-red-600 p-0.5 rounded"
                        aria-label={`Remove ${p.name}`}
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Search Input */}
            <div className="relative">
              <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={productSearch}
                onChange={(e) => setProductSearch(e.target.value)}
                placeholder="Search products by name or SKU to add..."
                className="w-full h-9 pl-8 pr-3 text-[13px] bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-emerald-500 transition-colors"
              />
            </div>

            {/* Product Grid */}
            <div className="max-h-64 overflow-y-auto pr-1 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {isProductsLoading && (
                <p className="col-span-full py-6 text-center text-xs text-slate-400">Loading catalog products...</p>
              )}
              {!isProductsLoading && filteredProducts.length === 0 && (
                <p className="col-span-full py-6 text-center text-xs text-slate-400">No products match your search.</p>
              )}
              {filteredProducts.map((prod) => {
                const isSelected = selectedProductIdSet.has(prod._id);
                const thumb = Array.isArray(prod.images) && prod.images[0] ? resolveAssetUrl(prod.images[0]) : null;
                return (
                  <button
                    key={prod._id}
                    type="button"
                    onClick={() => toggleProduct(prod)}
                    className={`flex items-center gap-3 p-2.5 rounded-xl border text-left transition-all ${
                      isSelected
                        ? 'border-emerald-500 bg-emerald-50/70 ring-1 ring-emerald-500'
                        : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    {thumb ? (
                      <img
                        src={thumb}
                        alt={prod.name}
                        className="h-11 w-11 rounded-lg object-cover border border-slate-200 shrink-0 bg-slate-50"
                      />
                    ) : (
                      <div className="h-11 w-11 rounded-lg bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-400 shrink-0">
                        <Package className="h-5 w-5" />
                      </div>
                    )}

                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-bold text-slate-900 truncate">{prod.name}</p>
                      <div className="flex items-center gap-2 mt-0.5 text-[11px] text-slate-500">
                        <span className="font-semibold text-slate-800">₹{formatCurrency(prod.sellingPrice)}</span>
                        <span>•</span>
                        <span className={prod.quantity > 0 ? 'text-emerald-700 font-medium' : 'text-red-500 font-medium'}>
                          {prod.quantity ?? 0} {prod.unit || 'PCS'}
                        </span>
                      </div>
                    </div>

                    <div
                      className={`h-6 w-6 rounded-full flex items-center justify-center shrink-0 transition-colors ${
                        isSelected ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-400'
                      }`}
                    >
                      {isSelected ? <Check className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
                    </div>
                  </button>
                );
              })}
            </div>
          </Card>

          {/* 3. Multi-Image Gallery */}
          <Card
            title="3. Photos & Banners (Up to 5 Images)"
            subtitle="First image is sent with your message caption; extra images follow right below it"
            extra={
              <Badge variant={mediaItems.length > 0 ? 'info' : 'neutral'}>
                {mediaItems.length} / {MAX_IMAGES} photos
              </Badge>
            }
            bodyClassName="space-y-4"
          >
            {/* Drag & Drop Multi Upload Zone */}
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsDragging(false);
                addFilesToGallery(e.dataTransfer.files);
              }}
              onClick={() => mediaItems.length < MAX_IMAGES && fileInputRef.current?.click()}
              className={`border-2 border-dashed rounded-2xl p-5 text-center transition-colors ${
                mediaItems.length >= MAX_IMAGES
                  ? 'border-slate-200 bg-slate-50 cursor-not-allowed opacity-70'
                  : isDragging
                  ? 'border-emerald-500 bg-emerald-50 cursor-pointer'
                  : 'border-slate-300 bg-slate-50/60 hover:border-emerald-400 hover:bg-emerald-50/30 cursor-pointer'
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                multiple
                accept="image/jpeg,image/png,image/webp"
                onChange={(e) => {
                  addFilesToGallery(e.target.files);
                  if (fileInputRef.current) fileInputRef.current.value = '';
                }}
                className="hidden"
              />
              <div className="mx-auto h-10 w-10 rounded-xl bg-white border border-slate-200 flex items-center justify-center text-emerald-600 shadow-sm mb-2">
                <Upload className="h-5 w-5" />
              </div>
              <p className="text-xs sm:text-sm font-semibold text-slate-800">
                {mediaItems.length >= MAX_IMAGES
                  ? `Maximum ${MAX_IMAGES} images reached`
                  : 'Click to upload multiple images, or drag & drop here'}
              </p>
              <p className="text-[11px] text-slate-500 mt-1">
                JPG, PNG, or WEBP • Max 5 MB per image • Select multiple files at once
              </p>
            </div>

            {/* Thumbnail Grid with Cover & Reorder */}
            {mediaItems.length > 0 && (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
                {mediaItems.map((item, idx) => (
                  <div
                    key={item.id}
                    className={`group relative rounded-xl overflow-hidden border bg-white shadow-sm ${
                      idx === 0 ? 'border-emerald-500 ring-2 ring-emerald-500/20' : 'border-slate-200'
                    }`}
                  >
                    <div className="aspect-square bg-slate-100 overflow-hidden">
                      <img
                        src={item.previewUrl}
                        alt={item.label || `Image ${idx + 1}`}
                        className="w-full h-full object-cover"
                      />
                    </div>

                    {/* Top badges */}
                    <div className="absolute top-1.5 left-1.5 right-1.5 flex items-start justify-between gap-1">
                      <span
                        className={`text-[10px] font-bold px-1.5 py-0.5 rounded-md shadow-sm ${
                          idx === 0 ? 'bg-emerald-600 text-white' : 'bg-slate-900/70 text-white'
                        }`}
                      >
                        {idx === 0 ? 'Cover' : `#${idx + 1}`}
                      </span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleRemoveMedia(item.id);
                        }}
                        className="h-5 w-5 rounded-full bg-slate-900/75 hover:bg-red-600 text-white flex items-center justify-center transition-colors"
                        aria-label="Remove image"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </div>

                    {/* Footer controls */}
                    <div className="px-1.5 py-1 bg-white border-t border-slate-100 flex items-center justify-between gap-1">
                      <span className="text-[10px] font-medium text-slate-500 truncate">
                        {item.source === 'product' ? 'Product' : 'Upload'}
                      </span>
                      <div className="flex items-center gap-0.5">
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => moveMedia(idx, -1)}
                          className="p-0.5 rounded text-slate-500 hover:bg-slate-100 disabled:opacity-30"
                          title="Move left"
                        >
                          <ChevronLeft className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === mediaItems.length - 1}
                          onClick={() => moveMedia(idx, 1)}
                          className="p-0.5 rounded text-slate-500 hover:bg-slate-100 disabled:opacity-30"
                          title="Move right"
                        >
                          <ChevronRight className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>

          {/* 4. Message Composer */}
          <Card
            title="4. Message Caption"
            subtitle="Personalize with {{customerName}} and {{shopName}} — supports WhatsApp *bold* and _italic_"
            extra={
              selectedProducts.length > 0 && (
                <button
                  type="button"
                  onClick={() => syncTitleAndMessage(selectedProducts, templateType, true)}
                  className="text-xs font-semibold text-emerald-700 hover:text-emerald-800 inline-flex items-center gap-1"
                >
                  <RefreshCw className="h-3 w-3" />
                  Sync from products
                </button>
              )
            }
            bodyClassName="space-y-3"
          >
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-[11px] font-semibold text-slate-500">Insert variable:</span>
              <button
                type="button"
                onClick={() => {
                  setMessage((m) => `${m}{{customerName}}`);
                  setMessageManuallyEdited(true);
                }}
                className="text-[11px] font-bold px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg transition-colors"
              >
                + {'{{customerName}}'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setMessage((m) => `${m}{{shopName}}`);
                  setMessageManuallyEdited(true);
                }}
                className="text-[11px] font-bold px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg transition-colors"
              >
                + {'{{shopName}}'}
              </button>
            </div>

            <textarea
              rows={8}
              maxLength={4000}
              value={message}
              onChange={(e) => {
                setMessage(e.target.value);
                setMessageManuallyEdited(true);
              }}
              placeholder="Write your product/stock update..."
              className="w-full p-3.5 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 resize-y leading-relaxed"
            />
            <div className="flex items-center justify-between text-[11px] text-slate-400">
              <span>Use *bold* for headings and _italic_ for notes.</span>
              <span>{message.length} / 4000</span>
            </div>
          </Card>

          {/* 5. Audience & Send */}
          <Card
            title="5. Select Customers & Send"
            subtitle="Only active, opted-in customers with valid mobile numbers are included"
            extra={
              <Badge variant="success">
                {isAudienceLoading ? 'Counting...' : `${targetCount} recipient${targetCount === 1 ? '' : 's'}`}
              </Badge>
            }
            bodyClassName="space-y-4"
          >
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {[
                { key: 'ALL', label: 'All Active Customers', desc: 'Every opted-in mobile number' },
                { key: 'DUE_BALANCE', label: 'Customers with Dues', desc: 'Pending balance > ₹0' },
                { key: 'SELECTED', label: 'Choose Manually', desc: 'Hand-pick customers' },
              ].map((opt) => (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => setAudienceType(opt.key)}
                  className={`p-3.5 rounded-xl border text-left transition-all ${
                    audienceType === opt.key
                      ? 'border-emerald-500 bg-emerald-50 ring-1 ring-emerald-500 shadow-sm'
                      : 'border-slate-200 bg-white hover:bg-slate-50'
                  }`}
                >
                  <p className="text-xs font-bold text-slate-900">{opt.label}</p>
                  <p className="text-[11px] text-slate-500 mt-0.5">{opt.desc}</p>
                </button>
              ))}
            </div>

            {audienceType === 'SELECTED' && (
              <div className="space-y-2.5">
                <div className="flex items-center gap-2 flex-wrap">
                  <div className="relative flex-1 min-w-[180px]">
                    <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      value={customerSearch}
                      onChange={(e) => setCustomerSearch(e.target.value)}
                      placeholder="Search customer name or mobile..."
                      className="w-full h-9 pl-8 pr-3 text-[13px] bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-emerald-500 transition-colors"
                    />
                  </div>
                  <Button type="button" variant="outline" size="sm" onClick={selectAllVisibleCustomers}>
                    Select visible
                  </Button>
                  {selectedCustomerIds.length > 0 && (
                    <Button type="button" variant="text" size="sm" className="text-red-600" onClick={() => setSelectedCustomerIds([])}>
                      Clear
                    </Button>
                  )}
                </div>

                <div className="max-h-56 overflow-y-auto border border-slate-200 rounded-xl divide-y divide-slate-100">
                  {visibleCustomers.map((c) => {
                    const checked = selectedCustomerIds.includes(c._id);
                    return (
                      <label
                        key={c._id}
                        className={`flex items-center justify-between px-3.5 py-2.5 text-xs cursor-pointer transition-colors ${
                          checked ? 'bg-emerald-50/60' : 'hover:bg-slate-50'
                        }`}
                      >
                        <span className="flex items-center gap-2.5">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleCustomerId(c._id)}
                            className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                          />
                          <span className="font-semibold text-slate-800">{c.name}</span>
                        </span>
                        <span className="text-slate-500 font-mono">{c.mobile}</span>
                      </label>
                    );
                  })}
                  {!isAudienceLoading && visibleCustomers.length === 0 && (
                    <p className="p-6 text-center text-xs text-slate-400">No opted-in customers match your search.</p>
                  )}
                </div>
              </div>
            )}

            <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-4 flex-wrap">
              <div className="text-xs text-slate-500">
                Estimated delivery: <b className="text-slate-800">~{estMinutes} min</b> • {mediaItems.length} photo{mediaItems.length === 1 ? '' : 's'} per customer
              </div>
              <Button
                type="button"
                variant="primary"
                onClick={handleOpenConfirm}
                disabled={Boolean(runningCampaign) || !isConnected}
                className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold shadow-md shadow-emerald-600/20 px-5"
                startIcon={<Send className="h-4 w-4" />}
              >
                Send to {targetCount} Customer{targetCount === 1 ? '' : 's'}
              </Button>
            </div>
          </Card>
        </div>

        {/* Right Sticky WhatsApp Phone Preview Column (4 cols) */}
        <div className="lg:col-span-4 space-y-6 lg:sticky lg:top-6">
          <div className="rounded-3xl border border-slate-200 bg-white shadow-sm overflow-hidden">
            {/* Fake WhatsApp Header */}
            <div className="bg-[#075e54] px-4 py-3 flex items-center gap-3 text-white">
              <div className="h-9 w-9 rounded-full bg-emerald-400/30 flex items-center justify-center font-bold text-sm shrink-0">
                {shopName.charAt(0).toUpperCase()}
              </div>
              <div className="min-w-0">
                <p className="text-sm font-bold leading-tight truncate">{shopName}</p>
                <p className="text-[11px] text-emerald-100/90 leading-tight">Business Account • Preview</p>
              </div>
            </div>

            {/* Chat Canvas */}
            <div className="bg-[#efeae2] p-3.5 space-y-2.5 min-h-[260px]">
              {/* Primary Cover Bubble (Image #1 + Caption) */}
              <div className="ml-auto max-w-[92%] bg-[#d9fdd3] rounded-2xl rounded-tr-sm p-1.5 shadow-sm">
                {mediaItems[0] && (
                  <div className="rounded-xl overflow-hidden bg-white mb-1.5 relative">
                    <img
                      src={mediaItems[0].previewUrl}
                      alt="Cover preview"
                      className="w-full max-h-52 object-cover"
                    />
                  </div>
                )}
                <div className="px-2 pb-1 text-xs text-slate-900 whitespace-pre-wrap break-words leading-relaxed">
                  {previewText ? renderFormattedPreview(previewText) : (
                    <span className="text-slate-400 italic">Your message will appear here...</span>
                  )}
                </div>
                <div className="flex items-center justify-end gap-1 px-2 pb-0.5 text-[10px] text-slate-500">
                  <span>Now</span>
                  <CheckCheck className="h-3.5 w-3.5 text-sky-500" />
                </div>
              </div>

              {/* Additional Images Strip Preview */}
              {mediaItems.length > 1 && (
                <div className="ml-auto max-w-[92%] bg-[#d9fdd3] rounded-2xl rounded-tr-sm p-1.5 shadow-sm">
                  <div className="grid grid-cols-2 gap-1">
                    {mediaItems.slice(1).map((item) => (
                      <img
                        key={item.id}
                        src={item.previewUrl}
                        alt={item.label || 'Extra photo'}
                        className="w-full h-24 object-cover rounded-lg bg-white"
                      />
                    ))}
                  </div>
                  <div className="flex items-center justify-between px-1.5 pt-1 text-[10px] text-slate-500">
                    <span>+{mediaItems.length - 1} more photo{mediaItems.length - 1 === 1 ? '' : 's'}</span>
                    <CheckCheck className="h-3.5 w-3.5 text-sky-500" />
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Safety Rules Card */}
          <Card title="Anti-Ban Protection" bodyClassName="space-y-2.5 text-xs text-slate-600">
            <div className="flex items-start gap-2.5">
              <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
              <span>Random <b>4–9 sec</b> gap per customer + pause every 25 sends.</span>
            </div>
            <div className="flex items-start gap-2.5">
              <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
              <span>Safe daily limit of <b>{dailyUsage.limit}</b> broadcast recipients / 24h.</span>
            </div>
            <div className="flex items-start gap-2.5">
              <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
              <span>Duplicate numbers skipped &amp; opted-out customers excluded.</span>
            </div>
            <div className="flex items-start gap-2.5">
              <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
              <span>First image carries the caption; extra photos follow right after.</span>
            </div>
          </Card>
        </div>
      </div>

      {/* Broadcast History */}
      <Card
        title="Broadcast History"
        subtitle="Track sent, failed & skipped deliveries from past campaigns"
        bodyClassName="p-0"
      >
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase tracking-wider text-[10px]">
                <th className="py-3 px-6">Campaign</th>
                <th className="py-3 px-4">Attachments</th>
                <th className="py-3 px-4">Date</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Sent</th>
                <th className="py-3 px-4 text-right">Failed</th>
                <th className="py-3 px-4 text-right">Total</th>
                <th className="py-3 px-6 text-right">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {campaigns.map((c) => {
                const prodCount = c.productIds?.length || (c.productId ? 1 : 0);
                const imgCount = c.imageUrls?.length || (c.imageUrl ? 1 : 0);
                return (
                  <tr key={c._id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3.5 px-6">
                      <div className="font-bold text-slate-900">{c.title}</div>
                      <div className="text-[11px] text-slate-400 capitalize">{c.templateType?.replace('_', ' ').toLowerCase()}</div>
                    </td>
                    <td className="py-3.5 px-4 text-slate-600 whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        {prodCount > 0 && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-slate-100 rounded-md font-medium">
                            <Package className="h-3 w-3 text-slate-500" /> {prodCount}
                          </span>
                        )}
                        {imgCount > 0 && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-emerald-50 text-emerald-700 rounded-md font-medium">
                            <ImageIcon className="h-3 w-3" /> {imgCount}
                          </span>
                        )}
                        {prodCount === 0 && imgCount === 0 && <span className="text-slate-400">Text only</span>}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-slate-600 whitespace-nowrap">
                      {new Date(c.createdAt).toLocaleString('en-IN', {
                        day: '2-digit',
                        month: 'short',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </td>
                    <td className="py-3.5 px-4">
                      <Badge variant={getStatusBadgeVariant(c.status)}>{c.status}</Badge>
                    </td>
                    <td className="py-3.5 px-4 text-right font-bold text-emerald-700">{c.sentCount}</td>
                    <td className="py-3.5 px-4 text-right font-bold text-red-600">{c.failedCount}</td>
                    <td className="py-3.5 px-4 text-right font-semibold text-slate-700">{c.totalCount}</td>
                    <td className="py-3.5 px-6 text-right">
                      <ActionIconButton variant="view" label="View Broadcast Details" onClick={() => setDetailCampaignId(c._id)} />
                    </td>
                  </tr>
                );
              })}
              {campaigns.length === 0 && (
                <TableEmptyRow
                  colSpan={8}
                  title="No broadcasts sent yet"
                  description="Select products or write a message above to send your first update."
                  compact
                />
              )}
            </tbody>
          </table>
        </div>
        <Pagination
          page={historyPage}
          totalPages={broadcastsPagination.totalPages || 1}
          onPageChange={(p) => setHistoryPage(p)}
          limit={10}
          total={broadcastsPagination.total || 0}
          className="rounded-none rounded-b-2xl border-0 border-t border-slate-100 shadow-none"
        />
      </Card>

      {/* Confirm Send Modal */}
      <Modal
        isOpen={isConfirmOpen}
        onClose={() => setIsConfirmOpen(false)}
        title="Confirm WhatsApp Broadcast"
        size="md"
        footer={
          <>
            <Button variant="outline" onClick={() => setIsConfirmOpen(false)}>Cancel</Button>
            <Button
              variant="primary"
              loading={createMutation.isPending}
              className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold"
              startIcon={<Send className="h-4 w-4" />}
              onClick={handleConfirmSend}
            >
              Confirm &amp; Start Sending
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <p className="text-slate-700">
            Send{' '}
            {mediaItems.length > 0 ? (
              <b>{mediaItems.length} photo{mediaItems.length === 1 ? '' : 's'} + message</b>
            ) : (
              <b>text message</b>
            )}
            {selectedProducts.length > 0 ? (
              <> featuring <b>{selectedProducts.length} product{selectedProducts.length === 1 ? '' : 's'}</b></>
            ) : null}{' '}
            to <b>{targetCount} customer{targetCount === 1 ? '' : 's'}</b>?
          </p>
          <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
            Messages will be delivered gradually (~{estMinutes} min) with anti-ban pauses. You can stop the campaign anytime.
          </div>
        </div>
      </Modal>

      {/* Campaign Recipient Details Modal */}
      <Modal
        isOpen={Boolean(detailCampaignId)}
        onClose={() => setDetailCampaignId(null)}
        title={detailCampaign?.title || 'Campaign Details'}
        size="lg"
      >
        {isDetailLoading || !detailCampaign ? (
          <p className="py-8 text-center text-xs text-slate-400">Loading details...</p>
        ) : (
          <div className="space-y-4">
            {detailCampaign.stopReason && (
              <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-900">
                <b>Note:</b> {detailCampaign.stopReason}
              </div>
            )}
            {(detailCampaign.imageUrls?.length > 0 || detailCampaign.imageUrl) && (
              <div className="flex items-center gap-2 overflow-x-auto pb-1">
                {(detailCampaign.imageUrls?.length > 0 ? detailCampaign.imageUrls : [detailCampaign.imageUrl]).map((u, i) => (
                  <img
                    key={u + i}
                    src={resolveAssetUrl(u)}
                    alt={`Attachment ${i + 1}`}
                    className="h-16 w-16 rounded-lg object-cover border border-slate-200 shrink-0"
                  />
                ))}
              </div>
            )}
            <div className="max-h-80 overflow-y-auto border border-slate-200 rounded-xl divide-y divide-slate-100">
              {(detailCampaign.recipients || []).map((r, i) => (
                <div key={`${r.customerId}-${i}`} className="px-3.5 py-2.5 flex items-center justify-between gap-3 text-xs">
                  <div className="min-w-0">
                    <p className="font-semibold text-slate-900 truncate">{r.name}</p>
                    <p className="text-slate-500 font-mono text-[11px]">{r.mobile}</p>
                    {r.error && <p className="text-[11px] text-red-600 truncate mt-0.5">{r.error}</p>}
                  </div>
                  <div className="shrink-0">
                    {r.status === 'SENT' && (
                      <span className="inline-flex items-center gap-1 text-emerald-700 font-bold">
                        <CheckCircle2 className="h-3.5 w-3.5" /> Sent
                      </span>
                    )}
                    {r.status === 'FAILED' && (
                      <span className="inline-flex items-center gap-1 text-red-600 font-bold">
                        <XCircle className="h-3.5 w-3.5" /> Failed
                      </span>
                    )}
                    {(r.status === 'PENDING' || r.status === 'SKIPPED') && (
                      <span className="inline-flex items-center gap-1 text-slate-500 font-bold">
                        <Clock className="h-3.5 w-3.5" /> {r.status}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default WhatsAppBroadcast;
