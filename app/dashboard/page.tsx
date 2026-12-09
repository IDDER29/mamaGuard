"use client";

import { useState, useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/utils/supabase/client";
import { mockDoctor } from "@/lib/mockData";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import {
  Search,
  RefreshCw,
  Plus,
  Users,
  AlertCircle,
  AlertTriangle,
  Clock,
  Activity,
  TrendingUp,
  ArrowUpRight,
  Phone,
  MessageSquare,
  FileText,
  ChevronRight,
  BarChart3,
  Heart,
  Thermometer,
  Zap,
} from "lucide-react";

type FilterType = "all" | "critical" | "warning";

interface DashboardState {
  searchQuery: string;
  filterType: FilterType;
  isRefreshing: boolean;
}

interface Patient {
  id: string;
  phone_number: string;
  full_name: string;
  name?: string;
  due_date: string | null;
  gestational_week: number | null;
  risk_level: string;
  language: string;
  medical_history: Record<string, unknown> | null;
  created_at: string;
  date_of_birth: string | null;
  national_id: string | null;
  location_address: string | null;
  trimester: number | null;
  blood_type: string | null;
  previous_pregnancies: number | null;
  current_medications: string | null;
  allergies: string | null;
  emergency_contact_name: string | null;
  emergency_contact_relation: string | null;
  emergency_contact_phone: string | null;
  preferred_checkup_time: string | null;
  has_smartphone: boolean | null;
}

export default function DashboardPage() {
  const router = useRouter();

  const [state, setState] = useState<DashboardState>({
    searchQuery: "",
    filterType: "all",
    isRefreshing: false,
  });

  const [currentTime, setCurrentTime] = useState(new Date());
  const [patients, setPatients] = useState<Patient[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Helper functions (defined before useMemo to avoid initialization errors)
  const getTimeAgo = (createdAt: string) => {
    const now = new Date();
    const created = new Date(createdAt);
    const diffInMinutes = Math.floor((now.getTime() - created.getTime()) / 60000);
    
    if (diffInMinutes < 60) return `${diffInMinutes}m ago`;
    if (diffInMinutes < 1440) return `${Math.floor(diffInMinutes / 60)}h ago`;
    return `${Math.floor(diffInMinutes / 1440)}d ago`;
  };

  const getPatientAlert = (patient: Patient) => {
    if (patient.risk_level === "critical") {
      return {
        type: "High Risk",
        category: "Critical Alert",
        message: `Patient requires immediate attention. Risk level: ${patient.risk_level}`,
      };
    }
    if (patient.risk_level === "warning" || patient.risk_level === "high") {
      return {
        type: "Warning",
        category: "Monitoring Required",
        message: `Patient requires close monitoring. Risk level: ${patient.risk_level}`,
      };
    }
    return null;
  };

  const getPatientMetrics = (patient: Patient) => {
    const metrics = [];
    if (patient.gestational_week) {
      metrics.push({
        label: "Gestational Week",
        value: `Week ${patient.gestational_week}`,
        trend: "stable" as const,
      });
    }
    return metrics;
  };

  const allPatients = useMemo(
    () => patients.map((p, index) => {
      // Realistic avatar images for demo purposes
      const avatarImages = [
        "https://lh3.googleusercontent.com/aida-public/AB6AXuDOD_FtHE_M2MnQU5X4ENnkwxe6hDrAzl0WEzGP3ROfYIX4RTvu05KGJtfc2JNIaSxMsopffKRrtJd17CbwGc5paeJiH2ESWNlsvLnn0fuXpS2jKHx6NWovLH1J3hyz0iewgw_Q4ZXKcESi5SPC5k1ing_7al3jEoo7E45aFqqFTjuVJs60wM5TPlSaF1dHWyFcm8Y_SMPjcOs8HmHjlS8Rv7UWtPJFrUahyMZPjATcUF51G8NpXDE2pJWUPfl2xQmqZkgkJ4r_gSA8",
        "https://lh3.googleusercontent.com/aida-public/AB6AXuCh95iRRavtH6vO_F9a2ks_UaduvZWXRbS3-pn9HsjTt7RNWaD0Ac4bgMhpk0vOmRtLK0ouSwI5WD8lhQxNNiuoXfjJMDsR_cHkOvQk1ViBj_yStsbzGkV_oEoYD9lO5hHZdH9mTljxV8Zs691IFvdFSsH-DALjojxQ32DUFyB8q11QWiX8plCN2bh-2KsMP4sTriDpNGUTU4hduGawYU6MZGTqAifdZFXRGYwAv8LehM1MGUgdzGFeaP9V8Ryr8k5E9ZZoSMEKFWBZ",
        "https://lh3.googleusercontent.com/aida-public/AB6AXuCrr2OmyxEYYpd39R10VC2g2BluTHskDpx3dFNpJhg6xfOBm25j3r-lMH_2uvDYhfwgELfA5g7Q77Q-FCBlGcf01W5mfuWhTvHtyvb7OCd1rzTjYOUMiBAW3Lxpoh1vN88jM9nIeaswUaoU9iY_P4Hm4RTBtPVjnqAqK0X1TLWENaehRGISfuFYHt7IPtRLZttdrr644XWmZYC-bT-VlZ-gIjhfwebF57y4yGi2zBg1Gz_JG5B_wgtaBwvv8dSyPSsUbJtcQrNV8dGX",
        "https://lh3.googleusercontent.com/aida-public/AB6AXuCvcpSPrAUDRWPxtw1PsiiuoP_0lsTIMybfpbF439klcZ5u75lGzcrD60nsAcbiNKT8FH1xs8KOcRXZQSU7aBLaDiM4ir5UJsxmiD8Fb5grxu9oznRzsXpyiVBmN_IVhPo66vZuXLAbPXbSDzvNtZjaOyQbuKZM2mZVe_jserlVfU1mbeGchLoITuxb4KW7lV60RjJ3Yg97U1mX4zRe3bcvm2wfNhZ4UoG-o0qAVmfCfwiGRH9Lb57CKw7Ky6Nbq7L6VPzvxrbRmEll",
      ];
      
      return {
        ...p,
        name: p.full_name || p.name || "Unknown",
        lastUpdate: getTimeAgo(p.created_at),
        alert: getPatientAlert(p),
        metrics: getPatientMetrics(p),
        trendData: [50, 45, 48, 40, 35, 38, 25, 20, 15, 10, 5],
        avatarUrl: avatarImages[index % avatarImages.length],
      };
    }),
    [patients],
  );

  const filteredPatients = useMemo(() => {
    let patients = allPatients;

    if (state.searchQuery) {
      const query = state.searchQuery.toLowerCase();
      patients = patients.filter(
        (p) =>
          p.name.toLowerCase().includes(query) ||
          p.id.toLowerCase().includes(query),
      );
    }

    if (state.filterType !== "all") {
      patients = patients.filter((p) => p.risk_level === state.filterType);
    }

    return patients;
  }, [allPatients, state.searchQuery, state.filterType]);

  const fetchPatients = async () => {
    try {
      // Check demo mode (no real Supabase credentials)
      const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
      const isDemo = !url || url === "https://placeholder.supabase.co";
      if (isDemo) {
        const { DEMO_PATIENTS } = await import("@/lib/demo");
        setPatients(DEMO_PATIENTS as unknown as Patient[]);
        setIsLoading(false);
        return;
      }

      const supabase = createClient();
      const { data, error } = await supabase
        .from("patients")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) {
        console.error("Error fetching patients:", error);
        // Fall back to demo data on error
        const { DEMO_PATIENTS } = await import("@/lib/demo");
        setPatients(DEMO_PATIENTS as unknown as Patient[]);
        return;
      }

      setPatients(data || []);
    } catch (error) {
      console.error("Error fetching patients:", error);
      // Fall back to demo data on any failure
      const { DEMO_PATIENTS } = await import("@/lib/demo");
      setPatients(DEMO_PATIENTS as unknown as Patient[]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleRefresh = async () => {
    if (state.isRefreshing) return;
    setState((prev) => ({ ...prev, isRefreshing: true }));
    await fetchPatients();
    setState((prev) => ({ ...prev, isRefreshing: false }));
  };

  const getPatientInitials = (name: string) => {
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2);
  };

  const getUrgencyColor = (lastUpdate: string) => {
    const minutes = parseInt(lastUpdate);
    if (lastUpdate.includes("m") && minutes <= 5) return "text-red-600";
    if (lastUpdate.includes("m") && minutes <= 30) return "text-amber-600";
    return "text-slate-500";
  };

  const handleQuickAction = (
    e: React.MouseEvent,
    action: string,
    patientId: string,
  ) => {
    e.stopPropagation();
    console.log(`${action} patient:`, patientId);
    // TODO: Implement actual action handlers
  };

  useEffect(() => {
    fetchPatients();
    const interval = setInterval(() => setCurrentTime(new Date()), 60000);
    return () => clearInterval(interval);
  }, []);

  const formattedTime = currentTime.toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
  });

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-slate-100/50 to-white flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-slate-600 font-medium">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-slate-100/50 to-white">
      <div className="container mx-auto px-6 py-6 max-w-[1600px]">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex-1">
            <div className="flex items-center gap-3 mb-1">
              <h1 className="text-3xl font-bold text-slate-900">
                Triage Dashboard
              </h1>
              <div className="flex items-center gap-1.5 px-2.5 py-1 bg-green-100 rounded-full">
                <div className="w-2 h-2 bg-green-600 rounded-full animate-pulse" />
                <span className="text-xs font-medium text-green-700">Live</span>
              </div>
            </div>
            <p className="text-sm text-slate-600">
              {formattedTime} • {filteredPatients.length} active patients •{" "}
              {
                patients.filter((p) => p.risk_level === "critical").length
              }{" "}
              critical
            </p>
          </div>
          <div className="flex items-center gap-4">
            <Button
              variant="outline"
              size="default"
              onClick={handleRefresh}
              disabled={state.isRefreshing}
              className="gap-2"
            >
              <RefreshCw
                className={`h-4 w-4 ${state.isRefreshing ? "animate-spin" : ""}`}
              />
              Refresh
            </Button>
            <Button
              size="default"
              onClick={() => router.push("/dashboard/patients/new")}
              className="gap-2 bg-blue-600 hover:bg-blue-700 shadow-sm"
            >
              <Plus className="h-4 w-4" />
              Add Patient
            </Button>
            {/* Doctor Profile */}
            <div className="hidden lg:flex items-center gap-3 pl-4 border-l border-slate-200">
              <div className="text-right">
                <div className="text-sm font-semibold text-slate-900">
                  {mockDoctor.name}
                </div>
                <div className="text-xs text-slate-500">{mockDoctor.role}</div>
              </div>
              <Avatar className="h-10 w-10 ring-2 ring-blue-100 shadow-sm">
                <AvatarImage
                  src={mockDoctor.avatarUrl}
                  alt={mockDoctor.name}
                  className="object-cover"
                />
                <AvatarFallback className="bg-gradient-to-br from-blue-500 to-blue-600 text-white font-semibold">
                  {getPatientInitials(mockDoctor.name)}
                </AvatarFallback>
              </Avatar>
            </div>
          </div>
        </div>

        {/* Metrics Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          <Card className="border-slate-200 bg-white shadow-sm hover:shadow-md transition-all hover:scale-[1.02] cursor-pointer">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-xs font-semibold text-slate-500 uppercase tracking-wide">
                  Total Patients
                </CardTitle>
                <div className="p-2 bg-blue-50 rounded-lg">
                  <Users className="h-4 w-4 text-blue-600" />
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="flex items-end justify-between">
                <div>
                  <div className="text-3xl font-bold text-slate-900">
                    {allPatients.length}
                  </div>
                  <p className="text-xs text-slate-500 mt-1 flex items-center gap-1">
                    <TrendingUp className="h-3 w-3 text-green-600" />
                    <span className="text-green-600 font-medium">+12%</span>
                    <span>vs last month</span>
                  </p>
                </div>
                <BarChart3 className="h-8 w-8 text-slate-200" />
              </div>
            </CardContent>
          </Card>

          <Card className="border-red-200/60 bg-gradient-to-br from-white to-red-50/40 shadow-sm hover:shadow-md transition-all hover:scale-[1.02] cursor-pointer">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-xs font-semibold text-slate-500 uppercase tracking-wide">
                  Critical Cases
                </CardTitle>
                <div className="p-2 bg-red-100 rounded-lg ring-2 ring-red-200/50">
                  <AlertCircle className="h-4 w-4 text-red-600" />
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="flex items-end justify-between">
                <div>
                  <div className="text-3xl font-bold text-red-600">
                    {patients.filter((p) => p.risk_level === "critical").length}
                  </div>
                  <p className="text-xs text-red-600 mt-1 flex items-center gap-1">
                    <Zap className="h-3 w-3" />
                    <span className="font-medium">Immediate action</span>
                  </p>
                </div>
                <div className="text-right">
                  <div className="text-xs font-semibold text-red-600">
                    {
                      patients.filter((p) =>
                        p.risk_level === "critical",
                      ).length
                    }
                  </div>
                  <div className="text-xs text-red-600/70">total</div>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-amber-200/60 bg-gradient-to-br from-white to-amber-50/40 shadow-sm hover:shadow-md transition-all hover:scale-[1.02] cursor-pointer">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-xs font-semibold text-slate-500 uppercase tracking-wide">
                  Warning Cases
                </CardTitle>
                <div className="p-2 bg-amber-100 rounded-lg ring-2 ring-amber-200/50">
                  <AlertTriangle className="h-4 w-4 text-amber-600" />
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="flex items-end justify-between">
                <div>
                  <div className="text-3xl font-bold text-amber-600">
                    {patients.filter((p) => p.risk_level === "warning" || p.risk_level === "high").length}
                  </div>
                  <p className="text-xs text-amber-600 mt-1 flex items-center gap-1">
                    <Clock className="h-3 w-3" />
                    <span className="font-medium">Monitor closely</span>
                  </p>
                </div>
                <div className="text-right">
                  <div className="text-xs font-semibold text-amber-600">
                    {patients.filter((p) => p.risk_level === "medium").length}
                  </div>
                  <div className="text-xs text-amber-600/70">medium risk</div>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-green-200/60 bg-gradient-to-br from-white to-green-50/40 shadow-sm hover:shadow-md transition-all hover:scale-[1.02] cursor-pointer">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-xs font-semibold text-slate-500 uppercase tracking-wide">
                  Response Rate
                </CardTitle>
                <div className="p-2 bg-green-100 rounded-lg ring-2 ring-green-200/50">
                  <Activity className="h-4 w-4 text-green-600" />
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="flex items-end justify-between">
                <div>
                  <div className="text-3xl font-bold text-green-600">98%</div>
                  <p className="text-xs text-green-600 mt-1 flex items-center gap-1">
                    <ArrowUpRight className="h-3 w-3" />
                    <span className="font-medium">+5%</span>
                    <span className="text-slate-500">this week</span>
                  </p>
                </div>
                <div className="text-right">
                  <div className="text-xs font-semibold text-green-600">
                    8min
                  </div>
                  <div className="text-xs text-green-600/70">avg time</div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Filters & Search */}
        <Card className="mb-6 border-slate-200 shadow-sm bg-white">
          <CardContent className="pt-6">
            <div className="flex flex-col lg:flex-row gap-4 items-start lg:items-center justify-between">
              <div className="relative flex-1 max-w-lg w-full">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <Input
                  placeholder="Search patients by name, ID, or condition..."
                  value={state.searchQuery}
                  onChange={(e) =>
                    setState((prev) => ({
                      ...prev,
                      searchQuery: e.target.value,
                    }))
                  }
                  className="pl-10 h-11 border-slate-300 focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                />
              </div>
              <Tabs
                value={state.filterType}
                onValueChange={(value) =>
                  setState((prev) => ({
                    ...prev,
                    filterType: value as FilterType,
                  }))
                }
                className="w-full lg:w-auto"
              >
                <TabsList className="grid w-full lg:w-auto grid-cols-3 h-11">
                  <TabsTrigger
                    value="all"
                    className="gap-2 data-[state=active]:bg-blue-600 data-[state=active]:text-white"
                  >
                    <Users className="h-3.5 w-3.5" />
                    All ({allPatients.length})
                  </TabsTrigger>
                  <TabsTrigger
                    value="critical"
                    className="gap-2 data-[state=active]:bg-red-600 data-[state=active]:text-white"
                  >
                    <AlertCircle className="h-3.5 w-3.5" />
                    Critical ({patients.filter((p) => p.risk_level === "critical").length})
                  </TabsTrigger>
                  <TabsTrigger
                    value="warning"
                    className="gap-2 data-[state=active]:bg-amber-600 data-[state=active]:text-white"
                  >
                    <AlertTriangle className="h-3.5 w-3.5" />
                    Warning ({patients.filter((p) => p.risk_level === "warning" || p.risk_level === "high").length})
                  </TabsTrigger>
                </TabsList>
              </Tabs>
            </div>
          </CardContent>
        </Card>

        {/* Patient Cards Grid */}
        {filteredPatients.length > 0 ? (
          <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-4">
            {filteredPatients.map((patient) => (
              <Card
                key={patient.id}
                className={`group relative overflow-hidden shadow-sm hover:shadow-xl transition-all duration-300 cursor-pointer ${
                  patient.risk_level === "critical"
                    ? "border-red-300 hover:border-red-400 bg-gradient-to-br from-white to-red-50/20"
                    : "border-amber-200 hover:border-amber-300 bg-gradient-to-br from-white to-amber-50/20"
                }`}
                onClick={() => router.push(`/dashboard/patients/${patient.id}`)}
              >
                {/* Priority Stripe */}
                <div
                  className={`absolute top-0 left-0 w-1 h-full ${
                    patient.risk_level === "critical"
                      ? "bg-red-600"
                      : "bg-amber-500"
                  }`}
                />

                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3 flex-1 min-w-0">
                      <div className="relative flex-shrink-0">
                        <Avatar
                          className={`h-14 w-14 ring-2 ring-offset-2 ring-offset-white shadow-md transition-all group-hover:ring-4 group-hover:shadow-lg ${
                            patient.risk_level === "critical"
                              ? "ring-red-400 group-hover:ring-red-500"
                              : "ring-amber-400 group-hover:ring-amber-500"
                          }`}
                        >
                          <AvatarImage
                            src={patient.avatarUrl}
                            alt={patient.name}
                            className="object-cover"
                            loading="lazy"
                          />
                          <AvatarFallback className="bg-gradient-to-br from-blue-500 to-blue-600 text-white font-semibold text-base">
                            {getPatientInitials(patient.name)}
                          </AvatarFallback>
                        </Avatar>
                        {patient.risk_level === "critical" && (
                          <div className="absolute -top-0.5 -right-0.5 w-5 h-5 bg-red-600 rounded-full flex items-center justify-center animate-pulse shadow-lg ring-2 ring-white">
                            <Zap className="h-3 w-3 text-white" />
                          </div>
                        )}
                        {patient.risk_level === "high" && (
                          <div className="absolute -bottom-0.5 -right-0.5 w-4 h-4 bg-amber-500 rounded-full flex items-center justify-center shadow-md ring-2 ring-white">
                            <AlertTriangle className="h-2.5 w-2.5 text-white" />
                          </div>
                        )}
                        {/* Online Status Indicator */}
                        <div className="absolute -bottom-0.5 -left-0.5 w-3.5 h-3.5 bg-green-500 rounded-full ring-2 ring-white shadow-sm" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <CardTitle className="text-base font-semibold text-slate-900 mb-1 truncate">
                          {patient.name}
                        </CardTitle>
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-xs text-slate-600 flex items-center gap-1">
                            <Heart className="h-3 w-3" />
                            Week {patient.gestational_week}
                          </span>
                          {patient.trimester && (
                            <>
                              <span className="text-xs text-slate-400">•</span>
                              <span className="text-xs text-slate-500">
                                Trimester {patient.trimester}
                              </span>
                            </>
                          )}
                        </div>
                      </div>
                    </div>
                    <Badge
                      variant={
                        patient.risk_level === "critical"
                          ? "destructive"
                          : "default"
                      }
                      className={`flex-shrink-0 ${
                        patient.risk_level === "high"
                          ? "bg-amber-500 text-white hover:bg-amber-600 border-0"
                          : "border-0"
                      } shadow-sm font-semibold text-[10px] uppercase tracking-wide`}
                    >
                      {patient.risk_level === "critical" ? (
                        <AlertCircle className="h-3 w-3 mr-1" />
                      ) : (
                        <AlertTriangle className="h-3 w-3 mr-1" />
                      )}
                      {patient.risk_level === "critical"
                        ? "critical"
                        : "warning"}
                    </Badge>
                  </div>
                </CardHeader>

                <CardContent className="space-y-3">
                  {/* Alert Box */}
                  <div
                    className={`rounded-lg p-3 ${
                      patient.risk_level === "critical"
                        ? "bg-red-50 border border-red-200"
                        : "bg-amber-50 border border-amber-200"
                    }`}
                  >
                    <div className="flex items-start gap-2">
                      <div className="flex-shrink-0 mt-0.5">
                        {patient.risk_level === "critical" ? (
                          <AlertCircle className="h-4 w-4 text-red-600" />
                        ) : (
                          <AlertTriangle className="h-4 w-4 text-amber-600" />
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div
                          className={`text-xs font-semibold mb-1 ${
                            patient.risk_level === "critical"
                              ? "text-red-700"
                              : "text-amber-700"
                          }`}
                        >
                          {patient.alert?.category || "Alert"}
                        </div>
                        <p className="text-xs text-slate-700 leading-relaxed">
                          {patient.alert?.message || "Requires attention"}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Metrics */}
                  {patient.metrics && patient.metrics.length > 0 && (
                    <div className="grid grid-cols-2 gap-2">
                      {patient.metrics.map((metric, idx) => (
                        <div
                          key={idx}
                          className="flex items-center gap-2 text-xs bg-white border border-slate-200 rounded-lg p-2"
                        >
                          <div className="flex-shrink-0">
                            {metric.label.includes("Heart") ? (
                              <Heart className="h-3.5 w-3.5 text-red-500" />
                            ) : metric.label.includes("Pain") ? (
                              <Thermometer className="h-3.5 w-3.5 text-amber-500" />
                            ) : (
                              <Activity className="h-3.5 w-3.5 text-blue-500" />
                            )}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="text-[10px] text-slate-500 uppercase tracking-wide">
                              {metric.label}
                            </div>
                            <div className="font-semibold text-slate-900 truncate">
                              {metric.value}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Footer Actions */}
                  <div className="flex items-center justify-between pt-3 border-t border-slate-200">
                    <div className="flex items-center gap-1.5">
                      <Clock
                        className={`h-3.5 w-3.5 ${getUrgencyColor(patient.lastUpdate)}`}
                      />
                      <span
                        className={`text-xs font-medium ${getUrgencyColor(patient.lastUpdate)}`}
                      >
                        {patient.lastUpdate}
                      </span>
                    </div>

                    <div className="flex items-center gap-1">
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-8 w-8 p-0 hover:bg-blue-50 hover:text-blue-600"
                        onClick={(e) =>
                          handleQuickAction(e, "call", patient.id)
                        }
                        title="Call patient"
                      >
                        <Phone className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-8 w-8 p-0 hover:bg-blue-50 hover:text-blue-600"
                        onClick={(e) =>
                          handleQuickAction(e, "message", patient.id)
                        }
                        title="Send message"
                      >
                        <MessageSquare className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-8 w-8 p-0 hover:bg-blue-50 hover:text-blue-600"
                        onClick={(e) => {
                          e.stopPropagation();
                          router.push(`/dashboard/patients/${patient.id}`);
                        }}
                        title="View chart"
                      >
                        <FileText className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-8 px-2 text-xs font-medium hover:bg-blue-50 hover:text-blue-600 gap-1"
                        onClick={(e) => {
                          e.stopPropagation();
                          router.push(`/dashboard/patients/${patient.id}`);
                        }}
                      >
                        View
                        <ChevronRight className="h-3 w-3" />
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <Card className="border-slate-200 shadow-sm bg-white">
            <CardContent className="py-20">
              <div className="flex flex-col items-center justify-center text-center">
                <div className="relative mb-6">
                  <div className="w-24 h-24 rounded-full bg-gradient-to-br from-slate-100 via-slate-200 to-slate-100 flex items-center justify-center shadow-inner">
                    <Search className="h-10 w-10 text-slate-400" />
                  </div>
                  <div className="absolute -bottom-2 -right-2 w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center shadow-md ring-4 ring-white">
                    <Users className="h-5 w-5 text-blue-600" />
                  </div>
                </div>
                <h3 className="text-xl font-semibold text-slate-900 mb-2">
                  No patients found
                </h3>
                <p className="text-sm text-slate-600 mb-6 max-w-md leading-relaxed">
                  We couldn&apos;t find any patients matching your criteria. Try
                  adjusting your search or filter settings.
                </p>
                <div className="flex items-center gap-3">
                  <Button
                    variant="outline"
                    onClick={() =>
                      setState({
                        searchQuery: "",
                        filterType: "all",
                        isRefreshing: false,
                      })
                    }
                    className="gap-2"
                  >
                    <RefreshCw className="h-4 w-4" />
                    Clear filters
                  </Button>
                  <Button
                    onClick={() => router.push("/dashboard/patients/new")}
                    className="gap-2 bg-blue-600 hover:bg-blue-700"
                  >
                    <Plus className="h-4 w-4" />
                    Add new patient
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
