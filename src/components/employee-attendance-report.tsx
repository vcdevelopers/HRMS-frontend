import React, { useState, useEffect } from "react";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from "@/components/ui/sheet";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Button } from "@/components/ui/button";
import { CalendarCheck2, CalendarX2, CalendarDays, Clock, Timer, Loader2, Check, ChevronsUpDown } from "lucide-react";
import { cn } from "@/lib/utils";
import { attendanceApi } from "@/api";

interface EmployeeAttendanceReportProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialEmployeeId: number | string | null;
  employees: any[];
}

export function formatWorkDuration(
  hoursVal: number | string | undefined | null,
  firstCheckIn?: string | null,
  lastCheckOut?: string | null,
): string {
  // If we have both check-in and check-out timestamps, calculate exact elapsed minutes
  if (firstCheckIn && lastCheckOut) {
    const inDate = new Date(firstCheckIn);
    const outDate = new Date(lastCheckOut);
    if (!isNaN(inDate.getTime()) && !isNaN(outDate.getTime())) {
      const diffMs = outDate.getTime() - inDate.getTime();
      if (diffMs > 0) {
        const totalMinutes = Math.round(diffMs / 60000);
        const hours = Math.floor(totalMinutes / 60);
        const minutes = totalMinutes % 60;
        return `${hours}h ${String(minutes).padStart(2, "0")}m`;
      }
    }
  }

  // Fallback to converting decimal hours to hours and minutes
  const num = parseFloat(String(hoursVal ?? 0));
  if (isNaN(num) || num <= 0) return "0h 00m";
  const totalMinutes = Math.round(num * 60);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return `${hours}h ${String(minutes).padStart(2, "0")}m`;
}

export function formatOtBadge(otVal: number): string {
  if (!otVal || otVal <= 0) return "";
  const totalMinutes = Math.round(otVal * 60);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  if (hours > 0 && minutes > 0) return `+${hours}h ${minutes}m OT`;
  if (hours > 0) return `+${hours}h OT`;
  return `+${minutes}m OT`;
}

