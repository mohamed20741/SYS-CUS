import { trpc } from "@/lib/trpc";
import { useState, useMemo, useCallback, useRef } from "react";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "sonner";
import {
  Search,
  RefreshCw,
  Phone,
  Package,
  Ruler,
  Palette,
  FileText,
  User,
  Clock,
  ExternalLink,
  Loader2,
  ClipboardList,
  Factory,
  Truck,
  UserCheck,
  XCircle,
  Hash,
  Calendar,
  ImageIcon,
  ChevronLeft,
  ChevronRight,
  X,
  ZoomIn,
  Download,
  Upload,
  Plus,
  CheckCircle2,
  AlertCircle,
  FileSpreadsheet,
  FileDown,
  ChevronDown,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
// Removed framer-motion to fix production DOM insertBefore error
import { Link } from "wouter";
import { History, Copy, CheckCircle, FileCheck, Handshake, ThumbsUp, Warehouse } from "lucide-react";

const STATUS_CONFIG: Record<string, { label: string; icon: typeof ClipboardList; colorClass: string; bgClass: string; borderClass: string }> = {
  "\u0637\u0644\u0628 \u062c\u062f\u064a\u062f": {
    label: "\u0637\u0644\u0628 \u062c\u062f\u064a\u062f",
    icon: ClipboardList,
    colorClass: "text-indigo-700",
    bgClass: "bg-indigo-50",
    borderClass: "border-indigo-200",
  },
  "\u0642\u064a\u062f \u0627\u0644\u062a\u0635\u0646\u064a\u0639": {
    label: "\u0642\u064a\u062f \u0627\u0644\u062a\u0635\u0646\u064a\u0639",
    icon: Factory,
    colorClass: "text-amber-700",
    bgClass: "bg-amber-50",
    borderClass: "border-amber-200",
  },
  "\u0642\u064a\u062f \u0627\u0644\u062a\u0648\u0635\u064a\u0644": {
    label: "\u0642\u064a\u062f \u0627\u0644\u062a\u0648\u0635\u064a\u0644",
    icon: Truck,
    colorClass: "text-sky-700",
    bgClass: "bg-sky-50",
    borderClass: "border-sky-200",
  },
  "\u0641\u064a \u0625\u0646\u062a\u0638\u0627\u0631 \u0627\u0633\u062a\u0644\u0627\u0645 \u0627\u0644\u0639\u0645\u064a\u0644": {
    label: "\u0641\u064a \u0625\u0646\u062a\u0638\u0627\u0631 \u0627\u0633\u062a\u0644\u0627\u0645 \u0627\u0644\u0639\u0645\u064a\u0644",
    icon: UserCheck,
    colorClass: "text-emerald-700",
    bgClass: "bg-emerald-50",
    borderClass: "border-emerald-200",
  },
  "\u0645\u0644\u063a\u0649": {
    label: "\u0645\u0644\u063a\u0649",
    icon: XCircle,
    colorClass: "text-red-700",
    bgClass: "bg-red-50",
    borderClass: "border-red-200",
  },
  "\u0642\u064a\u062f \u0627\u0644\u062a\u0639\u0645\u064a\u062f \u0645\u0639 \u0627\u0644\u0639\u0645\u064a\u0644": {
    label: "\u0642\u064a\u062f \u0627\u0644\u062a\u0639\u0645\u064a\u062f \u0645\u0639 \u0627\u0644\u0639\u0645\u064a\u0644",
    icon: Handshake,
    colorClass: "text-violet-700",
    bgClass: "bg-violet-50",
    borderClass: "border-violet-200",
  },
  "\u062a\u0645 \u0627\u0644\u062a\u0639\u0645\u064a\u062f \u0645\u0646 \u0627\u0644\u0639\u0645\u064a\u0644": {
    label: "\u062a\u0645 \u0627\u0644\u062a\u0639\u0645\u064a\u062f \u0645\u0646 \u0627\u0644\u0639\u0645\u064a\u0644",
    icon: ThumbsUp,
    colorClass: "text-teal-700",
    bgClass: "bg-teal-50",
    borderClass: "border-teal-200",
  },
  "\u062a\u0645 \u0627\u0644\u062a\u0648\u0635\u064a\u0644": {
    label: "\u062a\u0645 \u0627\u0644\u062a\u0648\u0635\u064a\u0644",
    icon: FileCheck,
    colorClass: "text-green-700",
    bgClass: "bg-green-50",
    borderClass: "border-green-200",
  },
  "complete": {
    label: "\u0645\u0643\u062a\u0645\u0644",
    icon: CheckCircle,
    colorClass: "text-emerald-800",
    bgClass: "bg-emerald-100",
    borderClass: "border-emerald-300",
  },
  "تم الارسال الى المستودع": {
    label: "تم الارسال للمستودع",
    icon: Warehouse,
    colorClass: "text-cyan-700",
    bgClass: "bg-cyan-50",
    borderClass: "border-cyan-200",
  },
};


// Fallback config for any unknown status
const DEFAULT_STATUS_CONFIG = {
  label: "غير معروف",
  icon: ClipboardList,
  colorClass: "text-gray-700",
  bgClass: "bg-gray-50",
  borderClass: "border-gray-200",
};

// Safe accessor for STATUS_CONFIG
function getStatusConfig(status: string) {
  return STATUS_CONFIG[status] || DEFAULT_STATUS_CONFIG;
}

// All statuses for validation and status update buttons
const ALL_STATUSES = [
  "\u0637\u0644\u0628 \u062c\u062f\u064a\u062f",
  "\u0642\u064a\u062f \u0627\u0644\u062a\u0639\u0645\u064a\u062f \u0645\u0639 \u0627\u0644\u0639\u0645\u064a\u0644",
  "\u062a\u0645 \u0627\u0644\u062a\u0639\u0645\u064a\u062f \u0645\u0646 \u0627\u0644\u0639\u0645\u064a\u0644",
  "\u0642\u064a\u062f \u0627\u0644\u062a\u0635\u0646\u064a\u0639",
  "\u062a\u0645 \u0627\u0644\u0627\u0631\u0633\u0627\u0644 \u0627\u0644\u0649 \u0627\u0644\u0645\u0633\u062a\u0648\u062f\u0639",
  "\u0642\u064a\u062f \u0627\u0644\u062a\u0648\u0635\u064a\u0644",
  "\u0641\u064a \u0625\u0646\u062a\u0638\u0627\u0631 \u0627\u0633\u062a\u0644\u0627\u0645 \u0627\u0644\u0639\u0645\u064a\u0644",
  "\u062a\u0645 \u0627\u0644\u062a\u0648\u0635\u064a\u0644",
  "complete",
  "\u0645\u0644\u063a\u0649",
];

// Visible statuses in tabs (hide cancelled and completed)
const HIDDEN_STATUSES = ["complete", "\u0645\u0644\u063a\u0649"];
const STATUS_ORDER = ALL_STATUSES.filter(s => !HIDDEN_STATUSES.includes(s));

interface Attachment {
  id: string;
  title: string;
  url: string;
  url_w_query?: string;
  thumbnail_small?: string;
  thumbnail_medium?: string;
  thumbnail_large?: string;
  extension?: string;
  mimetype?: string;
  size?: number;
}

function getAttachments(task: any, fieldName: string): Attachment[] {
  const field = task.custom_fields?.find((f: any) => f.name === fieldName);
  if (!field || field.type !== "attachment" || !Array.isArray(field.value)) return [];
  return field.value.filter((att: any) => {
    const mime = att.mimetype || "";
    const ext = (att.extension || "").toLowerCase();
    return mime.startsWith("image/") || ["png", "jpg", "jpeg", "gif", "webp", "svg", "bmp"].includes(ext);
  });
}

function getAllImageAttachments(task: any): { designImages: Attachment[]; receiptImages: Attachment[] } {
  const designImages = getAttachments(task, "\u0635\u0648\u0631\u0629 \u0627\u0648 \u0631\u0633\u0645 \u0644\u0644\u062a\u0648\u0636\u064a\u062d");
  const receiptImages = getAttachments(task, "\u0627\u0631\u0641\u0627\u0642 \u0627\u064a\u0635\u0627\u0644 \u0627\u0644\u062a\u062d\u0648\u064a\u0644");
  return { designImages, receiptImages };
}

function getCustomFieldValue(task: any, fieldName: string): string {
  const field = task.custom_fields?.find((f: any) => f.name === fieldName);
  if (!field || field.value === null || field.value === undefined) return "";
  if (field.type === "labels" && Array.isArray(field.value)) {
    const options = field.type_config?.options || [];
    return field.value.map((val: string) => {
      const opt = options.find((o: any) => o.id === val);
      return opt?.label || opt?.name || "";
    }).filter(Boolean).join("\u060C ");
  }
  if (field.type === "drop_down") {
    const options = field.type_config?.options || [];
    if (typeof field.value === "string" || typeof field.value === "number") {
      const idx = Number(field.value);
      if (!isNaN(idx) && idx >= 0 && idx < options.length) {
        const opt = options[idx];
        return opt?.name || opt?.label || "";
      }
    }
    return "";
  }
  if (field.type === "users" && Array.isArray(field.value)) {
    return field.value.map((u: any) => u.username || u.email || "").join("\u060C ");
  }
  if (field.type === "phone") {
    return typeof field.value === "object" ? field.value?.phone_number || "" : String(field.value);
  }
  if (field.type === "attachment" && Array.isArray(field.value)) {
    return `${field.value.length} \u0645\u0631\u0641\u0642`;
  }
  return String(field.value);
}

function formatDate(timestamp: string | null | undefined): string {
  if (!timestamp) return "";
  const date = new Date(Number(timestamp));
  return date.toLocaleDateString("ar-SA", {
    year: "numeric",
    month: "long",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

/* ─── Image Lightbox ─── */
function ImageLightbox({
  images,
  initialIndex,
  open,
  onClose,
}: {
  images: Attachment[];
  initialIndex: number;
  open: boolean;
  onClose: () => void;
}) {
  const [currentIndex, setCurrentIndex] = useState(initialIndex);

  const goNext = useCallback(() => {
    setCurrentIndex((prev) => (prev + 1) % images.length);
  }, [images.length]);

  const goPrev = useCallback(() => {
    setCurrentIndex((prev) => (prev - 1 + images.length) % images.length);
  }, [images.length]);

  if (!open || images.length === 0) return null;

  const current = images[currentIndex];

  return (
    <>
      {open && (
        <div
          className="fixed inset-0 z-[100] bg-black/90 flex items-center justify-center animate-in fade-in duration-200"
          onClick={onClose}
        >
          <div className="absolute top-4 left-4 right-4 flex items-center justify-between z-10">
            <div className="flex items-center gap-2">
              <Button
                variant="ghost"
                size="icon"
                className="text-white hover:bg-white/20 h-10 w-10"
                onClick={(e) => { e.stopPropagation(); onClose(); }}
              >
                <X className="h-6 w-6" />
              </Button>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-white/70 text-sm">
                {currentIndex + 1} / {images.length}
              </span>
              <a
                href={current?.url || current?.url_w_query || ""}
                target="_blank"
                rel="noopener noreferrer"
                className="text-white hover:bg-white/20 p-2 rounded-lg transition-colors"
                onClick={(e) => e.stopPropagation()}
              >
                <Download className="h-5 w-5" />
              </a>
            </div>
          </div>

          <div
            className="relative max-w-[90vw] max-h-[85vh] flex items-center justify-center"
            onClick={(e) => e.stopPropagation()}
          >
            <img
              key={current?.id}
              src={current?.url || current?.thumbnail_large || ""}
              alt={current?.title || "\u0635\u0648\u0631\u0629"}
              className="max-w-full max-h-[85vh] object-contain rounded-lg shadow-2xl animate-in fade-in zoom-in-95 duration-200"
            />
          </div>

          {images.length > 1 && (
            <>
              <Button
                variant="ghost"
                size="icon"
                className="absolute right-4 top-1/2 -translate-y-1/2 text-white hover:bg-white/20 h-12 w-12"
                onClick={(e) => { e.stopPropagation(); goPrev(); }}
              >
                <ChevronRight className="h-8 w-8" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                className="absolute left-4 top-1/2 -translate-y-1/2 text-white hover:bg-white/20 h-12 w-12"
                onClick={(e) => { e.stopPropagation(); goNext(); }}
              >
                <ChevronLeft className="h-8 w-8" />
              </Button>
            </>
          )}

          <div className="absolute bottom-4 left-1/2 -translate-x-1/2">
            <p className="text-white/60 text-xs text-center">{current?.title}</p>
          </div>
        </div>
      )}
    </>
  );
}

/* ─── Image Gallery Section ─── */
function ImageGallery({
  images,
  title,
  icon: Icon,
}: {
  images: Attachment[];
  title: string;
  icon: typeof ImageIcon;
}) {
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState(0);

  if (images.length === 0) return null;

  return (
    <>
      <div className="space-y-3">
        <h3 className="text-sm font-semibold flex items-center gap-2">
          <Icon className="h-4 w-4 text-primary" />
          {title}
          <Badge variant="secondary" className="text-xs">{images.length} \u0635\u0648\u0631\u0629</Badge>
        </h3>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {images.map((img, idx) => (
            <div
              key={img.id}
              className="group relative aspect-square rounded-xl overflow-hidden border bg-muted/30 cursor-pointer hover:border-primary/40 transition-all duration-200 hover:shadow-md"
              onClick={() => { setLightboxIndex(idx); setLightboxOpen(true); }}
            >
              <img
                src={img.thumbnail_medium || img.thumbnail_large || img.url}
                alt={img.title || "\u0635\u0648\u0631\u0629 \u0627\u0644\u0646\u0642\u0634\u0629"}
                className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                loading="lazy"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-200">
                <div className="absolute bottom-0 left-0 right-0 p-2">
                  <p className="text-white text-xs truncate">{img.title}</p>
                </div>
                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2">
                  <div className="bg-white/20 backdrop-blur-sm rounded-full p-2">
                    <ZoomIn className="h-5 w-5 text-white" />
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
      <ImageLightbox
        images={images}
        initialIndex={lightboxIndex}
        open={lightboxOpen}
        onClose={() => setLightboxOpen(false)}
      />
    </>
  );
}

/* ─── Task Card ─── */
function TaskCard({ task, onClick }: { task: any; onClick: () => void }) {
  const statusConfig = getStatusConfig(task.status?.status || "\u0637\u0644\u0628 \u062c\u062f\u064a\u062f");
  const StatusIcon = statusConfig.icon;
  const phone = getCustomFieldValue(task, "Phone number ");
  const quantity = getCustomFieldValue(task, "\u0627\u0644\u0643\u0645\u064a\u0629");
  const size = getCustomFieldValue(task, "\u0627\u0644\u0645\u0642\u0627\u0633");
  const pattern = getCustomFieldValue(task, "\u0627\u0644\u0646\u0642\u0634\u0629");
  const { designImages } = getAllImageAttachments(task);
  const hasImages = designImages.length > 0;

  return (
    <Card className="task-card cursor-pointer border hover:border-primary/30 transition-all duration-200 overflow-hidden" onClick={onClick}>
      {hasImages && (
        <div className="relative h-36 bg-muted/20 overflow-hidden">
          <img
            src={designImages[0].thumbnail_medium || designImages[0].thumbnail_large || designImages[0].url}
            alt={designImages[0].title || "\u0635\u0648\u0631\u0629 \u0627\u0644\u0646\u0642\u0634\u0629"}
            className="w-full h-full object-cover"
            loading="lazy"
          />
          {designImages.length > 1 && (
            <div className="absolute bottom-2 left-2 bg-black/60 backdrop-blur-sm text-white text-xs px-2 py-1 rounded-full flex items-center gap-1">
              <ImageIcon className="h-3 w-3" />
              +{designImages.length - 1}
            </div>
          )}
          <div className="absolute top-2 right-2">
            <Badge variant="secondary" className={`text-xs font-medium px-2 py-0.5 ${statusConfig.bgClass} ${statusConfig.colorClass} border ${statusConfig.borderClass} shadow-sm`}>
              <StatusIcon className="h-3 w-3 ml-1" />
              {statusConfig.label}
            </Badge>
          </div>
        </div>
      )}
      <CardContent className="p-4">
        {!hasImages && (
          <div className="flex items-start justify-between gap-3 mb-3">
            <div className="flex items-center gap-2 min-w-0">
              <Hash className="h-4 w-4 text-muted-foreground shrink-0" />
              <span className="font-bold text-lg tracking-wide">{task.name}</span>
            </div>
            <Badge variant="secondary" className={`shrink-0 text-xs font-medium px-2.5 py-1 ${statusConfig.bgClass} ${statusConfig.colorClass} border ${statusConfig.borderClass}`}>
              <StatusIcon className="h-3 w-3 ml-1" />
              {statusConfig.label}
            </Badge>
          </div>
        )}
        {hasImages && (
          <div className="flex items-center gap-2 min-w-0 mb-3">
            <Hash className="h-4 w-4 text-muted-foreground shrink-0" />
            <span className="font-bold text-lg tracking-wide">{task.name}</span>
          </div>
        )}
        <div className="grid grid-cols-2 gap-2 text-sm">
          {phone && (
            <div className="flex items-center gap-1.5 text-muted-foreground">
              <Phone className="h-3.5 w-3.5" />
              <span className="truncate" dir="ltr">{phone}</span>
            </div>
          )}
          {quantity && (
            <div className="flex items-center gap-1.5 text-muted-foreground">
              <Package className="h-3.5 w-3.5" />
              <span className="truncate">{quantity}</span>
            </div>
          )}
          {size && (
            <div className="flex items-center gap-1.5 text-muted-foreground">
              <Ruler className="h-3.5 w-3.5" />
              <span className="truncate">{size}</span>
            </div>
          )}
          {pattern && (
            <div className="flex items-center gap-1.5 text-muted-foreground">
              <Palette className="h-3.5 w-3.5" />
              <span className="truncate">{pattern}</span>
            </div>
          )}
        </div>
        {task.assignees?.length > 0 && (
          <div className="flex items-center gap-1.5 mt-3 pt-3 border-t">
            <User className="h-3.5 w-3.5 text-muted-foreground" />
            <div className="flex gap-1 flex-wrap">
              {task.assignees.slice(0, 3).map((a: any) => (
                <span key={a.id} className="text-xs bg-secondary text-secondary-foreground px-2 py-0.5 rounded-full">
                  {a.username || a.initials}
                </span>
              ))}
              {task.assignees.length > 3 && (
                <span className="text-xs text-muted-foreground">+{task.assignees.length - 3}</span>
              )}
            </div>
          </div>
        )}
        <div className="flex items-center gap-1.5 mt-2 text-xs text-muted-foreground">
          <Clock className="h-3 w-3" />
          <span>{formatDate(task.date_updated)}</span>
        </div>
      </CardContent>
    </Card>
  );
}

/* ─── Image Upload Section ─── */
function ImageUploadSection({
  taskId,
  onUploadComplete,
}: {
  taskId: string;
  onUploadComplete: () => void;
}) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<{ total: number; done: number }>({ total: 0, done: 0 });
  const [uploadResults, setUploadResults] = useState<Array<{ name: string; success: boolean; error?: string }>>([]);

  const handleFiles = useCallback(async (files: FileList | File[]) => {
    const fileArray = Array.from(files);
    const imageFiles = fileArray.filter((f) => f.type.startsWith("image/") || f.type === "application/pdf");

    if (imageFiles.length === 0) {
      toast.error("\u0644\u0627 \u062a\u0648\u062c\u062f \u0635\u0648\u0631 \u0635\u0627\u0644\u062d\u0629", {
        description: "\u064a\u0631\u062c\u0649 \u0627\u062e\u062a\u064a\u0627\u0631 \u0635\u0648\u0631 (JPG, PNG, GIF, WebP) \u0623\u0648 \u0645\u0644\u0641\u0627\u062a PDF",
      });
      return;
    }

    const maxSize = 25 * 1024 * 1024;
    const oversized = imageFiles.filter((f) => f.size > maxSize);
    if (oversized.length > 0) {
      toast.error("\u062d\u062c\u0645 \u0627\u0644\u0645\u0644\u0641 \u0643\u0628\u064a\u0631 \u062c\u062f\u0627\u064b", {
        description: `\u0627\u0644\u062d\u062f \u0627\u0644\u0623\u0642\u0635\u0649 25 \u0645\u064a\u062c\u0627\u0628\u0627\u064a\u062a \u0644\u0643\u0644 \u0645\u0644\u0641`,
      });
      return;
    }

    setUploading(true);
    setUploadProgress({ total: imageFiles.length, done: 0 });
    setUploadResults([]);

    const formData = new FormData();
    imageFiles.forEach((file) => formData.append("files", file));

    try {
      const response = await fetch(`/api/upload-attachment/${taskId}`, {
        method: "POST",
        body: formData,
      });

      const data = await response.json();

      if (response.ok && data.success) {
        setUploadResults(
          imageFiles.map((f) => ({ name: f.name, success: true }))
        );
        toast.success(`\u062a\u0645 \u0631\u0641\u0639 ${imageFiles.length} \u0645\u0644\u0641 \u0628\u0646\u062c\u0627\u062d`, {
          description: "\u062a\u0645 \u0625\u0631\u0641\u0627\u0642 \u0627\u0644\u0635\u0648\u0631 \u0628\u0627\u0644\u0637\u0644\u0628 \u0641\u064a ClickUp",
        });
        onUploadComplete();
      } else {
        setUploadResults(
          imageFiles.map((f) => ({ name: f.name, success: false, error: data.error }))
        );
        toast.error("\u0641\u0634\u0644 \u0631\u0641\u0639 \u0627\u0644\u0645\u0644\u0641\u0627\u062a", {
          description: data.error || "\u062d\u062f\u062b \u062e\u0637\u0623 \u0623\u062b\u0646\u0627\u0621 \u0627\u0644\u0631\u0641\u0639",
        });
      }
    } catch (err: any) {
      setUploadResults(
        imageFiles.map((f) => ({ name: f.name, success: false, error: err.message }))
      );
      toast.error("\u0641\u0634\u0644 \u0631\u0641\u0639 \u0627\u0644\u0645\u0644\u0641\u0627\u062a", {
        description: "\u062a\u0623\u0643\u062f \u0645\u0646 \u0627\u062a\u0635\u0627\u0644\u0643 \u0628\u0627\u0644\u0625\u0646\u062a\u0631\u0646\u062a",
      });
    } finally {
      setUploading(false);
      setUploadProgress({ total: 0, done: 0 });
    }
  }, [taskId, onUploadComplete]);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    if (e.dataTransfer.files.length > 0) {
      handleFiles(e.dataTransfer.files);
    }
  }, [handleFiles]);

  return (
    <div className="space-y-3">
      <h3 className="text-sm font-semibold flex items-center gap-2">
        <Upload className="h-4 w-4 text-primary" />
        {"\u0631\u0641\u0639 \u0635\u0648\u0631 \u062c\u062f\u064a\u062f\u0629"}
      </h3>
      <div
        className={`relative border-2 border-dashed rounded-xl p-6 text-center transition-all duration-200 cursor-pointer ${
          isDragging
            ? "border-primary bg-primary/5 scale-[1.01]"
            : "border-muted-foreground/20 hover:border-primary/40 hover:bg-muted/20"
        } ${uploading ? "pointer-events-none opacity-60" : ""}`}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={() => !uploading && fileInputRef.current?.click()}
      >
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept="image/*,.pdf"
          className="hidden"
          onChange={(e) => e.target.files && handleFiles(e.target.files)}
        />
        {uploading ? (
          <div className="space-y-3">
            <Loader2 className="h-8 w-8 animate-spin text-primary mx-auto" />
            <p className="text-sm font-medium">{"\u062c\u0627\u0631\u064a \u0631\u0641\u0639 \u0627\u0644\u0635\u0648\u0631..."}</p>
            <p className="text-xs text-muted-foreground">
              {uploadProgress.total} {"\u0645\u0644\u0641"}
            </p>
          </div>
        ) : (
          <div className="space-y-2">
            <div className="mx-auto h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center">
              <Plus className="h-6 w-6 text-primary" />
            </div>
            <p className="text-sm font-medium">{"\u0627\u0633\u062d\u0628 \u0627\u0644\u0635\u0648\u0631 \u0647\u0646\u0627 \u0623\u0648 \u0627\u0636\u063a\u0637 \u0644\u0644\u0627\u062e\u062a\u064a\u0627\u0631"}</p>
            <p className="text-xs text-muted-foreground">
              {"JPG, PNG, GIF, WebP, PDF \u2014 \u0627\u0644\u062d\u062f \u0627\u0644\u0623\u0642\u0635\u0649 25 \u0645\u064a\u062c\u0627\u0628\u0627\u064a\u062a \u0644\u0643\u0644 \u0645\u0644\u0641"}
            </p>
          </div>
        )}
      </div>
      {uploadResults.length > 0 && (
        <div className="space-y-1.5">
          {uploadResults.map((r, i) => (
            <div key={i} className={`flex items-center gap-2 text-xs p-2 rounded-lg ${r.success ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-700"}`}>
              {r.success ? <CheckCircle2 className="h-3.5 w-3.5" /> : <AlertCircle className="h-3.5 w-3.5" />}
              <span className="truncate">{r.name}</span>
              {r.success ? "\u2014 \u062a\u0645 \u0627\u0644\u0631\u0641\u0639" : `\u2014 ${r.error || "\u0641\u0634\u0644"}`}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/* ─── Task Detail Dialog ─── */
function TaskDetailDialog({
  task,
  open,
  onOpenChange,
  onStatusUpdate,
  isUpdating,
  onRefresh,
}: {
  task: any;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onStatusUpdate: (taskId: string, newStatus: string, taskName?: string, oldStatus?: string) => void;
  isUpdating: boolean;
  onRefresh: () => void;
}) {
  if (!task) return null;
  const statusConfig = getStatusConfig(task.status?.status || "\u0637\u0644\u0628 \u062c\u062f\u064a\u062f");
  const StatusIcon = statusConfig.icon;
  const { designImages, receiptImages } = getAllImageAttachments(task);

  const customFieldsToShow = [
    { name: "Phone number ", label: "\u0631\u0642\u0645 \u0627\u0644\u0647\u0627\u062a\u0641", icon: Phone },
    { name: "\u0627\u0644\u0643\u0645\u064a\u0629", label: "\u0627\u0644\u0643\u0645\u064a\u0629", icon: Package },
    { name: "\u0627\u0644\u0645\u0642\u0627\u0633", label: "\u0627\u0644\u0645\u0642\u0627\u0633", icon: Ruler },
    { name: "\u0627\u0644\u0646\u0642\u0634\u0629", label: "\u0627\u0644\u0646\u0642\u0634\u0629", icon: Palette },
    { name: "\u062d\u0627\u0644\u0629 \u0627\u0644\u062f\u0641\u0639", label: "\u062d\u0627\u0644\u0629 \u0627\u0644\u062f\u0641\u0639", icon: FileText },
    { name: "\u0627\u0644\u062a\u0648\u0635\u064a\u0644", label: "\u0627\u0644\u062a\u0648\u0635\u064a\u0644", icon: Truck },
    { name: "\u0643\u0645\u064a\u0629 200*75 | \u0645\u0642\u0627\u0633 \u062b\u0627\u0628\u062a", label: "\u0643\u0645\u064a\u0629 200\u00d775", icon: Package },
    { name: "\u0643\u0645\u064a\u0629 100*75 | \u0645\u0642\u0627\u0633 \u062b\u0627\u0628\u062a", label: "\u0643\u0645\u064a\u0629 100\u00d775", icon: Package },
    { name: "\u0635\u0627\u0641\u064a \u0623\u0645\u062a\u0627\u0631 \u0627\u0644\u062c\u0644\u0633\u0629 \u0644\u0644\u062a\u0635\u0646\u064a\u0639", label: "\u0635\u0627\u0641\u064a \u0627\u0644\u0623\u0645\u062a\u0627\u0631 \u0644\u0644\u062a\u0635\u0646\u064a\u0639", icon: Ruler },
    { name: "\u0635\u0627\u0641\u064a \u0623\u0645\u062a\u0627\u0631 \u0627\u0644\u062c\u0644\u0633\u0629 \u0644\u0644\u062a\u0635\u0646\u064a\u0639 \u0627\u0644\u0645\u062d\u0633\u0648\u0628 \u0639\u0644\u0649 \u0627\u0644\u062e\u064a\u0627\u0637 ", label: "\u0623\u0645\u062a\u0627\u0631 \u0627\u0644\u062e\u064a\u0627\u0637", icon: Ruler },
    { name: "\u0635\u0627\u0641\u064a \u0623\u0645\u062a\u0627\u0631 \u0627\u0644\u062c\u0644\u0633\u0629 \u0644\u0644\u062a\u0635\u0646\u064a\u0639 \u0627\u0644\u0645\u062d\u0633\u0648\u0628 \u0639\u0644\u0649 \u0627\u0644\u0639\u0645\u064a\u0644", label: "\u0623\u0645\u062a\u0627\u0631 \u0627\u0644\u0639\u0645\u064a\u0644", icon: Ruler },
    { name: "\u0625\u062c\u0645\u0627\u0644\u064a \u0623\u0645\u062a\u0627\u0631 \u0627\u0644\u062c\u0644\u0633\u0629 \u0627\u0644\u0645\u062d\u0633\u0648\u0628\u0629 \u0639\u0644\u0649 \u0627\u0644\u0639\u0645\u064a\u0644", label: "\u0625\u062c\u0645\u0627\u0644\u064a \u0627\u0644\u0623\u0645\u062a\u0627\u0631", icon: Ruler },
    { name: "\u0648\u0635\u0641 \u0627\u0644\u0645\u0642\u0627\u0633 \u0627\u0644\u0645\u062e\u0635\u0635 \u0628\u062f\u0642\u0629", label: "\u0648\u0635\u0641 \u0627\u0644\u0645\u0642\u0627\u0633 \u0627\u0644\u0645\u062e\u0635\u0635", icon: FileText },
    { name: "\u0645\u0644\u0627\u062d\u0638\u0627\u062a ", label: "\u0645\u0644\u0627\u062d\u0638\u0627\u062a", icon: FileText },
    { name: "\u062a\u0645 \u0631\u0641\u0639 \u0627\u0644\u0637\u0644\u0628 \u0639\u0628\u0631 :", label: "\u0631\u064f\u0641\u0639 \u0628\u0648\u0627\u0633\u0637\u0629", icon: User },
  ];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] p-0 gap-0" dir="rtl">
        <DialogHeader className="p-6 pb-4 border-b bg-muted/30">
          <div className="flex items-center justify-between">
            <DialogTitle className="text-xl font-bold flex items-center gap-2">
              <Hash className="h-5 w-5 text-primary" />
              {"\u0637\u0644\u0628 \u0631\u0642\u0645"} {task.name}
            </DialogTitle>
            <a href={task.url} target="_blank" rel="noopener noreferrer" className="text-muted-foreground hover:text-primary transition-colors">
              <ExternalLink className="h-4 w-4" />
            </a>
          </div>
          <div className="flex items-center gap-3 mt-3">
            <Badge variant="secondary" className={`text-sm font-medium px-3 py-1.5 ${statusConfig.bgClass} ${statusConfig.colorClass} border ${statusConfig.borderClass}`}>
              <StatusIcon className="h-4 w-4 ml-1.5" />
              {statusConfig.label}
            </Badge>
            {designImages.length > 0 && (
              <Badge variant="outline" className="text-xs gap-1">
                <ImageIcon className="h-3 w-3" />
                {designImages.length} {"\u0635\u0648\u0631\u0629"}
              </Badge>
            )}
          </div>
        </DialogHeader>
        <ScrollArea className="max-h-[55vh]">
          <div className="p-6 space-y-6">
            {/* Status Update Section */}
            <div className="p-4 rounded-xl bg-muted/40 border">
              <h3 className="text-sm font-semibold mb-3 flex items-center gap-2">
                <RefreshCw className="h-4 w-4 text-primary" />
                {"\u062a\u062d\u062f\u064a\u062b \u0627\u0644\u062d\u0627\u0644\u0629"}
              </h3>
              <div className="flex gap-2 flex-wrap">
                {ALL_STATUSES.map((status) => {
                  const config = getStatusConfig(status);
                  if (!config) return null;
                  const Icon = config.icon;
                  const isActive = task.status?.status === status;
                  return (
                    <Button key={status} variant={isActive ? "default" : "outline"} size="sm" disabled={isActive || isUpdating}
                      onClick={() => onStatusUpdate(task.id, status, task.name, task.status?.status)}
                      className={`text-xs ${isActive ? "" : `${config.bgClass} ${config.colorClass} border ${config.borderClass} hover:opacity-80`}`}>
                      {isUpdating ? <Loader2 className="h-3 w-3 ml-1 animate-spin" /> : <Icon className="h-3 w-3 ml-1" />}
                      {config.label}
                    </Button>
                  );
                })}
              </div>
            </div>

            {/* Design Images Gallery */}
            <ImageGallery
              images={designImages}
              title={"\u0635\u0648\u0631 \u0627\u0644\u0646\u0642\u0634\u0629 \u0648\u0627\u0644\u062a\u0635\u0645\u064a\u0645"}
              icon={ImageIcon}
            />

            {/* Receipt Images Gallery */}
            <ImageGallery
              images={receiptImages}
              title={"\u0625\u064a\u0635\u0627\u0644 \u0627\u0644\u062a\u062d\u0648\u064a\u0644"}
              icon={FileText}
            />

            {/* Upload New Images */}
            <ImageUploadSection
              taskId={task.id}
              onUploadComplete={onRefresh}
            />

            {/* Custom Fields */}
            <div className="space-y-3">
              <h3 className="text-sm font-semibold flex items-center gap-2">
                <FileText className="h-4 w-4 text-primary" />
                {"\u062a\u0641\u0627\u0635\u064a\u0644 \u0627\u0644\u0637\u0644\u0628"}
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {customFieldsToShow.map(({ name, label, icon: Icon }) => {
                  const value = getCustomFieldValue(task, name);
                  if (!value) return null;
                  return (
                    <div key={name} className="flex items-start gap-2.5 p-3 rounded-lg bg-muted/30 border">
                      <Icon className="h-4 w-4 text-muted-foreground mt-0.5 shrink-0" />
                      <div className="min-w-0">
                        <p className="text-xs text-muted-foreground mb-0.5">{label}</p>
                        <p className="text-sm font-medium break-words">{value}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Assignees */}
            {task.assignees?.length > 0 && (
              <div className="space-y-3">
                <h3 className="text-sm font-semibold flex items-center gap-2">
                  <User className="h-4 w-4 text-primary" />
                  {"\u0627\u0644\u0645\u0633\u0624\u0648\u0644\u0648\u0646"}
                </h3>
                <div className="flex flex-wrap gap-2">
                  {task.assignees.map((a: any) => (
                    <div key={a.id} className="flex items-center gap-2 px-3 py-2 rounded-lg bg-muted/30 border text-sm">
                      <div className="h-7 w-7 rounded-full flex items-center justify-center text-xs font-bold text-white shrink-0"
                        style={{ backgroundColor: a.color || "#6366f1" }}>
                        {a.initials || a.username?.charAt(0)}
                      </div>
                      <span className="font-medium">{a.username}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Dates */}
            <div className="space-y-3">
              <h3 className="text-sm font-semibold flex items-center gap-2">
                <Calendar className="h-4 w-4 text-primary" />
                {"\u0627\u0644\u062a\u0648\u0627\u0631\u064a\u062e"}
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="p-3 rounded-lg bg-muted/30 border">
                  <p className="text-xs text-muted-foreground mb-0.5">{"\u062a\u0627\u0631\u064a\u062e \u0627\u0644\u0625\u0646\u0634\u0627\u0621"}</p>
                  <p className="text-sm font-medium">{formatDate(task.date_created)}</p>
                </div>
                <div className="p-3 rounded-lg bg-muted/30 border">
                  <p className="text-xs text-muted-foreground mb-0.5">{"\u0622\u062e\u0631 \u062a\u062d\u062f\u064a\u062b"}</p>
                  <p className="text-sm font-medium">{formatDate(task.date_updated)}</p>
                </div>
                {task.due_date && (
                  <div className="p-3 rounded-lg bg-muted/30 border">
                    <p className="text-xs text-muted-foreground mb-0.5">{"\u062a\u0627\u0631\u064a\u062e \u0627\u0644\u0627\u0633\u062a\u062d\u0642\u0627\u0642"}</p>
                    <p className="text-sm font-medium">{formatDate(task.due_date)}</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
}

/* ─── Main Page ─── */
export default function Home() {
  const [searchQuery, setSearchQuery] = useState("");
  const [activeTab, setActiveTab] = useState("\u0627\u0644\u0643\u0644");
  const [selectedTask, setSelectedTask] = useState<any>(null);
  const [detailOpen, setDetailOpen] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [creatorFilter, setCreatorFilter] = useState("");

  const handleExport = async (format: "excel" | "pdf", status?: string) => {
    setIsExporting(true);
    try {
      const params = new URLSearchParams();
      if (status) params.set("status", status);
      const url = `/api/export/${format}?${params.toString()}`;
      const response = await fetch(url);
      if (!response.ok) throw new Error("فشل التصدير");
      const blob = await response.blob();
      const downloadUrl = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = downloadUrl;
      const ext = format === "excel" ? "xlsx" : "pdf";
      const statusLabel = status || "جميع-الطلبات";
      a.download = `${statusLabel}-${new Date().toISOString().slice(0, 10)}.${ext}`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(downloadUrl);
      toast.success("تم التصدير بنجاح", {
        description: `تم تحميل ملف ${format === "excel" ? "Excel" : "PDF"} بنجاح`,
      });
    } catch (error: any) {
      toast.error("فشل التصدير", { description: error.message });
    } finally {
      setIsExporting(false);
    }
  };

  const { data: tasksData, isLoading, isRefetching, refetch } = trpc.clickup.getTasks.useQuery(undefined, {
    refetchInterval: 60000,
    staleTime: 30000,
  });

  const utils = trpc.useUtils();

  const updateStatusMutation = trpc.clickup.updateStatus.useMutation({
    onSuccess: () => {
      // Close dialog first to prevent DOM conflicts during re-render
      setDetailOpen(false);
      setSelectedTask(null);
      toast.success("\u062a\u0645 \u062a\u062d\u062f\u064a\u062b \u0627\u0644\u062d\u0627\u0644\u0629 \u0628\u0646\u062c\u0627\u062d", {
        description: "\u062a\u0645 \u0645\u0632\u0627\u0645\u0646\u0629 \u0627\u0644\u062a\u062d\u062f\u064a\u062b \u0645\u0639 ClickUp",
      });
      // Use invalidate instead of refetch to let React Query handle it gracefully
      setTimeout(() => {
        utils.clickup.getTasks.invalidate();
      }, 100);
    },
    onError: (error) => {
      toast.error("\u0641\u0634\u0644 \u062a\u062d\u062f\u064a\u062b \u0627\u0644\u062d\u0627\u0644\u0629", { description: error.message });
    },
  });

  const handleStatusUpdate = (taskId: string, newStatus: string, taskName?: string, oldStatus?: string) => {
    updateStatusMutation.mutate({ taskId, newStatus, taskName, oldStatus });
  };

  const tasks = tasksData?.tasks || [];

  const filteredTasks = useMemo(() => {
    let filtered = tasks;
    if (searchQuery.trim()) {
      const query = searchQuery.trim().toLowerCase();
      filtered = filtered.filter((task: any) => {
        const nameMatch = task.name?.toLowerCase().includes(query);
        const descMatch = task.description?.toLowerCase().includes(query);
        const assigneeMatch = task.assignees?.some((a: any) =>
          a.username?.toLowerCase().includes(query) || a.email?.toLowerCase().includes(query)
        );
        const customFieldMatch = task.custom_fields?.some((cf: any) => {
          if (cf.type === "phone" && typeof cf.value === "object") {
            return (cf.value?.phone_number || "").toLowerCase().includes(query);
          }
          const val = String(cf.value || "").toLowerCase();
          return val.includes(query);
        });
        return nameMatch || descMatch || assigneeMatch || customFieldMatch;
      });
    }
    if (activeTab !== "\u0627\u0644\u0643\u0644") {
      filtered = filtered.filter((task: any) => task.status?.status === activeTab);
    }
    if (dateFrom) {
      const fromDate = new Date(dateFrom);
      fromDate.setHours(0, 0, 0, 0);
      filtered = filtered.filter((task: any) => {
        const taskDate = new Date(parseInt(task.date_created));
        return taskDate >= fromDate;
      });
    }
    if (dateTo) {
      const toDate = new Date(dateTo);
      toDate.setHours(23, 59, 59, 999);
      filtered = filtered.filter((task: any) => {
        const taskDate = new Date(parseInt(task.date_created));
        return taskDate <= toDate;
      });
    }
    if (creatorFilter) {
      filtered = filtered.filter((task: any) => task.creator?.username === creatorFilter);
    }
    return filtered;
  }, [tasks, searchQuery, activeTab, dateFrom, dateTo, creatorFilter]);

  const uniqueCreators = useMemo(() => {
    const creators = new Set<string>();
    tasks.forEach((task: any) => {
      if (task.creator?.username) creators.add(task.creator.username);
    });
    return Array.from(creators).sort();
  }, [tasks]);

  const hasActiveHomeFilters = dateFrom || dateTo || creatorFilter;

  const statusCounts = useMemo(() => {
    const counts: Record<string, number> = { "\u0627\u0644\u0643\u0644": tasks.length };
    STATUS_ORDER.forEach((s) => (counts[s] = 0));
    tasks.forEach((task: any) => {
      const status = task.status?.status;
      if (status) {
        counts[status] = (counts[status] || 0) + 1;
      }
    });
    return counts;
  }, [tasks]);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background" dir="rtl">
        <div className="text-center space-y-4">
          <Loader2 className="h-12 w-12 animate-spin text-primary mx-auto" />
          <div>
            <h2 className="text-xl font-bold text-foreground">{"\u062c\u0627\u0631\u064a \u062a\u062d\u0645\u064a\u0644 \u0627\u0644\u0637\u0644\u0628\u0627\u062a"}</h2>
            <p className="text-muted-foreground mt-1">{"\u064a\u062a\u0645 \u062c\u0644\u0628 \u0627\u0644\u0628\u064a\u0627\u0646\u0627\u062a \u0645\u0646 ClickUp..."}</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background" dir="rtl">
      <header className="sticky top-0 z-50 bg-background/80 backdrop-blur-xl border-b">
        <div className="container py-4">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold text-foreground">{"\u0637\u0644\u0628\u0627\u062a \u062a\u0648\u0631\u064a\u062f/\u062a\u0635\u0646\u064a\u0639 \u0637\u0642\u0645 \u0627\u0644\u062c\u0644\u0633\u0629 \u0627\u0644\u0623\u0631\u0636\u064a\u0629"}</h1>
              <p className="text-sm text-muted-foreground mt-0.5">
                {"\u0625\u062c\u0645\u0627\u0644\u064a \u0627\u0644\u0637\u0644\u0628\u0627\u062a:"} {tasks.length} {"\u0637\u0644\u0628"}
                {tasksData?.fetchedAt && (
                  <span className="mr-2"> {"\u2014 \u0622\u062e\u0631 \u062a\u062d\u062f\u064a\u062b:"} {new Date(tasksData.fetchedAt).toLocaleTimeString("ar-SA")}</span>
                )}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" size="sm" className="gap-2" disabled={isExporting}>
                    {isExporting ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileDown className="h-4 w-4" />}
                    {"تصدير"}
                    <ChevronDown className="h-3 w-3" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56">
                  {/* Export All */}
                  <DropdownMenuItem onClick={() => handleExport("excel")} className="gap-2 cursor-pointer">
                    <FileSpreadsheet className="h-4 w-4 text-green-600" />
                    {"تصدير الكل - Excel"}
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => handleExport("pdf")} className="gap-2 cursor-pointer">
                    <FileText className="h-4 w-4 text-red-600" />
                    {"تصدير الكل - PDF"}
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  {/* Export by Status - Excel */}
                  <DropdownMenuSub>
                    <DropdownMenuSubTrigger className="gap-2 cursor-pointer">
                      <FileSpreadsheet className="h-4 w-4 text-green-600" />
                      {"تصدير حسب الحالة - Excel"}
                    </DropdownMenuSubTrigger>
                    <DropdownMenuSubContent>
                      {STATUS_ORDER.map((status) => {
                        const config = getStatusConfig(status);
                        const Icon = config.icon;
                        return (
                          <DropdownMenuItem key={status} onClick={() => handleExport("excel", status)} className="gap-2 cursor-pointer">
                            <Icon className="h-3.5 w-3.5" />
                            {config.label}
                            <Badge variant="secondary" className={`mr-auto text-xs ${config.bgClass} ${config.colorClass}`}>{statusCounts[status] || 0}</Badge>
                          </DropdownMenuItem>
                        );
                      })}
                    </DropdownMenuSubContent>
                  </DropdownMenuSub>
                  {/* Export by Status - PDF */}
                  <DropdownMenuSub>
                    <DropdownMenuSubTrigger className="gap-2 cursor-pointer">
                      <FileText className="h-4 w-4 text-red-600" />
                      {"تصدير حسب الحالة - PDF"}
                    </DropdownMenuSubTrigger>
                    <DropdownMenuSubContent>
                      {STATUS_ORDER.map((status) => {
                        const config = getStatusConfig(status);
                        const Icon = config.icon;
                        return (
                          <DropdownMenuItem key={status} onClick={() => handleExport("pdf", status)} className="gap-2 cursor-pointer">
                            <Icon className="h-3.5 w-3.5" />
                            {config.label}
                            <Badge variant="secondary" className={`mr-auto text-xs ${config.bgClass} ${config.colorClass}`}>{statusCounts[status] || 0}</Badge>
                          </DropdownMenuItem>
                        );
                      })}
                    </DropdownMenuSubContent>
                  </DropdownMenuSub>
                </DropdownMenuContent>
              </DropdownMenu>
              <Button variant="outline" size="sm" onClick={() => refetch()} disabled={isRefetching} className="gap-2">
                <RefreshCw className={`h-4 w-4 ${isRefetching ? "animate-spin" : ""}`} />
                {"تحديث"}
              </Button>
              <Link href="/logs">
                <Button variant="outline" size="sm" className="gap-2">
                  <History className="h-4 w-4" />
                  {"سجل التحويلات"}
                </Button>
              </Link>
              <Link href="/duplicates">
                <Button variant="outline" size="sm" className="gap-2">
                  <Copy className="h-4 w-4" />
                  {"المكررات"}
                </Button>
              </Link>
            </div>
          </div>
          <div className="mt-4 relative">
            <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder={"\u0627\u0628\u062d\u062b \u0628\u0631\u0642\u0645 \u0627\u0644\u0637\u0644\u0628\u060C \u0631\u0642\u0645 \u0627\u0644\u0647\u0627\u062a\u0641\u060C \u0627\u0633\u0645 \u0627\u0644\u0645\u0633\u0624\u0648\u0644..."}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pr-10 bg-muted/30 border-muted-foreground/10 focus:bg-background transition-colors"
            />
          </div>
          {/* ═══ Filters Row: Date + Creator ═══ */}
          <div className="mt-3 flex flex-col sm:flex-row items-end gap-3">
            <div className="w-full sm:w-44">
              <label className="text-xs font-medium text-muted-foreground mb-1 block">
                <Calendar className="inline h-3 w-3 ml-1" />
                من تاريخ
              </label>
              <Input
                type="date"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
                className="bg-muted/30 border-muted-foreground/10 focus:bg-background transition-colors h-9 text-sm"
              />
            </div>
            <div className="w-full sm:w-44">
              <label className="text-xs font-medium text-muted-foreground mb-1 block">
                <Calendar className="inline h-3 w-3 ml-1" />
                إلى تاريخ
              </label>
              <Input
                type="date"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
                className="bg-muted/30 border-muted-foreground/10 focus:bg-background transition-colors h-9 text-sm"
              />
            </div>
            <div className="w-full sm:w-52">
              <label className="text-xs font-medium text-muted-foreground mb-1 block">
                <User className="inline h-3 w-3 ml-1" />
                المنشئ
              </label>
              <Select
                value={creatorFilter}
                onValueChange={(value) => setCreatorFilter(value === "all" ? "" : value)}
              >
                <SelectTrigger className="bg-muted/30 border-muted-foreground/10 focus:bg-background h-9 text-sm">
                  <SelectValue placeholder="جميع المنشئين" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">جميع المنشئين</SelectItem>
                  {uniqueCreators.map((creator) => (
                    <SelectItem key={creator} value={creator}>
                      <div className="flex items-center gap-2">
                        <div className="w-5 h-5 rounded-full bg-gradient-to-br from-blue-500 to-indigo-500 flex items-center justify-center text-white text-[10px] font-bold shrink-0">
                          {creator.charAt(0).toUpperCase()}
                        </div>
                        {creator}
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex-1" />
            {hasActiveHomeFilters && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => { setDateFrom(""); setDateTo(""); setCreatorFilter(""); }}
                className="text-red-500 hover:text-red-700 hover:bg-red-50 border-red-200 gap-1.5 shrink-0 h-9"
              >
                <X className="h-3.5 w-3.5" />
                مسح الفلاتر
              </Button>
            )}
          </div>
          {/* Active filter badges */}
          {hasActiveHomeFilters && (
            <div className="mt-2 flex flex-wrap gap-2">
              {dateFrom && (
                <Badge variant="secondary" className="gap-1 py-0.5 px-2 text-xs bg-emerald-50 text-emerald-700 border border-emerald-200">
                  <Calendar className="h-3 w-3" />
                  من: {dateFrom}
                  <button onClick={() => setDateFrom("")} className="mr-1 hover:text-emerald-900"><X className="h-3 w-3" /></button>
                </Badge>
              )}
              {dateTo && (
                <Badge variant="secondary" className="gap-1 py-0.5 px-2 text-xs bg-emerald-50 text-emerald-700 border border-emerald-200">
                  <Calendar className="h-3 w-3" />
                  إلى: {dateTo}
                  <button onClick={() => setDateTo("")} className="mr-1 hover:text-emerald-900"><X className="h-3 w-3" /></button>
                </Badge>
              )}
              {creatorFilter && (
                <Badge variant="secondary" className="gap-1 py-0.5 px-2 text-xs bg-purple-50 text-purple-700 border border-purple-200">
                  <User className="h-3 w-3" />
                  المنشئ: {creatorFilter}
                  <button onClick={() => setCreatorFilter("")} className="mr-1 hover:text-purple-900"><X className="h-3 w-3" /></button>
                </Badge>
              )}
            </div>
          )}
        </div>
      </header>
      <main className="container py-6">
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="w-full justify-start gap-1 bg-muted/40 p-1.5 h-auto flex-wrap">
            <TabsTrigger value={"\u0627\u0644\u0643\u0644"} className="data-[state=active]:bg-background data-[state=active]:shadow-sm text-sm px-4 py-2">
              {"\u0627\u0644\u0643\u0644"}
              <Badge variant="secondary" className="mr-2 text-xs">{statusCounts["\u0627\u0644\u0643\u0644"]}</Badge>
            </TabsTrigger>
            {STATUS_ORDER.map((status) => {
              const config = getStatusConfig(status);
              const Icon = config.icon;
              return (
                <TabsTrigger key={status} value={status} className="data-[state=active]:bg-background data-[state=active]:shadow-sm text-sm px-4 py-2">
                  <Icon className="h-3.5 w-3.5 ml-1.5" />
                  {config.label}
                  <Badge variant="secondary" className={`mr-2 text-xs ${config.bgClass} ${config.colorClass}`}>{statusCounts[status] || 0}</Badge>
                </TabsTrigger>
              );
            })}
          </TabsList>
          <div className="mt-6" key={`tab-content-${activeTab}`}>
            {filteredTasks.length === 0 ? (
              <div className="text-center py-16">
                <Search className="h-12 w-12 text-muted-foreground/40 mx-auto mb-4" />
                <h3 className="text-lg font-semibold text-muted-foreground">{"\u0644\u0627 \u062a\u0648\u062c\u062f \u0646\u062a\u0627\u0626\u062c"}</h3>
                <p className="text-sm text-muted-foreground mt-1">
                  {searchQuery ? "\u062c\u0631\u0628 \u062a\u063a\u064a\u064a\u0631 \u0643\u0644\u0645\u0627\u062a \u0627\u0644\u0628\u062d\u062b" : "\u0644\u0627 \u062a\u0648\u062c\u062f \u0637\u0644\u0628\u0627\u062a \u0641\u064a \u0647\u0630\u0647 \u0627\u0644\u062d\u0627\u0644\u0629"}
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                {filteredTasks.map((task: any) => (
                  <TaskCard key={task.id} task={task} onClick={() => { setSelectedTask(task); setDetailOpen(true); }} />
                ))}
              </div>
            )}
          </div>
        </Tabs>
      </main>
      {selectedTask && (
        <TaskDetailDialog
          task={selectedTask}
          open={detailOpen}
          onOpenChange={(open) => {
            setDetailOpen(open);
            if (!open) setSelectedTask(null);
          }}
          onStatusUpdate={handleStatusUpdate}
          isUpdating={updateStatusMutation.isPending}
          onRefresh={() => utils.clickup.getTasks.invalidate()}
        />
      )}
    </div>
  );
}
