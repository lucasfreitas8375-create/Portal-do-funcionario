
import React, { useState } from 'react';
import { toast } from "sonner";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCaption, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Trash2, Link, Upload, Download, RefreshCw } from "lucide-react";
import { Toggle } from "@/components/ui/toggle";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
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
import { 
  uploadFileToVercelBlob, 
  deleteFileFromVercelBlob, 
  migrateFromSupabaseToVercelBlob,
  isVercelBlobConfigured 
} from "@/utils/vercel-blob-service";

interface PayslipManagementProps {
  payslips: any[];
  stores: any[];
  employees: any[];
  saveData: (stores: any[], employees: any[], payslips: any[]) => Promise<boolean>;
}

const PayslipManagement = ({ payslips, stores, employees, saveData }: PayslipManagementProps) => {
  const [payslipStoreFilter, setPayslipStoreFilter] = useState('all');
  const [payslipMonthFilter, setPayslipMonthFilter] = useState('all');
  const [payslipYearFilter, setPayslipYearFilter] = useState('all');
  const [payslipStore, setPayslipStore] = useState('');
  const [payslipEmployee, setPayslipEmployee] = useState('');
  const [payslipMonth, setPayslipMonth] = useState('');
  const [payslipType, setPayslipType] = useState('');
  const [payslipLink, setPayslipLink] = useState('');
  const [payslipFile, setPayslipFile] = useState<File | null>(null);
  const [payslipUploadType, setPayslipUploadType] = useState<'link' | 'file'>('link');
  const [isUploading, setIsUploading] = useState(false);
  const [isMigrating, setIsMigrating] = useState(false);
  
  // Delete Payslip Alert
  const [payslipToDelete, setPayslipToDelete] = useState<any>(null);
  const [showDeletePayslipAlert, setShowDeletePayslipAlert] = useState(false);

  // Payslip types
  const payslipTypes = [
    { value: 'salary', label: 'Salário' },
    { value: 'advance', label: 'Adiantamento' },
    { value: 'thirteenth', label: '13º Salário' },
    { value: 'vacation', label: 'Férias' },
    { value: 'termination', label: 'Rescisão' }
  ];

  // Get unique months and years from payslips
  const getUniqueMonths = () => {
    const months = new Set<string>();
    payslips.forEach(payslip => {
      const monthPart = payslip.month.split('/')[0];
      months.add(monthPart);
    });
    return Array.from(months).sort();
  };

  const getUniqueYears = () => {
    const years = new Set<string>();
    payslips.forEach(payslip => {
      const yearPart = payslip.month.split('/')[1];
      years.add(yearPart);
    });
    return Array.from(years).sort((a: string, b: string) => parseInt(b) - parseInt(a));
  };

  // Handle file input change
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setPayslipFile(e.target.files[0]);
    }
  };
  
  // Add new payslip
  const handleAddPayslip = async () => {
    if (!payslipStore || !payslipEmployee || !payslipMonth || !payslipType) {
      toast.error("Preencha todos os campos obrigatórios");
      return;
    }
    
    // Validate based on upload type
    if (payslipUploadType === 'link' && !payslipLink) {
      toast.error("Informe o link do holerite");
      return;
    }
    
    if (payslipUploadType === 'link' && !payslipLink.includes('drive.google.com')) {
      toast.error("Use um link válido do Google Drive");
      return;
    }
    
    if (payslipUploadType === 'file' && !payslipFile) {
      toast.error("Selecione um arquivo PDF");
      return;
    }
    
    // Format month/year (e.g., "2023-05" to "Maio/2023")
    const [year, month] = payslipMonth.split('-');
    const monthNames = ["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", 
                        "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"];
    const formattedMonth = `${monthNames[parseInt(month) - 1]}/${year}`;
    
    try {
      setIsUploading(true);
      toast.info("Processando, aguarde...");
      
      let fileUrl = '';
      let filePath = '';
      let storageProvider = null;
      
      // Handle file upload if needed
      if (payslipUploadType === 'file' && payslipFile) {
        console.log('Uploading file:', payslipFile.name);
        
        try {
          // Always try Vercel Blob first
          console.log('Attempting upload to Vercel Blob...');
          fileUrl = await uploadFileToVercelBlob(payslipFile, payslipEmployee, payslipStore);
          filePath = fileUrl; // Store the URL as file path for Vercel Blob
          storageProvider = 'vercel';
          console.log('Upload to Vercel Blob completed successfully, URL:', fileUrl);
        } catch (vercelError) {
          console.error('Vercel Blob upload failed:', vercelError);
          console.log('Fallback to Supabase...');
          
          // Only use Supabase as fallback if Vercel fails
          try {
            fileUrl = await uploadFileToSupabase(payslipFile);
            filePath = `${payslipStore}/${payslipEmployee}/${Date.now()}_${payslipFile.name.replace(/\s+/g, '_')}`;
            storageProvider = 'supabase';
            console.log('Upload to Supabase completed, URL:', fileUrl);
            toast.warning('Arquivo salvo no Supabase (Vercel Blob indisponível)');
          } catch (supabaseError) {
            console.error('Both Vercel and Supabase upload failed:', supabaseError);
            throw new Error('Falha no upload para ambos os serviços');
          }
        }
      }
      
      const newPayslip = {
        id: Date.now().toString(),
        employee_id: payslipEmployee,
        month: formattedMonth,
        type: payslipType,
        pdf_link: payslipUploadType === 'link' ? payslipLink : fileUrl,
        store_id: payslipStore,
        uploadType: payslipUploadType,
        file_path: payslipUploadType === 'file' ? filePath : null,
        storageProvider: payslipUploadType === 'file' ? storageProvider : null
      };
      
      console.log('New payslip data:', newPayslip);
      
      const updatedPayslips = [...payslips, newPayslip];
      const saved = await saveData(stores, employees, updatedPayslips);
      
      if (saved) {
        setPayslipStore('');
        setPayslipEmployee('');
        setPayslipMonth('');
        setPayslipType('');
        setPayslipLink('');
        setPayslipFile(null);
        setPayslipUploadType('link');
        if (storageProvider === 'vercel') {
          toast.success("Holerite adicionado com sucesso no Vercel Blob");
        } else {
          toast.success("Holerite adicionado com sucesso");
        }
      }
    } catch (error: any) {
      console.error("Error adding payslip:", error);
      toast.error(`Erro ao adicionar holerite: ${error.message || 'Erro desconhecido'}`);
    } finally {
      setIsUploading(false);
    }
  };
  
  // Upload file to Supabase Storage (fallback only)
  const uploadFileToSupabase = async (file: File): Promise<string> => {
    try {
      const fileName = `${Date.now()}_${file.name.replace(/\s+/g, '_')}`;
      const filePath = `${payslipStore}/${payslipEmployee}/${fileName}`;
      
      console.log('Uploading to Supabase:', filePath);
      
      const { data, error } = await supabase.storage
        .from('payslips')
        .upload(filePath, file, {
          cacheControl: '3600',
          upsert: true
        });
      
      if (error) {
        console.error('Error uploading to Supabase:', error);
        throw error;
      }
      
      console.log('Upload to Supabase successful:', data);
      
      const { data: urlData } = supabase.storage
        .from('payslips')
        .getPublicUrl(filePath);
      
      console.log('Public URL obtained:', urlData.publicUrl);
      return urlData.publicUrl;
    } catch (error) {
      console.error("Error uploading file to Supabase:", error);
      throw error;
    }
  };
  
  // Delete payslip
  const confirmDeletePayslip = async () => {
    if (!payslipToDelete) return;
    
    try {
      console.log('Starting payslip deletion process');
      console.log('Payslip to delete:', payslipToDelete);
      
      // Delete from Supabase database first
      console.log('Deleting payslip from Supabase database...');
      const { error: deleteError } = await supabase
        .from('payslips')
        .delete()
        .eq('id', payslipToDelete.id);
      
      if (deleteError) {
        console.error('Failed to delete from Supabase:', deleteError);
        toast.error("Erro ao excluir do banco de dados");
        return;
      }
      
      console.log('Payslip deleted from database successfully');
      
      // Update local state to reflect the change immediately
      const updatedPayslips = payslips.filter(p => p.id !== payslipToDelete.id);
      const saved = await saveData(stores, employees, updatedPayslips);
      
      if (!saved) {
        console.error('Failed to update local state');
        toast.error("Erro ao atualizar a interface");
        return;
      }
      
      console.log('Local state updated successfully');
      
      // Try to delete file from storage if it exists (this is optional)
      let fileDeleteSuccess = true;
      if (payslipToDelete.uploadType === 'file' && payslipToDelete.file_path) {
        console.log('Attempting to delete file:', payslipToDelete.file_path);
        console.log('Storage provider:', payslipToDelete.storageProvider);
        
        try {
          // Check if it's a Vercel Blob URL or has vercel storage provider
          if (payslipToDelete.storageProvider === 'vercel' || 
              payslipToDelete.file_path.includes('vercel-storage.com') ||
              payslipToDelete.file_path.includes('blob.vercel-storage.com')) {
            // Delete from Vercel Blob
            console.log('Deleting from Vercel Blob');
            fileDeleteSuccess = await deleteFileFromVercelBlob(payslipToDelete.file_path);
            console.log('Vercel Blob deletion result:', fileDeleteSuccess);
          } else {
            // Delete from Supabase (fallback)
            console.log('Deleting from Supabase');
            const { error } = await supabase.storage
              .from('payslips')
              .remove([payslipToDelete.file_path]);
            
            if (error) {
              console.error("Error deleting file from Supabase storage:", error);
              fileDeleteSuccess = false;
            } else {
              console.log('File deleted from Supabase successfully');
            }
          }
        } catch (error) {
          console.error("Error deleting file from storage:", error);
          fileDeleteSuccess = false;
        }
      }
      
      // Show success message
      if (fileDeleteSuccess) {
        toast.success("Holerite excluído com sucesso");
      } else {
        toast.success("Holerite removido do sistema (arquivo pode não ter sido excluído do armazenamento)");
      }
      
    } catch (error: any) {
      console.error("Error deleting payslip:", error);
      toast.error(`Erro ao excluir holerite: ${error.message || 'Erro desconhecido'}`);
    } finally {
      setPayslipToDelete(null);
      setShowDeletePayslipAlert(false);
    }
  };

  // Migrate from Supabase to Vercel Blob
  const handleMigration = async () => {
    if (!isVercelBlobConfigured()) {
      toast.error("Configure o token do Vercel Blob antes de migrar");
      return;
    }

    setIsMigrating(true);
    toast.info("Iniciando migração dos arquivos...");

    try {
      const migratedPayslips = await migrateFromSupabaseToVercelBlob(payslips, supabase);
      const saved = await saveData(stores, employees, migratedPayslips);
      
      if (saved) {
        toast.success("Migração concluída com sucesso!");
      }
    } catch (error) {
      console.error("Migration error:", error);
      toast.error("Erro durante a migração");
    } finally {
      setIsMigrating(false);
    }
  };

  // Get filtered payslips - sorted by newest first
  const getFilteredPayslips = () => {
    let filtered = payslips;
    
    // Filter by store
    if (payslipStoreFilter !== 'all') {
      filtered = filtered.filter(p => p.store_id === payslipStoreFilter);
    }
    
    // Filter by month
    if (payslipMonthFilter !== 'all') {
      filtered = filtered.filter(p => p.month.split('/')[0] === payslipMonthFilter);
    }
    
    // Filter by year
    if (payslipYearFilter !== 'all') {
      filtered = filtered.filter(p => p.month.split('/')[1] === payslipYearFilter);
    }
    
    // Sort by ID (newest first) - since ID is timestamp-based
    return filtered.sort((a, b) => parseInt(b.id) - parseInt(a.id));
  };

  // Get store name by ID
  const getStoreName = (storeId: string) => {
    const store = stores.find(s => s.id === storeId);
    return store ? store.name : 'Desconhecida';
  };
  
  // Get employee name by ID
  const getEmployeeName = (employeeId: string) => {
    const employee = employees.find(e => e.id === employeeId);
    return employee ? employee.name : 'Desconhecido';
  };

  // Get payslip type label
  const getPayslipTypeLabel = (type: string) => {
    const payslipType = payslipTypes.find(t => t.value === type);
    return payslipType ? payslipType.label : type || 'Não especificado';
  };

  // Get filtered employees for the selected store
  const getStoreEmployees = () => {
    if (!payslipStore) return [];
    return employees.filter(e => e.store_id === payslipStore && !e.is_admin);
  };

  return (
    <>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Lista de Holerites */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Holerites</CardTitle>
            <div className="flex items-center gap-2">
              <Select value={payslipStoreFilter} onValueChange={setPayslipStoreFilter}>
                <SelectTrigger className="w-[140px]">
                  <SelectValue placeholder="Loja" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todas</SelectItem>
                  {stores.map(store => (
                    <SelectItem key={store.id} value={store.id}>{store.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              
              <Select value={payslipMonthFilter} onValueChange={setPayslipMonthFilter}>
                <SelectTrigger className="w-[120px]">
                  <SelectValue placeholder="Mês" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos</SelectItem>
                  {getUniqueMonths().map(month => (
                    <SelectItem key={month} value={month}>{month}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              
              <Select value={payslipYearFilter} onValueChange={setPayslipYearFilter}>
                <SelectTrigger className="w-[100px]">
                  <SelectValue placeholder="Ano" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos</SelectItem>
                  {getUniqueYears().map(year => (
                    <SelectItem key={year} value={year}>{year}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              
              {payslips.some(p => p.uploadType === 'file' && p.pdf_link?.includes('supabase')) && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleMigration}
                  disabled={isMigrating || !isVercelBlobConfigured()}
                >
                  <RefreshCw className={`h-4 w-4 mr-1 ${isMigrating ? 'animate-spin' : ''}`} />
                  Migrar
                </Button>
              )}
            </div>
          </CardHeader>
          <CardContent>
            {!isVercelBlobConfigured() && (
              <div className="mb-4 p-3 bg-amber-50 border border-amber-200 rounded-md">
                <p className="text-sm text-amber-700">
                  ⚠️ Configure o token VITE_BLOB_READ_WRITE_TOKEN nas variáveis de ambiente do Vercel para usar o armazenamento prioritário.
                </p>
              </div>
            )}
            <ScrollArea className="h-[500px] w-full">
              <Table>
                <TableCaption>Lista de holerites cadastrados (mais recentes primeiro).</TableCaption>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-[160px]">Funcionário</TableHead>
                    <TableHead className="w-[100px]">Loja</TableHead>
                    <TableHead className="w-[120px]">Mês</TableHead>
                    <TableHead className="w-[100px]">Tipo</TableHead>
                    <TableHead className="w-[80px]">Upload</TableHead>
                    <TableHead className="w-[80px]">Ações</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {getFilteredPayslips().map(payslip => (
                    <TableRow key={payslip.id}>
                      <TableCell className="font-medium text-xs">{getEmployeeName(payslip.employee_id)}</TableCell>
                      <TableCell className="text-xs">{getStoreName(payslip.store_id)}</TableCell>
                      <TableCell className="text-xs">{payslip.month}</TableCell>
                      <TableCell>
                        <Badge variant="secondary" className="text-xs">
                          {getPayslipTypeLabel(payslip.type)}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-col gap-1">
                          <Badge variant={payslip.uploadType === 'file' ? 'default' : 'outline'} className="text-xs">
                            {payslip.uploadType === 'file' ? 'Arquivo' : 'Link'}
                          </Badge>
                          {payslip.storageProvider && (
                            <Badge variant={payslip.storageProvider === 'vercel' ? 'default' : 'secondary'} className="text-xs">
                              {payslip.storageProvider === 'vercel' ? 'Vercel' : 'Supabase'}
                            </Badge>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-col gap-1">
                          <Button 
                            variant="ghost" 
                            size="sm"
                            className="h-8 px-2"
                            asChild
                          >
                            <a href={payslip.pdf_link} target="_blank" rel="noopener noreferrer">
                              <Download className="h-3 w-3 mr-1" />
                              <span className="text-xs">Ver</span>
                            </a>
                          </Button>
                          <Button 
                            variant="ghost" 
                            size="sm"
                            className="h-8 px-2 text-destructive hover:text-destructive"
                            onClick={() => {
                              setPayslipToDelete(payslip);
                              setShowDeletePayslipAlert(true);
                            }}
                          >
                            <Trash2 className="h-3 w-3 mr-1" />
                            <span className="text-xs">Del</span>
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

        {/* Adicionar Novo Holerite */}
        <Card>
          <CardHeader>
            <CardTitle>Adicionar Novo Holerite</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="payslip-store">Loja</Label>
                <Select value={payslipStore} onValueChange={setPayslipStore}>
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
                <Label htmlFor="payslip-employee">Funcionário</Label>
                <Select 
                  value={payslipEmployee} 
                  onValueChange={setPayslipEmployee}
                  disabled={!payslipStore || getStoreEmployees().length === 0}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Selecione o funcionário" />
                  </SelectTrigger>
                  <SelectContent>
                    {getStoreEmployees().map(employee => (
                      <SelectItem key={employee.id} value={employee.id}>{employee.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {payslipStore && getStoreEmployees().length === 0 && (
                  <p className="text-sm text-amber-500">Esta loja não possui funcionários cadastrados.</p>
                )}
              </div>
              <div className="space-y-2">
                <Label htmlFor="payslip-month">Mês de Referência</Label>
                <Input 
                  id="payslip-month" 
                  type="month"
                  value={payslipMonth}
                  onChange={(e) => setPayslipMonth(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="payslip-type">Tipo</Label>
                <Select value={payslipType} onValueChange={setPayslipType}>
                  <SelectTrigger>
                    <SelectValue placeholder="Selecione o tipo" />
                  </SelectTrigger>
                  <SelectContent>
                    {payslipTypes.map(type => (
                      <SelectItem key={type.value} value={type.value}>{type.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <div className="flex items-center space-x-2 mb-2">
                  <Label>Tipo de Upload:</Label>
                  <div className="flex border rounded-md">
                    <Toggle
                      pressed={payslipUploadType === 'link'}
                      onPressedChange={() => setPayslipUploadType('link')}
                      className="flex-1 rounded-none"
                    >
                      <Link className="mr-1 h-4 w-4" />
                      Link
                    </Toggle>
                    <Toggle
                      pressed={payslipUploadType === 'file'}
                      onPressedChange={() => setPayslipUploadType('file')}
                      className="flex-1 rounded-none"
                    >
                      <Upload className="mr-1 h-4 w-4" />
                      Arquivo
                    </Toggle>
                  </div>
                </div>
                
                {payslipUploadType === 'link' ? (
                  <div className="space-y-2">
                    <Label htmlFor="payslip-link">Link do PDF</Label>
                    <Input 
                      id="payslip-link" 
                      placeholder="Link do Google Drive"
                      value={payslipLink}
                      onChange={(e) => setPayslipLink(e.target.value)}
                    />
                    <p className="text-xs text-muted-foreground">Compartilhe o arquivo no Google Drive e cole o link aqui.</p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <Label htmlFor="payslip-file">Arquivo PDF</Label>
                    <Input 
                      id="payslip-file" 
                      type="file"
                      accept=".pdf"
                      onChange={handleFileChange}
                    />
                    {payslipFile && (
                      <p className="text-xs text-green-600">Arquivo selecionado: {payslipFile.name}</p>
                    )}
                    {isVercelBlobConfigured() ? (
                      <p className="text-xs text-green-600">✓ Vercel Blob configurado (prioritário)</p>
                    ) : (
                      <p className="text-xs text-amber-600">Usando Supabase como fallback</p>
                    )}
                  </div>
                )}
              </div>
              <Button 
                onClick={handleAddPayslip}
                className="w-full"
                disabled={isUploading}
              >
                {isUploading ? 'Enviando...' : 'Adicionar Holerite'}
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Delete Payslip Alert Dialog */}
      <AlertDialog open={showDeletePayslipAlert} onOpenChange={setShowDeletePayslipAlert}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Confirmar exclusão</AlertDialogTitle>
            <AlertDialogDescription>
              Tem certeza que deseja excluir este holerite?
              Esta ação não pode ser desfeita.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction 
              onClick={confirmDeletePayslip}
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

export default PayslipManagement;
