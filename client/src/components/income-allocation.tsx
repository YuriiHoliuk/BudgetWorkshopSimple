import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Plus, Info, PieChart, Banknote } from "lucide-react";
import { Button } from "@/components/ui/button";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import type { Budget } from "@shared/schema";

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

export default function IncomeAllocation({ onAddIncomeClick, onAllocationUpdated }: IncomeAllocationProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  const { data: stats } = useQuery<DashboardStats>({
    queryKey: ['/api/dashboard/stats']
  });
  
  const { data: budgets = [] } = useQuery<Budget[]>({
    queryKey: ['/api/budgets']
  });

  const updateAllocationMutation = useMutation({
    mutationFn: async ({ budgetId, amount }: { budgetId: string; amount: string }) => {
      await apiRequest('PATCH', `/api/budgets/${budgetId}/allocate`, {
        budgetId,
        amount
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/budgets'] });
      queryClient.invalidateQueries({ queryKey: ['/api/dashboard/stats'] });
    }
  });

  const handleAutoFillLastMonth = async () => {
    const available = parseFloat(stats?.availableToAllocate || '0');
    if (available <= 0) {
      toast({
        title: "No income available",
        description: "Add income before allocating to budgets",
        variant: "destructive"
      });
      return;
    }

    // For now, allocate based on current limits as a proxy for last month
    // In a real app, we'd fetch last month's allocation data
    const totalLimits = budgets.reduce((sum, b) => sum + parseFloat(b.limit), 0);
    if (totalLimits === 0) {
      toast({
        title: "No budget limits set",
        description: "Set budget limits before using auto-fill",
        variant: "destructive"
      });
      return;
    }

    try {
      for (const budget of budgets) {
        const ratio = parseFloat(budget.limit) / totalLimits;
        const allocation = Math.min(available * ratio, parseFloat(budget.limit));
        await updateAllocationMutation.mutateAsync({
          budgetId: budget.id,
          amount: allocation.toFixed(2)
        });
      }
      onAllocationUpdated();
      toast({
        title: "Success",
        description: "Budgets allocated based on limits"
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to allocate budgets",
        variant: "destructive"
      });
    }
  };

  const handleEqualDistribution = async () => {
    const available = parseFloat(stats?.availableToAllocate || '0');
    if (available <= 0) {
      toast({
        title: "No income available",
        description: "Add income before allocating to budgets",
        variant: "destructive"
      });
      return;
    }

    if (budgets.length === 0) {
      toast({
        title: "No budgets",
        description: "Create budgets before allocating",
        variant: "destructive"
      });
      return;
    }

    const amountPerBudget = available / budgets.length;
    
    try {
      for (const budget of budgets) {
        const allocation = Math.min(amountPerBudget, parseFloat(budget.limit));
        await updateAllocationMutation.mutateAsync({
          budgetId: budget.id,
          amount: allocation.toFixed(2)
        });
      }
      onAllocationUpdated();
      toast({
        title: "Success",
        description: "Income distributed equally across all budgets"
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to allocate budgets",
        variant: "destructive"
      });
    }
  };

  const handlePriorityFirst = async () => {
    const available = parseFloat(stats?.availableToAllocate || '0');
    if (available <= 0) {
      toast({
        title: "No income available",
        description: "Add income before allocating to budgets",
        variant: "destructive"
      });
      return;
    }

    // Priority order: monthly > yearly > one-time
    const priorityOrder = ['monthly', 'yearly', 'one-time'];
    const sortedBudgets = [...budgets].sort((a, b) => {
      const aIndex = priorityOrder.indexOf(a.type);
      const bIndex = priorityOrder.indexOf(b.type);
      return aIndex - bIndex;
    });

    let remainingAmount = available;
    
    try {
      for (const budget of sortedBudgets) {
        if (remainingAmount <= 0) break;
        
        const limit = parseFloat(budget.limit);
        const allocation = Math.min(remainingAmount, limit);
        
        await updateAllocationMutation.mutateAsync({
          budgetId: budget.id,
          amount: allocation.toFixed(2)
        });
        
        remainingAmount -= allocation;
      }
      onAllocationUpdated();
      toast({
        title: "Success",
        description: "Budgets allocated by priority (Monthly > Yearly > One-time)"
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to allocate budgets",
        variant: "destructive"
      });
    }
  };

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
              onClick={handleAutoFillLastMonth}
              disabled={updateAllocationMutation.isPending}
            >
              Auto-fill Last Month
            </Button>
            <Button 
              variant="outline" 
              size="sm"
              data-testid="button-equal-distribution"
              onClick={handleEqualDistribution}
              disabled={updateAllocationMutation.isPending}
            >
              Equal Distribution
            </Button>
            <Button 
              variant="outline" 
              size="sm"
              data-testid="button-priority-first"
              onClick={handlePriorityFirst}
              disabled={updateAllocationMutation.isPending}
            >
              Priority First
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
