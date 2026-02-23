import { useState, useMemo } from "react";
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
  Search,
  Copy,
  AlertTriangle,
  Hash,
  Calendar,
  User,
  Loader2,
  Home as HomeIcon,
  RefreshCw,
  ExternalLink,
  Phone,
  Palette,
  Ruler,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import { Link } from "wouter";
// Removed framer-motion to fix production DOM insertBefore error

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
};

function getStatusStyle(status: string) {
  return STATUS_COLORS[status] || { bg: "bg-gray-50", text: "text-gray-700", border: "border-gray-200" };
}

function getCustomFieldValue(task: any, fieldName: string): string {
  const field = task.custom_fields?.find((f: any) => f.name === fieldName);
  if (!field || field.value === null || field.value === undefined) return "";
  if (field.type === "labels" && Array.isArray(field.value)) {
    const options = field.type_config?.options || [];
    return field.value.map((val: string) => {
      const opt = options.find((o: any) => o.id === val);
      return opt?.label || opt?.name || "";
    }).filter(Boolean).join("، ");
  }
  if (field.type === "drop_down") {
    const options = field.type_config?.options || [];
    if (typeof field.value === "string" || typeof field.value === "number") {
      const idx = Number(field.value);
      if (!isNaN(idx) && idx >= 0 && idx < options.length) {
        return options[idx]?.name || options[idx]?.label || "";
      }
    }
    return "";
  }
  if (field.type === "phone") {
    return typeof field.value === "object" ? field.value?.phone_number || "" : String(field.value);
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

interface DuplicateGroup {
  name: string;
  tasks: any[];
}

export default function DuplicatesPage() {
  const [search, setSearch] = useState("");
  const [expandedGroups, setExpandedGroups] = useState<Set<string>>(new Set());

  const { data: tasksData, isLoading, refetch, isRefetching } = trpc.clickup.getTasks.useQuery(undefined, {
    refetchInterval: 60000,
    staleTime: 30000,
  });

  const tasks = tasksData?.tasks || [];

  // Find duplicates - group by task name
  const duplicateGroups: DuplicateGroup[] = useMemo(() => {
    const nameMap = new Map<string, any[]>();
    tasks.forEach((task: any) => {
      const name = task.name?.trim();
      if (!name) return;
      if (!nameMap.has(name)) {
        nameMap.set(name, []);
      }
      nameMap.get(name)!.push(task);
    });

    const groups: DuplicateGroup[] = [];
    nameMap.forEach((taskList, name) => {
      if (taskList.length > 1) {
        groups.push({ name, tasks: taskList });
      }
    });

    groups.sort((a, b) => b.tasks.length - a.tasks.length);
    return groups;
  }, [tasks]);

  const filteredGroups = useMemo(() => {
    if (!search.trim()) return duplicateGroups;
    const query = search.trim().toLowerCase();
    return duplicateGroups.filter((group) => {
      if (group.name.toLowerCase().includes(query)) return true;
      return group.tasks.some((task: any) => {
        const phone = getCustomFieldValue(task, "Phone number ");
        return phone.includes(query);
      });
    });
  }, [duplicateGroups, search]);

  const totalDuplicateTasks = filteredGroups.reduce((sum, g) => sum + g.tasks.length, 0);

  const toggleGroup = (name: string) => {
    setExpandedGroups((prev) => {
      const next = new Set(prev);
      if (next.has(name)) {
        next.delete(name);
      } else {
        next.add(name);
      }
      return next;
    });
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-orange-50/20 to-red-50/10" dir="rtl">
      <header className="sticky top-0 z-50 bg-white/80 backdrop-blur-xl border-b border-slate-200/60 shadow-sm">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="p-2.5 bg-gradient-to-br from-orange-500 to-red-500 rounded-xl shadow-lg shadow-orange-500/20">
                <Copy className="h-6 w-6 text-white" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-slate-900">الطلبات المكررة</h1>
                <p className="text-sm text-slate-500">كشف الطلبات التي تم إضافتها أكثر من مرة</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Button variant="outline" size="sm" onClick={() => refetch()} disabled={isRefetching} className="gap-2">
                <RefreshCw className={`h-4 w-4 ${isRefetching ? "animate-spin" : ""}`} />
                تحديث
              </Button>
              <Link href="/">
                <Button variant="outline" size="sm" className="gap-2">
                  <HomeIcon className="h-4 w-4" />
                  الرئيسية
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-6 space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card className="bg-white/70 backdrop-blur border-slate-200/60">
            <CardContent className="p-4 flex items-center gap-4">
              <div className="p-3 bg-orange-100 rounded-xl">
                <AlertTriangle className="h-5 w-5 text-orange-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-slate-900">{filteredGroups.length}</p>
                <p className="text-sm text-slate-500">مجموعات مكررة</p>
              </div>
            </CardContent>
          </Card>
          <Card className="bg-white/70 backdrop-blur border-slate-200/60">
            <CardContent className="p-4 flex items-center gap-4">
              <div className="p-3 bg-red-100 rounded-xl">
                <Copy className="h-5 w-5 text-red-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-slate-900">{totalDuplicateTasks}</p>
                <p className="text-sm text-slate-500">إجمالي الطلبات المكررة</p>
              </div>
            </CardContent>
          </Card>
          <Card className="bg-white/70 backdrop-blur border-slate-200/60">
            <CardContent className="p-4 flex items-center gap-4">
              <div className="p-3 bg-blue-100 rounded-xl">
                <Hash className="h-5 w-5 text-blue-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-slate-900">{tasks.length}</p>
                <p className="text-sm text-slate-500">إجمالي الطلبات</p>
              </div>
            </CardContent>
          </Card>
        </div>

        <Card className="bg-white/70 backdrop-blur border-slate-200/60">
          <CardContent className="p-4">
            <div className="relative">
              <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <Input
                placeholder="بحث برقم الطلب أو رقم الهاتف..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pr-10 bg-white"
              />
            </div>
          </CardContent>
        </Card>

        {isLoading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
            <span className="mr-3 text-slate-500">جاري فحص الطلبات...</span>
          </div>
        ) : filteredGroups.length === 0 ? (
          <Card className="bg-white/70 backdrop-blur border-slate-200/60">
            <CardContent className="flex flex-col items-center justify-center py-20 text-slate-400">
              <Copy className="h-16 w-16 mb-4 opacity-30" />
              <p className="text-lg font-medium">لا توجد طلبات مكررة</p>
              <p className="text-sm">جميع الطلبات فريدة</p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-4">
              {filteredGroups.map((group, groupIndex) => {
                const isExpanded = expandedGroups.has(group.name);
                return (
                  <div
                    key={group.name}
                    className="animate-in fade-in slide-in-from-bottom-2 duration-300"
                    style={{ animationDelay: `${groupIndex * 50}ms` }}
                  >
                    <Card className="bg-white/70 backdrop-blur border-slate-200/60 overflow-hidden">
                      <button
                        onClick={() => toggleGroup(group.name)}
                        className="w-full p-4 flex items-center justify-between hover:bg-slate-50/50 transition-colors"
                      >
                        <div className="flex items-center gap-4">
                          <div className="p-2 bg-orange-100 rounded-lg">
                            <AlertTriangle className="h-5 w-5 text-orange-600" />
                          </div>
                          <div className="text-right">
                            <div className="flex items-center gap-2">
                              <span className="font-bold text-lg text-slate-900">{"طلب رقم"} {group.name}</span>
                              <Badge variant="destructive" className="text-xs">
                                {group.tasks.length} {"مكرر"}
                              </Badge>
                            </div>
                            <p className="text-sm text-slate-500 mt-0.5">
                              {"تم إضافة هذا الطلب"} {group.tasks.length} {"مرات"}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <div className="flex -space-x-2 space-x-reverse">
                            {group.tasks.slice(0, 3).map((task: any) => {
                              const style = getStatusStyle(task.status?.status);
                              return (
                                <Badge key={task.id} variant="outline" className={`text-[10px] ${style.bg} ${style.text} border ${style.border}`}>
                                  {task.status?.status}
                                </Badge>
                              );
                            })}
                          </div>
                          {isExpanded ? (
                            <ChevronUp className="h-5 w-5 text-slate-400" />
                          ) : (
                            <ChevronDown className="h-5 w-5 text-slate-400" />
                          )}
                        </div>
                      </button>

                        {isExpanded && (
                          <div
                            className="overflow-hidden animate-in fade-in duration-200"
                          >
                            <div className="border-t">
                              <Table>
                                <TableHeader>
                                  <TableRow className="bg-slate-50/80">
                                    <TableHead className="text-right font-semibold text-slate-700">#</TableHead>
                                    <TableHead className="text-right font-semibold text-slate-700">{"الحالة"}</TableHead>
                                    <TableHead className="text-right font-semibold text-slate-700">{"رقم الهاتف"}</TableHead>
                                    <TableHead className="text-right font-semibold text-slate-700">{"النقشة"}</TableHead>
                                    <TableHead className="text-right font-semibold text-slate-700">{"المقاس"}</TableHead>
                                    <TableHead className="text-right font-semibold text-slate-700">{"المسؤول"}</TableHead>
                                    <TableHead className="text-right font-semibold text-slate-700">{"تاريخ الإنشاء"}</TableHead>
                                    <TableHead className="text-center font-semibold text-slate-700">{"رابط"}</TableHead>
                                  </TableRow>
                                </TableHeader>
                                <TableBody>
                                  {group.tasks.map((task: any, taskIndex: number) => {
                                    const style = getStatusStyle(task.status?.status);
                                    return (
                                      <TableRow key={task.id} className="hover:bg-orange-50/30 transition-colors">
                                        <TableCell className="text-slate-400 text-sm">{taskIndex + 1}</TableCell>
                                        <TableCell>
                                          <Badge variant="outline" className={`text-xs ${style.bg} ${style.text} border ${style.border}`}>
                                            {task.status?.status}
                                          </Badge>
                                        </TableCell>
                                        <TableCell>
                                          <div className="flex items-center gap-1.5 text-sm">
                                            <Phone className="h-3.5 w-3.5 text-slate-400" />
                                            {getCustomFieldValue(task, "Phone number ") || "—"}
                                          </div>
                                        </TableCell>
                                        <TableCell>
                                          <div className="flex items-center gap-1.5 text-sm">
                                            <Palette className="h-3.5 w-3.5 text-slate-400" />
                                            {getCustomFieldValue(task, "النقشة") || "—"}
                                          </div>
                                        </TableCell>
                                        <TableCell>
                                          <div className="flex items-center gap-1.5 text-sm">
                                            <Ruler className="h-3.5 w-3.5 text-slate-400" />
                                            {getCustomFieldValue(task, "المقاس") || "—"}
                                          </div>
                                        </TableCell>
                                        <TableCell>
                                          <div className="flex items-center gap-2">
                                            {task.assignees && task.assignees.length > 0 ? (
                                              <>
                                                <div className="w-6 h-6 rounded-full bg-gradient-to-br from-blue-500 to-indigo-500 flex items-center justify-center text-white text-[10px] font-bold">
                                                  {task.assignees[0].initials || "?"}
                                                </div>
                                                <span className="text-sm">{task.assignees[0].username || "—"}</span>
                                              </>
                                            ) : (
                                              <span className="text-sm text-slate-400">{"—"}</span>
                                            )}
                                          </div>
                                        </TableCell>
                                        <TableCell>
                                          <div className="flex items-center gap-1.5 text-sm text-slate-600">
                                            <Calendar className="h-3.5 w-3.5 text-slate-400" />
                                            {formatDate(task.date_created)}
                                          </div>
                                        </TableCell>
                                        <TableCell className="text-center">
                                          <a href={task.url} target="_blank" rel="noopener noreferrer"
                                            className="inline-flex items-center justify-center w-8 h-8 rounded-lg hover:bg-slate-100 transition-colors">
                                            <ExternalLink className="h-4 w-4 text-slate-500" />
                                          </a>
                                        </TableCell>
                                      </TableRow>
                                    );
                                  })}
                                </TableBody>
                              </Table>
                            </div>
                          </div>
                        )}
                    </Card>
                  </div>
                );
              })}
          </div>
        )}
      </main>
    </div>
  );
}
