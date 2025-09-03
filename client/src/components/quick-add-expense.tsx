import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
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
});

type ExpenseFormData = z.infer<typeof expenseSchema>;

interface QuickAddExpenseProps {
  budgets: Budget[];
  onExpenseAdded: () => void;
}

export default function QuickAddExpense({ budgets, onExpenseAdded }: QuickAddExpenseProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  const { register, handleSubmit, reset, setValue, watch, formState: { errors } } = useForm<ExpenseFormData>({
    resolver: zodResolver(expenseSchema),
  });

  const selectedBudgetId = watch("budgetId");

  const addExpenseMutation = useMutation({
    mutationFn: async (data: ExpenseFormData) => {
      await apiRequest('POST', '/api/transactions', {
        amount: data.amount,
        description: data.description,
        budgetId: data.budgetId,
        type: 'expense',
        date: new Date().toISOString()
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/budgets'] });
      queryClient.invalidateQueries({ queryKey: ['/api/transactions'] });
      queryClient.invalidateQueries({ queryKey: ['/api/dashboard/stats'] });
      onExpenseAdded();
      reset();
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
    const selectedBudget = budgets.find(b => b.id === data.budgetId);
    if (selectedBudget) {
      const spent = parseFloat(selectedBudget.spent);
      const allocated = parseFloat(selectedBudget.allocated);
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

  const availableBudgets = budgets.filter(budget => {
    const allocated = parseFloat(budget.allocated);
    const spent = parseFloat(budget.spent);
    return allocated > 0 && spent < allocated;
  });

  return (
    <div className="bg-card rounded-lg border border-border p-6 shadow-sm" data-testid="quick-add-expense">
      <h3 className="font-semibold text-foreground mb-4">Quick Add Expense</h3>
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div>
          <Label htmlFor="amount" className="block text-sm font-medium text-foreground mb-2">Amount</Label>
          <div className="relative">
            <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground">$</span>
            <Input
              {...register("amount")}
              type="number"
              className="pl-8"
              placeholder="0.00"
              step="0.01"
              data-testid="input-expense-amount"
            />
          </div>
          {errors.amount && <p className="text-destructive text-xs mt-1">{errors.amount.message}</p>}
        </div>

        <div>
          <Label htmlFor="description" className="block text-sm font-medium text-foreground mb-2">Description</Label>
          <Input
            {...register("description")}
            placeholder="Enter description..."
            data-testid="input-expense-description"
          />
          {errors.description && <p className="text-destructive text-xs mt-1">{errors.description.message}</p>}
        </div>

        <div>
          <Label htmlFor="budgetId" className="block text-sm font-medium text-foreground mb-2">Budget</Label>
          <Select onValueChange={(value) => setValue("budgetId", value)} value={selectedBudgetId}>
            <SelectTrigger data-testid="select-expense-budget">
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
                  return (
                    <SelectItem key={budget.id} value={budget.id} data-testid={`option-budget-${budget.id}`}>
                      {budget.name} (${remaining.toFixed(2)} remaining)
                    </SelectItem>
                  );
                })
              )}
            </SelectContent>
          </Select>
          {errors.budgetId && <p className="text-destructive text-xs mt-1">{errors.budgetId.message}</p>}
        </div>

        <Button
          type="submit"
          className="w-full bg-primary text-primary-foreground hover:bg-primary/90"
          disabled={addExpenseMutation.isPending || availableBudgets.length === 0}
          data-testid="button-add-expense-submit"
        >
          {addExpenseMutation.isPending ? "Adding..." : "Add Expense"}
        </Button>
      </form>
    </div>
  );
}
