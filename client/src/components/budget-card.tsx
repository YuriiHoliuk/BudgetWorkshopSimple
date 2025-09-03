import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { MoreVertical, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import type { Budget } from "@shared/schema";

interface BudgetCardProps {
  budget: Budget;
  onAddExpense: () => void;
  onAllocationChange: () => void;
}

export default function BudgetCard({ budget, onAddExpense, onAllocationChange }: BudgetCardProps) {
  const [allocationInput, setAllocationInput] = useState(budget.allocated);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const updateAllocationMutation = useMutation({
    mutationFn: async (amount: string) => {
      await apiRequest('PATCH', `/api/budgets/${budget.id}/allocate`, {
        budgetId: budget.id,
        amount
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/budgets'] });
      queryClient.invalidateQueries({ queryKey: ['/api/dashboard/stats'] });
      onAllocationChange();
      toast({
        title: "Success",
        description: "Budget allocation updated successfully"
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to update budget allocation",
        variant: "destructive"
      });
    }
  });

  const handleAllocationUpdate = () => {
    if (allocationInput !== budget.allocated) {
      updateAllocationMutation.mutate(allocationInput);
    }
  };

  const spent = parseFloat(budget.spent);
  const allocated = parseFloat(budget.allocated);
  const limit = parseFloat(budget.limit);
  const remaining = allocated - spent;
  const progressPercentage = allocated > 0 ? Math.min((spent / allocated) * 100, 100) : 0;

  // Determine status
  let status = "inactive";
  let statusColor = "budget-status-inactive";
  let statusText = "No Activity";
  
  if (allocated > 0) {
    if (spent > allocated) {
      status = "over";
      statusColor = "budget-status-over";
      statusText = "Over Budget";
    } else if (spent > allocated * 0.8) {
      status = "warning";
      statusColor = "budget-status-warning";
      statusText = "Near Limit";
    } else {
      status = "good";
      statusColor = "budget-status-good";
      statusText = "On Track";
    }
  }

  const getProgressColor = () => {
    if (status === "over") return "bg-destructive";
    if (status === "warning") return "bg-warning";
    if (status === "good") return "bg-secondary";
    return "bg-muted-foreground";
  };

  const canAddExpense = allocated > 0 && remaining > 0;

  return (
    <div className="bg-card rounded-lg border border-border p-6 shadow-sm hover:shadow-md transition-shadow" data-testid={`card-budget-${budget.id}`}>
      <div className="flex items-start justify-between mb-4">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 bg-primary/10 rounded-lg flex items-center justify-center">
            <i className={budget.icon + " text-primary"} />
          </div>
          <div>
            <h3 className="font-semibold text-foreground" data-testid={`text-budget-name-${budget.id}`}>{budget.name}</h3>
            <p className="text-sm text-muted-foreground capitalize" data-testid={`text-budget-type-${budget.id}`}>{budget.type} Budget</p>
          </div>
        </div>
        <div className="flex items-center space-x-2">
          <span className={`px-2 py-1 ${statusColor} text-xs font-medium rounded-full`} data-testid={`status-${budget.id}`}>
            {statusText}
          </span>
          <Button variant="ghost" size="sm" data-testid={`button-budget-menu-${budget.id}`}>
            <MoreVertical className="h-4 w-4" />
          </Button>
        </div>
      </div>

      <div className="mb-4">
        <div className="flex items-center justify-between mb-2">
          <span className="text-sm text-muted-foreground">Allocated</span>
          <div className="flex items-center space-x-2">
            <Input
              type="number"
              value={allocationInput}
              onChange={(e) => setAllocationInput(e.target.value)}
              onBlur={handleAllocationUpdate}
              className="w-20 text-right text-sm"
              step="0.01"
              min="0"
              data-testid={`input-allocation-${budget.id}`}
            />
            <span className="text-sm text-muted-foreground">
              / <span data-testid={`text-limit-${budget.id}`}>${limit.toFixed(2)}</span>
            </span>
          </div>
        </div>
        <Progress 
          value={progressPercentage} 
          className="w-full h-2 mb-2"
          data-testid={`progress-${budget.id}`}
        />
        <div className="flex items-center justify-between mt-2">
          <span className="text-sm font-medium text-foreground">
            Remaining: 
            <span 
              className={remaining >= 0 ? "text-secondary ml-1" : "text-destructive ml-1"}
              data-testid={`text-remaining-${budget.id}`}
            >
              ${remaining.toFixed(2)}
            </span>
          </span>
          <span className="text-xs text-muted-foreground" data-testid={`text-spent-${budget.id}`}>
            Spent: ${spent.toFixed(2)}
          </span>
        </div>
      </div>

      <div className="flex items-center justify-between pt-2 border-t border-border">
        <Button
          variant="ghost"
          size="sm"
          onClick={onAddExpense}
          disabled={!canAddExpense}
          className={!canAddExpense ? "cursor-not-allowed" : "text-primary hover:text-primary/80"}
          data-testid={`button-add-expense-${budget.id}`}
        >
          <Plus className="w-4 h-4 mr-1" />
          Add Expense
        </Button>
        <span className="text-xs text-muted-foreground" data-testid={`text-last-updated-${budget.id}`}>
          Updated recently
        </span>
      </div>
    </div>
  );
}
