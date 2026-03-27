
import React from 'react';
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { LogOut } from "lucide-react";

interface HeaderProps {
  currentView: 'login' | 'admin' | 'employee';
  currentUser: any;
  getStoreName: (storeId: string) => string;
  onLogout: () => void;
  isMobile: boolean;
}

const Header = ({ currentView, currentUser, getStoreName, onLogout, isMobile }: HeaderProps) => {
  if (isMobile) {
    // Mobile header with grid layout
    return (
      <header className="bg-primary-600 text-white px-4 py-3 shadow-md">
        <div className="container mx-auto grid grid-cols-[auto_1fr_auto] md:flex md:justify-between md:items-center gap-2">
          {/* Logo */}
          <div className="col-span-1 flex items-center">
            <img 
              src="/logo.png" 
              alt="Arena Fit" 
              className="h-10 md:h-12"
              style={{
                width: "250px",
                height: "60px"
              }}
            />
          </div>

          {/* Títulos Mobile */}
          <div className="col-span-1 col-start-2 row-start-1 flex flex-col items-center justify-center md:hidden">
            <p className="text-xs text-white/80">
              {currentView === 'admin' ? 'Painel do Administrador' : 'Painel do Funcionário'}
            </p>
            {currentView === 'admin' && currentUser?.storeId && (
              <Badge variant="outline" className="bg-primary-700 text-white border-primary-400 mt-1 text-xs">
                {getStoreName(currentUser.storeId)}
              </Badge>
            )}
          </div>

          {/* Botão Sair */}
          <div className="col-span-1 col-start-3 flex items-center justify-end">
            <Button 
              variant="outline" 
              onClick={onLogout}
              className="bg-white text-primary-600 hover:bg-gray-100 px-2 py-1 md:px-4 md:py-2 text-xs md:text-base"
            >
              <LogOut className="h-3 w-3 md:h-4 md:w-4" />
              <span className="sr-only md:not-sr-only md:ml-2">Sair</span>
            </Button>
          </div>

          {/* Títulos Desktop */}
          <div className="hidden md:flex flex-col items-center flex-1 ml-4">
            <h1 className="text-xl font-bold">Portal do Funcionário</h1>
            <p className="text-xs text-white/80">
              {currentView === 'admin' ? 'Painel do Administrador' : 'Painel do Funcionário'}
            </p>
            {currentView === 'admin' && currentUser?.storeId && (
              <Badge variant="outline" className="bg-primary-700 text-white border-primary-400 mt-1">
                {getStoreName(currentUser.storeId)}
              </Badge>
            )}
          </div>
        </div>
      </header>
    );
  }

  // Original Desktop Header
  return (
    <header className="bg-primary-600 text-white px-6 py-4 shadow-md">
      <div className="container mx-auto flex justify-between items-center">
        <div className="flex items-center">
          <img 
            src="/logo.png" 
            alt="Arena Fit" 
            className="h-12 mr-4"
          />
          <div className="flex flex-col">
            <h1 className="text-xl font-bold">Portal do Funcionário</h1>
            <p className="text-xs text-white/80">
              {currentView === 'admin' ? 'Painel do Administrador' : 'Painel do Funcionário'}
            </p>
          </div>
        </div>
        <Button 
          variant="outline" 
          onClick={onLogout}
          className="bg-white text-primary-600 hover:bg-gray-100"
        >
          <LogOut className="mr-2 h-4 w-4" />
          Sair
        </Button>
      </div>
    </header>
  );
};

export default Header;
