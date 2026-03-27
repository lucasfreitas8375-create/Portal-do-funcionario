
import React, { useState } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Building2, Users, FileText } from "lucide-react";
import StoreManagement from './StoreManagement';
import EmployeeManagement from './EmployeeManagement';
import PayslipManagement from './PayslipManagement';

interface AdminViewProps {
  stores: any[];
  employees: any[];
  payslips: any[];
  saveData: (stores: any[], employees: any[], payslips: any[]) => Promise<boolean>;
}

const AdminView = ({ stores, employees, payslips, saveData }: AdminViewProps) => {
  const [adminTab, setAdminTab] = useState('stores');
  
  return (
    <main className="flex-grow container mx-auto p-4 py-8">
      <Tabs 
        defaultValue="stores"
        value={adminTab} 
        onValueChange={setAdminTab}
        className="w-full"
      >
        <TabsList className="flex flex-wrap mb-4 w-full">
          <TabsTrigger 
            value="stores" 
            className="flex-1 min-w-0 text-sm px-2 py-2 h-auto"
          >
            <Building2 className="inline-block mr-1 h-4 w-4 md:h-4 md:w-4" />
            <span>Lojas</span>
          </TabsTrigger>
          
          <TabsTrigger 
            value="employees" 
            className="flex-1 min-w-0 text-sm px-2 py-2 h-auto"
          >
            <Users className="inline-block mr-1 h-4 w-4 md:h-4 md:w-4" />
            <span>Funcionários</span>
          </TabsTrigger>
          
          <TabsTrigger 
            value="payslips" 
            className="flex-1 min-w-0 text-sm px-2 py-2 h-auto"
          >
            <FileText className="inline-block mr-1 h-4 w-4 md:h-4 md:w-4" />
            <span>Holerites</span>
          </TabsTrigger>
        </TabsList>
        
        <TabsContent value="stores">
          <StoreManagement 
            stores={stores} 
            employees={employees} 
            payslips={payslips} 
            saveData={saveData} 
          />
        </TabsContent>
        
        <TabsContent value="employees">
          <EmployeeManagement 
            stores={stores} 
            employees={employees} 
            payslips={payslips} 
            saveData={saveData} 
          />
        </TabsContent>
        
        <TabsContent value="payslips">
          <PayslipManagement 
            stores={stores} 
            employees={employees} 
            payslips={payslips} 
            saveData={saveData} 
          />
        </TabsContent>
      </Tabs>
    </main>
  );
};

export default AdminView;