export function EmployeeAttendanceReport({
  open,
  onOpenChange,
  initialEmployeeId,
  employees
}: EmployeeAttendanceReportProps) {
  const [employeeId, setEmployeeId] = useState<string>("");
  const [month, setMonth] = useState<string>((new Date().getMonth() + 1).toString());
  const [year, setYear] = useState<string>(new Date().getFullYear().toString());
  const [employeeOpen, setEmployeeOpen] = useState(false);
  
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeFilter, setActiveFilter] = useState<'All' | 'Present' | 'Absent' | 'Late' | 'Overtime'>('All');
  const [showCalendar, setShowCalendar] = useState(false);

  useEffect(() => {
    if (initialEmployeeId && open) {
      setEmployeeId(initialEmployeeId.toString());
    }
  }, [initialEmployeeId, open]);

  useEffect(() => {
    if (open && employeeId && month && year) {
      const fetchData = async () => {
        setLoading(true);
        setError(null);
        try {
          const result = await attendanceApi.getEmployeeReport(Number(employeeId), Number(year), Number(month));
          setData(result);
          setActiveFilter('All');
        } catch (err: any) {
          setError(err.message || "Failed to fetch report");
          setData(null);
        } finally {
          setLoading(false);
        }
      };
      fetchData();
    }
  }, [open, employeeId, month, year]);

  const months = [
    { value: "1", label: "January" },
    { value: "2", label: "February" },
    { value: "3", label: "March" },
    { value: "4", label: "April" },
    { value: "5", label: "May" },
    { value: "6", label: "June" },
    { value: "7", label: "July" },
    { value: "8", label: "August" },
    { value: "9", label: "September" },
    { value: "10", label: "October" },
    { value: "11", label: "November" },
    { value: "12", label: "December" },
  ];

  const currentYear = new Date().getFullYear();
  const years = Array.from({ length: 5 }, (_, i) => (currentYear - i).toString());

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-full sm:max-w-2xl flex flex-col gap-0 p-0 border-l bg-background">
        <div className="p-6 border-b bg-muted/30">
          <SheetHeader className="mb-4">
            <SheetTitle className="text-2xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-primary to-primary/60">
              Monthly Attendance Report
            </SheetTitle>
            <SheetDescription>
              View detailed attendance logs and aggregated statistics.
            </SheetDescription>
          </SheetHeader>

          <div className="flex flex-wrap gap-3">
            <div className="flex-1 min-w-[200px]">
              <Popover open={employeeOpen} onOpenChange={setEmployeeOpen}>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    role="combobox"
                    aria-expanded={employeeOpen}
                    className="w-full justify-between font-normal"
                  >
                    {employeeId
                      ? (() => {
                          const emp = employees.find((e) => e.id.toString() === employeeId);
                          return emp ? `${emp.firstName || emp.first_name} ${emp.lastName || emp.last_name} (${emp.employeeCode || emp.code})` : "Select Employee...";
                        })()
                      : "Select Employee..."}
                    <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-full min-w-[250px] p-0" align="start">
                  <Command>
                    <CommandInput placeholder="Search employee..." />
                    <CommandList>
                      <CommandEmpty>No employee found.</CommandEmpty>
                      <CommandGroup>
                        {employees.map((emp) => {
                          const fullName = `${emp.firstName || emp.first_name} ${emp.lastName || emp.last_name} (${emp.employeeCode || emp.code})`;
                          return (
                            <CommandItem
                              key={emp.id}
                              value={fullName}
                              onSelect={() => {
                                setEmployeeId(emp.id.toString());
                                setEmployeeOpen(false);
                              }}
                            >
                              <Check
                                className={cn(
                                  "mr-2 h-4 w-4",
                                  employeeId === emp.id.toString() ? "opacity-100" : "opacity-0"
                                )}
                              />
                              {fullName}
                            </CommandItem>
                          );
                        })}
                      </CommandGroup>
                    </CommandList>
                  </Command>
                </PopoverContent>
              </Popover>
            </div>
            <div className="w-[140px]">
              <Select value={month} onValueChange={setMonth}>
                <SelectTrigger>
                  <SelectValue placeholder="Month" />
                </SelectTrigger>
                <SelectContent>
                  {months.map(m => (
                    <SelectItem key={m.value} value={m.value}>{m.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="w-[100px]">
              <Select value={year} onValueChange={setYear}>
                <SelectTrigger>
                  <SelectValue placeholder="Year" />
                </SelectTrigger>
                <SelectContent>
                  {years.map(y => (
                    <SelectItem key={y} value={y}>{y}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <Button
              type="button"
              variant={showCalendar ? "default" : "outline"}
              size="icon"
              onClick={() => setShowCalendar((v) => !v)}
              title="Toggle Monthly Attendance Calendar"
              className="shrink-0"
            >
              <CalendarDays className="h-4 w-4" />
            </Button>
          </div>
        </div>

        <ScrollArea className="flex-1 p-6">
          {loading ? (
            <div className="flex flex-col items-center justify-center h-64 text-muted-foreground">
              <Loader2 className="h-8 w-8 animate-spin mb-4 text-primary" />
              <p>Generating real-time report...</p>
            </div>
          ) : error ? (
            <div className="p-4 bg-destructive/10 text-destructive rounded-lg border border-destructive/20">
              {error}
            </div>
          ) : data ? (
             <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500 pb-10">
              {showCalendar && (() => {
                const yr = Number(year);
                const mo = Number(month);
                const daysInMonth = new Date(yr, mo, 0).getDate();
                const firstDayOfWeek = new Date(yr, mo - 1, 1).getDay();
                const selectedEmp = employees.find((emp: any) => String(emp.id) === String(employeeId));
                const isSatWorking = Boolean(
                  selectedEmp?.site_is_saturday_working ??
                  selectedEmp?.is_saturday_working ??
                  data?.is_saturday_working ??
                  data?.isSaturdayWorking
                );
                const isSunWorking = Boolean(
                  selectedEmp?.site_is_sunday_working ??
                  selectedEmp?.is_sunday_working ??
                  data?.is_sunday_working ??
                  data?.isSundayWorking
                );
                const logsByDate: Record<string, any> = {};
                (data.logs || data.records || []).forEach((log: any) => {
                  const dStr = (log.attendance_date || log.attendanceDate || log.date || "").slice(0, 10);
                  if (dStr) logsByDate[dStr] = log;
                });

                return (
                  <Card className="p-4 border shadow-sm">
                    <div className="flex items-center justify-between mb-3">
                      <h4 className="text-sm font-semibold flex items-center gap-2">
                        <CalendarDays className="h-4 w-4 text-primary" />
                        Monthly Attendance Calendar
                      </h4>
                      <div className="flex items-center gap-3 text-xs">
                        <span className="font-semibold text-emerald-700">P = Present</span>
                        <span className="font-semibold text-red-600">A = Absent</span>
                        <span className="text-muted-foreground">- = Week Off</span>
                      </div>
                    </div>
                    <div className="grid grid-cols-7 gap-1.5 text-center text-xs">
                      {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
                        <div key={d} className="font-semibold text-muted-foreground py-1">
                          {d}
                        </div>
                      ))}
                      {Array.from({ length: firstDayOfWeek }).map((_, idx) => (
                        <div key={`empty-${idx}`} className="h-12 rounded-md bg-muted/20" />
                      ))}
                      {Array.from({ length: daysInMonth }).map((_, idx) => {
                        const day = idx + 1;
                        const dateKey = `${yr}-${String(mo).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
                        const dow = new Date(yr, mo - 1, day).getDay();
                        const log = logsByDate[dateKey];
                        const status = log?.attendance_status || log?.attendanceStatus || log?.status;

                        let mark = "A";
                        let cls = "text-red-700 bg-red-50 border-red-200";

                        if ((dow === 0 && !isSunWorking) || (dow === 6 && !isSatWorking)) {
                          mark = "-";
                          cls = "text-muted-foreground bg-muted/30 border-border/50";
                        } else if (status === "Present" || status === "Late" || status === "Half Day") {
                          mark = "P";
                          cls = "text-emerald-700 bg-emerald-50 border-emerald-200";
                        } else if (status === "Absent") {
                          mark = "A";
                          cls = "text-red-700 bg-red-50 border-red-200";
                        }

                        const rawIn = log?.first_check_in || log?.firstCheckIn || log?.check_in;
                        const rawOut = log?.last_check_out || log?.lastCheckOut || log?.check_out;
                        const fmtT = (t: string | null | undefined) =>
                          t
                            ? new Date(t).toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" })
                            : "—";
                        const tooltipText =
                          mark === "-"
                            ? `${dateKey}: Week Off`
                            : log
                              ? `${dateKey} (${mark}) — In: ${fmtT(rawIn)} | Out: ${fmtT(rawOut)}`
                              : `${dateKey}: Absent (No punches)`;

                        return (
                          <div
                            key={dateKey}
                            title={tooltipText}
                            className={cn(
                              "group relative h-12 rounded-md border flex flex-col items-center justify-center cursor-default transition-all hover:shadow-sm",
                              cls
                            )}
                          >
                            <span className="text-[10px] opacity-70 leading-none">{day}</span>
                            <span className="text-sm font-bold leading-tight mt-0.5">{mark}</span>
                            {log && mark !== "-" && (
                              <div className="pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity absolute bottom-full left-1/2 -translate-x-1/2 mb-1.5 z-50 whitespace-nowrap rounded-md bg-slate-900 text-white px-2.5 py-1.5 text-[11px] shadow-lg">
                                <div className="font-semibold">{dateKey}</div>
                                <div>In: {fmtT(rawIn)} • Out: {fmtT(rawOut)}</div>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </Card>
                );
              })()}
              {/* Summary Statistics */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <Card 
                  className={`cursor-pointer bg-success/5 border-success/20 shadow-sm hover:shadow-md transition-all ${activeFilter === 'Present' ? 'ring-2 ring-success ring-offset-2 bg-success/10' : ''}`}
                  onClick={() => setActiveFilter(activeFilter === 'Present' ? 'All' : 'Present')}
                >
                  <CardHeader className="p-4 pb-2">
                    <CardTitle className="text-sm font-medium text-success flex items-center justify-between">
                      Present Days
                      <CalendarCheck2 className="h-4 w-4" />
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="p-4 pt-0">
                    <div className="text-3xl font-bold text-success">
                      {data.summary?.presentDays ?? data.summary?.present_days ?? 0}
                    </div>
                  </CardContent>
                </Card>
                
                <Card 
                  className={`cursor-pointer bg-destructive/5 border-destructive/20 shadow-sm hover:shadow-md transition-all ${activeFilter === 'Absent' ? 'ring-2 ring-destructive ring-offset-2 bg-destructive/10' : ''}`}
                  onClick={() => setActiveFilter(activeFilter === 'Absent' ? 'All' : 'Absent')}
                >
                  <CardHeader className="p-4 pb-2">
                    <CardTitle className="text-sm font-medium text-destructive flex items-center justify-between">
                      Absent Days
                      <CalendarX2 className="h-4 w-4" />
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="p-4 pt-0">
                    <div className="text-3xl font-bold text-destructive">
                      {data.summary?.absentDays ?? data.summary?.absent_days ?? 0}
                    </div>
                  </CardContent>
                </Card>

                <Card 
                  className={`cursor-pointer bg-warning/5 border-warning/20 shadow-sm hover:shadow-md transition-all ${activeFilter === 'Late' ? 'ring-2 ring-warning ring-offset-2 bg-warning/10' : ''}`}
                  onClick={() => setActiveFilter(activeFilter === 'Late' ? 'All' : 'Late')}
                >
                  <CardHeader className="p-4 pb-2">
                    <CardTitle className="text-sm font-medium text-warning flex items-center justify-between">
                      Late Marks
                      <Clock className="h-4 w-4" />
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="p-4 pt-0">
                    <div className="text-3xl font-bold text-warning">
                      {data.summary?.lateMarks ?? data.summary?.late_marks ?? 0}
                    </div>
                  </CardContent>
                </Card>

                <Card 
                  className={`cursor-pointer bg-info/5 border-info/20 shadow-sm hover:shadow-md transition-all ${activeFilter === 'Overtime' ? 'ring-2 ring-info ring-offset-2 bg-info/10' : ''}`}
                  onClick={() => setActiveFilter(activeFilter === 'Overtime' ? 'All' : 'Overtime')}
                >
                  <CardHeader className="p-4 pb-2">
                    <CardTitle className="text-sm font-medium text-info flex items-center justify-between">
                      Overtime (Hrs)
                      <Timer className="h-4 w-4" />
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="p-4 pt-0">
                    <div className="text-3xl font-bold text-info">
                      {formatWorkDuration(data.summary?.totalOvertimeHours ?? data.summary?.total_overtime_hours ?? 0)}
                    </div>
                    {Number(data.summary?.totalOvertimeHours ?? data.summary?.total_overtime_hours ?? 0) > 0 && (
                      <div className="text-[11px] text-info/80 font-medium mt-0.5">
                        ({Number(data.summary?.totalOvertimeHours ?? data.summary?.total_overtime_hours ?? 0).toFixed(2)} decimal hrs)
                      </div>
                    )}
                  </CardContent>
                </Card>
              </div>

              {/* Day-by-Day Log */}
              <div>
                <h3 className="text-lg font-semibold mb-4 border-b pb-2 flex items-center gap-2">
                  <CalendarCheck2 className="h-5 w-5 text-primary" />
                  Daily Logs {activeFilter !== 'All' && <span className="text-sm text-muted-foreground ml-2">(Filtered by {activeFilter})</span>}
                </h3>
                {(() => {
                  const filteredRecords = (data.records || []).filter((record: any) => {
                    if (activeFilter === 'All') return true;
                    if (activeFilter === 'Present') return record.status === 'Present' || record.status === 'Late';
                    if (activeFilter === 'Absent') return record.status === 'Absent';
                    if (activeFilter === 'Late') return record.status === 'Late';
                    if (activeFilter === 'Overtime') return Number(record.otHours ?? record.ot_hours ?? 0) > 0;
                    return true;
                  });
                  return filteredRecords.length > 0 ? (
                    <div className="space-y-3">
                      {filteredRecords.map((record: any, index: number) => {
                      const dateObj = new Date(record.date);
                      const isWeekend = dateObj.getDay() === 0 || dateObj.getDay() === 6;
                      const otVal = Number(record.otHours ?? record.ot_hours ?? 0);
                      const firstIn = record.firstCheckIn ?? record.first_check_in;
                      const lastOut = record.lastCheckOut ?? record.last_check_out;
                      const totalHrs = record.totalHours ?? record.total_hours ?? 0;
                      
                      return (
                        <div key={record.id || index}>
                          <div className={`flex flex-col sm:flex-row sm:items-center justify-between p-4 rounded-xl border bg-card hover:bg-muted/50 hover:shadow-sm transition-all ${isWeekend ? 'bg-muted/20 border-dashed' : ''}`}>
                            <div className="flex items-start sm:items-center gap-4 mb-3 sm:mb-0">
                              <div className="flex flex-col items-center justify-center bg-primary/10 text-primary w-14 h-14 rounded-lg font-semibold">
                                <span className="text-xs uppercase">{dateObj.toLocaleDateString('en-US', { weekday: 'short' })}</span>
                                <span className="text-xl">{dateObj.getDate()}</span>
                              </div>
                              <div>
                                <div className="flex items-center gap-2 mb-1">
                                  <Badge variant={
                                    record.status === 'Present' ? 'default' :
                                    record.status === 'Absent' ? 'destructive' :
                                    'secondary'
                                  } className={
                                    record.status === 'Present' ? 'bg-success hover:bg-success/90 text-success-foreground' : 
                                    record.status === 'Late' ? 'bg-warning hover:bg-warning/90 text-warning-foreground border-warning/50' : 
                                    ''
                                  }>
                                    {record.status}
                                  </Badge>
                                  {otVal > 0 && (
                                    <Badge variant="outline" className="text-info border-info/50 bg-info/5 font-semibold">
                                      {formatOtBadge(otVal)}
                                    </Badge>
                                  )}
                                </div>
                                <div className="text-sm text-muted-foreground flex items-center gap-2">
                                  <span>In: <strong className="text-foreground">{firstIn ? new Date(firstIn).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'}) : '—'}</strong></span>
                                  <span>•</span>
                                  <span>Out: <strong className="text-foreground">{lastOut ? new Date(lastOut).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'}) : '—'}</strong></span>
                                </div>
                              </div>
                            </div>
                            
                            <div className="text-left sm:text-right text-sm">
                              <div className="text-muted-foreground mb-1">Total Hours</div>
                              <div className="font-bold text-lg text-foreground">
                                {formatWorkDuration(totalHrs, firstIn, lastOut)}
                              </div>
                              <div className="text-[11px] text-muted-foreground font-mono">
                                ({Number(totalHrs).toFixed(2)} hrs)
                              </div>
                            </div>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                ) : (
                  <div className="text-center p-8 border border-dashed rounded-xl text-muted-foreground bg-muted/20">
                    No attendance records match the selected filter.
                  </div>
                );
                })()}
              </div>
            </div>
          ) : (
             <div className="text-center p-8 text-muted-foreground">
               Select an employee to view their report.
             </div>
          )}
        </ScrollArea>
      </SheetContent>
    </Sheet>
  );
}
