import { useQuery } from "@tanstack/react-query";
import { Plus, Info, PieChart, Banknote } from "lucide-react";
import { Button } from "@/components/ui/button";

interface IncomeAllocationProps {
  onAddIncomeClick: () => void;
  onAllocationUpdated: () => void;
}

interface DashboardStats {
  totalIncome: string;
  totalAllocated: string;
  totalSpent: string;
  availableToAllocate: string;
  budgetHealth: string;
  budgetCount: number;
}

export default function IncomeAllocation({ onAddIncomeClick }: IncomeAllocationProps) {
  const { data: stats } = useQuery<DashboardStats>({
    queryKey: ['/api/dashboard/stats']
  });

  return (
    <div className="mb-8" data-testid="income-allocation-section">
      <div className="bg-card rounded-lg border border-border p-6 shadow-sm">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-2xl font-semibold text-foreground">Income Allocation</h2>
            <p className="text-muted-foreground mt-1">Distribute your available income across budgets</p>
          </div>
          <Button 
            className="bg-primary text-primary-foreground hover:bg-primary/90"
            onClick={onAddIncomeClick}
            data-testid="button-add-income"
          >
            <Plus className="w-4 h-4 mr-2" />
            Add Income
          </Button>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
          <div className="bg-muted rounded-lg p-4" data-testid="card-available-income">
            <div className="flex items-center justify-between mb-2">
              <span className="text-muted-foreground text-sm">Available to Allocate</span>
              <Info className="h-4 w-4 text-muted-foreground" />
            </div>
            <p className="text-2xl font-bold text-foreground" data-testid="text-available-amount">
              ${stats?.availableToAllocate || '0.00'}
            </p>
          </div>
          <div className="bg-muted rounded-lg p-4" data-testid="card-total-allocated">
            <div className="flex items-center justify-between mb-2">
              <span className="text-muted-foreground text-sm">Total Allocated</span>
              <PieChart className="h-4 w-4 text-muted-foreground" />
            </div>
            <p className="text-2xl font-bold text-secondary" data-testid="text-allocated-amount">
              ${stats?.totalAllocated || '0.00'}
            </p>
          </div>
          <div className="bg-muted rounded-lg p-4" data-testid="card-monthly-income">
            <div className="flex items-center justify-between mb-2">
              <span className="text-muted-foreground text-sm">Monthly Income</span>
              <Banknote className="h-4 w-4 text-muted-foreground" />
            </div>
            <p className="text-2xl font-bold text-foreground" data-testid="text-income-amount">
              ${stats?.totalIncome || '0.00'}
            </p>
          </div>
        </div>

        {/* Quick Allocation */}
        <div className="border border-border rounded-lg p-4">
          <h3 className="font-medium text-foreground mb-3">Quick Allocate</h3>
          <div className="flex flex-wrap gap-2">
            <Button 
              variant="outline" 
              size="sm"
              data-testid="button-auto-fill"
            >
              Auto-fill Last Month
            </Button>
            <Button 
              variant="outline" 
              size="sm"
              data-testid="button-equal-distribution"
            >
              Equal Distribution
            </Button>
            <Button 
              variant="outline" 
              size="sm"
              data-testid="button-priority-first"
            >
              Priority First
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
