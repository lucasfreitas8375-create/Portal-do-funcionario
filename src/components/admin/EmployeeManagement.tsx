
import React, { useState } from 'react';
import { toast } from "sonner";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCaption, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Trash2, Edit, Eye, EyeOff } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

interface EmployeeManagementProps {
  employees: any[];
  stores: any[];
  payslips: any[];
  saveData: (stores: any[], employees: any[], payslips: any[]) => Promise<boolean>;
}

const EmployeeManagement = ({ employees, stores, payslips, saveData }: EmployeeManagementProps) => {
  const [employeeStoreFilter, setEmployeeStoreFilter] = useState('all');
  const [newEmployeeName, setNewEmployeeName] = useState('');
  const [newEmployeeId, setNewEmployeeId] = useState('');
  const [newEmployeeCpf, setNewEmployeeCpf] = useState('');
  const [newEmployeeStore, setNewEmployeeStore] = useState('');
  const [newEmployeePassword, setNewEmployeePassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  
  // Edit Employee Modal
  const [isEditEmployeeModalOpen, setIsEditEmployeeModalOpen] = useState(false);
  const [editingEmployee, setEditingEmployee] = useState(null);
  const [editEmployeeName, setEditEmployeeName] = useState('');
  const [editEmployeeCpf, setEditEmployeeCpf] = useState('');
  const [editEmployeeStore, setEditEmployeeStore] = useState('');
  const [editEmployeePassword, setEditEmployeePassword] = useState('');
  const [showEditPassword, setShowEditPassword] = useState(false);
  
  // Delete Employee Alert
  const [employeeToDelete, setEmployeeToDelete] = useState(null);
  const [showDeleteEmployeeAlert, setShowDeleteEmployeeAlert] = useState(false);

  // Add new employee
  const handleAddEmployee = async () => {
    if (!newEmployeeName || !newEmployeeId || !newEmployeeCpf || !newEmployeeStore || !newEmployeePassword) {
      toast.error("Preencha todos os campos");
      return;
    }
    
    if (employees.some(e => e.id === newEmployeeId)) {
      toast.error("ID/Matrícula já existe");
      return;
    }
    
    if (employees.some(e => e.cpf === newEmployeeCpf)) {
      toast.error("CPF já cadastrado");
      return;
    }
    
    const newEmployee = {
      id: newEmployeeId,
      name: newEmployeeName,
      cpf: newEmployeeCpf,
      password: newEmployeePassword,
      is_admin: false,
      store_id: newEmployeeStore
    };
    
    const updatedEmployees = [...employees, newEmployee];
    const saved = await saveData(stores, updatedEmployees, payslips);
    
    if (saved) {
      setNewEmployeeName('');
      setNewEmployeeId('');
      setNewEmployeeCpf('');
      setNewEmployeeStore('');
      setNewEmployeePassword('');
      toast.success("Funcionário adicionado com sucesso");
    }
  };
  
  // Open edit employee modal
  const openEditEmployeeModal = (employee) => {
    setEditingEmployee(employee);
    setEditEmployeeName(employee.name);
    setEditEmployeeCpf(employee.cpf);
    setEditEmployeeStore(employee.store_id);
    setEditEmployeePassword('');
    setIsEditEmployeeModalOpen(true);
  };
  
  // Save employee edits
  const handleSaveEmployeeChanges = async () => {
    if (!editingEmployee) return;
    
    if (!editEmployeeName || !editEmployeeCpf || !editEmployeeStore) {
      toast.error("Nome, CPF e loja são obrigatórios");
      return;
    }
    
    // Check if CPF is being changed to one that already exists
    if (editEmployeeCpf !== editingEmployee.cpf && employees.some(e => e.cpf === editEmployeeCpf)) {
      toast.error("CPF já cadastrado");
      return;
    }
    
    const updatedEmployees = employees.map(e => {
      if (e.id === editingEmployee.id) {
        return {
          ...e,
          name: editEmployeeName,
          cpf: editEmployeeCpf,
          store_id: editEmployeeStore,
          password: editEmployeePassword ? editEmployeePassword : e.password
        };
      }
      return e;
    });
    
    const saved = await saveData(stores, updatedEmployees, payslips);
    
    if (saved) {
      setIsEditEmployeeModalOpen(false);
      setEditingEmployee(null);
      toast.success("Funcionário atualizado com sucesso");
    }
  };
  
  // Delete employee
  const confirmDeleteEmployee = async () => {
    if (!employeeToDelete) return;
    
    const updatedEmployees = employees.filter(e => e.id !== employeeToDelete.id);
    const updatedPayslips = payslips.filter(p => p.employee_id !== employeeToDelete.id);
    
    const saved = await saveData(stores, updatedEmployees, updatedPayslips);
    
    if (saved) {
      toast.success("Funcionário excluído com sucesso");
    }
    
    setShowDeleteEmployeeAlert(false);
  };

  // Get filtered employees
  const getFilteredEmployees = () => {
    return employeeStoreFilter === 'all'
      ? employees.filter(e => !e.is_admin)
      : employees.filter(e => e.store_id === employeeStoreFilter && !e.is_admin);
  };

  // Get store name by ID
  const getStoreName = (storeId) => {
    const store = stores.find(s => s.id === storeId);
    return store ? store.name : 'Desconhecida';
  };

  return (
    <>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Lista de Funcionários */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Funcionários</CardTitle>
              <p className="text-sm text-muted-foreground mt-1">
                Total: {getFilteredEmployees().length} funcionário{getFilteredEmployees().length !== 1 ? 's' : ''}
              </p>
            </div>
            <Select value={employeeStoreFilter} onValueChange={setEmployeeStoreFilter}>
              <SelectTrigger className="w-[180px]">
                <SelectValue placeholder="Filtrar por loja" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todas as lojas</SelectItem>
                {stores.map(store => (
                  <SelectItem key={store.id} value={store.id}>{store.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </CardHeader>
          <CardContent>
            <ScrollArea className="h-[400px] w-full">
              <Table>
                <TableCaption>Lista de funcionários cadastrados.</TableCaption>
                <TableHeader>
                  <TableRow>
                    <TableHead>Nome</TableHead>
                    <TableHead>ID/Matrícula</TableHead>
                    <TableHead>Loja</TableHead>
                    <TableHead className="w-[100px]">Ações</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {getFilteredEmployees().map(employee => (
                    <TableRow key={employee.id}>
                      <TableCell className="font-medium">{employee.name}</TableCell>
                      <TableCell>{employee.id}</TableCell>
                      <TableCell>{getStoreName(employee.store_id)}</TableCell>
                      <TableCell>
                        <div className="flex space-x-1">
                          <Button 
                            variant="ghost" 
                            size="icon"
                            onClick={() => openEditEmployeeModal(employee)}
                          >
                            <Edit className="h-4 w-4 text-primary" />
                          </Button>
                          <Button 
                            variant="ghost" 
                            size="icon"
                            onClick={() => {
                              setEmployeeToDelete(employee);
                              setShowDeleteEmployeeAlert(true);
                            }}
                          >
                            <Trash2 className="h-4 w-4 text-destructive" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </ScrollArea>
          </CardContent>
        </Card>

        {/* Adicionar Novo Funcionário */}
        <Card>
          <CardHeader>
            <CardTitle>Adicionar Novo Funcionário</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="employee-name">Nome do Funcionário</Label>
                <Input 
                  id="employee-name" 
                  placeholder="Ex: João Silva"
                  value={newEmployeeName}
                  onChange={(e) => setNewEmployeeName(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="employee-id">ID/Matrícula</Label>
                <Input 
                  id="employee-id" 
                  placeholder="Ex: joao123"
                  value={newEmployeeId}
                  onChange={(e) => setNewEmployeeId(e.target.value)}
                />
                <p className="text-sm text-muted-foreground">
                  Este campo será usado pelo funcionário para fazer login no sistema
                </p>
              </div>
              <div className="space-y-2">
                <Label htmlFor="employee-cpf">CPF</Label>
                <Input 
                  id="employee-cpf" 
                  placeholder="Ex: 123.456.789-00"
                  value={newEmployeeCpf}
                  onChange={(e) => setNewEmployeeCpf(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="employee-store">Loja</Label>
                <Select value={newEmployeeStore} onValueChange={setNewEmployeeStore}>
                  <SelectTrigger>
                    <SelectValue placeholder="Selecione a loja" />
                  </SelectTrigger>
                  <SelectContent>
                    {stores.map(store => (
                      <SelectItem key={store.id} value={store.id}>{store.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="employee-password">Senha</Label>
                <div className="relative">
                  <Input 
                    id="employee-password" 
                    type={showNewPassword ? "text" : "password"}
                    placeholder="Digite a senha"
                    value={newEmployeePassword}
                    onChange={(e) => setNewEmployeePassword(e.target.value)}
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
              <Button 
                onClick={handleAddEmployee}
                className="w-full"
              >
                Adicionar Funcionário
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Edit Employee Dialog */}
      <Dialog open={isEditEmployeeModalOpen} onOpenChange={setIsEditEmployeeModalOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Editar Funcionário</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="edit-name">Nome</Label>
              <Input 
                id="edit-name" 
                value={editEmployeeName}
                onChange={(e) => setEditEmployeeName(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-cpf">CPF</Label>
              <Input 
                id="edit-cpf" 
                value={editEmployeeCpf}
                onChange={(e) => setEditEmployeeCpf(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-store">Loja</Label>
              <Select value={editEmployeeStore} onValueChange={setEditEmployeeStore}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {stores.map(store => (
                    <SelectItem key={store.id} value={store.id}>{store.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-password">Nova Senha (deixe em branco para manter a atual)</Label>
              <div className="relative">
                <Input 
                  id="edit-password" 
                  type={showEditPassword ? "text" : "password"}
                  placeholder="Digite a nova senha"
                  value={editEmployeePassword}
                  onChange={(e) => setEditEmployeePassword(e.target.value)}
                  className="pr-10"
                />
                <button 
                  type="button"
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-500"
                  onClick={() => setShowEditPassword(!showEditPassword)}
                >
                  {showEditPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsEditEmployeeModalOpen(false)}>Cancelar</Button>
            <Button onClick={handleSaveEmployeeChanges}>Salvar Alterações</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Employee Alert Dialog */}
      <AlertDialog open={showDeleteEmployeeAlert} onOpenChange={setShowDeleteEmployeeAlert}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Confirmar exclusão</AlertDialogTitle>
            <AlertDialogDescription>
              Tem certeza que deseja excluir o funcionário {employeeToDelete?.name}?
              Esta ação não pode ser desfeita.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction 
              onClick={confirmDeleteEmployee}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Excluir
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
};

export default EmployeeManagement;
