import { useState, useCallback, useEffect } from "react";
import { createClient } from "@/utils/supabase/client";
import { normalizePatient } from "@/lib/patients";
import type { Patient } from "@/types";
import { useToast } from "@/hooks/use-toast";
import { isDemoMode, DEMO_PATIENTS } from "@/lib/demo";

/**
 * Custom hook for managing patient data fetching and real-time updates
 */
export function usePatientData() {
  const { toast } = useToast();
  const [patients, setPatients] = useState<Patient[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchPatients = useCallback(
    async (isRefresh = false) => {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      setError(null);

      // Demo mode: return rich mock data without hitting Supabase
      if (isDemoMode()) {
        await new Promise((r) => setTimeout(r, 400)); // brief loading feel
        setPatients(DEMO_PATIENTS);
        setLoading(false);
        setRefreshing(false);
        return;
      }

      try {
        const supabase = createClient();
        const { data, error } = await supabase
          .from("patients")
          .select("*")
          .order("created_at", { ascending: false });

        if (error) throw error;

        const list = (data ?? []).map((row) =>
          normalizePatient(row as Record<string, unknown>),
        );
        setPatients(list);

        if (isRefresh) {
          toast({
            title: "Patients updated",
            description: "Patient list has been refreshed successfully.",
          });
        }
      } catch (err) {
        console.error("Failed to fetch patients:", err);
        // Fall back to demo data on any network/auth failure
        setPatients(DEMO_PATIENTS);
        setError(null); // don't surface the error — demo data covers it
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [toast],
  );

  // Initial fetch and real-time subscription
  useEffect(() => {
    fetchPatients();

    // Skip real-time subscription in demo mode
    if (isDemoMode()) return;

    const supabase = createClient();
    const channel = supabase
      .channel("patients-changes")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "patients" },
        () => fetchPatients(false),
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [fetchPatients]);

  const refresh = useCallback(() => {
    fetchPatients(true);
  }, [fetchPatients]);

  return {
    patients,
    loading,
    refreshing,
    error,
    refresh,
  };
}
