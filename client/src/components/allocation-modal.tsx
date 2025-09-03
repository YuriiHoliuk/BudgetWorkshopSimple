import { useState, useEffect } from "react";
import { useMutation, useQueryClient, useQuery } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { X } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import type { Budget, Income } from "@shared/schema";

const incomeSchema = z.object({
  amount: z.string().regex(/^\d+(\.\d{1,2})?$/, "Invalid amount format"),
  description: z.string().min(1, "Description is required"),
  date: z.string().min(1, "Date is required")
});

type IncomeFormData = z.infer<typeof incomeSchema>;
type AllocationData = Record<string, string>;

interface AllocationModalProps {
  isOpen: boolean;
  onClose: () => void;
  budgets: Budget[];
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

export default function AllocationModal({ 
  isOpen, 
  onClose, 
  budgets, 
  onAllocationUpdated 
}: AllocationModalProps) {
  const [allocations, setAllocations] = useState<AllocationData>({});
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: stats } = useQuery<DashboardStats>({
    queryKey: ['/api/dashboard/stats']
  });

  const { register, handleSubmit, reset, setValue, formState: { errors } } = useForm<IncomeFormData>({
    resolver: zodResolver(incomeSchema),
  });

  useEffect(() => {
    if (isOpen) {
      const today = new Date().toISOString().split('T')[0];
      setValue("date", today);
      // Reset allocations when modal opens
      setAllocations({});
    }
  }, [isOpen, setValue]);

