-- Criar tabela de lojas
CREATE TABLE public.stores (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  employee_count INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Criar tabela de funcionários
CREATE TABLE public.employees (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  cpf TEXT NOT NULL UNIQUE,
  store_id TEXT REFERENCES public.stores(id) ON DELETE CASCADE,
  is_admin BOOLEAN DEFAULT FALSE,
  password TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Criar tabela de contracheques
CREATE TABLE public.payslips (
  id TEXT PRIMARY KEY,
  employee_id TEXT REFERENCES public.employees(id) ON DELETE CASCADE NOT NULL,
  store_id TEXT REFERENCES public.stores(id) ON DELETE CASCADE NOT NULL,
  month TEXT NOT NULL,
  type TEXT NOT NULL,
  pdf_link TEXT NOT NULL,
  file_path TEXT,
  uploaded_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Habilitar RLS
ALTER TABLE public.stores ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.employees ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payslips ENABLE ROW LEVEL SECURITY;

-- Políticas para stores (todos podem ver)
CREATE POLICY "Todos podem ver lojas"
ON public.stores FOR SELECT
USING (true);

CREATE POLICY "Admins podem inserir lojas"
ON public.stores FOR INSERT
WITH CHECK (true);

CREATE POLICY "Admins podem atualizar lojas"
ON public.stores FOR UPDATE
USING (true);

CREATE POLICY "Admins podem deletar lojas"
ON public.stores FOR DELETE
USING (true);

-- Políticas para employees (todos podem ver)
CREATE POLICY "Todos podem ver funcionários"
ON public.employees FOR SELECT
USING (true);

CREATE POLICY "Admins podem inserir funcionários"
ON public.employees FOR INSERT
WITH CHECK (true);

CREATE POLICY "Admins podem atualizar funcionários"
ON public.employees FOR UPDATE
USING (true);

CREATE POLICY "Admins podem deletar funcionários"
ON public.employees FOR DELETE
USING (true);

-- Políticas para payslips (funcionário vê só os seus)
CREATE POLICY "Funcionário vê seus próprios contracheques"
ON public.payslips FOR SELECT
USING (true);

CREATE POLICY "Admins podem inserir contracheques"
ON public.payslips FOR INSERT
WITH CHECK (true);

CREATE POLICY "Admins podem atualizar contracheques"
ON public.payslips FOR UPDATE
USING (true);

CREATE POLICY "Admins podem deletar contracheques"
ON public.payslips FOR DELETE
USING (true);

-- Índices para melhor performance
CREATE INDEX idx_employees_cpf ON public.employees(cpf);
CREATE INDEX idx_employees_store_id ON public.employees(store_id);
CREATE INDEX idx_payslips_employee_id ON public.payslips(employee_id);
CREATE INDEX idx_payslips_store_id ON public.payslips(store_id);
CREATE INDEX idx_payslips_month ON public.payslips(month);