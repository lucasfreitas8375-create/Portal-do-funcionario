
import { put, del, list } from '@vercel/blob';
import { toast } from "sonner";

// Vercel Blob configuration - using environment variable
const VERCEL_BLOB_TOKEN = import.meta.env.VITE_BLOB_READ_WRITE_TOKEN;

// Upload file to Vercel Blob
export const uploadFileToVercelBlob = async (file: File, employeeId: string, storeId: string): Promise<string> => {
  try {
    if (!VERCEL_BLOB_TOKEN) {
      throw new Error('Token do Vercel Blob não configurado');
    }

    // Create unique filename
    const fileName = `${Date.now()}_${file.name.replace(/\s+/g, '_')}`;
    const filePath = `payslips/${storeId}/${employeeId}/${fileName}`;
    
    console.log('Uploading to Vercel Blob:', filePath);
    
    // Upload to Vercel Blob
    const blob = await put(filePath, file, {
      access: 'public',
      token: VERCEL_BLOB_TOKEN,
    });
    
    console.log('Upload successful:', blob.url);
    return blob.url;
  } catch (error) {
    console.error("Error uploading to Vercel Blob:", error);
    toast.error(`Erro ao fazer upload: ${error.message || 'Erro desconhecido'}`);
    throw error;
  }
};

// Delete file from Vercel Blob
export const deleteFileFromVercelBlob = async (fileUrl: string): Promise<boolean> => {
  try {
    if (!VERCEL_BLOB_TOKEN) {
      console.error('Token do Vercel Blob não configurado');
      toast.error('Token do Vercel Blob não configurado');
      return false;
    }

    console.log('Starting deletion process for URL:', fileUrl);
    console.log('Using token:', VERCEL_BLOB_TOKEN ? 'Token is set' : 'Token is missing');
    
    // Use the full URL for deletion with Vercel Blob
    const result = await del(fileUrl, {
      token: VERCEL_BLOB_TOKEN,
    });
    
    console.log('Deletion result:', result);
    console.log('File deleted successfully from Vercel Blob');
    toast.success('Arquivo excluído com sucesso');
    return true;
  } catch (error) {
    console.error("Error deleting from Vercel Blob:", error);
    console.error("Error details:", {
      message: error.message,
      status: error.status,
      name: error.name,
      stack: error.stack
    });
    toast.error(`Erro ao excluir arquivo: ${error.message || 'Erro desconhecido'}`);
    return false;
  }
};

// List files in Vercel Blob
export const listFilesInVercelBlob = async (prefix?: string) => {
  try {
    if (!VERCEL_BLOB_TOKEN) {
      console.error('Token do Vercel Blob não configurado');
      return [];
    }

    const { blobs } = await list({
      prefix: prefix || 'payslips/',
      token: VERCEL_BLOB_TOKEN,
    });
    
    return blobs;
  } catch (error) {
    console.error("Error listing files in Vercel Blob:", error);
    return [];
  }
};

// Migration function to move files from Supabase to Vercel Blob
export const migrateFromSupabaseToVercelBlob = async (payslips: any[], supabase: any) => {
  const migratedPayslips = [];
  
  for (const payslip of payslips) {
    try {
      // Only migrate files uploaded to Supabase (not links)
      if (payslip.uploadType === 'file' && payslip.file_path && payslip.pdfLink?.includes('supabase')) {
        console.log(`Migrating payslip ${payslip.id}...`);
        
        // Download file from Supabase
        const { data: fileData, error } = await supabase.storage
          .from('payslips')
          .download(payslip.file_path);
        
        if (error) {
          console.error(`Error downloading ${payslip.file_path}:`, error);
          migratedPayslips.push(payslip);
          continue;
        }
        
        // Convert blob to File
        const file = new File([fileData], payslip.file_path.split('/').pop() || 'file.pdf', {
          type: 'application/pdf'
        });
        
        // Upload to Vercel Blob
        const newUrl = await uploadFileToVercelBlob(file, payslip.employeeId, payslip.storeId);
        
        // Update payslip data
        const updatedPayslip = {
          ...payslip,
          pdfLink: newUrl,
          file_path: newUrl, // Store the new URL
          migratedToVercelBlob: true
        };
        
        migratedPayslips.push(updatedPayslip);
        
        // Delete from Supabase after successful migration
        await supabase.storage
          .from('payslips')
          .remove([payslip.file_path]);
        
        console.log(`Successfully migrated payslip ${payslip.id}`);
      } else {
        // Keep non-file payslips as they are
        migratedPayslips.push(payslip);
      }
    } catch (error) {
      console.error(`Error migrating payslip ${payslip.id}:`, error);
      // Keep original payslip if migration fails
      migratedPayslips.push(payslip);
    }
  }
  
  return migratedPayslips;
};

// Check if Vercel Blob is configured
export const isVercelBlobConfigured = () => {
  return !!VERCEL_BLOB_TOKEN;
};
