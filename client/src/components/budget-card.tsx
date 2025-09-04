import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { MoreVertical, Plus, Pencil, Trash } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import type { Budget } from "@shared/schema";

interface BudgetCardProps {
  budget: Budget;
  onAddExpense: () => void;
  onAllocationChange: () => void;
}

export default function BudgetCard({ budget, onAddExpense, onAllocationChange }: BudgetCardProps) {
  const [allocationInput, setAllocationInput] = useState(String(Math.floor(parseFloat(budget.allocated))));
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [editForm, setEditForm] = useState({
    name: budget.name,
    limit: budget.limit
  });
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

  const updateBudgetMutation = useMutation({
    mutationFn: async (data: { name: string; limit: string }) => {
      await apiRequest('PATCH', `/api/budgets/${budget.id}`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/budgets'] });
      setEditDialogOpen(false);
      toast({
        title: "Success",
        description: "Budget updated successfully"
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to update budget",
        variant: "destructive"
      });
    }
  });

  const deleteBudgetMutation = useMutation({
    mutationFn: async () => {
      await apiRequest('DELETE', `/api/budgets/${budget.id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/budgets'] });
      queryClient.invalidateQueries({ queryKey: ['/api/dashboard/stats'] });
      setDeleteDialogOpen(false);
      toast({
        title: "Success",
        description: "Budget deleted successfully"
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to delete budget",
        variant: "destructive"
      });
    }
  });

  const handleAllocationUpdate = () => {
    if (allocationInput !== budget.allocated) {
      updateAllocationMutation.mutate(allocationInput);
    }
  };

  const handleEditSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    updateBudgetMutation.mutate(editForm);
  };

  const handleDelete = () => {
    deleteBudgetMutation.mutate();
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
    <div className="bg-card rounded-lg border border-border p-4 shadow-sm hover:shadow-md transition-shadow" data-testid={`card-budget-${budget.id}`}>
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center space-x-3">
          <div className="w-8 h-8 bg-primary/10 rounded-lg flex items-center justify-center text-sm">
            <i className={budget.icon + " text-primary"} />
          </div>
          <div>
            <h3 className="font-semibold text-sm text-foreground" data-testid={`text-budget-name-${budget.id}`}>{budget.name}</h3>
            <p className="text-xs text-muted-foreground capitalize" data-testid={`text-budget-type-${budget.id}`}>{budget.type}</p>
          </div>
        </div>
        <div className="flex items-center space-x-2">
          <span className={`px-2 py-1 ${statusColor} text-xs font-medium rounded-full`} data-testid={`status-${budget.id}`}>
            {statusText}
          </span>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="sm" data-testid={`button-budget-menu-${budget.id}`}>
                <MoreVertical className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={() => {
                setEditForm({ name: budget.name, limit: budget.limit });
                setEditDialogOpen(true);
              }}>
                <Pencil className="h-4 w-4 mr-2" />
                Edit Budget
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => setDeleteDialogOpen(true)}
                className="text-destructive"
              >
                <Trash className="h-4 w-4 mr-2" />
                Delete Budget
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      <div className="mb-3">
        <div className="flex items-center justify-between mb-2">
          <span className="text-sm text-muted-foreground">Allocated</span>
          <div className="flex items-center space-x-2">
            <Input
              type="number"
              value={allocationInput}
              onChange={(e) => setAllocationInput(e.target.value)}
              onBlur={handleAllocationUpdate}
              className="w-24 h-7 text-right text-xs px-2"
              step="1"
              min="0"
              data-testid={`input-allocation-${budget.id}`}
            />
            <span className="text-sm text-muted-foreground">
              / <span data-testid={`text-limit-${budget.id}`}>${Math.floor(limit)}</span>
            </span>
          </div>
        </div>
        <Progress 
          value={progressPercentage} 
          className="w-full h-1.5 mb-2"
          data-testid={`progress-${budget.id}`}
        />
        <div className="flex items-center justify-between mt-2">
          <span className="text-xs font-medium text-foreground">
            <span 
              className={remaining >= 0 ? "text-secondary" : "text-destructive"}
              data-testid={`text-remaining-${budget.id}`}
            >
              ${Math.floor(remaining)}
            </span> left
          </span>
          <span className="text-xs text-muted-foreground" data-testid={`text-spent-${budget.id}`}>
            Spent: ${Math.floor(spent)}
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

      {/* Edit Dialog */}
      <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Budget</DialogTitle>
            <DialogDescription>
              Make changes to your budget details.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleEditSubmit}>
            <div className="grid gap-4 py-4">
              <div className="grid gap-2">
                <Label htmlFor="edit-name">Name</Label>
                <Input
                  id="edit-name"
                  value={editForm.name}
                  onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                  required
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="edit-limit">Spending Limit</Label>
                <Input
                  id="edit-limit"
                  type="number"
                  step="0.01"
                  value={editForm.limit}
                  onChange={(e) => setEditForm({ ...editForm, limit: e.target.value })}
                  required
                />
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setEditDialogOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={updateBudgetMutation.isPending}>
                {updateBudgetMutation.isPending ? "Saving..." : "Save Changes"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Budget</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete "{budget.name}"? This action cannot be undone.
              All transactions associated with this budget will also be deleted.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteDialogOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={handleDelete}
              disabled={deleteBudgetMutation.isPending}
            >
              {deleteBudgetMutation.isPending ? "Deleting..." : "Delete Budget"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
