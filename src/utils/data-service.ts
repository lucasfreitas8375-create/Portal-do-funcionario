import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";

// Estrutura padrão caso algo falhe
export const getDefaultData = () => ({
  stores: [],
  employees: [],
  payslips: []
});

// Carrega dados do Supabase
export const loadData = async () => {
  try {
    console.log("🔄 Carregando dados do Supabase...");

    // Carrega lojas
    const { data: stores, error: storesError } = await supabase
      .from("stores")
      .select("*")
      .order("name");

    if (storesError) throw storesError;

    // Carrega funcionários
    const { data: employees, error: employeesError } = await supabase
      .from("employees")
      .select("*")
      .order("name");

    if (employeesError) throw employeesError;

    // Carrega contracheques
    const { data: payslips, error: payslipsError } = await supabase
      .from("payslips")
      .select("*")
      .order("uploaded_at", { ascending: false });

    if (payslipsError) throw payslipsError;

    console.log(`✅ Carregado: ${stores?.length || 0} lojas, ${employees?.length || 0} funcionários, ${payslips?.length || 0} contracheques.`);
    
    return { 
      stores: stores || [], 
      employees: employees || [], 
      payslips: payslips || [] 
    };

  } catch (error) {
    console.error("❌ Erro ao carregar dados:", error);
    toast.error("Erro ao carregar os dados do sistema.");
    return getDefaultData();
  }
};

// Salva dados no Supabase (mantém compatibilidade com código existente)
export const saveData = async (storesData: any[], employeesData: any[], payslipsData: any[]) => {
  try {
    console.log("💾 Salvando no Supabase...");

    // Atualiza employee_count das lojas
    const updatedStores = storesData.map(store => ({
      ...store,
      employee_count: employeesData.filter(e => e.store_id === store.id && !e.is_admin).length
    }));

    // Remove campos extras dos contracheques
    const cleanPayslips = payslipsData.map(payslip => {
      const { uploadType, storageProvider, ...payslipData } = payslip;
      return payslipData;
    });

    // Executa todas as operações em paralelo usando upsert em lote
    const [storesResult, employeesResult, payslipsResult] = await Promise.all([
      // Sincroniza todas as lojas de uma vez
      updatedStores.length > 0 
        ? supabase.from("stores").upsert(updatedStores, { onConflict: "id" })
        : Promise.resolve({ error: null }),
      
      // Sincroniza todos os funcionários de uma vez
      employeesData.length > 0
        ? supabase.from("employees").upsert(employeesData, { onConflict: "id" })
        : Promise.resolve({ error: null }),
      
      // Sincroniza todos os contracheques de uma vez
      cleanPayslips.length > 0
        ? supabase.from("payslips").upsert(cleanPayslips, { onConflict: "id" })
        : Promise.resolve({ error: null })
    ]);

    // Verifica erros
    if (storesResult.error) {
      console.error("Erro ao salvar lojas:", storesResult.error);
      throw storesResult.error;
    }
    if (employeesResult.error) {
      console.error("Erro ao salvar funcionários:", employeesResult.error);
      throw employeesResult.error;
    }
    if (payslipsResult.error) {
      console.error("Erro ao salvar contracheques:", payslipsResult.error);
      throw payslipsResult.error;
    }

    toast.success("✅ Dados salvos no Supabase!");
    console.log("✅ Dados salvos com sucesso!");
    return true;

  } catch (error) {
    console.error("❌ Erro ao salvar dados:", error);
    toast.error("Erro ao salvar no Supabase.");
    return false;
  }
};

// Helpers
export const getStoreName = (stores: any[], storeId: string) =>
  stores.find(s => s.id === storeId)?.name || "Sem loja";

export const getEmployeeName = (employees: any[], employeeId: string) =>
  employees.find(e => e.id === employeeId)?.name || "Funcionário desconhecido";
