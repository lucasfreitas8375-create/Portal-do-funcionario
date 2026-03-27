
import React, { useState } from 'react';
import { toast } from "sonner";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCaption, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Eye, EyeOff, Download, Key } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";

interface EmployeeViewProps {
  currentUser: any;
  stores: any[];
  payslips: any[];
  employees: any[];
  saveData: (stores: any[], employees: any[], payslips: any[]) => Promise<boolean>;
}

const EmployeeView = ({ currentUser, stores, payslips, employees, saveData }: EmployeeViewProps) => {
  const [employeeMonthFilter, setEmployeeMonthFilter] = useState('all');
  const [employeeYearFilter, setEmployeeYearFilter] = useState('all');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPasswordChange, setNewPasswordChange] = useState('');
  const [confirmPasswordChange, setConfirmPasswordChange] = useState('');
  const [showPasswordChangeDialog, setShowPasswordChangeDialog] = useState(false);
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // Payslip types
  const payslipTypes = [
    { value: 'salary', label: 'Salário' },
    { value: 'advance', label: 'Adiantamento' },
    { value: 'thirteenth', label: '13º Salário' },
    { value: 'vacation', label: 'Férias' },
    { value: 'termination', label: 'Rescisão' }
  ];

  // Helper function to convert month/year string to date for sorting
  const parseMonthYear = (monthYear: string) => {
    const [month, year] = monthYear.split('/');
    const monthNames = [
      'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
      'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'
    ];
    const monthIndex = monthNames.indexOf(month);
    return new Date(parseInt(year), monthIndex);
  };

  // Get employee payslips with enhanced filtering and sorting
  const getEmployeePayslips = () => {
    if (!currentUser) return [];
    
    let filteredPayslips = payslips.filter(p => p.employee_id === currentUser.id);
    
    // First filter by year if specified
    if (employeeYearFilter !== 'all') {
      filteredPayslips = filteredPayslips.filter(p => {
        // Extract year from "Month/Year" format
        const year = p.month.split('/')[1];
        return year === employeeYearFilter;
      });
    }
    
    // Then filter by month if specified
    if (employeeMonthFilter !== 'all') {
      filteredPayslips = filteredPayslips.filter(p => p.month === employeeMonthFilter);
    }
    
    // Sort by month/year in descending order (most recent first)
    filteredPayslips.sort((a, b) => {
      const dateA = parseMonthYear(a.month);
      const dateB = parseMonthYear(b.month);
      return dateB.getTime() - dateA.getTime();
    });
    
    return filteredPayslips;
  };
  
  // Get unique months for employee payslips
  const getUniqueMonths = () => {
    if (!currentUser) return [];
    
    const employeePayslips = payslips.filter(p => p.employee_id === currentUser.id);
    return [...new Set(employeePayslips.map(p => p.month))];
  };
  
  // Get unique years for employee payslips
  const getUniqueYears = () => {
    if (!currentUser) return [];
    
    const employeePayslips = payslips.filter(p => p.employee_id === currentUser.id);
    // Extract years from "Month/Year" format
    const years = employeePayslips.map(p => p.month.split('/')[1]);
    return [...new Set(years)];
  };

  // Get store name by ID
  const getStoreName = (storeId) => {
    const store = stores.find(s => s.id === storeId);
    return store ? store.name : 'Desconhecida';
  };

  // Get payslip type label
  const getPayslipTypeLabel = (type) => {
    const payslipType = payslipTypes.find(t => t.value === type);
    return payslipType ? payslipType.label : type || 'Não especificado';
  };

  // Change password (employee)
  const handleChangePassword = async () => {
    if (!currentPassword || !newPasswordChange || !confirmPasswordChange) {
      toast.error("Preencha todos os campos");
      return;
    }
    
    if (currentUser.password !== currentPassword) {
      toast.error("Senha atual incorreta");
      return;
    }
    
    if (newPasswordChange !== confirmPasswordChange) {
      toast.error("As novas senhas não coincidem");
      return;
    }
    
    const updatedEmployees = employees.map(e => {
      if (e.id === currentUser.id) {
        return {
          ...e,
          password: newPasswordChange
        };
      }
      return e;
    });
    
    const saved = await saveData(stores, updatedEmployees, payslips);
    
    if (saved) {
      // Update currentUser with new password
      currentUser.password = newPasswordChange;
      
      setCurrentPassword('');
      setNewPasswordChange('');
      setConfirmPasswordChange('');
      setShowPasswordChangeDialog(false);
      toast.success("Senha alterada com sucesso");
    }
  };

  return (
    <div className="container mx-auto p-4 py-8">
      <div className="mb-8">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle className="text-2xl">Meus Holerites</CardTitle>
              <CardDescription>Visualize seus holerites com facilidade</CardDescription>
            </div>
            <Badge variant="outline" className="bg-primary-100 text-primary-800 border-primary-200">
              {getStoreName(currentUser.store_id)}
            </Badge>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col md:flex-row gap-4 mb-4">
              <div className="w-full md:w-1/2">
                <Label htmlFor="year-filter">Filtrar por Ano</Label>
                <Select value={employeeYearFilter} onValueChange={setEmployeeYearFilter}>
                  <SelectTrigger>
                    <SelectValue placeholder="Selecione o ano" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Todos os anos</SelectItem>
                    {getUniqueYears().map(year => (
                      <SelectItem key={year} value={year}>{year}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="w-full md:w-1/2">
                <Label htmlFor="month-filter">Filtrar por Mês/Ano</Label>
                <Select 
                  value={employeeMonthFilter} 
                  onValueChange={setEmployeeMonthFilter}
                  disabled={getUniqueMonths().length === 0}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Selecione o mês" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Todos os meses</SelectItem>
                    {getUniqueMonths().map(month => (
                      <SelectItem key={month} value={month}>{month}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            
            <Table>
              <TableCaption>Meus holerites</TableCaption>
              <TableHeader>
                <TableRow>
                  <TableHead>Mês</TableHead>
                  <TableHead>Tipo</TableHead>
                  <TableHead>Upload</TableHead>
                  <TableHead className="w-[100px]">Ação</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {getEmployeePayslips().length > 0 ? (
                  getEmployeePayslips().map(payslip => (
                    <TableRow key={payslip.id}>
                      <TableCell className="font-medium">{payslip.month}</TableCell>
                      <TableCell>
                        <Badge variant="secondary">
                          {getPayslipTypeLabel(payslip.type)}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Badge variant={payslip.uploadType === 'file' ? 'default' : 'outline'}>
                          {payslip.uploadType === 'file' ? 'Arquivo' : 'Link'}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Button 
                          variant="ghost" 
                          size="icon"
                          asChild
                        >
                          <a href={payslip.pdf_link} target="_blank" rel="noopener noreferrer">
                            <Download className="h-4 w-4" />
                          </a>
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={4} className="text-center py-4 text-muted-foreground">
                      Nenhum holerite encontrado
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
      
      {/* User Settings */}
      <Card>
        <CardHeader>
          <CardTitle>Configurações da Conta</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label>Usuário</Label>
                <Input 
                  value={currentUser.id}
                  disabled
                  className="bg-gray-50"
                />
              </div>
              <div>
                <Label>Nome</Label>
                <Input 
                  value={currentUser.name}
                  disabled
                  className="bg-gray-50"
                />
              </div>
            </div>
            <Button 
              variant="outline"
              className="w-full md:w-auto flex items-center"
              onClick={() => setShowPasswordChangeDialog(true)}
            >
              <Key className="mr-2 h-4 w-4" />
              Alterar Senha
            </Button>
          </div>
        </CardContent>
      </Card>
      
      {/* Password Change Dialog */}
      <Dialog open={showPasswordChangeDialog} onOpenChange={setShowPasswordChangeDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Alterar Senha</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="current-password">Senha Atual</Label>
              <div className="relative">
                <Input 
                  id="current-password" 
                  type={showCurrentPassword ? "text" : "password"}
                  placeholder="Digite sua senha atual"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  className="pr-10"
                />
                <button 
                  type="button"
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-500"
                  onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                >
                  {showCurrentPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="new-password">Nova Senha</Label>
              <div className="relative">
                <Input 
                  id="new-password" 
                  type={showNewPassword ? "text" : "password"}
                  placeholder="Digite a nova senha"
                  value={newPasswordChange}
                  onChange={(e) => setNewPasswordChange(e.target.value)}
                  className="pr-10"
                />
                <button 
                  type="button"
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-500"
                  onClick={() => setShowNewPassword(!showNewPassword)}
                >
                  {showNewPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="confirm-password">Confirmar Nova Senha</Label>
              <div className="relative">
                <Input 
                  id="confirm-password" 
                  type={showConfirmPassword ? "text" : "password"}
                  placeholder="Digite novamente a nova senha"
                  value={confirmPasswordChange}
                  onChange={(e) => setConfirmPasswordChange(e.target.value)}
                  className="pr-10"
                />
                <button 
                  type="button"
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-500"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                >
                  {showConfirmPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowPasswordChangeDialog(false)}>Cancelar</Button>
            <Button onClick={handleChangePassword}>Alterar Senha</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default EmployeeView;
