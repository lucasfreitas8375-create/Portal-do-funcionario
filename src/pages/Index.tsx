
import React, { useState, useEffect } from 'react';
import { useIsMobile } from "@/hooks/use-mobile";
import { loadData, saveData } from "@/utils/data-service";
import LoginView from "@/components/auth/LoginView";
import Header from "@/components/layout/Header";
import AdminView from "@/components/admin/AdminView";
import EmployeeView from "@/components/employee/EmployeeView";

const Index = () => {
  // State
  const [isLoading, setIsLoading] = useState(true);
  const [currentView, setCurrentView] = useState<'login' | 'admin' | 'employee'>('login');
  const [currentUser, setCurrentUser] = useState(null);
  const [stores, setStores] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [payslips, setPayslips] = useState([]);
  
  // Check if mobile device
  const isMobile = useIsMobile();
  
  // Load data on component mount
  useEffect(() => {
    const initializeData = async () => {
      setIsLoading(true);
      try {
        const data = await loadData();
        setStores(data.stores);
        setEmployees(data.employees);
        setPayslips(data.payslips);
      } catch (error) {
        console.error("Error initializing data:", error);
      } finally {
        setIsLoading(false);
      }
    };
    
    initializeData();
  }, []);

  // Handle login
  const handleLogin = (user) => {
    setCurrentUser(user);
    setCurrentView(user.is_admin ? 'admin' : 'employee');
  };
  
  // Handle logout
  const handleLogout = () => {
    setCurrentUser(null);
    setCurrentView('login');
  };

  // Get store name by ID
  const getStoreName = (storeId) => {
    const store = stores.find(s => s.id === storeId);
    return store ? store.name : 'Desconhecida';
  };

  // Save data wrapper function for child components
  const handleSaveData = async (storesData = stores, employeesData = employees, payslipsData = payslips) => {
    const result = await saveData(storesData, employeesData, payslipsData);
    if (result) {
      setStores(storesData);
      setEmployees(employeesData);
      setPayslips(payslipsData);
    }
    return result;
  };

  // Loading state
  if (isLoading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-gradient-to-br from-primary-500 to-primary-700">
        <div className="w-16 h-16 border-t-4 border-white border-solid rounded-full animate-spin mb-4"></div>
        <p className="text-white text-xl">Carregando...</p>
      </div>
    );
  }

  // Login view
  if (currentView === 'login') {
    return <LoginView employees={employees} onLogin={handleLogin} />;
  }

  // Main application (Admin or Employee)
  return (
    <div className="min-h-screen flex flex-col bg-gray-50">
      <Header 
        currentView={currentView}
        currentUser={currentUser}
        getStoreName={getStoreName}
        onLogout={handleLogout}
        isMobile={isMobile}
      />
      
      {currentView === 'admin' ? (
        <AdminView 
          stores={stores}
          employees={employees}
          payslips={payslips}
          saveData={handleSaveData}
        />
      ) : (
        <EmployeeView 
          currentUser={currentUser}
          stores={stores}
          payslips={payslips}
          employees={employees}
          saveData={handleSaveData}
        />
      )}
    </div>
  );
};

export default Index;
