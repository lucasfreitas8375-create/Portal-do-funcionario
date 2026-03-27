
import React, { useState } from 'react';
import { toast } from "sonner";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCaption, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Trash2 } from "lucide-react";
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

interface StoreManagementProps {
  stores: any[];
  saveData: (stores: any[], employees: any[], payslips: any[]) => Promise<boolean>;
  employees: any[];
  payslips: any[];
}

const StoreManagement = ({ stores, saveData, employees, payslips }: StoreManagementProps) => {
  const [newStoreName, setNewStoreName] = useState('');
  const [newStoreCode, setNewStoreCode] = useState('');
  const [storeToDelete, setStoreToDelete] = useState(null);
  const [showDeleteStoreAlert, setShowDeleteStoreAlert] = useState(false);

  // Add new store
  const handleAddStore = async () => {
    if (!newStoreName || !newStoreCode) {
      toast.error("Preencha todos os campos");
      return;
    }
    
    const code = newStoreCode.toLowerCase().replace(/\s+/g, '');
    
    if (stores.some(s => s.id.toLowerCase() === code)) {
      toast.error("Código de loja já existe");
      return;
    }
    
    const newStore = {
      id: code,
      name: newStoreName,
      employee_count: 0
    };
    
    const updatedStores = [...stores, newStore];
    const saved = await saveData(updatedStores, employees, payslips);
    
    if (saved) {
      setNewStoreName('');
      setNewStoreCode('');
      toast.success("Loja adicionada com sucesso");
    }
  };
  
  // Delete store
  const confirmDeleteStore = async () => {
    if (!storeToDelete) return;
    
    // Check if store has employees
    if (employees.some(e => e.store_id === storeToDelete.id)) {
      toast.error("Remova os funcionários da loja antes de excluí-la");
      setShowDeleteStoreAlert(false);
      return;
    }
    
    const updatedStores = stores.filter(s => s.id !== storeToDelete.id);
    const updatedPayslips = payslips.filter(p => p.store_id !== storeToDelete.id);
    
    const saved = await saveData(updatedStores, employees, updatedPayslips);
    
    if (saved) {
      toast.success("Loja excluída com sucesso");
    }
    
    setShowDeleteStoreAlert(false);
  };

  return (
    <>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Lista de Lojas */}
        <Card>
          <CardHeader>
            <CardTitle>Lojas Cadastradas</CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableCaption>Lista de lojas da Arena Fit.</TableCaption>
              <TableHeader>
                <TableRow>
                  <TableHead>Nome</TableHead>
                  <TableHead>Código</TableHead>
                  <TableHead>Funcionários</TableHead>
                  <TableHead className="w-[100px]">Ações</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {stores.map(store => (
                  <TableRow key={store.id}>
                    <TableCell className="font-medium">{store.name}</TableCell>
                    <TableCell>{store.id}</TableCell>
                    <TableCell>{store.employee_count}</TableCell>
                    <TableCell>
                      <Button 
                        variant="ghost" 
                        size="icon"
                        onClick={() => {
                          setStoreToDelete(store);
                          setShowDeleteStoreAlert(true);
                        }}
                      >
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        {/* Adicionar Nova Loja */}
        <Card>
          <CardHeader>
            <CardTitle>Adicionar Nova Loja</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="store-name">Nome da Loja</Label>
                <Input 
                  id="store-name" 
                  placeholder="Ex: Shopping Tacaruna"
                  value={newStoreName}
                  onChange={(e) => setNewStoreName(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="store-code">Código da Loja</Label>
                <Input 
                  id="store-code" 
                  placeholder="Ex: tacaruna"
                  value={newStoreCode}
                  onChange={(e) => setNewStoreCode(e.target.value)}
                />
              </div>
              <Button 
                onClick={handleAddStore}
                className="w-full"
              >
                Adicionar Loja
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Delete Store Alert Dialog */}
      <AlertDialog open={showDeleteStoreAlert} onOpenChange={setShowDeleteStoreAlert}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Confirmar exclusão</AlertDialogTitle>
            <AlertDialogDescription>
              Tem certeza que deseja excluir a loja {storeToDelete?.name}?
              Esta ação não pode ser desfeita.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction 
              onClick={confirmDeleteStore}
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

export default StoreManagement;
