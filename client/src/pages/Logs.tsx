import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Search,
  ArrowRightLeft,
  Clock,
  User,
  Hash,
  Calendar,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Loader2,
  History,
  ArrowRight,
  RefreshCw,
  Home as HomeIcon,
  X,
  Users,
} from "lucide-react";
import { Link } from "wouter";

const STATUS_COLORS: Record<string, { bg: string; text: string; border: string }> = {
  "طلب جديد": { bg: "bg-indigo-50", text: "text-indigo-700", border: "border-indigo-200" },
  "قيد التصنيع": { bg: "bg-amber-50", text: "text-amber-700", border: "border-amber-200" },
  "قيد التوصيل": { bg: "bg-sky-50", text: "text-sky-700", border: "border-sky-200" },
  "في إنتظار استلام العميل": { bg: "bg-emerald-50", text: "text-emerald-700", border: "border-emerald-200" },
  "ملغى": { bg: "bg-red-50", text: "text-red-700", border: "border-red-200" },
  "قيد التعميد مع العميل": { bg: "bg-violet-50", text: "text-violet-700", border: "border-violet-200" },
  "تم التعميد من العميل": { bg: "bg-teal-50", text: "text-teal-700", border: "border-teal-200" },
  "تم التوصيل": { bg: "bg-green-50", text: "text-green-700", border: "border-green-200" },
  "تم الارسال الى المستودع": { bg: "bg-cyan-100", text: "text-cyan-800", border: "border-cyan-200" },
  "complete": { bg: "bg-emerald-100", text: "text-emerald-800", border: "border-emerald-300" },
  "unknown": { bg: "bg-gray-50", text: "text-gray-700", border: "border-gray-200" },
};

function getStatusStyle(status: string) {
  return STATUS_COLORS[status] || STATUS_COLORS["unknown"];
}