  const addIncomeMutation = useMutation({
    mutationFn: async (data: IncomeFormData) => {
      const incomeDate = data.date ? new Date(data.date) : new Date();
      await apiRequest('POST', '/api/incomes', {
        amount: data.amount,
        description: data.description,
        date: incomeDate.toISOString(),
        allocated: "0"
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/incomes'] });
      queryClient.invalidateQueries({ queryKey: ['/api/dashboard/stats'] });
      onAllocationUpdated();
      reset();
      toast({
        title: "Success",
        description: "Income added successfully"
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to add income",
        variant: "destructive"
      });
    }
  });

  const updateAllocationsMutation = useMutation({
    mutationFn: async () => {
      const promises = Object.entries(allocations)
        .filter(([_, amount]) => amount && parseFloat(amount) > 0)
        .map(([budgetId, amount]) =>
          apiRequest('PATCH', `/api/budgets/${budgetId}/allocate`, {
            budgetId,
            amount
          })
        );
      await Promise.all(promises);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/budgets'] });
      queryClient.invalidateQueries({ queryKey: ['/api/dashboard/stats'] });
      onAllocationUpdated();
      setAllocations({});
      toast({
        title: "Success",
        description: "Budget allocations updated successfully"
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to update budget allocations",
        variant: "destructive"
      });
    }
  });

  const onSubmitIncome = (data: IncomeFormData) => {
    addIncomeMutation.mutate(data);
  };

  const handleAllocationChange = (budgetId: string, amount: string) => {
    setAllocations(prev => ({
      ...prev,
      [budgetId]: amount
    }));
  };

  const handleMaxAllocation = (budgetId: string) => {
    const budget = budgets.find(b => b.id === budgetId);
    if (budget) {
      const currentAllocated = parseFloat(budget.allocated);
      const budgetLimit = parseFloat(budget.limit);
      const maxAllocation = budgetLimit - currentAllocated;
      const availableAmount = parseFloat(stats?.availableToAllocate || "0");
      
      const allocation = Math.min(maxAllocation, availableAmount);
      handleAllocationChange(budgetId, allocation.toFixed(2));
    }
  };

  const handleSaveAllocations = () => {
    const totalAllocation = Object.values(allocations)
      .reduce((sum, amount) => sum + (amount ? parseFloat(amount) : 0), 0);
    
    const availableAmount = parseFloat(stats?.availableToAllocate || "0");
    
    if (totalAllocation > availableAmount) {
      toast({
        title: "Insufficient Funds",
        description: `You can only allocate up to $${availableAmount.toFixed(2)}`,
        variant: "destructive"
      });
      return;
    }
    
    updateAllocationsMutation.mutate();
  };

  const handleClose = () => {
    reset();
    setAllocations({});
    onClose();
  };

  const totalAllocationAmount = Object.values(allocations)
    .reduce((sum, amount) => sum + (amount ? parseFloat(amount) : 0), 0);

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto" data-testid="allocation-modal">
        <DialogHeader>
          <DialogTitle className="flex items-center justify-between">
            Manage Income & Allocation
            <Button variant="ghost" size="sm" onClick={handleClose} data-testid="button-close-allocation-modal">
              <X className="h-4 w-4" />
            </Button>
          </DialogTitle>
        </DialogHeader>
        
        {/* Add Income Section */}
        <div className="mb-6">
          <h3 className="text-lg font-semibold text-foreground mb-4">Add New Income</h3>
          <form onSubmit={handleSubmit(onSubmitIncome)} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <Label htmlFor="amount" className="block text-sm font-medium text-foreground mb-2">Amount *</Label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground">$</span>
                  <Input
                    {...register("amount")}
                    type="number"
                    className="pl-8"
                    placeholder="0.00"
                    step="0.01"
                    data-testid="input-income-amount"
                  />
                </div>
                {errors.amount && <p className="text-destructive text-xs mt-1">{errors.amount.message}</p>}
              </div>

              <div>
                <Label htmlFor="description" className="block text-sm font-medium text-foreground mb-2">Description *</Label>
                <Input
                  {...register("description")}
                  placeholder="e.g., Salary, Freelance"
                  data-testid="input-income-description"
                />
                {errors.description && <p className="text-destructive text-xs mt-1">{errors.description.message}</p>}
              </div>

              <div>
                <Label htmlFor="date" className="block text-sm font-medium text-foreground mb-2">Date *</Label>
                <Input
                  {...register("date")}
                  type="date"
                  data-testid="input-income-date"
                />
                {errors.date && <p className="text-destructive text-xs mt-1">{errors.date.message}</p>}
              </div>
            </div>

            <Button
              type="submit"
              className="bg-secondary text-secondary-foreground hover:bg-secondary/90"
              disabled={addIncomeMutation.isPending}
              data-testid="button-add-income-submit"
            >
              {addIncomeMutation.isPending ? "Adding..." : "Add Income"}
            </Button>
          </form>
        </div>

        {/* Available to Allocate */}
        <div className="mb-6 p-4 bg-accent rounded-lg" data-testid="allocation-summary">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-accent-foreground">Available to Allocate</span>
            <span className="text-xl font-bold text-primary">
              ${stats?.availableToAllocate || '0.00'}
            </span>
          </div>
          {totalAllocationAmount > 0 && (
            <div className="mt-2 text-sm text-muted-foreground">
              Allocating: ${totalAllocationAmount.toFixed(2)}
            </div>
          )}
        </div>

        {/* Budget Allocations */}
        <div className="space-y-4 mb-6">
          <h3 className="text-lg font-semibold text-foreground">Allocate to Budgets</h3>
          {budgets.length === 0 ? (
            <div className="text-center py-6">
              <p className="text-muted-foreground">No budgets available. Create a budget first.</p>
            </div>
          ) : (
            budgets.map((budget) => {
              const currentAllocated = parseFloat(budget.allocated);
              const budgetLimit = parseFloat(budget.limit);
              const maxAllocation = budgetLimit - currentAllocated;

              return (
                <div 
                  key={budget.id} 
                  className="flex items-center justify-between p-4 border border-border rounded-lg"
                  data-testid={`allocation-row-${budget.id}`}
                >
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 bg-primary/10 rounded-lg flex items-center justify-center">
                      <i className={budget.icon + " text-primary"} />
                    </div>
                    <div>
                      <h4 className="font-medium text-foreground">{budget.name}</h4>
                      <p className="text-xs text-muted-foreground">
                        Current: ${currentAllocated.toFixed(2)} | Goal: ${budgetLimit.toFixed(2)}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center space-x-3">
                    <div className="relative w-24">
                      <span className="absolute left-2 top-1/2 transform -translate-y-1/2 text-muted-foreground text-xs">$</span>
                      <Input
                        type="number"
                        value={allocations[budget.id] || ""}
                        onChange={(e) => handleAllocationChange(budget.id, e.target.value)}
                        className="pl-6 text-sm"
                        placeholder="0.00"
                        step="0.01"
                        min="0"
                        max={maxAllocation}
                        data-testid={`input-allocation-${budget.id}`}
                      />
                    </div>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => handleMaxAllocation(budget.id)}
                      disabled={maxAllocation <= 0}
                      data-testid={`button-max-allocation-${budget.id}`}
                    >
                      Max
                    </Button>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Action Buttons */}
        <div className="flex space-x-3 pt-4 border-t border-border">
          <Button 
            type="button" 
            variant="outline" 
            className="flex-1" 
            onClick={handleClose}
            data-testid="button-allocation-cancel"
          >
            Cancel
          </Button>
          <Button
            type="button"
            className="flex-1 bg-secondary text-secondary-foreground hover:bg-secondary/90"
            onClick={handleSaveAllocations}
            disabled={updateAllocationsMutation.isPending || totalAllocationAmount === 0}
            data-testid="button-save-allocations"
          >
            {updateAllocationsMutation.isPending ? "Saving..." : "Save Allocations"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
