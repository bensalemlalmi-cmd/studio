import Link from 'next/link';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { Building, Package, BarChart, History, FileText, ArrowLeft, PlusCircle } from 'lucide-react';
import { Button } from '../ui/button';
import { ItemFormDialog } from '../inventory/item-form';

interface DashboardSidebarProps {
  warehouseName: string;
  userRole: 'Admin' | 'Employé';
}

export function DashboardSidebar({ warehouseName, userRole }: DashboardSidebarProps) {
  return (
    <aside className="hidden border-r bg-background sm:flex sm:flex-col">
       <TooltipProvider>
      <nav className="flex flex-col items-center gap-4 px-2 py-4">
        <Link
          href="/"
          className="group flex h-9 w-9 shrink-0 items-center justify-center gap-2 rounded-full bg-primary text-lg font-semibold text-primary-foreground md:h-8 md:w-8 md:text-base"
        >
          <Building className="h-4 w-4 transition-all group-hover:scale-110" />
          <span className="sr-only">DTP Inventory</span>
        </Link>
        <Tooltip>
          <TooltipTrigger asChild>
            <ItemFormDialog warehouseName={warehouseName}>
              <Button variant="outline" size="icon" className="h-9 w-9 bg-accent text-accent-foreground hover:bg-accent/90 hover:text-accent-foreground">
                <PlusCircle className="h-5 w-5" />
                <span className="sr-only">Add Item</span>
              </Button>
            </ItemFormDialog>
          </TooltipTrigger>
          <TooltipContent side="right">Add Item</TooltipContent>
        </Tooltip>
        <Tooltip>
          <TooltipTrigger asChild>
            <Link
              href="#"
              className="flex h-9 w-9 items-center justify-center rounded-lg bg-accent text-accent-foreground transition-colors hover:text-foreground md:h-8 md:w-8"
            >
              <Package className="h-5 w-5" />
              <span className="sr-only">Inventory</span>
            </Link>
          </TooltipTrigger>
          <TooltipContent side="right">Inventory</TooltipContent>
        </Tooltip>
        <Tooltip>
          <TooltipTrigger asChild>
            <Link
              href="#"
              className="flex h-9 w-9 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:text-foreground md:h-8 md:w-8"
            >
              <FileText className="h-5 w-5" />
              <span className="sr-only">Bon de Sortie</span>
            </Link>
          </TooltipTrigger>
          <TooltipContent side="right">Bon de Sortie</TooltipContent>
        </Tooltip>
        <Tooltip>
          <TooltipTrigger asChild>
            <Link
              href="#"
              className="flex h-9 w-9 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:text-foreground md:h-8 md:w-8"
            >
              <History className="h-5 w-5" />
              <span className="sr-only">History</span>
            </Link>
          </TooltipTrigger>
          <TooltipContent side="right">History</TooltipContent>
        </Tooltip>
        <Tooltip>
          <TooltipTrigger asChild>
            <Link
              href="#"
              className="flex h-9 w-9 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:text-foreground md:h-8 md:w-8"
            >
              <BarChart className="h-5 w-5" />
              <span className="sr-only">Statistics</span>
            </Link>
          </TooltipTrigger>
          <TooltipContent side="right">Statistics</TooltipContent>
        </Tooltip>
      </nav>
      {userRole === 'Admin' && (
        <nav className="mt-auto flex flex-col items-center gap-4 px-2 py-4">
          <Tooltip>
            <TooltipTrigger asChild>
              <Link
                href="/"
                className="flex h-9 w-9 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:text-foreground md:h-8 md:w-8"
              >
                <ArrowLeft className="h-5 w-5" />
                <span className="sr-only">Back to Admin</span>
              </Link>
            </TooltipTrigger>
            <TooltipContent side="right">Back to Admin</TooltipContent>
          </Tooltip>
        </nav>
      )}
       </TooltipProvider>
    </aside>
  );
}