function formatLogDate(date: string | Date): string {
  const d = new Date(date);
  return d.toLocaleDateString("ar-SA", {
    year: "numeric",
    month: "long",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

/* ─── Pagination Component ─── */
function PaginationBar({
  page,
  totalPages,
  total,
  limit,
  onPageChange,
  variant = "primary",
}: {
  page: number;
  totalPages: number;
  total: number;
  limit: number;
  onPageChange: (p: number) => void;
  variant?: "primary" | "secondary";
}) {
  if (totalPages <= 1) return null;

  const isPrimary = variant === "primary";

  const getPageNumbers = (): (number | "dots")[] => {
    if (totalPages <= 7) return Array.from({ length: totalPages }, (_, i) => i);
    const items: (number | "dots")[] = [0];
    if (page > 3) items.push("dots");
    const start = Math.max(1, page - 1);
    const end = Math.min(totalPages - 2, page + 1);
    for (let i = start; i <= end; i++) items.push(i);
    if (page < totalPages - 4) items.push("dots");
    items.push(totalPages - 1);
    return items;
  };

  const btnSize = isPrimary ? "h-10 w-10" : "h-8 w-8";
  const textSize = isPrimary ? "text-sm" : "text-xs";

  return (
    <div className={`rounded-xl p-4 ${isPrimary ? "bg-white border-2 border-blue-200 shadow-lg" : "bg-white/80 border border-slate-200 shadow-sm"}`}>
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
        {/* Info */}
        <div className={`${textSize} text-slate-600 font-medium`}>
          عرض{" "}
          <span className="font-bold text-blue-700">{page * limit + 1}</span> -{" "}
          <span className="font-bold text-blue-700">{Math.min((page + 1) * limit, total)}</span>{" "}
          من <span className="font-bold text-blue-700">{total}</span> سجل
        </div>

        {/* Buttons */}
        <div className="flex items-center gap-1.5 flex-wrap justify-center" dir="ltr">
          <Button
            variant="outline"
            size="sm"
            onClick={() => onPageChange(0)}
            disabled={page === 0}
            className={`${isPrimary ? "h-10 px-3" : "h-8 px-2"} rounded-lg font-bold ${textSize} disabled:opacity-30 border-slate-300 hover:bg-blue-50 hover:border-blue-400 hover:text-blue-700`}
          >
            <ChevronsLeft className={isPrimary ? "h-4 w-4 ml-1" : "h-3.5 w-3.5 ml-0.5"} />
            الأولى
          </Button>

          <Button
            variant="outline"
            size="icon"
            onClick={() => onPageChange(Math.max(0, page - 1))}
            disabled={page === 0}
            className={`${btnSize} rounded-lg disabled:opacity-30 border-slate-300 hover:bg-blue-50 hover:border-blue-400`}
          >
            <ChevronLeft className={isPrimary ? "h-5 w-5" : "h-4 w-4"} />
          </Button>

          {getPageNumbers().map((item, idx) => {
            if (item === "dots") {
              return (
                <span key={`d-${idx}`} className={`${btnSize} flex items-center justify-center text-slate-400 font-bold`}>
                  ···
                </span>
              );
            }
            const active = page === item;
            return (
              <Button
                key={`p-${item}`}
                variant={active ? "default" : "outline"}
                size="icon"
                onClick={() => onPageChange(item)}
                className={`${btnSize} rounded-lg ${textSize} font-bold transition-all ${
                  active
                    ? "bg-blue-600 text-white shadow-lg shadow-blue-400/40 hover:bg-blue-700 border-0"
                    : "bg-white border-slate-300 hover:bg-blue-50 hover:border-blue-400 hover:text-blue-700 text-slate-700"
                }`}
              >
                {item + 1}
              </Button>
            );
          })}

          <Button
            variant="outline"
            size="icon"
            onClick={() => onPageChange(Math.min(totalPages - 1, page + 1))}
            disabled={page >= totalPages - 1}
            className={`${btnSize} rounded-lg disabled:opacity-30 border-slate-300 hover:bg-blue-50 hover:border-blue-400`}
          >
            <ChevronRight className={isPrimary ? "h-5 w-5" : "h-4 w-4"} />
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={() => onPageChange(totalPages - 1)}
            disabled={page >= totalPages - 1}
            className={`${isPrimary ? "h-10 px-3" : "h-8 px-2"} rounded-lg font-bold ${textSize} disabled:opacity-30 border-slate-300 hover:bg-blue-50 hover:border-blue-400 hover:text-blue-700`}
          >
            الأخيرة
            <ChevronsRight className={isPrimary ? "h-4 w-4 mr-1" : "h-3.5 w-3.5 mr-0.5"} />
          </Button>
        </div>

        {/* Quick jump */}
        {isPrimary && (
          <div className="flex items-center gap-1.5 text-sm text-slate-600">
            <span>صفحة</span>
            <Input
              type="number"
              min={1}
              max={totalPages}
              value={page + 1}
              onChange={(e) => {
                const val = parseInt(e.target.value);
                if (val >= 1 && val <= totalPages) onPageChange(val - 1);
              }}
              className="w-16 h-10 text-center text-sm font-bold border-slate-300"
            />
            <span>من {totalPages}</span>
          </div>
        )}
      </div>
    </div>
  );
}

/* ─── Main Page ─── */
export default function LogsPage() {
  const [search, setSearch] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [changedByFilter, setChangedByFilter] = useState("");
  const [page, setPage] = useState(0);
  const limit = 25;

  const { data, isLoading, refetch, isRefetching } = trpc.logs.getStatusChangeLogs.useQuery(
    {
      page,
      limit,
      search: search.trim() || undefined,
      dateFrom: dateFrom || undefined,
      dateTo: dateTo || undefined,
      changedBy: changedByFilter || undefined,
    },
    { refetchInterval: 30000, staleTime: 15000 }
  );

  const logs = data?.logs || [];
  const total = data?.total || 0;
  const totalPages = Math.ceil(total / limit);
  const uniqueUsers = data?.uniqueUsers || [];

  const hasActiveFilters = search || dateFrom || dateTo || changedByFilter;

  const clearFilters = () => {
    setSearch("");
    setDateFrom("");
    setDateTo("");
    setChangedByFilter("");
    setPage(0);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50/30 to-indigo-50/20" dir="rtl">
      {/* ═══ Header ═══ */}
      <header className="sticky top-0 z-50 bg-white/90 backdrop-blur-xl border-b border-slate-200/60 shadow-sm">
        <div className="container mx-auto px-4 py-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-gradient-to-br from-blue-600 to-indigo-600 rounded-xl shadow-lg shadow-blue-500/20">
                <History className="h-6 w-6 text-white" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-slate-900">سجل التحويلات</h1>
                <p className="text-xs text-slate-500">تتبع جميع تغييرات حالات الطلبات</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => refetch()}
                disabled={isRefetching}
                className="gap-1.5"
              >
                <RefreshCw className={`h-4 w-4 ${isRefetching ? "animate-spin" : ""}`} />
                تحديث
              </Button>
              <Link href="/">
                <Button variant="outline" size="sm" className="gap-1.5">
                  <HomeIcon className="h-4 w-4" />
                  الرئيسية
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-5 space-y-4">

        {/* ╔═══════════════════════════════════════╗ */}
        {/* ║  ★★★ PAGINATION - TOP OF PAGE ★★★    ║ */}
        {/* ╚═══════════════════════════════════════╝ */}
        <PaginationBar
          page={page}
          totalPages={totalPages}
          total={total}
          limit={limit}
          onPageChange={setPage}
          variant="primary"
        />

        {/* ═══ Stats Cards ═══ */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <Card className="bg-white/80 backdrop-blur border-slate-200/60">
            <CardContent className="p-4 flex items-center gap-3">
              <div className="p-2.5 bg-blue-100 rounded-xl">
                <ArrowRightLeft className="h-5 w-5 text-blue-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-slate-900">{total}</p>
                <p className="text-xs text-slate-500">إجمالي التحويلات</p>
              </div>
            </CardContent>
          </Card>
          <Card className="bg-white/80 backdrop-blur border-slate-200/60">
            <CardContent className="p-4 flex items-center gap-3">
              <div className="p-2.5 bg-emerald-100 rounded-xl">
                <Clock className="h-5 w-5 text-emerald-600" />
              </div>
              <div>
                <p className="text-lg font-bold text-slate-900">
                  {logs.length > 0 ? formatLogDate(logs[0].changedAt) : "—"}
                </p>
                <p className="text-xs text-slate-500">آخر تحويل</p>
              </div>
            </CardContent>
          </Card>
          <Card className="bg-white/80 backdrop-blur border-slate-200/60">
            <CardContent className="p-4 flex items-center gap-3">
              <div className="p-2.5 bg-purple-100 rounded-xl">
                <Users className="h-5 w-5 text-purple-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-slate-900">{uniqueUsers.length}</p>
                <p className="text-xs text-slate-500">مستخدمين نشطين</p>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* ═══ Filters ═══ */}
        <Card className="bg-white/80 backdrop-blur border-slate-200/60">
          <CardContent className="p-4">
            <div className="flex flex-col gap-3">
              {/* Row 1: Search + Creator */}
              <div className="flex flex-col md:flex-row gap-3">
                <div className="flex-1 min-w-0">
                  <label className="text-xs font-semibold text-slate-600 mb-1 block">
                    <Search className="inline h-3 w-3 ml-1" />
                    بحث
                  </label>
                  <div className="relative">
                    <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                    <Input
                      placeholder="بحث برقم الطلب أو اسم المستخدم..."
                      value={search}
                      onChange={(e) => { setSearch(e.target.value); setPage(0); }}
                      className="pr-10 bg-white h-10"
                    />
                  </div>
                </div>
                <div className="w-full md:w-52">
                  <label className="text-xs font-semibold text-slate-600 mb-1 block">
                    <User className="inline h-3 w-3 ml-1" />
                    المنشئ / المستخدم
                  </label>
                  <Select
                    value={changedByFilter}
                    onValueChange={(value) => {
                      setChangedByFilter(value === "all" ? "" : value);
                      setPage(0);
                    }}
                  >
                    <SelectTrigger className="bg-white h-10">
                      <SelectValue placeholder="جميع المستخدمين" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">جميع المستخدمين</SelectItem>
                      {uniqueUsers.map((user) => (
                        <SelectItem key={user} value={user}>
                          <div className="flex items-center gap-2">
                            <div className="w-5 h-5 rounded-full bg-gradient-to-br from-blue-500 to-indigo-500 flex items-center justify-center text-white text-[10px] font-bold shrink-0">
                              {user.charAt(0).toUpperCase()}
                            </div>
                            {user}
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {/* Row 2: Dates + Clear */}
              <div className="flex flex-col md:flex-row gap-3 items-end">
                <div className="w-full md:w-48">
                  <label className="text-xs font-semibold text-slate-600 mb-1 block">
                    <Calendar className="inline h-3 w-3 ml-1" />
                    من تاريخ
                  </label>
                  <Input
                    type="date"
                    value={dateFrom}
                    onChange={(e) => { setDateFrom(e.target.value); setPage(0); }}
                    className="bg-white h-10"
                  />
                </div>
                <div className="w-full md:w-48">
                  <label className="text-xs font-semibold text-slate-600 mb-1 block">
                    <Calendar className="inline h-3 w-3 ml-1" />
                    إلى تاريخ
                  </label>
                  <Input
                    type="date"
                    value={dateTo}
                    onChange={(e) => { setDateTo(e.target.value); setPage(0); }}
                    className="bg-white h-10"
                  />
                </div>
                <div className="flex-1" />
                {hasActiveFilters && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={clearFilters}
                    className="text-red-600 hover:text-red-700 hover:bg-red-50 border-red-200 gap-1 shrink-0 h-10"
                  >
                    <X className="h-4 w-4" />
                    مسح الفلاتر
                  </Button>
                )}
              </div>

              {/* Active filter badges */}
              {hasActiveFilters && (
                <div className="flex flex-wrap gap-2 pt-1">
                  {search && (
                    <Badge variant="secondary" className="gap-1 py-1 px-2.5 bg-blue-50 text-blue-700 border border-blue-200 text-xs">
                      <Search className="h-3 w-3" />
                      بحث: {search}
                      <button onClick={() => { setSearch(""); setPage(0); }} className="mr-1 hover:text-blue-900"><X className="h-3 w-3" /></button>
                    </Badge>
                  )}
                  {changedByFilter && (
                    <Badge variant="secondary" className="gap-1 py-1 px-2.5 bg-purple-50 text-purple-700 border border-purple-200 text-xs">
                      <User className="h-3 w-3" />
                      المنشئ: {changedByFilter}
                      <button onClick={() => { setChangedByFilter(""); setPage(0); }} className="mr-1 hover:text-purple-900"><X className="h-3 w-3" /></button>
                    </Badge>
                  )}
                  {dateFrom && (
                    <Badge variant="secondary" className="gap-1 py-1 px-2.5 bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs">
                      <Calendar className="h-3 w-3" />
                      من: {dateFrom}
                      <button onClick={() => { setDateFrom(""); setPage(0); }} className="mr-1 hover:text-emerald-900"><X className="h-3 w-3" /></button>
                    </Badge>
                  )}
                  {dateTo && (
                    <Badge variant="secondary" className="gap-1 py-1 px-2.5 bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs">
                      <Calendar className="h-3 w-3" />
                      إلى: {dateTo}
                      <button onClick={() => { setDateTo(""); setPage(0); }} className="mr-1 hover:text-emerald-900"><X className="h-3 w-3" /></button>
                    </Badge>
                  )}
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* ═══ Table ═══ */}
        <Card className="bg-white/80 backdrop-blur border-slate-200/60 overflow-hidden">
          <CardHeader className="pb-2 border-b bg-slate-50/50">
            <div className="flex items-center justify-between">
              <CardTitle className="text-base font-semibold flex items-center gap-2">
                <History className="h-5 w-5 text-primary" />
                سجل التحويلات
              </CardTitle>
              <Badge variant="secondary" className="text-xs">{total} سجل</Badge>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            {isLoading ? (
              <div className="flex items-center justify-center py-20">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
                <span className="mr-3 text-slate-500">جاري تحميل السجلات...</span>
              </div>
            ) : logs.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-20 text-slate-400">
                <History className="h-16 w-16 mb-4 opacity-30" />
                <p className="text-lg font-medium">لا توجد سجلات</p>
                <p className="text-sm">
                  {hasActiveFilters
                    ? "لا توجد نتائج مطابقة للفلاتر المحددة"
                    : "ستظهر السجلات عند تحويل حالة أي طلب"}
                </p>
                {hasActiveFilters && (
                  <Button variant="outline" size="sm" onClick={clearFilters} className="mt-4 gap-1">
                    <X className="h-4 w-4" />
                    مسح الفلاتر
                  </Button>
                )}
              </div>
            ) : (
              <ScrollArea className="max-h-[55vh]">
                <div className="overflow-x-auto scrollbar-thin scrollbar-thumb-slate-300 scrollbar-track-slate-100" style={{ minWidth: '100%' }}>
                <Table className="min-w-[900px]">
                  <TableHeader>
                    <TableRow className="bg-slate-50/80 hover:bg-slate-50/80">
                      <TableHead className="text-right font-semibold text-slate-700 w-12">#</TableHead>
                      <TableHead className="text-right font-semibold text-slate-700">
                        <div className="flex items-center gap-1.5"><Hash className="h-3.5 w-3.5" />رقم الطلب</div>
                      </TableHead>
                      <TableHead className="text-right font-semibold text-slate-700">
                        <div className="flex items-center gap-1.5"><ArrowRightLeft className="h-3.5 w-3.5" />الحالة السابقة</div>
                      </TableHead>
                      <TableHead className="w-10"></TableHead>
                      <TableHead className="text-right font-semibold text-slate-700">
                        <div className="flex items-center gap-1.5"><ArrowRightLeft className="h-3.5 w-3.5" />الحالة الجديدة</div>
                      </TableHead>
                      <TableHead className="text-right font-semibold text-slate-700">
                        <div className="flex items-center gap-1.5"><User className="h-3.5 w-3.5" />بواسطة</div>
                      </TableHead>
                      <TableHead className="text-right font-semibold text-slate-700">
                        <div className="flex items-center gap-1.5"><Calendar className="h-3.5 w-3.5" />التاريخ والوقت</div>
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {logs.map((log, index) => {
                      const oldStyle = getStatusStyle(log.oldStatus);
                      const newStyle = getStatusStyle(log.newStatus);
                      return (
                        <TableRow key={log.id} className="border-b border-slate-100 hover:bg-blue-50/30 transition-colors">
                          <TableCell className="text-slate-400 text-sm font-mono">{page * limit + index + 1}</TableCell>
                          <TableCell>
                            <div className="flex items-center gap-2">
                              <div className="p-1.5 bg-slate-100 rounded-lg"><Hash className="h-3.5 w-3.5 text-slate-500" /></div>
                              <span className="font-semibold text-slate-900">{log.taskName}</span>
                            </div>
                          </TableCell>
                          <TableCell>
                            <Badge variant="outline" className={`text-xs ${oldStyle.bg} ${oldStyle.text} border ${oldStyle.border}`}>
                              {log.oldStatus}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-center">
                            <ArrowRight className="h-4 w-4 text-slate-400 mx-auto rotate-180" />
                          </TableCell>
                          <TableCell>
                            <Badge variant="outline" className={`text-xs ${newStyle.bg} ${newStyle.text} border ${newStyle.border}`}>
                              {log.newStatus}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-2">
                              <div className="w-7 h-7 rounded-full bg-gradient-to-br from-blue-500 to-indigo-500 flex items-center justify-center text-white text-xs font-bold">
                                {log.changedBy.charAt(0).toUpperCase()}
                              </div>
                              <div>
                                <p className="text-sm font-medium text-slate-900">{log.changedBy}</p>
                                {log.changedByEmail && <p className="text-xs text-slate-400">{log.changedByEmail}</p>}
                              </div>
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-2 text-sm text-slate-600">
                              <Clock className="h-3.5 w-3.5 text-slate-400" />
                              {formatLogDate(log.changedAt)}
                            </div>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
                </div>
              </ScrollArea>
            )}
          </CardContent>
        </Card>

        {/* ═══ PAGINATION - BOTTOM ═══ */}
        <PaginationBar
          page={page}
          totalPages={totalPages}
          total={total}
          limit={limit}
          onPageChange={setPage}
          variant="secondary"
        />
      </main>
    </div>
  );
}
