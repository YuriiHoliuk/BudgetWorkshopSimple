import { useState, useEffect } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { X } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import type { Budget } from "@shared/schema";

const expenseSchema = z.object({
  amount: z.string().regex(/^\d+(\.\d{1,2})?$/, "Invalid amount format"),
  description: z.string().min(1, "Description is required"),
  budgetId: z.string().min(1, "Budget selection is required"),
  date: z.string().optional()
});

type ExpenseFormData = z.infer<typeof expenseSchema>;

interface ExpenseModalProps {
  isOpen: boolean;
  onClose: () => void;
  budgets: Budget[];
  selectedBudget: Budget | null;
  onExpenseAdded: () => void;
}

export default function ExpenseModal({ 
  isOpen, 
  onClose, 
  budgets, 
  selectedBudget, 
  onExpenseAdded 
}: ExpenseModalProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { register, handleSubmit, reset, setValue, watch, formState: { errors } } = useForm<ExpenseFormData>({
    resolver: zodResolver(expenseSchema),
  });

  const selectedBudgetId = watch("budgetId");

  useEffect(() => {
    if (isOpen && selectedBudget) {
      setValue("budgetId", selectedBudget.id);
    }
    if (isOpen) {
      const today = new Date().toISOString().split('T')[0];
      setValue("date", today);
    }
  }, [isOpen, selectedBudget, setValue]);

  const addExpenseMutation = useMutation({
    mutationFn: async (data: ExpenseFormData) => {
      const expenseDate = data.date ? new Date(data.date) : new Date();
      await apiRequest('POST', '/api/transactions', {
        amount: data.amount,
        description: data.description,
        budgetId: data.budgetId,
        type: 'expense',
        date: expenseDate.toISOString()
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/budgets'] });
      queryClient.invalidateQueries({ queryKey: ['/api/transactions'] });
      queryClient.invalidateQueries({ queryKey: ['/api/dashboard/stats'] });
      onExpenseAdded();
      reset();
      onClose();
      toast({
        title: "Success",
        description: "Expense added successfully"
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to add expense",
        variant: "destructive"
      });
    }
  });

  const onSubmit = (data: ExpenseFormData) => {
    // Validate budget has sufficient funds
    const budget = budgets.find(b => b.id === data.budgetId);
    if (budget) {
      const spent = parseFloat(budget.spent);
      const allocated = parseFloat(budget.allocated);
      const amount = parseFloat(data.amount);
      const remaining = allocated - spent;
      
      if (amount > remaining) {
        toast({
          title: "Insufficient Budget",
          description: `Only $${remaining.toFixed(2)} available in this budget`,
          variant: "destructive"
        });
        return;
      }
    }
    
    addExpenseMutation.mutate(data);
  };

  const handleClose = () => {
    reset();
    onClose();
  };

  const availableBudgets = budgets.filter(budget => {
    const allocated = parseFloat(budget.allocated);
    const spent = parseFloat(budget.spent);
    return allocated > 0 && spent < allocated;
  });

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="max-w-md" data-testid="expense-modal">
        <DialogHeader>
          <DialogTitle className="flex items-center justify-between">
            Add Expense
            <Button variant="ghost" size="sm" onClick={handleClose} data-testid="button-close-expense-modal">
              <X className="h-4 w-4" />
            </Button>
          </DialogTitle>
        </DialogHeader>
        
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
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
                data-testid="input-modal-expense-amount"
              />
            </div>
            {errors.amount && <p className="text-destructive text-xs mt-1">{errors.amount.message}</p>}
          </div>

          <div>
            <Label htmlFor="description" className="block text-sm font-medium text-foreground mb-2">Description *</Label>
            <Input
              {...register("description")}
              placeholder="What did you spend on?"
              data-testid="input-modal-expense-description"
            />
            {errors.description && <p className="text-destructive text-xs mt-1">{errors.description.message}</p>}
          </div>

          <div>
            <Label htmlFor="budgetId" className="block text-sm font-medium text-foreground mb-2">Budget Category *</Label>
            <Select onValueChange={(value) => setValue("budgetId", value)} value={selectedBudgetId}>
              <SelectTrigger data-testid="select-modal-expense-budget">
                <SelectValue placeholder="Select budget..." />
              </SelectTrigger>
              <SelectContent>
                {availableBudgets.length === 0 ? (
                  <SelectItem value="none" disabled>No budgets with available funds</SelectItem>
                ) : (
                  availableBudgets.map((budget) => {
                    const spent = parseFloat(budget.spent);
                    const allocated = parseFloat(budget.allocated);
                    const remaining = allocated - spent;
                    const isOverBudget = spent >= allocated;
                    
                    return (
                      <SelectItem 
                        key={budget.id} 
                        value={budget.id}
                        disabled={isOverBudget}
                        data-testid={`option-modal-budget-${budget.id}`}
                      >
                        {budget.name} ({
                          isOverBudget 
                            ? `Over budget by $${(spent - allocated).toFixed(2)}` 
                            : `$${remaining.toFixed(2)} remaining`
                        })
                      </SelectItem>
                    );
                  })
                )}
              </SelectContent>
            </Select>
            {errors.budgetId && <p className="text-destructive text-xs mt-1">{errors.budgetId.message}</p>}
          </div>

          <div>
            <Label htmlFor="date" className="block text-sm font-medium text-foreground mb-2">Date</Label>
            <Input
              {...register("date")}
              type="date"
              data-testid="input-modal-expense-date"
            />
          </div>

          <div className="flex space-x-3 pt-4">
            <Button 
              type="button" 
              variant="outline" 
              className="flex-1" 
              onClick={handleClose}
              data-testid="button-modal-cancel"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              className="flex-1 bg-primary text-primary-foreground hover:bg-primary/90"
              disabled={addExpenseMutation.isPending || availableBudgets.length === 0}
              data-testid="button-modal-add-expense"
            >
              {addExpenseMutation.isPending ? "Adding..." : "Add Expense"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
