import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, useEffect, useRef, Fragment, useMemo } from "react";
import { toast } from "sonner";
import {
  PlayCircle,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  Rocket,
  ArrowLeft,
  ArrowRight,
  FileCheck2,
  CalendarRange,
  ShieldCheck,
  ChevronDown,
  ChevronUp,
  Download,
  Settings2,
  Pencil,
  X,
  Loader2,
  FileSpreadsheet,
  Eye,
  Mail,
  History,
  Info,
  ExternalLink,
  Users,
  Sliders,
  Banknote,
  Trash2,
  RotateCcw,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuItem,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { PageHeader } from "@/components/page-header";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { fmtINR } from "@/lib/utils";
import { payrollApi, employeesApi, entitiesApi, attendanceApi } from "@/api";
import { useAuth } from "@/lib/auth-context";

export const Route = createFileRoute("/payroll/run")({
  validateSearch: (search: Record<string, unknown>) => ({
    period: typeof search.period === "string" ? search.period : undefined,
    runId: search.runId ? Number(search.runId) : undefined,
    action: typeof search.action === "string" ? search.action : undefined,
    tab: typeof search.tab === "string" ? search.tab : undefined,
  }),
  loader: async () => {
    const [employees, payrollRuns, entities] = await Promise.all([
      employeesApi.getAll().catch(() => []),
      payrollApi.getRuns().catch(() => []),
      entitiesApi.getAll().catch(() => []),
    ]);
    return { employees, payrollRuns, entities };
  },
  component: RunPage,
});

function RunPage() {
  const search = Route.useSearch();
  const [isConfirming, setIsConfirming] = useState(false);
  const { user, refreshUser } = useAuth();
  const { payrollRuns: initialRuns } = Route.useLoaderData();
  const [runs, setRuns] = useState<any[]>(initialRuns || []);

  const refreshRuns = async () => {
    try {
      const latest = await payrollApi.getRuns();
      setRuns(Array.isArray(latest) ? latest : (latest as any)?.results || []);
    } catch {
      // silent fallback
    }
  };

  useEffect(() => {
    setRuns(initialRuns || []);
  }, [initialRuns]);

  useEffect(() => {
    if (refreshUser) {
      refreshUser();
    }
    const timer = setInterval(refreshRuns, 15000);
    return () => clearInterval(timer);
  }, []);

  const isSuperOrAdmin = Boolean(
    user?.role === "admin" ||
    user?.role === "org_admin" ||
    user?.role === "super_admin" ||
    user?.is_superuser === true
  );

  const canViewConfidential = Boolean(
    (user as any)?.can_view_confidential === true ||
    (user as any)?.canViewConfidential === true ||
    (user as any)?.is_ceo === true ||
    user?.is_superuser === true ||
    user?.permissions?.can_view_confidential_payroll === true ||
    user?.permissions?.can_view_confidential_payroll === "true" ||
    user?.permissions?.can_view_confidential_payroll === 1
  );

  // Strict IAM boundary: Visible when special permission toggle is explicitly enabled or user is admin
  const isMaker = Boolean(
    isSuperOrAdmin ||
    user?.permissions?.can_run_payroll === true ||
    user?.permissions?.can_run_payroll === "true" ||
    user?.permissions?.can_run_payroll === 1
  );

  const canApprove = Boolean(
    isSuperOrAdmin ||
    user?.permissions?.can_approve_payroll === true ||
    user?.permissions?.can_approve_payroll === "true" ||
    user?.permissions?.can_approve_payroll === 1
  );

  const [activeTab, setActiveTab] = useState<string>(
    search.tab || (!isMaker && canApprove ? "approvals" : isMaker ? "oneclick" : canApprove ? "approvals" : "")
  );

  useEffect(() => {
    if (search.tab) {
      setActiveTab(search.tab);
    }
  }, [search.tab]);

  return (
    <>
      {!isConfirming && (
        <PageHeader
          title={isMaker && canApprove ? "Run & Approve Payroll" : isMaker ? "Run Payroll" : canApprove ? "Payroll Approvals" : "Payroll"}
          description={
            isMaker && canApprove
              ? "Execute new payroll runs or review and approve pending runs"
              : isMaker
                ? (user?.role_name ? `One-click ${user.role_name} mode or step-by-step HR wizard` : "One-click mode or step-by-step HR wizard")
                : canApprove
                  ? "Review and approve pending payroll runs"
                  : "Access restricted"
          }
          actions={
            <Link to="/payroll">
              <Button variant="outline">
                <ArrowLeft className="h-4 w-4 mr-1" />
                Back
              </Button>
            </Link>
          }
        />
      )}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        {!isConfirming && (isMaker || canApprove) && (
          <TabsList
            className={`grid w-full max-w-xl h-11 ${isMaker && canApprove
              ? "grid-cols-3"
              : isMaker
                ? "grid-cols-2"
                : "grid-cols-1"
              }`}
          >
            {isMaker && (
              <>
                <TabsTrigger value="oneclick" className="text-sm">
                  <Sparkles className="h-4 w-4 mr-1.5" />
                  Run Payroll (1-Click)
                </TabsTrigger>
                <TabsTrigger value="wizard" className="text-sm">
                  <FileCheck2 className="h-4 w-4 mr-1.5" />
                  HR Wizard
                </TabsTrigger>
              </>
            )}
            {canApprove && (
              <TabsTrigger value="approvals" className="text-sm relative">
                <ShieldCheck className="h-4 w-4 mr-1.5" />
                Approve Payroll
              </TabsTrigger>
            )}
          </TabsList>
        )}
        {isMaker && (
          <>
            <TabsContent value="oneclick">
              <OneClickPanel
                onConfirmChange={setIsConfirming}
                canViewConfidential={canViewConfidential}
                searchPeriod={search.period}
                searchRunId={search.runId}
                searchAction={search.action}
                runs={runs}
                onRefreshRuns={refreshRuns}
              />
            </TabsContent>
            <TabsContent value="wizard">
              <WizardPanel canViewConfidential={canViewConfidential} />
            </TabsContent>
          </>
        )}
        {canApprove && (
          <TabsContent value="approvals">
            <ApprovalsPanel
              pendingRuns={runs.filter(
                (r: any) => ["Maker-Submitted", "Disbursed", "Rejected", "Frozen"].includes(r.status) && r.employees > 0,
              )}
              canViewConfidential={canViewConfidential}
              canApprove={canApprove}
              onRefresh={refreshRuns}
              onDeleteRun={async (runId: number) => {
                await payrollApi.deleteRun(runId);
                await refreshRuns();
              }}
            />
          </TabsContent>
        )}
        {!isMaker && !canApprove && (
          <div className="py-20 mt-8 text-center bg-card border rounded-lg shadow-sm">
            <ShieldCheck className="h-12 w-12 text-muted-foreground mx-auto mb-4 opacity-50" />
            <h3 className="text-xl font-medium text-foreground">Access Restricted</h3>
            <p className="text-sm text-muted-foreground mt-2 max-w-md mx-auto">
              You do not have the required permissions to run or approve payroll. If you believe
              this is an error, please contact your administrator.
            </p>
          </div>
        )}
      </Tabs>
    </>
  );
}

interface MissingEmployeeItem {
  id: number | string;
  code: string;
  name: string;
  department?: string;
  designation?: string;
  entity?: string;
  missing?: string[];
  missing_salary_structure?: boolean;
  missing_ctc?: boolean;
}

function buildEffectiveBreakdown(emp: any, isLiveEdited: boolean, canViewConfidential: boolean) {
  const base = emp?.calculationBreakdown || emp?.calculation_breakdown || null;
  const totalDays = Number(emp?.totalDays ?? base?.attendance?.workingDays ?? 30) || 30;
  const daysPaid = Number(emp?.daysPaid ?? base?.attendance?.payableDays ?? 0);
  const presentDays = Number(emp?.presentDays ?? base?.attendance?.workedDays ?? 0);
  const leaves = Number(emp?.leaves ?? base?.attendance?.paidLeaves ?? 0);
  const lopDays = Number(emp?.lopDays ?? base?.attendance?.lopDays ?? 0);
  const halfDays = Number(emp?.halfDays ?? base?.attendance?.halfDays ?? 0);
  const latePenalties = Number(emp?.latePenalties ?? base?.attendance?.latePenaltyDays ?? 0);
  const offAndHolidays = Number(base?.attendance?.offAndHolidays ?? Math.max(0, daysPaid - presentDays - leaves + latePenalties));
  const unpaidDays = Math.max(0, Math.round((totalDays - daysPaid) * 100) / 100);
  const ratio = totalDays > 0 ? daysPaid / totalDays : 1;

  if (!base || isLiveEdited) {
    const baseRatio = base?.attendance?.prorationRatio || 1;
    const baseEarnings = (base?.baseEarnings || []).map((row: any) => {
      const fullRate = Number(row.actualAmount ?? 0);
      const earned = Math.round(fullRate * ratio * 100) / 100;
      return {
        ...row,
        actualAmount: fullRate,
        earnedAmount: earned,
        difference: Math.round((earned - fullRate) * 100) / 100,
        reason: isLiveEdited
          ? `Live edited proration (${daysPaid}/${totalDays} payable days)`
          : row.reason,
      };
    });

    const additions: any[] = [];
    const otAmt = Number(emp?.overtimePay || 0);
    if (otAmt > 0 || Number(emp?.ot || 0) > 0) {
      additions.push({
        name: "Overtime Allowance",
        amount: otAmt,
        reason: `${Number(emp?.ot || 0)} OT hr(s) × ${emp?.otMultiplier ?? 1}× shift multiplier`,
      });
    }
    if (Number(emp?.reimbursement || 0) > 0) {
      additions.push({
        name: "Reimbursement",
        amount: Number(emp.reimbursement),
        reason: isLiveEdited ? "Live edited reimbursement settlement" : "Approved expense reimbursements",
      });
    }
    if (Number(emp?.incentive || 0) > 0) {
      additions.push({
        name: "Variable Bonus / Incentive",
        amount: Number(emp.incentive),
        reason: isLiveEdited ? "Live edited bonus/incentive" : "Configured employee bonus/incentive",
      });
    }
    if (Number(emp?.arrears || 0) > 0) {
      additions.push({
        name: "Retroactive Arrears",
        amount: Number(emp.arrears),
        reason: isLiveEdited ? "Live edited arrears adjustment" : "Approved retroactive arrears",
      });
    }

    const actualBase = baseEarnings.reduce((s: number, r: any) => s + Number(r.actualAmount || 0), 0)
      || (Number(emp?.currentSalary || 0) / 12);
    const earnedBase = baseEarnings.reduce((s: number, r: any) => s + Number(r.earnedAmount || 0), 0)
      || Math.max(0, Number(emp?.totalAmount || 0) - additions.reduce((s, a) => s + Number(a.amount || 0), 0));
    const lopLoss = Math.max(0, Math.round((actualBase - earnedBase) * 100) / 100);

    const deductions: any[] = [];
    if (lopLoss > 0) {
      deductions.push({
        name: "LOP / Attendance Proration Reduction",
        category: "Attendance / Proration",
        isProrationLoss: true,
        amount: lopLoss,
        reason: `Monthly base reduced for ${unpaidDays} unpaid day(s) out of ${totalDays} (${daysPaid}/${totalDays} payable). Already reflected in Earned earnings.`,
      });
    }
    const existingDeds = (base?.deductions || []).filter((d: any) => !d.isProrationLoss);
    if (existingDeds.length > 0 && !isLiveEdited) {
      deductions.push(...existingDeds);
    } else {
      if (Number(emp?.pf || 0) > 0) {
        deductions.push({
          name: "Provident Fund (PF)",
          category: "Statutory",
          amount: Number(emp.pf),
          reason: isLiveEdited ? "Live edited / prorated Employee PF deduction" : "Employee statutory PF contribution",
        });
      }
      if (Number(emp?.pt || 0) > 0) {
        deductions.push({
          name: "Professional Tax (PT)",
          category: "Statutory",
          amount: Number(emp.pt),
          reason: "State Professional Tax deduction",
        });
      }
      const otherDed = Math.max(0, Math.round((Number(emp?.deduction || 0) - Number(emp?.pf || 0) - Number(emp?.pt || 0)) * 100) / 100);
      if (otherDed > 0) {
        for (const d of existingDeds) {
          const nm = (d.name || "").toUpperCase();
          if (!nm.includes("PF") && !nm.includes("PROVIDENT") && !nm.includes("PT") && !nm.includes("PROFESSIONAL TAX")) {
            deductions.push(d);
          }
        }
        const coveredOther = existingDeds
          .filter((d: any) => {
            const nm = (d.name || "").toUpperCase();
            return !nm.includes("PF") && !nm.includes("PROVIDENT") && !nm.includes("PT") && !nm.includes("PROFESSIONAL TAX");
          })
          .reduce((s: number, d: any) => s + Number(d.amount || 0), 0);
        if (Math.abs(otherDed - coveredOther) > 0.5) {
          deductions.push({
            name: "Other Deductions (TDS / Memos / Loans / NPS)",
            category: "Payroll Deductions",
            amount: otherDed,
            reason: "Combined statutory tax, memo, loan, advance, or NPS deductions",
          });
        }
      }
    }

    const reasons: string[] = [];
    if (isLiveEdited) reasons.push("Updated dynamically from inline Review & Run Payroll edits.");
    if (presentDays === 0 && leaves === 0) {
      reasons.push("0 worked days and 0 paid leaves recorded (0 Payable Days).");
    } else {
      reasons.push(`Worked ${presentDays} day(s), Off/Holidays ${offAndHolidays} day(s), Paid Leaves ${leaves} day(s).`);
      if (halfDays > 0) reasons.push(`Half Days: ${halfDays} (${halfDays * 0.5} day reduction).`);
      if (latePenalties > 0) reasons.push(`Late Penalty: ${latePenalties} day(s) deducted.`);
      if (lopDays > 0) reasons.push(`Approved LOP Leaves: ${lopDays} day(s).`);
      if (unpaidDays > 0) reasons.push(`Total unpaid days: ${unpaidDays} out of ${totalDays}.`);
    }

    return {
      attendance: {
        workingDays: totalDays,
        workedDays: presentDays,
        halfDays,
        paidLeaves: leaves,
        lopDays,
        lateCount: base?.attendance?.lateCount ?? Math.round(latePenalties * 6),
        latePenaltyDays: latePenalties,
        offAndHolidays,
        payableDays: daysPaid,
        unpaidDays,
        prorationRatio: ratio,
        reasons,
      },
      summary: {
        monthlyCtc: canViewConfidential ? Math.round((Number(emp?.currentSalary || 0) / 12) * 100) / 100 : null,
        actualBaseEarnings: canViewConfidential ? Math.round(actualBase * 100) / 100 : null,
        earnedBaseEarnings: canViewConfidential ? Math.round(earnedBase * 100) / 100 : null,
        lopProrationLoss: canViewConfidential ? lopLoss : null,
        totalAdditions: canViewConfidential ? Math.round(additions.reduce((s, a) => s + Number(a.amount || 0), 0) * 100) / 100 : null,
        grossEarnings: canViewConfidential ? Number(emp?.totalAmount || 0) : null,
        totalDeductions: canViewConfidential ? Number(emp?.deduction || 0) : null,
        netPay: canViewConfidential ? Number(emp?.payableSalary || 0) : null,
      },
      baseEarnings: canViewConfidential ? baseEarnings : baseEarnings.map((b: any) => ({ ...b, actualAmount: null, earnedAmount: null, difference: null })),
      additions: canViewConfidential ? additions : additions.map((a: any) => ({ ...a, amount: null })),
      deductions: canViewConfidential ? deductions : deductions.map((d: any) => ({ ...d, amount: null })),
      notes: base?.notes || [],
      _baseRatio: baseRatio,
    };
  }

  return base;
}

function SalaryBreakdownModal({
  emp,
  isOpen,
  onClose,
  periodLabel,
  isLiveEdited,
  canViewConfidential,
}: {
  emp: any;
  isOpen: boolean;
  onClose: () => void;
  periodLabel: string;
  isLiveEdited: boolean;
  canViewConfidential: boolean;
}) {
  if (!emp) return null;
  const bd = buildEffectiveBreakdown(emp, isLiveEdited, canViewConfidential);
  const att = bd.attendance || {};
  const sum = bd.summary || {};
  const money = (val: any) => {
    if (!canViewConfidential || val === null || val === undefined) return "xxxx";
    return fmtINR(Number(val));
  };

  return (
    <Dialog open={isOpen} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex flex-wrap items-start justify-between gap-3 pr-6">
            <div>
              <DialogTitle className="text-lg font-semibold flex items-center gap-2">
                <Eye className="h-5 w-5 text-primary" />
                Salary Calculation &amp; Reason Breakdown
                {isLiveEdited && (
                  <Badge variant="outline" className="text-[10px] border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300">
                    Live Edited Preview
                  </Badge>
                )}
              </DialogTitle>
              <DialogDescription className="text-xs mt-1">
                <span className="font-semibold text-foreground">{emp.name}</span>
                {emp.code ? ` (${emp.code})` : ""} • {emp.entity || "—"} • {emp.department || "General"} • Cycle:{" "}
                <span className="font-medium text-foreground">{periodLabel}</span>
              </DialogDescription>
              {(emp.bankName || emp.bankAccountHolderName || emp.acNo) && (
                <div className="text-[11px] text-muted-foreground mt-1">
                  Bank: <span className="font-medium text-foreground">{emp.bankName || "—"}</span>
                  {emp.bankAccountHolderName ? (
                    <> • Account Name: <span className="font-medium text-foreground">{emp.bankAccountHolderName}</span></>
                  ) : null}
                  {emp.acNo ? <> • A/C: <span className="font-mono">{emp.acNo}</span></> : null}
                </div>
              )}
            </div>
            <div className="text-right bg-emerald-500/10 border border-emerald-500/25 rounded-lg px-3.5 py-2">
              <div className="text-[10px] uppercase tracking-wider font-semibold text-emerald-700 dark:text-emerald-300">
                Net Payable Salary
              </div>
              <div className="text-lg font-bold font-mono text-emerald-700 dark:text-emerald-300">
                {money(sum.netPay)}
              </div>
            </div>
          </div>
        </DialogHeader>

        <div className="space-y-4 py-1 text-xs">
          {/* 4-Card Summary Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <div className="p-2.5 rounded-lg border bg-muted/20">
              <div className="text-[10px] uppercase text-muted-foreground font-semibold">Earned Base Gross</div>
              <div className="text-sm font-bold font-mono mt-0.5">{money(sum.earnedBaseEarnings)}</div>
              <div className="text-[10px] text-muted-foreground">Full rate: {money(sum.actualBaseEarnings)}</div>
            </div>
            <div className="p-2.5 rounded-lg border bg-amber-500/5 border-amber-500/20">
              <div className="text-[10px] uppercase text-amber-700 dark:text-amber-300 font-semibold">Unpaid / LOP Reduction</div>
              <div className="text-sm font-bold font-mono text-amber-700 dark:text-amber-300 mt-0.5">
                {money(sum.lopProrationLoss)}
              </div>
              <div className="text-[10px] text-muted-foreground">{att.unpaidDays ?? 0} unpaid day(s)</div>
            </div>
            <div className="p-2.5 rounded-lg border bg-emerald-500/5 border-emerald-500/20">
              <div className="text-[10px] uppercase text-emerald-700 dark:text-emerald-300 font-semibold">Additions</div>
              <div className="text-sm font-bold font-mono text-emerald-700 dark:text-emerald-300 mt-0.5">
                +{money(sum.totalAdditions)}
              </div>
              <div className="text-[10px] text-muted-foreground">{(bd.additions || []).length} item(s)</div>
            </div>
            <div className="p-2.5 rounded-lg border bg-rose-500/5 border-rose-500/20">
              <div className="text-[10px] uppercase text-rose-700 dark:text-rose-300 font-semibold">Total Deductions</div>
              <div className="text-sm font-bold font-mono text-rose-700 dark:text-rose-300 mt-0.5">
                -{money(sum.totalDeductions)}
              </div>
              <div className="text-[10px] text-muted-foreground">
                Gross Earned: {money(sum.grossEarnings)}
              </div>
            </div>
          </div>

          {/* 1. Attendance & Day Calculation */}
          <div className="rounded-lg border p-3.5 bg-muted/10 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h4 className="font-semibold text-sm flex items-center gap-1.5">
                <CalendarRange className="h-4 w-4 text-primary" />
                1. Attendance &amp; Payable Days Calculation
              </h4>
              <Badge variant="secondary" className="font-mono">
                Payable: {att.payableDays ?? 0} / {att.workingDays ?? 0} days (
                {att.workingDays ? `${Math.round(((att.payableDays || 0) / att.workingDays) * 10000) / 100}%` : "0%"})
              </Badge>
            </div>
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 text-center">
              <div className="p-2 rounded bg-background border">
                <div className="text-[10px] text-muted-foreground">Working Days</div>
                <div className="font-bold font-mono">{att.workingDays ?? 0}</div>
              </div>
              <div className="p-2 rounded bg-background border">
                <div className="text-[10px] text-muted-foreground">Worked Days</div>
                <div className="font-bold font-mono text-primary">{att.workedDays ?? 0}</div>
              </div>
              <div className="p-2 rounded bg-background border">
                <div className="text-[10px] text-muted-foreground">Offs &amp; Holidays</div>
                <div className="font-bold font-mono">{att.offAndHolidays ?? 0}</div>
              </div>
              <div className="p-2 rounded bg-background border">
                <div className="text-[10px] text-muted-foreground">Paid Leaves</div>
                <div className="font-bold font-mono">{att.paidLeaves ?? 0}</div>
              </div>
              <div className="p-2 rounded bg-background border">
                <div className="text-[10px] text-muted-foreground">Half / Late Pen.</div>
                <div className="font-bold font-mono text-amber-600">
                  {att.halfDays ?? 0} / {att.latePenaltyDays ?? 0}
                </div>
              </div>
              <div className="p-2 rounded bg-background border">
                <div className="text-[10px] text-muted-foreground">LOP / Unpaid</div>
                <div className="font-bold font-mono text-rose-600">
                  {att.lopDays ?? 0} / {att.unpaidDays ?? 0}
                </div>
              </div>
            </div>
            {(att.reasons || []).length > 0 && (
              <ul className="space-y-1 text-[11px] text-muted-foreground list-disc pl-5">
                {att.reasons.map((r: string, i: number) => (
                  <li key={i}>{r}</li>
                ))}
              </ul>
            )}
          </div>

          {/* 2. Base Salary Components (Actual vs Earned) */}
          <div className="rounded-lg border overflow-hidden">
            <div className="bg-muted/40 px-3.5 py-2 border-b font-semibold text-sm flex items-center justify-between">
              <span>2. Salary Structure Components (Full vs Earned)</span>
              <span className="text-xs font-mono text-muted-foreground">
                Earned: {money(sum.earnedBaseEarnings)}
              </span>
            </div>
            {(bd.baseEarnings || []).length === 0 ? (
              <div className="p-3 text-muted-foreground text-center">No salary structure base components recorded.</div>
            ) : (
              <table className="w-full text-left border-collapse text-xs">
                <thead className="bg-muted/20 text-[10px] uppercase text-muted-foreground border-b">
                  <tr>
                    <th className="px-3 py-1.5">Component</th>
                    <th className="px-3 py-1.5 text-right">Monthly Rate</th>
                    <th className="px-3 py-1.5 text-right">Earned</th>
                    <th className="px-3 py-1.5 text-right">Variance</th>
                    <th className="px-3 py-1.5">Calculation Reason</th>
                  </tr>
                </thead>
                <tbody>
                  {bd.baseEarnings.map((row: any, i: number) => (
                    <tr key={i} className="border-b last:border-b-0">
                      <td className="px-3 py-2 font-medium">{row.name}</td>
                      <td className="px-3 py-2 text-right font-mono">{money(row.actualAmount)}</td>
                      <td className="px-3 py-2 text-right font-mono font-semibold">{money(row.earnedAmount)}</td>
                      <td className={`px-3 py-2 text-right font-mono ${Number(row.difference || 0) < 0 ? "text-amber-600" : "text-muted-foreground"}`}>
                        {Number(row.difference || 0) === 0 ? "—" : money(row.difference)}
                      </td>
                      <td className="px-3 py-2 text-[11px] text-muted-foreground">{row.reason}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

          {/* 3. Additions */}
          <div className="rounded-lg border overflow-hidden">
            <div className="bg-emerald-500/10 px-3.5 py-2 border-b font-semibold text-sm text-emerald-800 dark:text-emerald-200 flex items-center justify-between">
              <span>3. Added Amounts &amp; Reasons</span>
              <span className="font-mono">+{money(sum.totalAdditions)}</span>
            </div>
            {(bd.additions || []).length === 0 ? (
              <div className="p-3 text-muted-foreground text-center">No extra additions (OT, bonus, reimbursements, or arrears) in this cycle.</div>
            ) : (
              <div className="divide-y">
                {bd.additions.map((a: any, i: number) => (
                  <div key={i} className="px-3.5 py-2.5 flex items-start justify-between gap-4">
                    <div>
                      <div className="font-semibold text-foreground">{a.name}</div>
                      <div className="text-[11px] text-muted-foreground mt-0.5">{a.reason}</div>
                    </div>
                    <div className="font-mono font-bold text-emerald-700 dark:text-emerald-300 shrink-0">
                      +{money(a.amount)}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* 4. Deductions & Reductions */}
          <div className="rounded-lg border overflow-hidden">
            <div className="bg-rose-500/10 px-3.5 py-2 border-b font-semibold text-sm text-rose-800 dark:text-rose-200 flex items-center justify-between">
              <span>4. Deductions &amp; Exact Reasons</span>
              <span className="font-mono">-{money(sum.totalDeductions)}</span>
            </div>
            {(bd.deductions || []).length === 0 ? (
              <div className="p-3 text-muted-foreground text-center">No deductions or proration reductions applied in this cycle.</div>
            ) : (
              <div className="divide-y">
                {bd.deductions.map((d: any, i: number) => (
                  <div key={i} className="px-3.5 py-2.5 flex items-start justify-between gap-4">
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-semibold text-foreground">{d.name}</span>
                        {d.category && (
                          <Badge variant="outline" className="text-[10px] py-0">
                            {d.category}
                          </Badge>
                        )}
                      </div>
                      <div className="text-[11px] text-muted-foreground mt-0.5">{d.reason}</div>
                    </div>
                    <div
                      className={`font-mono font-bold shrink-0 ${
                        d.isProrationLoss
                          ? "text-amber-700 dark:text-amber-300"
                          : "text-rose-600 dark:text-rose-400"
                      }`}
                    >
                      {d.isProrationLoss ? `(${money(d.amount)})` : `-${money(d.amount)}`}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* 5. Statutory / Policy / Exemption Notes */}
          {(bd.notes || []).length > 0 && (
            <div className="rounded-lg border bg-muted/20 p-3 space-y-1">
              <div className="font-semibold text-xs text-foreground flex items-center gap-1.5">
                <Info className="h-3.5 w-3.5 text-primary" />
                Additional Payroll Engine Notes &amp; Exemptions
              </div>
              <ul className="space-y-1 text-[11px] text-muted-foreground list-disc pl-5">
                {bd.notes.map((n: string, i: number) => (
                  <li key={i}>{n}</li>
                ))}
              </ul>
            </div>
          )}

          {/* Final Net Equation */}
          <div className="rounded-lg border bg-slate-50 dark:bg-slate-900/50 p-3 flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-medium text-muted-foreground">
              Gross Earned ({money(sum.grossEarnings)}) &minus; Total Deductions ({money(sum.totalDeductions)}) =
            </span>
            <span className="font-bold font-mono text-sm text-emerald-700 dark:text-emerald-300">
              Net Pay {money(sum.netPay)}
            </span>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Close
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function MissingPayrollConfigModal({
  isOpen,
  onClose,
  missingEmployees,
}: {
  isOpen: boolean;
  onClose: () => void;
  missingEmployees: MissingEmployeeItem[];
}) {
  if (!isOpen || missingEmployees.length === 0) return null;

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-2xl max-h-[85vh] flex flex-col p-6 overflow-hidden">
        <DialogHeader className="space-y-2">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-full bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-600 dark:text-amber-400 shrink-0">
              <AlertCircle className="h-5 w-5" />
            </div>
            <div>
              <DialogTitle className="text-xl font-semibold text-foreground">
                Configuration Required Before Running Payroll
              </DialogTitle>
              <DialogDescription className="text-sm text-muted-foreground mt-0.5">
                The following active employees are missing essential salary configurations. Please update these records before executing payroll.
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="rounded-lg bg-amber-500/10 border border-amber-500/20 p-3.5 flex items-start gap-3">
          <Info className="h-5 w-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
          <div className="text-xs text-amber-900 dark:text-amber-200 space-y-1">
            <p className="font-semibold">
              Payroll execution is temporarily held for accuracy and data integrity.
            </p>
            <p className="text-amber-800/80 dark:text-amber-300/80">
              {missingEmployees.length} employee(s) need a Salary Structure or CTC configured. Once assigned, return here and run the payroll again.
            </p>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto border border-border/80 rounded-lg custom-scrollbar min-h-[160px] max-h-[340px]">
          <table className="w-full text-left text-xs border-collapse">
            <thead className="bg-muted text-muted-foreground uppercase text-[10px] sticky top-0 z-10 border-b">
              <tr>
                <th className="px-3.5 py-2.5 font-semibold">Employee</th>
                <th className="px-3.5 py-2.5 font-semibold">Department</th>
                <th className="px-3.5 py-2.5 font-semibold">Missing Requirements</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {missingEmployees.map((emp) => {
                const missingList = emp.missing || [
                  ...(emp.missing_salary_structure ? ["Salary Structure"] : []),
                  ...(emp.missing_ctc ? ["CTC"] : []),
                ];
                return (
                  <tr key={emp.id} className="hover:bg-muted/30 transition-colors">
                    <td className="px-3.5 py-2.5">
                      <div className="font-medium text-foreground">{emp.name}</div>
                      <div className="text-[11px] font-mono text-muted-foreground">{emp.code}</div>
                    </td>
                    <td className="px-3.5 py-2.5 text-muted-foreground">
                      {emp.department || "General"}
                    </td>
                    <td className="px-3.5 py-2.5">
                      <div className="flex flex-wrap gap-1.5">
                        {(emp.missing_salary_structure || missingList.includes("Salary Structure")) && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30">
                            <Sliders className="h-3 w-3" /> Missing Salary Structure
                          </span>
                        )}
                        {(emp.missing_ctc || missingList.includes("CTC")) && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30">
                            <Banknote className="h-3 w-3" /> Missing CTC
                          </span>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <DialogFooter className="flex flex-col sm:flex-row justify-between items-center gap-2 pt-3 border-t">
          <div className="text-xs text-muted-foreground">
            {missingEmployees.length} employee record(s) pending configuration
          </div>
          <div className="flex items-center gap-2 w-full sm:w-auto">
            <Button variant="outline" onClick={onClose} className="flex-1 sm:flex-initial">
              Dismiss
            </Button>
            <Link
              to="/employees"
              onClick={onClose}
              className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-4 py-2 text-sm font-medium rounded-md bg-primary text-primary-foreground hover:bg-primary/90 transition-colors"
            >
              <Users className="h-4 w-4" />
              Manage All Employees
            </Link>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function AttendanceVerificationModal({
  isOpen,
  onClose,
  period,
  entities,
  selectedEntities,
  onVerificationComplete,
}: {
  isOpen: boolean;
  onClose: () => void;
  period: string;
  entities: any[];
  selectedEntities: string[];
  onVerificationComplete: () => void;
}) {
  const [selectedEntityId, setSelectedEntityId] = useState<string>(
    selectedEntities[0] || (entities[0] ? String(entities[0].id) : "")
  );
  const [verificationData, setVerificationData] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [remarks, setRemarks] = useState("");

  const activeEntities = useMemo(() => {
    return entities.filter((e: any) => selectedEntities.includes(String(e.id)));
  }, [entities, selectedEntities]);

  useEffect(() => {
    if (activeEntities.length > 0 && (!selectedEntityId || !selectedEntities.includes(selectedEntityId))) {
      setSelectedEntityId(String(activeEntities[0].id));
    }
  }, [activeEntities, selectedEntities, selectedEntityId]);

  const fetchStatus = async (entId: string) => {
    if (!period || !entId) return;
    setLoading(true);
    try {
      const res = await attendanceApi.getPeriodVerification(period, entId);
      setVerificationData(res);
      if (res.verification?.remarks) {
        setRemarks(res.verification.remarks);
      } else {
        setRemarks("");
      }
    } catch (err: any) {
      toast.error(err.message || "Failed to load verification status");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      const validId = (selectedEntityId && selectedEntities.includes(selectedEntityId))
        ? selectedEntityId
        : (activeEntities[0] ? String(activeEntities[0].id) : (selectedEntities[0] || ""));
      if (validId) {
        if (validId !== selectedEntityId) {
          setSelectedEntityId(validId);
        }
        fetchStatus(validId);
      }
    }
  }, [isOpen, selectedEntityId, period, activeEntities, selectedEntities]);

  const handleVerify = async () => {
    if (!remarks.trim() || remarks.trim().length < 3) {
      toast.error("Verification remarks are mandatory (minimum 3 characters).");
      return;
    }
    setSubmitting(true);
    try {
      const res = await attendanceApi.verifyPeriod({
        period,
        entity: selectedEntityId,
        remarks: remarks.trim(),
      });
      toast.success(res.message || "Attendance verified and signed off successfully!");
      await fetchStatus(selectedEntityId);
      onVerificationComplete();
    } catch (err: any) {
      toast.error(err.message || "Failed to sign off attendance");
    } finally {
      setSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-2xl max-h-[90vh] flex flex-col p-6 overflow-hidden">
        <DialogHeader className="space-y-2">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center text-primary shrink-0">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <DialogTitle className="text-xl font-semibold text-foreground">
                Attendance Period Verification & Sign-Off
              </DialogTitle>
              <DialogDescription className="text-sm text-muted-foreground mt-0.5">
                Review and approve attendance records for Period <span className="font-semibold text-foreground">{period}</span> before running payroll.
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="space-y-4 py-2 overflow-y-auto">
          {activeEntities.length > 1 && (
            <div>
              <Label className="text-xs font-medium text-muted-foreground">Select Entity to Review</Label>
              <Select value={selectedEntityId} onValueChange={setSelectedEntityId}>
                <SelectTrigger className="mt-1">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {activeEntities.map((ent: any) => (
                    <SelectItem key={ent.id} value={String(ent.id)}>
                      {ent.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          {loading ? (
            <div className="py-12 flex flex-col items-center justify-center text-muted-foreground text-sm gap-2">
              <Loader2 className="h-6 w-6 animate-spin text-primary" />
              Loading attendance verification metrics...
            </div>
          ) : (() => {
            const metrics = verificationData?.metrics;
            const activeStaff = metrics?.totalActiveEmployees ?? metrics?.total_active_employees ?? 0;
            const totalPunchDays = metrics?.totalAttendanceDays ?? metrics?.total_attendance_days ?? 0;
            const approvedDays = metrics?.approvedDays ?? metrics?.approved_days ?? 0;
            const pendingRegs = metrics?.pendingRegularizations ?? metrics?.pending_regularizations ?? 0;
            const isVerified = Boolean(verificationData?.isVerified ?? verificationData?.is_verified);
            const verifiedByName =
              verificationData?.verification?.verifiedByName ??
              verificationData?.verification?.verified_by_name ??
              "IT Manager / Payroll Admin";
            const verifiedAt =
              verificationData?.verification?.verifiedAt ??
              verificationData?.verification?.verified_at;
            const verifiedRemarks = verificationData?.verification?.remarks;

            return (
              <>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="p-3 bg-muted/40 rounded-lg border text-center">
                    <div className="text-xs text-muted-foreground">Active Staff</div>
                    <div className="text-lg font-bold mt-0.5 text-foreground">
                      {activeStaff}
                    </div>
                  </div>
                  <div className="p-3 bg-muted/40 rounded-lg border text-center">
                    <div className="text-xs text-muted-foreground">Total Punch Days</div>
                    <div className="text-lg font-bold mt-0.5 text-foreground">
                      {totalPunchDays}
                    </div>
                  </div>
                  <div className="p-3 bg-muted/40 rounded-lg border text-center">
                    <div className="text-xs text-muted-foreground">Approved Days</div>
                    <div className="text-lg font-bold mt-0.5 text-emerald-600 dark:text-emerald-400">
                      {approvedDays}
                    </div>
                  </div>
                  <div className="p-3 bg-muted/40 rounded-lg border text-center">
                    <div className="text-xs text-muted-foreground">Pending Regularizations</div>
                    <div className={`text-lg font-bold mt-0.5 ${pendingRegs > 0 ? "text-amber-600 dark:text-amber-400" : "text-foreground"}`}>
                      {pendingRegs}
                    </div>
                  </div>
                </div>

                {isVerified ? (
                  <div className="p-3.5 bg-emerald-500/10 border border-emerald-500/25 rounded-lg flex items-start gap-3">
                    <CheckCircle2 className="h-5 w-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                    <div className="text-xs text-emerald-950 dark:text-emerald-200 space-y-1">
                      <p className="font-semibold text-sm">Attendance Verified & Signed Off</p>
                      <p>
                        Verified by <span className="font-medium">{verifiedByName}</span> on{" "}
                        {verifiedAt ? new Date(verifiedAt).toLocaleString() : "N/A"}.
                      </p>
                      {verifiedRemarks && (
                        <p className="italic text-emerald-800 dark:text-emerald-300">
                          "{verifiedRemarks}"
                        </p>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="p-3.5 bg-amber-500/10 border border-amber-500/25 rounded-lg flex items-start gap-3">
                    <AlertCircle className="h-5 w-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                    <div className="text-xs text-amber-950 dark:text-amber-200 space-y-1">
                      <p className="font-semibold text-sm">Attendance Verification Required</p>
                      <p>
                        Attendance records for this period must be audited and verified before payroll execution.
                        Signing off will approve all daily attendance records and enable payroll calculation.
                      </p>
                    </div>
                  </div>
                )}

                <div className="space-y-1.5 pt-1">
                  <Label className="text-xs font-semibold text-foreground flex items-center justify-between">
                    <span>Sign-Off & Verification Remarks <span className="text-rose-500">*</span></span>
                    <span className="text-[11px] text-muted-foreground font-normal">Minimum 3 characters</span>
                  </Label>
                  <Textarea
                    placeholder="Enter detailed audit remarks (e.g., Attendance records and biometric logs reviewed by IT Manager, all regularization requests addressed, approved for payroll processing)..."
                    value={remarks}
                    onChange={(e) => setRemarks(e.target.value)}
                    className="min-h-[90px] text-xs resize-none"
                  />
                </div>
              </>
            );
          })()}
        </div>

        <DialogFooter className="flex flex-col sm:flex-row justify-between items-center gap-2 pt-3 border-t">
          <Button variant="outline" onClick={onClose} disabled={submitting}>
            Close
          </Button>
          <Button
            onClick={handleVerify}
            disabled={submitting || loading || !remarks.trim() || remarks.trim().length < 3}
            className="gap-2 bg-primary text-primary-foreground hover:bg-primary/90"
          >
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Signing Off...
              </>
            ) : Boolean(verificationData?.isVerified ?? verificationData?.is_verified) ? (
              <>
                <CheckCircle2 className="h-4 w-4" />
                Update Verification Sign-Off
              </>
            ) : (
              <>
                <ShieldCheck className="h-4 w-4" />
                Verify & Sign Off Attendance
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

const STEPS = ["Cutoff", "Validate Inputs", "Calculate", "Review", "Approve & Disburse"];

function getLastDayOfMonth(periodStr: string): string {
  if (!periodStr || !periodStr.includes("-")) return "";
  const [year, month] = periodStr.split("-").map(Number);
  const lastDay = new Date(year, month, 0).getDate();
  return `${periodStr}-${String(lastDay).padStart(2, "0")}`;
}

function getCustomCycleInfo(startStr: string, endStr: string) {
  if (!startStr || !endStr) {
    return { inclusiveDays: 0, error: "Please select both From Date and To Date." };
  }
  const [sy, sm, sd] = startStr.split("-").map(Number);
  const [ey, em, ed] = endStr.split("-").map(Number);
  if (!sy || !sm || !sd || !ey || !em || !ed) {
    return { inclusiveDays: 0, error: "Please select valid dates." };
  }
  const startUtc = Date.UTC(sy, sm - 1, sd);
  const endUtc = Date.UTC(ey, em - 1, ed);
  const diffDays = Math.round((endUtc - startUtc) / 86400000);
  if (diffDays < 0) {
    return { inclusiveDays: 0, error: "To Date cannot be earlier than From Date." };
  }
  const inclusiveDays = diffDays + 1;
  if (inclusiveDays > 31) {
    return {
      inclusiveDays,
      error: `Selected range is ${inclusiveDays} days (${startStr} to ${endStr} inclusive) — maximum allowed is 31 days.`,
    };
  }
  return { inclusiveDays, error: null };
}

function OneClickPanel({
  onConfirmChange,
  canViewConfidential,
  searchPeriod,
  searchRunId,
  searchAction,
  runs = [],
  onRefreshRuns,
}: {
  onConfirmChange?: (b: boolean) => void;
  canViewConfidential?: boolean;
  searchPeriod?: string;
  searchRunId?: number;
  searchAction?: string;
  runs?: any[];
  onRefreshRuns?: () => Promise<void>;
}) {
  const { user } = useAuth();
  const { employees, payrollRuns, entities } = Route.useLoaderData();
  const last =
    payrollRuns.length > 0
      ? payrollRuns[payrollRuns.length - 1]
      : { gross: 0, deductions: 0, net: 0, period: "No Runs" };
  const [phase, setPhase] = useState<"setup" | "confirm" | "running" | "done">("setup");
  const [pct, setPct] = useState(0);
  const [logs, setLogs] = useState<string[]>([]);
  const ref = useRef<HTMLDivElement>(null);
  const currentMonth = useMemo(() => new Date().toISOString().slice(0, 7), []);
  const [period, setPeriod] = useState(searchPeriod || currentMonth);
  const [cutoff, setCutoff] = useState(() => {
    const p = searchPeriod || new Date().toISOString().slice(0, 7);
    const maxD = new Date(Number(p.split("-")[0]), Number(p.split("-")[1]), 0).getDate();
    return `${p}-${String(Math.min(25, maxD)).padStart(2, "0")}`;
  });
  const [useCustomRange, setUseCustomRange] = useState(false);
  const [periodStart, setPeriodStart] = useState(`${searchPeriod || new Date().toISOString().slice(0, 7)}-01`);
  const [periodEnd, setPeriodEnd] = useState(() => {
    const p = searchPeriod || new Date().toISOString().slice(0, 7);
    const maxD = new Date(Number(p.split("-")[0]), Number(p.split("-")[1]), 0).getDate();
    return `${p}-${String(maxD).padStart(2, "0")}`;
  });
  const [selectedEntities, setSelectedEntities] = useState<string[]>(() =>
    entities.map((e: any) => String(e.id)),
  );
  const [includeReimb, setIncludeReimb] = useState(true);
  const [includeLoans, setIncludeLoans] = useState(true);
  const [includeBonus, setIncludeBonus] = useState(true);
  const [includeLeaves, setIncludeLeaves] = useState(false);
  const [previewData, setPreviewData] = useState<any[]>([]);
  const [isLoadingPreview, setIsLoadingPreview] = useState(false);
  const [expandedEntity, setExpandedEntity] = useState<string | null>(null);

  const [entityFilter, setEntityFilter] = useState<string>("__all__");
  const [editingRow, setEditingRow] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<any>(null);
  const [overrides, setOverrides] = useState<Record<number, any>>({});
  const [arrearsLogs, setArrearsLogs] = useState<string[]>([]);
  const [missingEmployees, setMissingEmployees] = useState<MissingEmployeeItem[]>([]);
  const [isMissingModalOpen, setIsMissingModalOpen] = useState(false);
  const [breakdownEmp, setBreakdownEmp] = useState<any | null>(null);

  const [runToDelete, setRunToDelete] = useState<any | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const [verificationMap, setVerificationMap] = useState<Record<string, any>>({});
  const [isVerifyingModalOpen, setIsVerifyingModalOpen] = useState(false);
  const [payrollRemarks, setPayrollRemarks] = useState("");

  const loadVerificationStatus = async () => {
    if (!period || selectedEntities.length === 0) return;
    const newMap: Record<string, any> = {};
    for (const entId of selectedEntities) {
      try {
        const res = await attendanceApi.getPeriodVerification(period, entId);
        newMap[entId] = res;
      } catch (err) {
        // silent
      }
    }
    setVerificationMap(newMap);
  };

  useEffect(() => {
    loadVerificationStatus();
  }, [period, selectedEntities]);

  const unverifiedEntities = useMemo(() => {
    return selectedEntities.filter((entId) => {
      const v = verificationMap[entId];
      const isVer = v?.isVerified ?? v?.is_verified;
      return !v || !isVer;
    });
  }, [selectedEntities, verificationMap]);

  const PERIOD_OPTIONS = useMemo(() => {
    const now = new Date();
    const list: string[] = [];
    for (let offset = -8; offset <= 1; offset++) {
      const d = new Date(now.getFullYear(), now.getMonth() + offset, 1);
      list.push(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`);
    }
    if (period && !list.includes(period)) {
      list.unshift(period);
    }
    return list;
  }, [period]);

  useEffect(() => {
    if (searchPeriod && searchPeriod !== period) {
      setPeriod(searchPeriod);
      setCutoff(`${searchPeriod}-25`);
    }
  }, [searchPeriod]);

  const rejectedRunsForPeriod = useMemo(() => {
    return (runs || []).filter(
      (r: any) =>
        (r.period === period || (searchRunId && r.id === searchRunId)) &&
        r.status === "Rejected",
    );
  }, [runs, period, searchRunId]);

  const activeRejectedRun = rejectedRunsForPeriod[0] || null;
  const latestRejectionComment = useMemo(() => {
    if (!activeRejectedRun?.comments || activeRejectedRun.comments.length === 0) return null;
    return activeRejectedRun.comments[0]?.comment || null;
  }, [activeRejectedRun]);

  const handleDeleteRun = async (runId: number) => {
    setIsDeleting(true);
    try {
      await payrollApi.deleteRun(runId);
      toast.success("Rejected payroll run permanently deleted from database.");
      setRunToDelete(null);
      if (onRefreshRuns) await onRefreshRuns();
      setPhase("setup");
      if (onConfirmChange) onConfirmChange(false);
      setPreviewData([]);
    } catch (e: any) {
      toast.error(e.message || "Failed to delete payroll run");
    } finally {
      setIsDeleting(false);
    }
  };

  const getMissingEmployees = () => {
    // 1. First prioritize previewData if available from backend engine
    if (previewData && previewData.length > 0) {
      const missingFromPreview: MissingEmployeeItem[] = [];
      previewData.forEach((d) => {
        if (entityFilter === "__all__" || d.entity === entityFilter) {
          if (d.missing_employees && Array.isArray(d.missing_employees)) {
            missingFromPreview.push(...d.missing_employees);
          }
        }
      });
      const seen = new Set<string | number>();
      return missingFromPreview.filter((item) => {
        if (seen.has(item.id)) return false;
        seen.add(item.id);
        return true;
      });
    }

    // 2. Fallback to active employees in selectedEntities from loader only if preview has not run
    const activeInSelected = employees.filter(
      (e: any) =>
        e.status === "Active" &&
        (selectedEntities.length === 0 || selectedEntities.includes(String(e.entity))),
    );

    const missingList: MissingEmployeeItem[] = [];
    for (const emp of activeInSelected as any[]) {
      const missing: string[] = [];
      if (!emp.ctc || Number(emp.ctc) <= 0) {
        missing.push("CTC");
      }
      if (!emp.salary_structure && !emp.salaryStructure && !emp.salary_structure_name) {
        missing.push("Salary Structure");
      }
      if (missing.length > 0) {
        missingList.push({
          id: emp.id,
          code: emp.code || `EMP${emp.id}`,
          name: `${emp.first_name || emp.firstName || ""} ${emp.last_name || emp.lastName || ""}`.trim() || emp.name || "Employee",
          department: emp.department_name || (typeof emp.department === "string" ? emp.department : "") || "General",
          designation: emp.designation_name || (typeof emp.designation === "string" ? emp.designation : "") || "N/A",
          entity: emp.entity_name || String(emp.entity || ""),
          missing,
          missing_salary_structure: missing.includes("Salary Structure"),
          missing_ctc: missing.includes("CTC"),
        });
      }
    }
    return missingList;
  };

  const missingInCurrentFilter = useMemo(() => {
    return getMissingEmployees();
  }, [previewData, entityFilter, employees, selectedEntities]);

  const handleEditSave = (entityName: string, empId: number) => {
    setPreviewData((prev) =>
      prev.map((d) => {
        if (d.entity !== entityName) return d;
        const newEmployees = d.employeeDetails.map((e: any) => (e.id === empId ? editForm : e));
        return {
          ...d,
          employeeDetails: newEmployees,
          gross: newEmployees.reduce((sum: number, e: any) => sum + Number(e.totalAmount || 0), 0),
          deduction: newEmployees.reduce(
            (sum: number, e: any) => sum + Number(e.deduction || 0),
            0,
          ),
          net: newEmployees.reduce((sum: number, e: any) => sum + Number(e.payableSalary || 0), 0),
        };
      }),
    );
    const cleanOverride = { ...editForm, id: empId };
    setOverrides((prev) => ({ ...prev, [empId]: cleanOverride }));
    setEditingRow(null);
  };

  const ALL_COLUMNS = [
    { id: "name", label: "Employee Name" },
    { id: "entity", label: "Entity" },
    { id: "department", label: "Department" },
    { id: "acNo", label: "Ac No" },
    { id: "ifscCode", label: "IFSC Code" },
    { id: "currentSalary", label: "CTC" },
    { id: "totalDays", label: "Working Days" },
    { id: "presentDays", label: "Total Days present" },
    { id: "leaves", label: "Annual Leaves" },
    { id: "lopDays", label: "LOP" },
    { id: "halfDays", label: "Half Days" },
    { id: "latePenalties", label: "Late Penalties" },
    { id: "ot", label: "OT (Hours)" },
    { id: "overtimePay", label: "OT Pay" },
    { id: "daysPaid", label: "Payable Days" },
    { id: "totalAmount", label: "Total Amount" },
    { id: "arrears", label: "Arrears" },
    { id: "deduction", label: "Deduction" },
    { id: "pf", label: "PF" },
    { id: "pt", label: "PT" },
    { id: "reimbursement", label: "Reimbursement" },
    { id: "incentive", label: "Incentive" },
    { id: "payableSalary", label: "Payable Salary" },
  ].filter((col) => {
    if (!canViewConfidential) {
      return !["currentSalary", "totalAmount", "arrears", "deduction", "pf", "pt", "reimbursement", "incentive", "payableSalary", "overtimePay"].includes(col.id);
    }
    return true;
  });
  const [visibleColumns, setVisibleColumns] = useState<string[]>(ALL_COLUMNS.map((c) => c.id));

  const toggleColumn = (id: string) => {
    setVisibleColumns((prev) => (prev.includes(id) ? prev.filter((c) => c !== id) : [...prev, id]));
  };

  const handleExportCsv = (entityName: string, employees: any[]) => {
    if (!employees || employees.length === 0) return;
    const headers = ALL_COLUMNS.filter((c) => visibleColumns.includes(c.id)).map((c) => c.label);
    const rows = [headers.join(",")];
    for (const emp of employees) {
      const rowData = ALL_COLUMNS.filter((c) => visibleColumns.includes(c.id)).map((c) => {
        let val = emp[c.id];
        if (typeof val === "number") val = val.toFixed(2);
        return `"${String(val || "").replace(/"/g, '""')}"`;
      });
      rows.push(rowData.join(","));
    }
    const csvContent = rows.join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute(
      "download",
      `Payroll_Breakdown_${entityName.replace(/\s+/g, "_")}_${period}.csv`,
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success("export successfully!");
  };

  const handleReviewAndRun = async () => {
    if (useCustomRange) {
      const cycleInfo = getCustomCycleInfo(periodStart, periodEnd);
      if (cycleInfo.error) {
        toast.error(cycleInfo.error);
        return;
      }
    }
    setPhase("confirm");
    if (onConfirmChange) onConfirmChange(true);
    setIsLoadingPreview(true);
    try {
      const entityParam = selectedEntities.length > 0 ? selectedEntities.join(",") : undefined;
      const effectivePeriod = useCustomRange && periodEnd ? periodEnd.slice(0, 7) : period;
      const res = await payrollApi.getPreview({
        period: effectivePeriod,
        entity: entityParam,
        include_leaves_encashment: includeLeaves,
        period_start: useCustomRange ? periodStart : undefined,
        period_end: useCustomRange ? periodEnd : undefined,
      });
      setPreviewData(res.data);
      if (res.missing_employees && Array.isArray(res.missing_employees)) {
        setMissingEmployees(res.missing_employees);
      }
    } catch (e: any) {
      toast.error("Failed to fetch preview: " + e.message);
    } finally {
      setIsLoadingPreview(false);
    }
  };

  const autoEditTriggered = useRef(false);
  useEffect(() => {
    if (searchAction === "edit" && !autoEditTriggered.current && phase === "setup") {
      autoEditTriggered.current = true;
      handleReviewAndRun();
    }
  }, [searchAction, period]);

  const filteredEmployees = useMemo(
    () => employees.filter((e: any) => selectedEntities.includes(String(e.entity))),
    [employees, selectedEntities],
  );
  const empCount = filteredEmployees.length;

  const grossEst = useMemo(
    () => filteredEmployees.reduce((sum: number, emp: any) => sum + (emp.ctc || 0) / 12, 0),
    [filteredEmployees],
  );
  const dedEst = grossEst * 0.1;
  const netEst = grossEst - dedEst;

  const flatEmployees = useMemo(
    () =>
      previewData
        .filter((d) => entityFilter === "__all__" || d.entity === entityFilter)
        .flatMap((d) => {
          return (d.employeeDetails || []).map((emp: any) => ({ ...emp, _entity: d.entity }));
        }),
    [previewData, entityFilter],
  );

  const startEngine = () => {
    const missing = getMissingEmployees();
    if (missing.length > 0) {
      setMissingEmployees(missing);
      setIsMissingModalOpen(true);
      return;
    }

    if (unverifiedEntities.length > 0) {
      toast.error(`Attendance verification required for ${unverifiedEntities.length} entity(ies) before payroll execution.`);
      setIsVerifyingModalOpen(true);
      return;
    }

    if (!payrollRemarks.trim() || payrollRemarks.trim().length < 3) {
      toast.error("Payroll execution remarks are mandatory (minimum 3 characters).");
      return;
    }

    setPhase("running");
    setPct(0);
    setLogs([]);
    if (onConfirmChange) onConfirmChange(false);

    const messages = [
      `Locking attendance cutoff at ${cutoff}…`,
      `Validating master data for ${employees.length} employees…`,
      "Applying salary structures…",
      "Computing earnings & deductions…",
      includeLoans ? "Processing loan EMI recoveries…" : "Skipping loan recoveries…",
      includeReimb ? "Settling approved reimbursements…" : "Skipping reimbursements…",
      includeBonus ? "Applying variable bonus pay…" : "No bonus payouts for this run…",
      "Calculating PF, ESI, PT, TDS…",
      `Generating ${employees.length} payslips…`,
      "Posting JV to finance…",
      "Preparing NEFT bank file…",
    ];
    let i = 0;
    const t = setInterval(() => {
      i++;
      setLogs((l) => [...l, messages[i - 1]]);
      setPct(Math.min(100, Math.round((i / messages.length) * 100)));
      if (i >= messages.length) {
        clearInterval(t);

        const entitiesWithEmployees = new Set(
          employees
            .filter((e: any) => e.status === "Active" && e.entity)
            .map((e: any) => String(e.entity)),
        );
        const entitiesToRun = selectedEntities.filter((id: string) =>
          entitiesWithEmployees.has(id),
        );

        Promise.all(
          entitiesToRun.map((entId: string) => {
            return payrollApi
              .createRun({
                period: useCustomRange && periodEnd ? periodEnd.slice(0, 7) : period,
                entity: entId,
                status: "Draft",
                period_start: useCustomRange ? periodStart : undefined,
                period_end: useCustomRange ? periodEnd : undefined,
              })
              .then((run: any) => {
                const targetEntityObj = entities.find((e: any) => String(e.id) === String(entId));
                const entityData = previewData.find(
                  (d) =>
                    String(d.entity_id) === String(entId) ||
                    d.entity === entId ||
                    (targetEntityObj && d.entity === targetEntityObj.name),
                );
                const currentEntityEmps = entityData?.employeeDetails || entityData?.employee_details || [];
                const finalOverrides = currentEntityEmps.map((emp: any) => ({
                  ...emp,
                  ...(overrides[emp.id] || {}),
                }));

                return payrollApi
                  .executeRun(run.id, {
                    overrides: finalOverrides.length > 0 ? finalOverrides : Object.values(overrides),
                    include_variable_bonus: includeBonus,
                    include_leaves_encashment: includeLeaves,
                    remarks: payrollRemarks.trim(),
                  })
                  .then((r: any) => {
                    if (r && r.arrearsLogs) {
                      setArrearsLogs(r.arrearsLogs);
                    }
                    return r.data;
                  });
              });
          }),
        )
          .then((results) => {
            setPhase("done");
            toast.success("Payroll processed successfully and submitted for review");
          })
          .catch((e: any) => {
            console.error("Engine failed:", e);
            const backendMissing = e.data?.missing_employees || e.response?.data?.missing_employees;
            if (backendMissing && Array.isArray(backendMissing) && backendMissing.length > 0) {
              setMissingEmployees(backendMissing);
              setIsMissingModalOpen(true);
              setPhase("confirm");
            } else {
              toast.error(e.message || "Failed to run engine", { duration: 8000 });
              setPhase("confirm");
            }
          });
      }
    }, 320);
  };

  useEffect(() => {
    ref.current?.scrollTo({ top: ref.current.scrollHeight, behavior: "smooth" });
  }, [logs]);

  if (phase === "confirm") {
    return (
      <div className="animate-in fade-in slide-in-from-bottom-4 mt-2">
        <Card className="p-6">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6">
            <div className="flex items-center gap-3">
              <Button
                variant="ghost"
                size="icon"
                onClick={() => {
                  setPhase("setup");
                  if (onConfirmChange) onConfirmChange(false);
                }}
              >
                <ArrowLeft className="h-5 w-5" />
              </Button>
              <div>
                <h2 className="text-xl font-semibold flex items-center gap-2">
                  <ShieldCheck className="h-5 w-5 text-primary" /> Review & Run Payroll
                </h2>
                <p className="text-sm text-muted-foreground">
                  Please review carefully. This action cannot be undone once funds are disbursed.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Select value={entityFilter} onValueChange={setEntityFilter}>
                <SelectTrigger className="w-[200px]">
                  <SelectValue placeholder="Filter by entity" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="__all__">All Entities</SelectItem>
                  {previewData.map((d, idx) => (
                    <SelectItem key={d.entity_id ?? `${d.entity}-${idx}`} value={d.entity}>
                      {d.entity}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" className="gap-2">
                    <Settings2 className="h-4 w-4" />
                    Columns
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56 h-72 overflow-y-auto">
                  {ALL_COLUMNS.map((col) => (
                    <DropdownMenuCheckboxItem
                      key={col.id}
                      checked={visibleColumns.includes(col.id)}
                      onCheckedChange={() => toggleColumn(col.id)}
                      onSelect={(e) => e.preventDefault()}
                    >
                      {col.label}
                    </DropdownMenuCheckboxItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
              <Button
                variant="outline"
                className="gap-2"
                onClick={() => handleExportCsv("All_Entities", flatEmployees)}
              >
                <Download className="h-4 w-4" />
                Export CSV
              </Button>
              {activeRejectedRun && (
                <Button
                  variant="outline"
                  className="gap-2 text-muted-foreground hover:text-foreground"
                  onClick={async () => {
                    setIsLoadingPreview(true);
                    try {
                      const entityParam = selectedEntities.length > 0 ? selectedEntities.join(",") : undefined;
                      const res = await payrollApi.getPreview({
                        period: useCustomRange && periodEnd ? periodEnd.slice(0, 7) : period,
                        entity: entityParam,
                        include_leaves_encashment: includeLeaves,
                        period_start: useCustomRange ? periodStart : undefined,
                        period_end: useCustomRange ? periodEnd : undefined,
                        reset: true,
                      } as any);
                      setPreviewData(res.data);
                      setOverrides({});
                      toast.success("Reset to biometric attendance calculations.");
                    } catch (e: any) {
                      toast.error(e.message || "Failed to reset attendance");
                    } finally {
                      setIsLoadingPreview(false);
                    }
                  }}
                  title="Discard edits and recalculate from biometric punches"
                >
                  <RotateCcw className="h-4 w-4" />
                  Reset to Biometric
                </Button>
              )}
            </div>
          </div>

          <div className={`mb-6 p-4 rounded-xl border shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
            unverifiedEntities.length > 0
              ? "bg-amber-500/10 border-amber-500/30 text-amber-900 dark:text-amber-200"
              : "bg-emerald-500/10 border-emerald-500/30 text-emerald-900 dark:text-emerald-200"
          }`}>
            <div className="flex items-start gap-3">
              <div className={`h-10 w-10 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${
                unverifiedEntities.length > 0
                  ? "bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/30"
                  : "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30"
              }`}>
                {unverifiedEntities.length > 0 ? (
                  <AlertCircle className="h-5 w-5" />
                ) : (
                  <ShieldCheck className="h-5 w-5" />
                )}
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h4 className="font-semibold text-sm sm:text-base">
                    {unverifiedEntities.length > 0
                      ? "Attendance Verification Required Prior to Payroll Execution"
                      : `Attendance Verified & Signed Off for ${period}`}
                  </h4>
                  <Badge
                    variant={unverifiedEntities.length > 0 ? "outline" : "default"}
                    className={`text-[10px] uppercase font-semibold whitespace-nowrap shrink-0 ${
                      unverifiedEntities.length > 0
                        ? "border-amber-500/50 text-amber-700 dark:text-amber-300"
                        : "bg-emerald-600 text-white"
                    }`}
                  >
                    {unverifiedEntities.length > 0 ? "Pending Sign-Off" : "Verified"}
                  </Badge>
                </div>
                <p className="text-xs mt-1 text-muted-foreground">
                  {unverifiedEntities.length > 0
                    ? `Daily attendance records must be audited and signed off by the IT Manager or Payroll Administrator before payroll calculations can run.`
                    : `All daily attendance records for this period have been approved and locked. Calculations strictly utilize verified attendance.`}
                </p>
              </div>
            </div>
            <Button
              size="sm"
              variant={unverifiedEntities.length > 0 ? "default" : "outline"}
              className={`gap-1.5 shrink-0 ${
                unverifiedEntities.length > 0
                  ? "bg-amber-600 hover:bg-amber-700 text-white shadow-sm"
                  : "border-emerald-500/40 text-emerald-800 dark:text-emerald-200 hover:bg-emerald-500/15"
              }`}
              onClick={() => setIsVerifyingModalOpen(true)}
            >
              <ShieldCheck className="h-4 w-4" />
              {unverifiedEntities.length > 0 ? "Verify & Sign Off Attendance" : "View Attendance Sign-Off"}
            </Button>
          </div>

          {activeRejectedRun && (
            <div className="mb-6 p-4 rounded-xl border border-rose-300 bg-rose-50/90 dark:bg-rose-950/30 dark:border-rose-900/60 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <div className="h-10 w-10 rounded-full bg-rose-100 dark:bg-rose-900/50 flex items-center justify-center text-rose-600 shrink-0 mt-0.5">
                  <AlertCircle className="h-5 w-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h4 className="font-semibold text-rose-950 dark:text-rose-200 text-base">
                      Editing Rejected Payroll for {period}
                    </h4>
                    <Badge variant="destructive" className="text-xs uppercase px-2 py-0.5">
                      Rejected
                    </Badge>
                  </div>
                  {latestRejectionComment && (
                    <div className="mt-2 text-sm text-rose-900 dark:text-rose-200 font-medium bg-white/80 dark:bg-slate-900/80 px-3 py-1.5 rounded border border-rose-200 dark:border-rose-900/40">
                      <span className="font-bold">Rejection Reason:</span> "{latestRejectionComment}"
                    </div>
                  )}
                  <p className="text-xs text-muted-foreground mt-1.5">
                    Click the edit icon (✏️) on any employee below to adjust Present Days, Leaves, LOP, Half Days, Late Penalties, or OT Hours. Calculations update in real time. Click "Process & Submit for Review" to resubmit, or delete this run permanently.
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                <Button
                  variant="destructive"
                  size="sm"
                  className="gap-1.5 bg-rose-600 hover:bg-rose-700 text-white shadow-sm"
                  onClick={() => setRunToDelete(activeRejectedRun)}
                >
                  <Trash2 className="h-4 w-4" />
                  Delete Payroll Run
                </Button>
              </div>
            </div>
          )}

          {isLoadingPreview ? (
            <div className="py-20 text-center text-sm text-muted-foreground flex flex-col items-center gap-3">
              <Rocket className="h-10 w-10 animate-pulse text-primary" />
              Calculating live payroll data...
            </div>
          ) : (
            <div className="space-y-4">
              {/* Notice Banner if actual missing fields exist */}
              {missingInCurrentFilter.length > 0 && (
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 p-3.5 rounded-lg bg-amber-500/10 border border-amber-500/25 text-amber-900 dark:text-amber-200">
                  <div className="flex items-center gap-2.5">
                    <AlertCircle className="h-5 w-5 text-amber-600 dark:text-amber-400 shrink-0" />
                    <div>
                      <p className="text-sm font-semibold">
                        {missingInCurrentFilter.length} employee(s) in this run are missing Salary Structure or CTC configuration.
                      </p>
                      <p className="text-xs text-amber-800/80 dark:text-amber-300/80">
                        Payroll execution is held to ensure calculation accuracy. Please configure these fields before running.
                      </p>
                    </div>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setMissingEmployees(missingInCurrentFilter);
                      setIsMissingModalOpen(true);
                    }}
                    className="border-amber-500/30 text-amber-800 dark:text-amber-200 hover:bg-amber-500/15 shrink-0"
                  >
                    <Sliders className="h-3.5 w-3.5 mr-1.5" />
                    View Missing Fields ({missingInCurrentFilter.length})
                  </Button>
                </div>
              )}

              <div className="border border-border rounded-md overflow-x-auto overflow-y-auto max-h-[60vh] custom-scrollbar bg-card shadow-sm">
                <table className="w-full text-left border-collapse">
                  <thead className="bg-muted text-muted-foreground uppercase text-[10px] whitespace-nowrap sticky top-0 z-30 shadow-sm backdrop-blur-sm">
                    <tr>
                      {ALL_COLUMNS.filter((c) => visibleColumns.includes(c.id)).map((col) => (
                        <th
                          key={col.id}
                          className="px-2.5 py-1.5 font-bold bg-muted border-b border-r border-border"
                        >
                          {col.label}
                        </th>
                      ))}
                      <th className="px-2.5 py-1.5 font-bold text-right sticky right-0 bg-muted border-b border-l border-border z-40 shadow-[-4px_0_6px_-4px_rgba(0,0,0,0.1)]">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="whitespace-nowrap text-[12px]">
                    {flatEmployees.length === 0 ? (
                      <tr>
                        <td
                          colSpan={visibleColumns.length + 1}
                          className="p-8 text-center text-muted-foreground"
                        >
                          No employees found.
                        </td>
                      </tr>
                    ) : (
                      flatEmployees.map((emp: any) => {
                        const isEditing = editingRow === `${emp._entity}-${emp.id}`;
                        return (
                          <tr
                            key={`${emp._entity}-${emp.id}`}
                            className="hover:bg-muted/40 border-b border-border transition-colors"
                          >
                            {ALL_COLUMNS.filter((c) => visibleColumns.includes(c.id)).map((col) => {
                              const isFinancial = [
                                "totalAmount",
                                "arrears",
                                "deduction",
                                "pf",
                                "pt",
                                "reimbursement",
                                "incentive",
                                "payableSalary",
                                "currentSalary",
                                "overtimePay",
                              ].includes(col.id);
                              return (
                                <td
                                  key={col.id}
                                  className={`px-2.5 py-1.5 align-middle border-r border-border ${isFinancial ? "text-right" : ["totalDays", "presentDays", "leaves", "lopDays", "halfDays", "latePenalties", "ot", "daysPaid"].includes(col.id) ? "text-center" : "text-left"}`}
                                >
                                  {isEditing && (isFinancial || ["totalDays", "presentDays", "leaves", "lopDays", "halfDays", "latePenalties", "ot", "daysPaid"].includes(col.id)) ? (
                                    <Input
                                      type="number"
                                      className="h-7 w-24 px-2 text-xs font-mono border-primary/50 focus-visible:ring-primary/30"
                                      value={editForm[col.id] ?? ""}
                                      onChange={(e) => {
                                        const val = parseFloat(e.target.value) || 0;
                                        let updated = { ...editForm, [col.id]: val };

                                        if (["totalDays", "presentDays", "lopDays", "leaves", "daysPaid", "halfDays", "latePenalties"].includes(col.id)) {
                                          const total = Number(col.id === "totalDays" ? Math.max(1, val) : (updated.totalDays || 30)) || 30;
                                          const hDays = Number(col.id === "halfDays" ? val : (updated.halfDays || 0));
                                          const lPenalties = Number(col.id === "latePenalties" ? val : (updated.latePenalties || 0));
                                          const lLeaves = Number(col.id === "leaves" ? val : (updated.leaves || 0));

                                          if (col.id === "presentDays") {
                                            updated.presentDays = Math.max(0, val);
                                            updated.lopDays = Math.max(0, total - val - lLeaves);
                                            updated.daysPaid = Math.max(0, val + lLeaves - (hDays * 0.5) - lPenalties);
                                          } else if (col.id === "leaves") {
                                            updated.leaves = Math.max(0, val);
                                            updated.lopDays = Math.max(0, total - Number(updated.presentDays || 0) - val);
                                            updated.daysPaid = Math.max(0, Number(updated.presentDays || 0) + val - (hDays * 0.5) - lPenalties);
                                          } else if (col.id === "lopDays") {
                                            updated.lopDays = Math.max(0, val);
                                            updated.daysPaid = Math.max(0, total - val - (hDays * 0.5) - lPenalties);
                                            updated.presentDays = Math.max(0, updated.daysPaid - lLeaves);
                                          } else if (col.id === "daysPaid") {
                                            updated.daysPaid = Math.max(0, val);
                                            updated.presentDays = Math.max(0, val - lLeaves + (hDays * 0.5) + lPenalties);
                                            updated.lopDays = Math.max(0, total - val);
                                          } else if (col.id === "halfDays") {
                                            updated.halfDays = Math.max(0, val);
                                            updated.daysPaid = Math.max(0, Number(updated.presentDays || 0) + lLeaves - (val * 0.5) - lPenalties);
                                          } else if (col.id === "latePenalties") {
                                            updated.latePenalties = Math.max(0, val);
                                            updated.daysPaid = Math.max(0, Number(updated.presentDays || 0) + lLeaves - (hDays * 0.5) - val);
                                          } else if (col.id === "totalDays") {
                                            updated.totalDays = Math.max(1, val);
                                            const newTotal = updated.totalDays;
                                            const currentLop = Number(updated.lopDays || 0);
                                            if (currentLop > 0) {
                                              updated.daysPaid = Math.max(0, newTotal - currentLop - (hDays * 0.5) - lPenalties);
                                              updated.presentDays = Math.max(0, updated.daysPaid - lLeaves);
                                            } else {
                                              if (Number(editForm.presentDays || total) >= total) {
                                                updated.presentDays = newTotal;
                                                updated.daysPaid = Math.max(0, newTotal + lLeaves - (hDays * 0.5) - lPenalties);
                                              } else {
                                                updated.lopDays = Math.max(0, newTotal - Number(updated.presentDays || 0) - lLeaves);
                                              }
                                            }
                                          }

                                          // Dynamically recalculate prorated gross and deductions for live preview
                                          const currentCtc = Number(updated.currentSalary || 0);
                                          const monthlyBase = currentCtc > 0 ? (currentCtc / 12) : Number(editForm.totalAmount || 0);
                                          const prorationRatio = total > 0 ? (updated.daysPaid / total) : 1;
                                          const otAmt = Number(updated.overtimePay || 0);
                                          const arrearsAmt = Number(updated.arrears || 0);
                                          const reimbAmt = Number(updated.reimbursement || 0);
                                          const incAmt = Number(updated.incentive || 0);
                                          const proratedGross = Math.round((monthlyBase * prorationRatio + otAmt + arrearsAmt + reimbAmt + incAmt) * 100) / 100;

                                          let basePf = Number(editForm.pf || 0);
                                          let newPf = basePf > 0 ? Math.round(basePf * prorationRatio * 100) / 100 : 0;
                                          updated.pf = newPf;
                                          const ptAmt = Number(updated.pt || 0);
                                          const newDeductions = Math.round((newPf + ptAmt) * 100) / 100 || Number(editForm.deduction || 0);
                                          updated.deduction = newDeductions;
                                          updated.totalAmount = proratedGross;
                                          updated.payableSalary = Math.max(0, Math.round((proratedGross - newDeductions) * 100) / 100);
                                          setEditForm(updated);
                                        } else if (col.id === "ot") {
                                          const currentCtc = Number(editForm.currentSalary || 0);
                                          const total = Number(editForm.totalDays || 30) || 30;
                                          const basicAmt = Number(editForm.basic || 0) > 0 ? Number(editForm.basic) : ((currentCtc / 12) * 0.5);
                                          const dayHours = Number(editForm.shiftBaseHours || editForm.base_hours || 8.0);
                                          const hourlyRate = (total > 0 && dayHours > 0) ? (basicAmt / total / dayHours) : 0;
                                          const otMultiplier = Number(editForm.otMultiplier ?? editForm.ot_multiplier ?? 1.0);
                                          const newOtPay = Math.round(hourlyRate * otMultiplier * val * 100) / 100;
                                          const oldOtPay = Number(editForm.overtimePay || 0);
                                          const diff = newOtPay - oldOtPay;
                                          setEditForm({
                                            ...editForm,
                                            ot: val,
                                            overtimePay: newOtPay,
                                            totalAmount: Math.round((Number(editForm.totalAmount || 0) + diff) * 100) / 100,
                                            payableSalary: Math.max(0, Math.round((Number(editForm.payableSalary || 0) + diff) * 100) / 100),
                                          });
                                        } else {
                                          setEditForm({
                                            ...editForm,
                                            [col.id]: val,
                                          });
                                        }
                                      }}
                                    />
                                  ) : col.id === "attendance" ? (
                                    <div className="flex flex-col w-36 text-[11px] bg-muted/20 p-2 rounded border border-border/40 shadow-sm">
                                      <div className="flex justify-between items-center border-b border-border/80 pb-1 mb-1">
                                        <span className="text-muted-foreground font-medium">
                                          Total Days:
                                        </span>
                                        <span className="font-mono font-medium text-foreground">
                                          {emp.totalDays}
                                        </span>
                                      </div>
                                      <div className="flex justify-between items-center">
                                        <span className="text-muted-foreground font-medium">
                                          Paid Days:
                                        </span>
                                        <span className="font-mono font-medium text-primary">
                                          {emp.presentDays}
                                        </span>
                                      </div>
                                    </div>
                                  ) : col.id === "name" ? (
                                    <div className="flex flex-col gap-1">
                                      <div className="flex items-center justify-between gap-2">
                                        <span className="font-medium">
                                          {emp.name ||
                                            (emp.firstName
                                              ? `${emp.firstName} ${emp.lastName}`
                                              : "—")}
                                        </span>
                                        <Button
                                          type="button"
                                          variant="ghost"
                                          size="icon"
                                          className="h-6 w-6 shrink-0 text-muted-foreground hover:text-primary hover:bg-primary/10"
                                          title="View Full Salary Calculation & Deduction Reasons"
                                          onClick={() => setBreakdownEmp(emp)}
                                        >
                                          <Eye className="h-3.5 w-3.5" />
                                        </Button>
                                      </div>
                                      {emp.missingFields && emp.missingFields.length > 0 && (
                                        <div className="flex flex-wrap gap-1 mt-0.5">
                                          {emp.missingFields.map((f: string) => (
                                            <span
                                              key={f}
                                              className="inline-flex items-center gap-0.5 text-[10px] font-medium text-amber-700 dark:text-amber-300 bg-amber-500/10 border border-amber-500/25 px-1.5 py-0.5 rounded"
                                            >
                                              Missing {f}
                                            </span>
                                          ))}
                                        </div>
                                      )}
                                      {emp.error && (!emp.missingFields || emp.missingFields.length === 0) && (
                                        <div className="flex items-start gap-1 p-1 bg-amber-500/10 text-amber-700 dark:text-amber-300 text-[10px] rounded border border-amber-500/20 w-48 whitespace-normal leading-tight">
                                          <AlertCircle className="h-3 w-3 shrink-0 mt-0.5" />
                                          <span>{emp.error}</span>
                                        </div>
                                      )}
                                    </div>
                                  ) : isFinancial ? (
                                    canViewConfidential ? (
                                      fmtINR(emp[col.id] || 0)
                                    ) : (
                                      "xxxx"
                                    )
                                  ) : emp[col.id] !== undefined &&
                                    emp[col.id] !== null &&
                                    emp[col.id] !== "" ? (
                                    emp[col.id]
                                  ) : (
                                    "—"
                                  )}
                                </td>
                              );
                            })}
                            <td className="px-2.5 py-1 text-right align-middle sticky right-0 bg-card border-l border-border z-10 shadow-[-4px_0_6px_-4px_rgba(0,0,0,0.1)]">
                              {isEditing ? (
                                <div className="flex justify-end gap-1">
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    className="h-7 w-7 text-success hover:bg-success/10 hover:text-success"
                                    onClick={() => handleEditSave(emp._entity, emp.id)}
                                  >
                                    <CheckCircle2 className="h-4 w-4" />
                                  </Button>
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    className="h-7 w-7 text-destructive hover:bg-destructive/10 hover:text-destructive"
                                    onClick={() => setEditingRow(null)}
                                  >
                                    <X className="h-4 w-4" />
                                  </Button>
                                </div>
                              ) : (
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="h-7 w-7 hover:bg-primary/10 hover:text-primary"
                                  onClick={() => {
                                    setEditingRow(`${emp._entity}-${emp.id}`);
                                    setEditForm({ ...emp });
                                  }}
                                >
                                  <Pencil className="h-4 w-4" />
                                </Button>
                              )}
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pt-4 border-t">
                <div className="flex flex-wrap gap-6">
                  <Stat label="Total Employees" value={String(empCount)} />
                  <Stat
                    label={useCustomRange ? "Custom Pay Period" : "Month"}
                    value={
                      useCustomRange && periodStart && periodEnd
                        ? `${periodStart} → ${periodEnd} (${getCustomCycleInfo(periodStart, periodEnd).inclusiveDays} days)`
                        : `${new Date(period + "-01").toLocaleString("en-US", { month: "short" })} (${new Date(parseInt(period.split("-")[0]), parseInt(period.split("-")[1]), 0).getDate()} days)`
                    }
                  />
                  {canViewConfidential && (
                    <>
                      <Stat
                        label="Total Gross"
                        value={fmtINR(previewData.reduce((sum, d) => sum + d.gross, 0))}
                      />
                      <Stat
                        label="Total Deductions"
                        value={fmtINR(previewData.reduce((sum, d) => sum + d.deduction, 0))}
                      />
                      <Stat
                        label="Total Net Payout"
                        value={fmtINR(previewData.reduce((sum, d) => sum + d.net, 0))}
                        tone="success"
                      />
                    </>
                  )}
                </div>
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full sm:w-auto">
                  <div className="w-full sm:w-72">
                    <Input
                      placeholder="Mandatory payroll remarks (min 3 chars)..."
                      value={payrollRemarks}
                      onChange={(e) => setPayrollRemarks(e.target.value)}
                      className="bg-background h-10 text-xs"
                    />
                  </div>
                  <Button
                    variant="outline"
                    onClick={() => {
                      setPhase("setup");
                      if (onConfirmChange) onConfirmChange(false);
                    }}
                  >
                    Cancel
                  </Button>
                  <Button
                    onClick={() => {
                      const missing = getMissingEmployees();
                      if (missing.length > 0) {
                        setMissingEmployees(missing);
                        setIsMissingModalOpen(true);
                        return;
                      }
                      if (unverifiedEntities.length > 0) {
                        toast.error(`Attendance verification required for ${unverifiedEntities.length} entity(ies) before payroll execution.`);
                        setIsVerifyingModalOpen(true);
                        return;
                      }
                      if (!payrollRemarks.trim() || payrollRemarks.trim().length < 3) {
                        toast.error("Payroll execution remarks are mandatory (minimum 3 characters).");
                        return;
                      }
                      startEngine();
                    }}
                    className={`gap-2 px-8 ${
                      missingInCurrentFilter.length > 0
                        ? "bg-amber-600 hover:bg-amber-700 text-white"
                        : unverifiedEntities.length > 0
                        ? "bg-amber-600 hover:bg-amber-700 text-white"
                        : !payrollRemarks.trim() || payrollRemarks.trim().length < 3
                        ? "bg-indigo-600/60 cursor-not-allowed text-white"
                        : "bg-indigo-600 hover:bg-indigo-700 text-white"
                    }`}
                    disabled={
                      isLoadingPreview ||
                      previewData.length === 0 ||
                      missingInCurrentFilter.length > 0 ||
                      unverifiedEntities.length > 0 ||
                      !payrollRemarks.trim() ||
                      payrollRemarks.trim().length < 3
                    }
                  >
                    {missingInCurrentFilter.length > 0 ? (
                      <>
                        <AlertCircle className="h-4 w-4" />
                        Resolve Missing Requirements ({missingInCurrentFilter.length})
                      </>
                    ) : unverifiedEntities.length > 0 ? (
                      <>
                        <ShieldCheck className="h-4 w-4" />
                        Verify Attendance First ({unverifiedEntities.length})
                      </>
                    ) : (
                      <>
                        <Rocket className="h-4 w-4" />
                        Process & Submit for Review
                      </>
                    )}
                  </Button>
                </div>
              </div>
            </div>
          )}
          <AttendanceVerificationModal
            isOpen={isVerifyingModalOpen}
            onClose={() => setIsVerifyingModalOpen(false)}
            period={period}
            entities={entities}
            selectedEntities={selectedEntities}
            onVerificationComplete={() => {
              loadVerificationStatus();
              handleReviewAndRun();
            }}
          />
          <MissingPayrollConfigModal
            isOpen={isMissingModalOpen}
            onClose={() => setIsMissingModalOpen(false)}
            missingEmployees={missingEmployees}
          />
          <SalaryBreakdownModal
            emp={breakdownEmp}
            isOpen={!!breakdownEmp}
            onClose={() => setBreakdownEmp(null)}
            periodLabel={useCustomRange && periodStart && periodEnd ? `${periodStart} → ${periodEnd}` : period}
            isLiveEdited={Boolean(breakdownEmp && overrides[breakdownEmp.id])}
            canViewConfidential={Boolean(canViewConfidential)}
          />
          <Dialog open={!!runToDelete} onOpenChange={(open) => !open && setRunToDelete(null)}>
            <DialogContent className="sm:max-w-md">
              <DialogHeader>
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-full bg-rose-100 dark:bg-rose-900/40 flex items-center justify-center text-rose-600 shrink-0">
                    <Trash2 className="h-5 w-5" />
                  </div>
                  <div>
                    <DialogTitle className="text-lg font-semibold text-foreground">
                      Permanently Delete Payroll Run?
                    </DialogTitle>
                    <DialogDescription className="text-xs text-muted-foreground mt-0.5">
                      Period: <span className="font-semibold text-foreground">{runToDelete?.period}</span>
                    </DialogDescription>
                  </div>
                </div>
              </DialogHeader>
              <div className="py-2 text-sm text-muted-foreground space-y-3">
                <p>
                  Are you sure you want to permanently delete this payroll run?
                </p>
                <div className="p-3 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/40 rounded-lg text-xs text-rose-800 dark:text-rose-300 space-y-1">
                  <p className="font-semibold flex items-center gap-1.5">
                    <AlertCircle className="h-4 w-4 text-rose-600" />
                    This action is permanent and cannot be undone:
                  </p>
                  <ul className="list-disc pl-5 space-y-0.5 mt-1">
                    <li>All generated payslips and itemized breakdown lines will be deleted.</li>
                    <li>Deducted disciplinary memos will be reverted to pending.</li>
                    <li>The run will be permanently removed from the database backend.</li>
                  </ul>
                </div>
              </div>
              <DialogFooter className="flex sm:justify-end gap-2 pt-2">
                <Button
                  variant="outline"
                  onClick={() => setRunToDelete(null)}
                  disabled={isDeleting}
                >
                  Cancel
                </Button>
                <Button
                  variant="destructive"
                  disabled={isDeleting}
                  onClick={() => runToDelete && handleDeleteRun(runToDelete.id)}
                  className="gap-1.5 bg-rose-600 hover:bg-rose-700 text-white"
                >
                  {isDeleting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Deleting...
                    </>
                  ) : (
                    <>
                      <Trash2 className="h-4 w-4" />
                      Delete Permanently
                    </>
                  )}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </Card>
      </div>
    );
  }

  return (
    <div className="grid lg:grid-cols-[1.2fr_1fr] gap-6 mt-4">

      <Card
        className="p-8 shadow-[var(--shadow-elegant)]"
        style={{
          background:
            phase === "done"
              ? "linear-gradient(135deg, oklch(0.95 0.05 152), oklch(0.97 0.02 200))"
              : undefined,
        }}
      >
        {activeRejectedRun && (
          <div className="mb-6 p-4 rounded-xl border border-rose-300 bg-rose-50/90 dark:bg-rose-950/30 dark:border-rose-900/60 shadow-sm space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start gap-3">
                <div className="h-10 w-10 rounded-full bg-rose-100 dark:bg-rose-900/50 flex items-center justify-center text-rose-600 shrink-0 mt-0.5">
                  <AlertCircle className="h-5 w-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h4 className="font-semibold text-rose-950 dark:text-rose-200 text-base">
                      Payroll Run Rejected for {period}
                    </h4>
                    <Badge variant="destructive" className="text-xs uppercase px-2 py-0.5">
                      Rejected
                    </Badge>
                  </div>
                  {latestRejectionComment && (
                    <div className="mt-2 text-sm text-rose-900 dark:text-rose-200 font-medium bg-white/80 dark:bg-slate-900/80 px-3 py-1.5 rounded border border-rose-200 dark:border-rose-900/40">
                      <span className="font-bold">Rejection Reason:</span> "{latestRejectionComment}"
                    </div>
                  )}
                  <p className="text-xs text-muted-foreground mt-1.5">
                    Choose an option below: Edit attendance inputs to recalculate and resubmit, or permanently delete this payroll run from the backend.
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                <Button
                  size="sm"
                  className="gap-1.5 bg-rose-600 hover:bg-rose-700 text-white shadow-sm"
                  onClick={handleReviewAndRun}
                >
                  <Pencil className="h-4 w-4" />
                  Edit & Recalculate
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  className="gap-1.5 border-rose-300 text-rose-700 hover:bg-rose-100 dark:border-rose-900 dark:text-rose-300"
                  onClick={() => setRunToDelete(activeRejectedRun)}
                >
                  <Trash2 className="h-4 w-4" />
                  Delete Run
                </Button>
              </div>
            </div>
          </div>
        )}

        <div className="text-xs uppercase tracking-widest text-primary mb-2 flex items-center gap-1">
          <Sparkles className="h-3 w-3" /> {user?.role_name || (user?.is_superuser ? "Super Admin" : "Executive")} mode
        </div>
        <h2 className="text-3xl font-semibold leading-tight">
          Process the full payroll
          <br />
          with one click.
        </h2>
        <p className="text-muted-foreground mt-2">
          {empCount} employees • Estimated net pay {canViewConfidential ? fmtINR(netEst) : "xxxx"}
        </p>

        {phase === "setup" && (
          <div className="mt-6 space-y-4">
            <div className="grid sm:grid-cols-2 gap-3">
              {!useCustomRange && (
                <>
              <div>
                <Label className="text-xs">Pay Period</Label>
                <Select value={period} onValueChange={(p) => {
                  setPeriod(p);
                  if (cutoff === getLastDayOfMonth(period)) {
                    setCutoff(getLastDayOfMonth(p));
                  } else if (cutoff === `${period}-25`) {
                    setCutoff(`${p}-25`);
                  } else {
                    const day = cutoff ? cutoff.split("-")[2] || "25" : "25";
                    const maxDays = new Date(Number(p.split("-")[0]), Number(p.split("-")[1]), 0).getDate();
                    const safeDay = String(Math.min(Number(day), maxDays)).padStart(2, "0");
                    setCutoff(`${p}-${safeDay}`);
                  }
                }}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {PERIOD_OPTIONS.map((p) => (
                      <SelectItem key={p} value={p}>
                        {p}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-xs">Attendance Cutoff Date</Label>
                <div className="relative flex items-center">
                  <CalendarRange className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
                  <Input
                    id="payroll-cutoff-input-setup"
                    type="date"
                    value={cutoff}
                    onChange={(e) => setCutoff(e.target.value)}
                    className="pl-8 pr-28 h-10 cursor-pointer"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const input = document.getElementById("payroll-cutoff-input-setup") as HTMLInputElement;
                      if (input) {
                        if (typeof input.showPicker === "function") {
                          try { input.showPicker(); } catch (_) { input.focus(); }
                        } else {
                          input.focus();
                        }
                      }
                    }}
                    className="absolute right-1.5 px-2.5 py-1 text-xs font-medium rounded-md bg-primary text-primary-foreground hover:bg-primary/90 transition-colors cursor-pointer shadow-xs flex items-center gap-1"
                  >
                    Select a Date
                  </button>
                </div>
              </div>
                </>
              )}
              <div className="sm:col-span-2 rounded-lg border bg-muted/20 p-3 space-y-2.5">
                <div className="flex items-center justify-between">
                  <div>
                    <Label className="text-xs font-semibold">Custom Pay Period Date Range (Max 31 Days)</Label>
                    <p className="text-[11px] text-muted-foreground">
                      Optional cycle override (e.g., Oct 26 to Nov 25 = 31 days). Maximum allowed is 31 inclusive days.
                    </p>
                  </div>
                  <Switch
                    checked={useCustomRange}
                    onCheckedChange={(checked) => {
                      setUseCustomRange(checked);
                      if (checked && periodEnd && periodEnd.length >= 7) {
                        setPeriod(periodEnd.slice(0, 7));
                      }
                    }}
                  />
                </div>
                {useCustomRange && (() => {
                  const cycleInfo = getCustomCycleInfo(periodStart, periodEnd);
                  const isInvalid = Boolean(cycleInfo.error);
                  return (
                    <div className="space-y-2 pt-1">
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <Label className="text-[11px]">From Date</Label>
                          <Input
                            type="date"
                            value={periodStart}
                            onChange={(e) => setPeriodStart(e.target.value)}
                            className="h-9 text-xs"
                          />
                        </div>
                        <div>
                          <Label className="text-[11px]">To Date</Label>
                          <Input
                            type="date"
                            value={periodEnd}
                            onChange={(e) => {
                              const val = e.target.value;
                              setPeriodEnd(val);
                              if (val && val.length >= 7) {
                                setPeriod(val.slice(0, 7));
                              }
                            }}
                            className="h-9 text-xs"
                          />
                        </div>
                      </div>
                      <div className={`text-[11px] font-medium ${isInvalid ? "text-rose-600" : "text-emerald-700"}`}>
                        {cycleInfo.error
                          ? cycleInfo.error
                          : `Selected cycle: ${periodStart} to ${periodEnd} (${cycleInfo.inclusiveDays} days)`}
                      </div>
                    </div>
                  );
                })()}
              </div>
              <div className="sm:col-span-2">
                <Label className="text-xs">Entity</Label>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button
                      variant="outline"
                      className="w-full justify-between font-normal h-10 px-3"
                    >
                      {selectedEntities.length === entities.length
                        ? `All entities (${employees.length} employees)`
                        : `${selectedEntities.length} entities selected`}
                      <ChevronDown className="h-4 w-4 opacity-50" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent className="w-full min-w-[300px] p-2 space-y-1">
                    <DropdownMenuItem
                      onSelect={(e) => {
                        e.preventDefault();
                        if (selectedEntities.length === entities.length) setSelectedEntities([]);
                        else setSelectedEntities(entities.map((e: any) => String(e.id)));
                      }}
                      className="flex items-center gap-2 cursor-pointer font-medium border-b pb-2 mb-1"
                    >
                      <Checkbox
                        checked={selectedEntities.length === entities.length}
                        className="border-slate-400"
                      />
                      All entities ({employees.length} employees)
                    </DropdownMenuItem>
                    {entities.map((e: any) => (
                      <DropdownMenuItem
                        key={e.id}
                        onSelect={(ev) => {
                          ev.preventDefault();
                          setSelectedEntities((prev) =>
                            prev.includes(String(e.id))
                              ? prev.filter((id) => id !== String(e.id))
                              : [...prev, String(e.id)],
                          );
                        }}
                        className="flex items-center gap-2 cursor-pointer"
                      >
                        <Checkbox
                          checked={selectedEntities.includes(String(e.id))}
                          className="border-slate-400"
                        />
                        {e.name} (
                        {employees.filter((emp: any) => String(emp.entity) === String(e.id)).length}
                        )
                      </DropdownMenuItem>
                    ))}
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            </div>
            <div className="grid sm:grid-cols-4 gap-2 pt-2">
              <label className="flex items-center gap-2 text-sm p-2 rounded border cursor-pointer">
                <Checkbox checked={includeReimb} onCheckedChange={(v) => setIncludeReimb(!!v)} />
                Reimbursements
              </label>
              <label className="flex items-center gap-2 text-sm p-2 rounded border cursor-pointer">
                <Checkbox checked={includeLoans} onCheckedChange={(v) => setIncludeLoans(!!v)} />
                Loan EMIs
              </label>
              <label className="flex items-center gap-2 text-sm p-2 rounded border cursor-pointer">
                <Checkbox checked={includeBonus} onCheckedChange={(v) => setIncludeBonus(!!v)} />
                Variable Bonus
              </label>
              <label className="flex items-center gap-2 text-sm p-2 rounded border cursor-pointer">
                <Checkbox checked={includeLeaves} onCheckedChange={(v) => setIncludeLeaves(!!v)} />
                Leave Encashment
              </label>
            </div>

            <div className={`p-4 rounded-xl border shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
              unverifiedEntities.length > 0
                ? "bg-amber-500/10 border-amber-500/30 text-amber-900 dark:text-amber-200"
                : "bg-emerald-500/10 border-emerald-500/30 text-emerald-900 dark:text-emerald-200"
            }`}>
              <div className="flex items-start gap-3">
                <div className={`h-10 w-10 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${
                  unverifiedEntities.length > 0
                    ? "bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/30"
                    : "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30"
                }`}>
                  {unverifiedEntities.length > 0 ? (
                    <AlertCircle className="h-5 w-5" />
                  ) : (
                    <ShieldCheck className="h-5 w-5" />
                  )}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h4 className="font-semibold text-sm sm:text-base">
                      {unverifiedEntities.length > 0
                        ? "Attendance Verification Required Prior to Payroll Execution"
                        : `Attendance Verified & Signed Off for ${period}`}
                    </h4>
                    <Badge
                      variant={unverifiedEntities.length > 0 ? "outline" : "default"}
                      className={`text-[10px] uppercase font-semibold whitespace-nowrap shrink-0 ${
                        unverifiedEntities.length > 0
                          ? "border-amber-500/50 text-amber-700 dark:text-amber-300"
                          : "bg-emerald-600 text-white"
                      }`}
                    >
                      {unverifiedEntities.length > 0 ? "Pending Sign-Off" : "Verified"}
                    </Badge>
                  </div>
                  <p className="text-xs mt-1 text-muted-foreground">
                    {unverifiedEntities.length > 0
                      ? `Attendance records for ${unverifiedEntities.length} selected entity(ies) must be audited and signed off by IT Manager / Payroll Admin before payroll calculations can run.`
                      : `All attendance records for this period have been approved and locked. Calculations strictly utilize verified attendance.`}
                  </p>
                </div>
              </div>
              <Button
                size="sm"
                variant={unverifiedEntities.length > 0 ? "default" : "outline"}
                className={`gap-1.5 shrink-0 ${
                  unverifiedEntities.length > 0
                    ? "bg-amber-600 hover:bg-amber-700 text-white shadow-sm"
                    : "border-emerald-500/40 text-emerald-800 dark:text-emerald-200 hover:bg-emerald-500/15"
                }`}
                onClick={() => setIsVerifyingModalOpen(true)}
              >
                <ShieldCheck className="h-4 w-4" />
                {unverifiedEntities.length > 0 ? "Verify & Sign Off Attendance" : "View Attendance Sign-Off"}
              </Button>
            </div>

            <Button
              size="lg"
              className="h-14 text-base px-8 gap-2 w-full sm:w-auto"
              onClick={handleReviewAndRun}
              disabled={useCustomRange && Boolean(getCustomCycleInfo(periodStart, periodEnd).error)}
            >
              <Rocket className="h-5 w-5" />
              Review & Run Payroll
            </Button>
          </div>
        )}
        {phase === "running" && (
          <div className="mt-6 space-y-3">
            <Progress value={pct} className="h-3" />
            <div className="text-sm text-muted-foreground">
              {pct}% complete — please don't close this tab
            </div>
          </div>
        )}
        {phase === "done" && (
          <div className="mt-6 space-y-4">
            <div className="flex items-center gap-3 text-warning">
              <AlertCircle className="h-8 w-8" />
              <div>
                <div className="font-semibold">Submitted for Review</div>
                <div className="text-xs text-muted-foreground">Notification sent to Approvers</div>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button
                onClick={() => {
                  setPhase("setup");
                  setLogs([]);
                  setPct(0);
                }}
              >
                Back to Dashboard
              </Button>
            </div>
          </div>
        )}
      </Card>
      <Card className="p-5">
        <h3 className="font-semibold mb-3">Live execution log</h3>
        <div
          ref={ref}
          className="h-80 overflow-auto rounded-md border bg-muted/30 p-3 font-mono text-xs space-y-1"
        >
          {logs.length === 0 && (
            <div className="text-muted-foreground">Run hasn't started yet…</div>
          )}
          {logs.map((l, i) => (
            <div key={i} className="flex items-start gap-2">
              <CheckCircle2 className="h-3 w-3 text-success mt-0.5 shrink-0" />
              <span>{l}</span>
            </div>
          ))}
        </div>
      </Card>
      <AttendanceVerificationModal
        isOpen={isVerifyingModalOpen}
        onClose={() => setIsVerifyingModalOpen(false)}
        period={period}
        entities={entities}
        selectedEntities={selectedEntities}
        onVerificationComplete={() => {
          loadVerificationStatus();
        }}
      />
      <MissingPayrollConfigModal
        isOpen={isMissingModalOpen}
        onClose={() => setIsMissingModalOpen(false)}
        missingEmployees={missingEmployees}
      />
      <Dialog open={!!runToDelete} onOpenChange={(open) => !open && setRunToDelete(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-full bg-rose-100 dark:bg-rose-900/40 flex items-center justify-center text-rose-600 shrink-0">
                <Trash2 className="h-5 w-5" />
              </div>
              <div>
                <DialogTitle className="text-lg font-semibold text-foreground">
                  Permanently Delete Payroll Run?
                </DialogTitle>
                <DialogDescription className="text-xs text-muted-foreground mt-0.5">
                  Period: <span className="font-semibold text-foreground">{runToDelete?.period}</span>
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>
          <div className="py-2 text-sm text-muted-foreground space-y-3">
            <p>
              Are you sure you want to permanently delete this payroll run?
            </p>
            <div className="p-3 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/40 rounded-lg text-xs text-rose-800 dark:text-rose-300 space-y-1">
              <p className="font-semibold flex items-center gap-1.5">
                <AlertCircle className="h-4 w-4 text-rose-600" />
                This action is permanent and cannot be undone:
              </p>
              <ul className="list-disc pl-5 space-y-0.5 mt-1">
                <li>All generated payslips and itemized breakdown lines will be deleted.</li>
                <li>Deducted disciplinary memos will be reverted to pending.</li>
                <li>The run will be permanently removed from the database backend.</li>
              </ul>
            </div>
          </div>
          <DialogFooter className="flex sm:justify-end gap-2 pt-2">
            <Button
              variant="outline"
              onClick={() => setRunToDelete(null)}
              disabled={isDeleting}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              disabled={isDeleting}
              onClick={() => runToDelete && handleDeleteRun(runToDelete.id)}
              className="gap-1.5 bg-rose-600 hover:bg-rose-700 text-white"
            >
              {isDeleting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Deleting...
                </>
              ) : (
                <>
                  <Trash2 className="h-4 w-4" />
                  Delete Permanently
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function ConfirmRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between text-sm py-1.5 border-b last:border-0">
      <span className="text-muted-foreground">{label}</span>
      <span className="font-medium">{value}</span>
    </div>
  );
}

function WizardPanel({ canViewConfidential }: { canViewConfidential?: boolean }) {
  const { employees } = Route.useLoaderData();
  const [step, setStep] = useState(0);
  const [cutoff, setCutoff] = useState(`${new Date().toISOString().slice(0, 7)}-25`);
  const [period, setPeriod] = useState(new Date().toISOString().slice(0, 7));
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [approved, setApproved] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [wizardRemarks, setWizardRemarks] = useState("");
  const [missingEmployees, setMissingEmployees] = useState<MissingEmployeeItem[]>([]);
  const [isMissingModalOpen, setIsMissingModalOpen] = useState(false);

  // Estimations
  const filteredEmployees = employees; // wizard runs for all selected
  const empCount = filteredEmployees.length;
  const grossEst = filteredEmployees.reduce(
    (sum: number, emp: any) => sum + (emp.ctc || 0) / 12,
    0,
  );
  const dedEst = grossEst * 0.1;
  const netEst = grossEst - dedEst;

  const getWizardMissingEmployees = () => {
    const activeEmps = employees.filter((e: any) => e.status === "Active");
    const missingList: MissingEmployeeItem[] = [];
    for (const emp of activeEmps as any[]) {
      const missing: string[] = [];
      if (!emp.ctc || Number(emp.ctc) <= 0) {
        missing.push("CTC");
      }
      if (!emp.salary_structure && !emp.salaryStructure && !emp.salary_structure_name) {
        missing.push("Salary Structure");
      }
      if (missing.length > 0) {
        missingList.push({
          id: emp.id,
          code: emp.code || `EMP${emp.id}`,
          name: `${emp.first_name || emp.firstName || ""} ${emp.last_name || emp.lastName || ""}`.trim() || emp.name || "Employee",
          department: emp.department_name || (typeof emp.department === "string" ? emp.department : "") || "General",
          designation: emp.designation_name || (typeof emp.designation === "string" ? emp.designation : "") || "N/A",
          entity: emp.entity_name || String(emp.entity || ""),
          missing,
          missing_salary_structure: missing.includes("Salary Structure"),
          missing_ctc: missing.includes("CTC"),
        });
      }
    }
    return missingList;
  };

  const handleApprove = () => {
    const missing = getWizardMissingEmployees();
    if (missing.length > 0) {
      setMissingEmployees(missing);
      setIsMissingModalOpen(true);
      setConfirmOpen(false);
      return;
    }

    if (!wizardRemarks.trim() || wizardRemarks.trim().length < 3) {
      toast.error("Payroll execution remarks are mandatory (minimum 3 characters).");
      return;
    }

    setIsProcessing(true);
    payrollApi
      .createRun({
        period,
        entity: employees[0]?.entity || 1, // fallback entity
        employees: empCount,
        gross: grossEst,
        deductions: dedEst,
        net: netEst,
        status: "Disbursed",
        run_on: new Date().toISOString().split("T")[0],
      })
      .then((run: any) => {
        return payrollApi.executeRun(run.id, { remarks: wizardRemarks.trim() });
      })
      .then(() => {
        setApproved(true);
        setConfirmOpen(false);
        setIsProcessing(false);
        toast.success("Payroll approved and disbursed");
      })
      .catch((e: any) => {
        setIsProcessing(false);
        const backendMissing = e.data?.missing_employees || e.response?.data?.missing_employees;
        if (backendMissing && Array.isArray(backendMissing) && backendMissing.length > 0) {
          setMissingEmployees(backendMissing);
          setIsMissingModalOpen(true);
          setConfirmOpen(false);
        } else {
          toast.error("Failed to disburse payroll: " + e.message);
        }
      });
  };

  return (
    <Card className="p-6 mt-4">
      <ol className="grid grid-cols-2 md:grid-cols-5 gap-2 mb-6">
        {STEPS.map((s, i) => (
          <li
            key={s}
            className={`p-3 rounded-md border ${i < step ? "bg-success/10 border-success/30" : i === step ? "bg-primary text-primary-foreground border-primary" : "bg-muted"}`}
          >
            <div className="text-[10px] uppercase opacity-80">Step {i + 1}</div>
            <div className="text-sm font-medium">{s}</div>
          </li>
        ))}
      </ol>

      <div className="min-h-[280px]">
        {step === 0 && (
          <div className="space-y-3 max-w-md">
            <h3 className="font-semibold">Lock attendance cutoff</h3>
            <p className="text-sm text-muted-foreground">
              No further attendance edits are allowed after the cutoff. Late submissions require
              regularization.
            </p>
            <div>
              <Label className="text-xs">Pay Period</Label>
              <Select value={period} onValueChange={(p) => {
                setPeriod(p);
                if (cutoff === getLastDayOfMonth(period)) {
                  setCutoff(getLastDayOfMonth(p));
                } else if (cutoff === `${period}-25`) {
                  setCutoff(`${p}-25`);
                } else {
                  const day = cutoff ? cutoff.split("-")[2] || "25" : "25";
                  const maxDays = new Date(Number(p.split("-")[0]), Number(p.split("-")[1]), 0).getDate();
                  const safeDay = String(Math.min(Number(day), maxDays)).padStart(2, "0");
                  setCutoff(`${p}-${safeDay}`);
                }
              }}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {["2026-04", "2026-05", "2026-06", "2026-07"].map((p) => (
                    <SelectItem key={p} value={p}>
                      {p}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-xs">Cutoff Date</Label>
              <div className="relative flex items-center">
                <CalendarRange className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
                <Input
                  id="payroll-cutoff-input-wizard"
                  type="date"
                  value={cutoff}
                  onChange={(e) => setCutoff(e.target.value)}
                  className="pl-8 pr-28 h-10 cursor-pointer"
                />
                <button
                  type="button"
                  onClick={() => {
                    const input = document.getElementById("payroll-cutoff-input-wizard") as HTMLInputElement;
                    if (input) {
                      if (typeof input.showPicker === "function") {
                        try { input.showPicker(); } catch (_) { input.focus(); }
                      } else {
                        input.focus();
                      }
                    }
                  }}
                  className="absolute right-1.5 px-2.5 py-1 text-xs font-medium rounded-md bg-primary text-primary-foreground hover:bg-primary/90 transition-colors cursor-pointer shadow-xs flex items-center gap-1"
                >
                  Select a Date
                </button>
              </div>
            </div>
          </div>
        )}
        {step === 1 && (
          <div className="space-y-3">
            <h3 className="font-semibold">Validate inputs</h3>
            <div className="grid sm:grid-cols-3 gap-3">
              {[
                [
                  "Master data",
                  getWizardMissingEmployees().length > 0
                    ? `${empCount - getWizardMissingEmployees().length}/${empCount} valid`
                    : `${empCount}/${empCount} valid`,
                  getWizardMissingEmployees().length > 0 ? "warning" : "success",
                ],
                ["Attendance", "100%", "success"],
                ["Variable pay", "12 pending", "warning"],
              ].map(([l, v, t]) => (
                <div
                  key={l}
                  onClick={() => {
                    if (l === "Master data" && getWizardMissingEmployees().length > 0) {
                      setMissingEmployees(getWizardMissingEmployees());
                      setIsMissingModalOpen(true);
                    }
                  }}
                  className={`p-3 rounded-md border ${t === "warning" ? "border-amber-500/40 bg-amber-500/10 cursor-pointer" : "border-success/40 bg-success/10"}`}
                >
                  <div className="text-xs text-muted-foreground">{l}</div>
                  <div className="font-semibold">{v}</div>
                  {t === "warning" ? (
                    <AlertCircle className="h-4 w-4 mt-1 text-amber-600 dark:text-amber-400" />
                  ) : (
                    <CheckCircle2 className="h-4 w-4 mt-1 text-success" />
                  )}
                  {l === "Master data" && getWizardMissingEmployees().length > 0 && (
                    <div className="text-[10px] text-amber-700 dark:text-amber-300 mt-1 font-medium">
                      Click to view missing configurations
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
        {step === 2 && (
          <div className="space-y-3">
            <h3 className="font-semibold">Calculate payroll</h3>
            <p className="text-sm text-muted-foreground">
              Engine will run salary structure, attendance LOP, loan EMI, reimbursements, statutory
              deductions and TDS.
            </p>
            <Button
              onClick={() => {
                toast.success("Calculation complete");
              }}
            >
              <PlayCircle className="h-4 w-4 mr-1" />
              Run Engine
            </Button>
          </div>
        )}
        {step === 3 && (
          <div className="space-y-3">
            <h3 className="font-semibold">Review summary — {period}</h3>
            <div className="grid sm:grid-cols-3 gap-4">
              <Stat
                label="Net Payout"
                value={canViewConfidential ? fmtINR(netEst) : "xxxx"}
                tone="success"
              />
              <Stat
                label="Total Deductions"
                value={canViewConfidential ? fmtINR(dedEst) : "xxxx"}
              />
              <Stat label="Employees Processed" value={String(empCount)} />
            </div>
            <p className="text-xs text-muted-foreground">
              Cutoff locked at {cutoff}. {empCount} payslips generated and ready for approval.
            </p>
          </div>
        )}
        {step === 4 && (
          <div className="space-y-3">
            <h3 className="font-semibold">Approve & disburse</h3>
            <p className="text-sm text-muted-foreground">
              Approver review is required before disbursement.
            </p>
            {approved ? (
              <div className="p-4 rounded-md border bg-success/10 border-success/30 flex items-center gap-3">
                <CheckCircle2 className="h-6 w-6 text-success" />
                <div>
                  <div className="font-semibold">Approved & disbursed</div>
                  <div className="text-xs text-muted-foreground">
                    Bank file NEFT_{period}.csv generated
                  </div>
                </div>
              </div>
            ) : (
              <Button onClick={() => setConfirmOpen(true)}>
                <ShieldCheck className="h-4 w-4 mr-1" />
                Approve & Disburse
              </Button>
            )}
          </div>
        )}
      </div>

      <div className="flex justify-between mt-6">
        <Button variant="outline" disabled={step === 0} onClick={() => setStep((s) => s - 1)}>
          <ArrowLeft className="h-4 w-4 mr-1" />
          Back
        </Button>
        <Button disabled={step === STEPS.length - 1} onClick={() => setStep((s) => s + 1)}>
          Next
          <ArrowRight className="h-4 w-4 ml-1" />
        </Button>
      </div>

      <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Confirm payroll approval</DialogTitle>
            <DialogDescription>
              You're approving disbursement of {fmtINR(netEst)} for {period}.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-1">
            <ConfirmRow label="Period" value={period} />
            <ConfirmRow label="Cutoff" value={cutoff} />
            <ConfirmRow label="Employees" value={`${empCount}`} />
            <ConfirmRow label="Net payout" value={canViewConfidential ? fmtINR(netEst) : "xxxx"} />
          </div>
          <div className="pt-3 space-y-1.5 border-t mt-2">
            <Label className="text-xs font-semibold text-foreground">
              Payroll Execution Remarks <span className="text-rose-500">*</span>
            </Label>
            <Input
              placeholder="Mandatory execution remarks (min 3 characters)..."
              value={wizardRemarks}
              onChange={(e) => setWizardRemarks(e.target.value)}
              className="text-xs"
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirmOpen(false)} disabled={isProcessing}>
              Cancel
            </Button>
            <Button onClick={handleApprove} disabled={isProcessing || !wizardRemarks.trim() || wizardRemarks.trim().length < 3}>
              {isProcessing ? "Processing..." : "Confirm Approval"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <MissingPayrollConfigModal
        isOpen={isMissingModalOpen}
        onClose={() => setIsMissingModalOpen(false)}
        missingEmployees={missingEmployees}
      />
    </Card>
  );
}

function Stat({ label, value, tone }: { label: string; value: string; tone?: "success" }) {
  return (
    <div className="p-3 rounded-md border">
      <div className="text-xs text-muted-foreground">{label}</div>
      <div className={`text-lg font-semibold ${tone === "success" ? "text-success" : ""}`}>
        {value}
      </div>
    </div>
  );
}

function ApprovalsPanel({
  pendingRuns,
  canApprove,
  canViewConfidential,
  onRefresh,
  onDeleteRun,
}: {
  pendingRuns: any[];
  canApprove: boolean;
  canViewConfidential: boolean;
  onRefresh?: () => void;
  onDeleteRun?: (runId: number) => Promise<void>;
}) {
  const [comment, setComment] = useState("");
  const [runComments, setRunComments] = useState<Record<number, string>>({});
  const [isProcessing, setIsProcessing] = useState(false);
  const [expandedRun, setExpandedRun] = useState<number | null>(null);
  const [previewData, setPreviewData] = useState<any[]>([]);
  const [rawResponse, setRawResponse] = useState<any>(null);
  const [isLoadingPreview, setIsLoadingPreview] = useState(false);
  const [runErrors, setRunErrors] = useState<string[]>([]);
  const [runToDelete, setRunToDelete] = useState<any | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const handleDeleteRun = async (runId: number) => {
    setIsDeleting(true);
    try {
      if (onDeleteRun) {
        await onDeleteRun(runId);
      } else {
        await payrollApi.deleteRun(runId);
        if (onRefresh) onRefresh();
      }
      toast.success("Payroll run permanently deleted.");
      setRunToDelete(null);
    } catch (e: any) {
      toast.error(e.message || "Failed to delete run");
    } finally {
      setIsDeleting(false);
    }
  };

  const fetchRunDetails = async (run: any) => {
    setIsLoadingPreview(true);
    try {
      let results: any[] = [];
      try {
        const runData = await payrollApi.getRunDetails(run.id);
        if (runData && (runData.employee_details || runData.employeeDetails)) {
          results = [runData];
        }
      } catch (err) {
        console.warn("Could not load run details, falling back to preview:", err);
      }

      if (results.length === 0) {
        const response = await payrollApi.getPreview({ period: run.period, entity: String(run.entity) });
        results = Array.isArray(response) ? response : response.data || [];
      }

      setRawResponse(results);
      const backendErrors = results.flatMap((d: any) => d.errors || []);
      setRunErrors(backendErrors);
      if (backendErrors.length > 0) {
        toast.error(`Backend calculation error: ${backendErrors[0]}`);
      }

      setPreviewData(
        results.flatMap((d: any) =>
          (d.employee_details || d.employeeDetails || []).map((emp: any) => ({
            ...emp,
            _entity: d.entity,
          })),
        ),
      );
    } catch (e) {
      toast.error("Failed to load run details");
    }
    setIsLoadingPreview(false);
  };

  const handleExpand = (run: any) => {
    if (expandedRun === run.id) {
      setExpandedRun(null);
    } else {
      setExpandedRun(run.id);
      fetchRunDetails(run);
    }
  };

  const handleApprove = async () => {
    const bulkRemarks = (comment || "").trim();
    if (!bulkRemarks || bulkRemarks.length < 3) {
      toast.error("Approval remarks are mandatory (minimum 3 characters). Please enter remarks above.");
      return;
    }
    setIsProcessing(true);
    try {
      const readyRuns = pendingRuns.filter((r: any) => r.status === "Maker-Submitted");
      if (readyRuns.length === 0) {
        toast.error("No runs are currently in Maker-Submitted status ready for approval.");
        setIsProcessing(false);
        return;
      }
      await Promise.all(readyRuns.map((run: any) => payrollApi.approveRun(run.id, bulkRemarks)));
      toast.success(
        "✅ All pending payrolls approved successfully! They have been moved to Finance.",
        { duration: 5000 },
      );
      if (onRefresh) await onRefresh();
      setIsProcessing(false);
    } catch (e: any) {
      toast.error(e.message);
      setIsProcessing(false);
    }
  };

  const handleReject = async () => {
    if (!comment) {
      toast.error("Please provide a rejection comment");
      return;
    }
    setIsProcessing(true);
    try {
      await Promise.all(pendingRuns.map((run: any) => payrollApi.rejectRun(run.id, comment)));
      toast.success("❌ All pending payrolls rejected successfully.", { duration: 5000 });
      if (onRefresh) await onRefresh();
      setIsProcessing(false);
    } catch (e: any) {
      toast.error(e.message);
      setIsProcessing(false);
    }
  };

  const handleApproveSingle = async (runId: number) => {
    const runComment = (runComments[runId] || "").trim();
    if (!runComment || runComment.length < 3) {
      toast.error("Approval remarks are mandatory (minimum 3 characters). Please enter remarks before approving.");
      return;
    }
    setIsProcessing(true);
    try {
      await payrollApi.approveRun(runId, runComment);
      toast.success("✅ Payroll approved successfully!", { duration: 5000 });
      if (onRefresh) await onRefresh();
      setIsProcessing(false);
    } catch (e: any) {
      toast.error(e.message);
      setIsProcessing(false);
    }
  };

  const handleRejectSingle = async (runId: number) => {
    const runComment = runComments[runId];
    if (!runComment) {
      toast.error("Please provide a rejection comment");
      return;
    }
    setIsProcessing(true);
    try {
      await payrollApi.rejectRun(runId, runComment);
      toast.success("❌ Payroll rejected successfully.", { duration: 5000 });
      if (onRefresh) await onRefresh();
      setIsProcessing(false);
    } catch (e: any) {
      toast.error(e.message);
      setIsProcessing(false);
    }
  };

  if (pendingRuns.length === 0) {
    return (
      <Card className="p-12 text-center mt-4">
        <CheckCircle2 className="h-12 w-12 text-muted-foreground mx-auto mb-4 opacity-50" />
        <h3 className="text-lg font-medium text-muted-foreground">No pending approvals</h3>
        <p className="text-sm text-muted-foreground mt-2">
          All payroll runs have been processed or approved.
        </p>
      </Card>
    );
  }

  const ALL_COLUMNS = [
    { id: "name", label: "Employee Name" },
    { id: "entity", label: "Entity" },
    { id: "department", label: "Department" },
    { id: "acNo", label: "AC No" },
    { id: "presentDays", label: "Total Days present" },
    { id: "leaves", label: "Annual Leaves" },
    { id: "lopDays", label: "LOP" },
    { id: "halfDays", label: "Half Days" },
    { id: "latePenalties", label: "Late Penalties" },
    { id: "ot", label: "OT Overtime" },
    { id: "daysPaid", label: "Payable Days" },
    ...(canViewConfidential
      ? [
        { id: "currentSalary", label: "CTC" },
        { id: "totalAmount", label: "Total Amount" },
        { id: "arrears", label: "Arrears" },
        { id: "deduction", label: "Deductions" },
        { id: "pf", label: "PF" },
        { id: "pt", label: "PT" },
        { id: "reimbursement", label: "Reimbursement" },
        { id: "incentive", label: "Incentive" },
        { id: "payableSalary", label: "Payable Salary" },
      ]
      : []),
  ];

  const visibleColumns = ALL_COLUMNS.map((c) => c.id);

  const sortedRuns = [...pendingRuns].sort((a, b) => {
    if (a.status === "Maker-Submitted" && b.status !== "Maker-Submitted") return -1;
    if (b.status === "Maker-Submitted" && a.status !== "Maker-Submitted") return 1;
    return 0;
  });

  return (
    <div className="space-y-4 mt-4">
      {sortedRuns.map((run: any) => (
        <Card key={run.id} className="p-6">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b pb-4 mb-4">
            <div>
              <h3 className="text-xl font-semibold">Payroll for {run.period}</h3>
              <p className="text-sm text-muted-foreground mt-1">
                Prepared by HR Team • {run.status === "Maker-Submitted" ? (canApprove ? "Awaiting your approval" : "Approval is pending") : run.status === "Disbursed" ? "Approval completed (Disbursed)" : run.status === "Rejected" ? "Rejected" : run.status}
              </p>

              {run.exceptions && run.exceptions.length > 0 && (
                <div className="mt-4 p-4 bg-destructive/10 border-l-4 border-destructive rounded-r-md">
                  <h4 className="text-sm font-bold text-destructive flex items-center mb-2">
                    <AlertCircle className="w-4 h-4 mr-2" /> Execution Errors Detected
                  </h4>
                  <ul className="list-disc pl-5 text-xs text-destructive/90 space-y-1">
                    {run.exceptions.map((err: string, i: number) => (
                      <li key={i}>{err}</li>
                    ))}
                  </ul>
                </div>
              )}

              {run.comments && run.comments.length > 0 && (
                <div className="mt-3 p-3 bg-muted/20 border border-border/50 rounded-md text-sm">
                  <div className="font-semibold text-foreground/80 mb-2">Audit Logs & History:</div>
                  <div className="max-h-24 overflow-y-auto space-y-2 pr-2 custom-scrollbar">
                    {run.comments.map((c: any, i: number) => (
                      <div
                        key={i}
                        className="text-xs border-b border-border/50 pb-2 last:border-0 last:pb-0"
                      >
                        <span className="font-semibold text-foreground">
                          {c.authorName || c.author_name}
                        </span>
                        <span className="text-muted-foreground ml-2">
                          {new Date(c.timestamp).toLocaleString()}
                        </span>
                        <p
                          className={`mt-1 ${c.comment.toLowerCase().includes("reject") ? "text-destructive font-medium" : "text-muted-foreground"}`}
                        >
                          {c.comment}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
            <div className="flex gap-4 items-center">
              <div className="text-right mr-4">
                <div className="text-sm text-muted-foreground">Total Net Payout</div>
                <div className="text-2xl font-bold text-success">
                  {canViewConfidential ? fmtINR(run.net) : "xxxx"}
                </div>
              </div>
              <div className="flex items-center gap-2">
                {run.status === "Rejected" && (
                  <Button
                    variant="outline"
                    size="sm"
                    className="gap-1.5 border-rose-300 text-rose-700 hover:bg-rose-50 hover:text-rose-800 dark:border-rose-900 dark:text-rose-300"
                    onClick={() => setRunToDelete(run)}
                  >
                    <Trash2 className="h-4 w-4" />
                    Delete Run
                  </Button>
                )}
                <Button variant="outline" onClick={() => handleExpand(run)}>
                  {expandedRun === run.id ? (
                    <>
                      <ChevronUp className="mr-2 h-4 w-4" /> Hide Details
                    </>
                  ) : (
                    <>
                      <ChevronDown className="mr-2 h-4 w-4" /> View Details
                    </>
                  )}
                </Button>
              </div>
            </div>
          </div>

          {expandedRun === run.id && (
            <div className="mb-6 border rounded-md p-4 bg-muted/10">
              <div className="grid sm:grid-cols-4 gap-4 mb-4">
                <Stat label="Total Employees" value={String(run.employees)} />
                <Stat
                  label="Month"
                  value={`${new Date(run.period + "-01").toLocaleString("en-US", { month: "short" })} (${new Date(parseInt(run.period.split("-")[0]), parseInt(run.period.split("-")[1]), 0).getDate()} days)`}
                />
                <Stat
                  label="Total Gross"
                  value={canViewConfidential ? fmtINR(run.gross) : "xxxx"}
                />
                <Stat
                  label="Total Deductions"
                  value={canViewConfidential ? fmtINR(run.deductions) : "xxxx"}
                />
              </div>

              {runErrors.length > 0 && (
                <div className="mb-4 p-4 border rounded-md border-destructive/50 bg-destructive/10">
                  <div className="flex items-center gap-2 text-destructive font-semibold mb-2">
                    <AlertCircle className="h-5 w-5" />
                    Calculation Errors Detected
                  </div>
                  <ul className="list-disc pl-5 text-sm text-destructive/90 space-y-1">
                    {runErrors.map((err, i) => (
                      <li key={i}>{err}</li>
                    ))}
                  </ul>
                </div>
              )}

              {isLoadingPreview ? (
                <div className="py-12 text-center text-sm text-muted-foreground flex flex-col items-center gap-3">
                  <Rocket className="h-8 w-8 animate-pulse text-primary" />
                  Loading payroll details...
                </div>
              ) : (
                <div className="border border-border rounded-md overflow-x-auto overflow-y-auto max-h-[50vh] custom-scrollbar bg-card shadow-sm">
                  <table className="w-full text-left border-collapse">
                    <thead className="bg-muted text-muted-foreground uppercase text-[10px] whitespace-nowrap sticky top-0 z-30 shadow-sm backdrop-blur-sm">
                      <tr>
                        {ALL_COLUMNS.filter((c) => visibleColumns.includes(c.id)).map((col) => {
                          const isFinancial = [
                            "totalAmount",
                            "deduction",
                            "payableSalary",
                            "pf",
                            "pt",
                            "reimbursement",
                            "incentive",
                          ].includes(col.id);
                          const alignClass = isFinancial
                            ? "text-right"
                            : ["presentDays", "leaves", "lopDays", "halfDays", "latePenalties", "ot", "daysPaid"].includes(
                              col.id,
                            )
                              ? "text-center"
                              : "text-left";
                          return (
                            <th
                              key={col.id}
                              className={`px-2.5 py-1.5 font-bold bg-muted border-b border-r border-border ${alignClass}`}
                            >
                              {col.label}
                            </th>
                          );
                        })}
                      </tr>
                    </thead>
                    <tbody className="whitespace-nowrap text-[12px]">
                      {previewData.length === 0 ? (
                        <tr>
                          <td
                            colSpan={visibleColumns.length}
                            className="p-8 text-center text-muted-foreground"
                          >
                            No details found.
                          </td>
                        </tr>
                      ) : (
                        previewData.map((emp: any) => (
                          <tr
                            key={`${emp._entity}-${emp.id}`}
                            className="hover:bg-muted/40 border-b border-border transition-colors"
                          >
                            {ALL_COLUMNS.filter((c) => visibleColumns.includes(c.id)).map((col) => {
                              const isFinancial = [
                                "currentSalary",
                                "totalAmount",
                                "arrears",
                                "deduction",
                                "payableSalary",
                                "pf",
                                "pt",
                                "reimbursement",
                                "incentive",
                              ].includes(col.id);
                              return (
                                <td
                                  key={col.id}
                                  className={`px-2.5 py-1.5 align-middle border-r border-border ${isFinancial ? "text-right" : ["presentDays", "leaves", "lopDays", "halfDays", "latePenalties", "ot", "daysPaid"].includes(col.id) ? "text-center" : "text-left"}`}
                                >
                                  {isFinancial
                                    ? canViewConfidential
                                      ? fmtINR(emp[col.id] || 0)
                                      : "xxxx"
                                    : emp[col.id] !== undefined &&
                                      emp[col.id] !== null &&
                                      emp[col.id] !== ""
                                      ? emp[col.id]
                                      : "—"}
                                </td>
                              );
                            })}
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              )}

              {canApprove && run.status === "Maker-Submitted" && (
                <div className="mt-4 flex flex-col sm:flex-row gap-3 justify-end border-t border-border/50 pt-4">
                  <Input
                    placeholder="Approval / rejection remarks (Mandatory, min 3 characters)..."
                    className="max-w-md w-full bg-background text-xs"
                    value={runComments[run.id] || ""}
                    onChange={(e) => setRunComments({ ...runComments, [run.id]: e.target.value })}
                  />
                  <div className="flex gap-2">
                    <Button
                      variant="destructive"
                      onClick={() => handleRejectSingle(run.id)}
                      disabled={isProcessing}
                    >
                      Reject
                    </Button>
                    <Button
                      className="bg-success text-success-foreground hover:bg-success/90"
                      onClick={() => handleApproveSingle(run.id)}
                      disabled={isProcessing}
                    >
                      Approve
                    </Button>
                  </div>
                </div>
              )}
            </div>
          )}
        </Card>
      ))}

      <Dialog open={!!runToDelete} onOpenChange={(open) => !open && setRunToDelete(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-full bg-rose-100 dark:bg-rose-900/40 flex items-center justify-center text-rose-600 shrink-0">
                <Trash2 className="h-5 w-5" />
              </div>
              <div>
                <DialogTitle className="text-lg font-semibold text-foreground">
                  Permanently Delete Payroll Run?
                </DialogTitle>
                <DialogDescription className="text-xs text-muted-foreground mt-0.5">
                  Period: <span className="font-semibold text-foreground">{runToDelete?.period}</span>
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>
          <div className="py-2 text-sm text-muted-foreground space-y-3">
            <p>
              Are you sure you want to permanently delete this payroll run?
            </p>
            <div className="p-3 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/40 rounded-lg text-xs text-rose-800 dark:text-rose-300 space-y-1">
              <p className="font-semibold flex items-center gap-1.5">
                <AlertCircle className="h-4 w-4 text-rose-600" />
                This action is permanent and cannot be undone:
              </p>
              <ul className="list-disc pl-5 space-y-0.5 mt-1">
                <li>All generated payslips and itemized breakdown lines will be deleted.</li>
                <li>Deducted disciplinary memos will be reverted to pending.</li>
                <li>The run will be permanently removed from the database backend.</li>
              </ul>
            </div>
          </div>
          <DialogFooter className="flex sm:justify-end gap-2 pt-2">
            <Button
              variant="outline"
              onClick={() => setRunToDelete(null)}
              disabled={isDeleting}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              disabled={isDeleting}
              onClick={() => runToDelete && handleDeleteRun(runToDelete.id)}
              className="gap-1.5 bg-rose-600 hover:bg-rose-700 text-white"
            >
              {isDeleting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Deleting...
                </>
              ) : (
                <>
                  <Trash2 className="h-4 w-4" />
                  Delete Permanently
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
