import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

const budgetSchema = z.object({
  name: z.string().min(1, "Budget name is required"),
  type: z.enum(["monthly", "yearly", "one-time"], {
    required_error: "Budget type is required"
  }),
  limit: z.string().regex(/^\d+(\.\d{1,2})?$/, "Invalid amount format"),
  icon: z.string().optional().default("fas fa-folder")
});

type BudgetFormData = z.infer<typeof budgetSchema>;

interface CreateBudgetFormProps {
  onBudgetCreated: () => void;
}

const BUDGET_ICONS = [
  { value: "fas fa-home", label: "Housing", icon: "🏠" },
  { value: "fas fa-utensils", label: "Food & Dining", icon: "🍽️" },
  { value: "fas fa-car", label: "Transportation", icon: "🚗" },
  { value: "fas fa-gamepad", label: "Entertainment", icon: "🎮" },
  { value: "fas fa-shopping-cart", label: "Shopping", icon: "🛒" },
  { value: "fas fa-medkit", label: "Healthcare", icon: "⚕️" },
  { value: "fas fa-graduation-cap", label: "Education", icon: "🎓" },
  { value: "fas fa-plane", label: "Travel", icon: "✈️" },
  { value: "fas fa-piggy-bank", label: "Savings", icon: "🐷" },
  { value: "fas fa-folder", label: "Other", icon: "📁" }
];

export default function CreateBudgetForm({ onBudgetCreated }: CreateBudgetFormProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  const { register, handleSubmit, reset, control, watch, formState: { errors } } = useForm<BudgetFormData>({
    resolver: zodResolver(budgetSchema),
    defaultValues: {
      name: "",
      type: undefined as any,
      limit: "",
      icon: "fas fa-folder"
    },
    mode: "onSubmit"
  });

  const selectedType = watch("type");
  const selectedIcon = watch("icon");

  const createBudgetMutation = useMutation({
    mutationFn: async (data: BudgetFormData) => {
      await apiRequest('POST', '/api/budgets', {
        name: data.name,
        type: data.type,
        limit: data.limit,
        icon: data.icon,
        allocated: "0",
        spent: "0"
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/budgets'] });
      queryClient.invalidateQueries({ queryKey: ['/api/dashboard/stats'] });
      onBudgetCreated();
      reset();
      toast({
        title: "Success",
        description: "Budget created successfully"
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to create budget",
        variant: "destructive"
      });
    }
  });

  const onSubmit = (data: BudgetFormData) => {
    createBudgetMutation.mutate(data);
  };

  return (
    <div className="mb-8" data-testid="create-budget-form">
      <div className="bg-card rounded-lg border border-border p-6 shadow-sm">
        <h3 className="text-lg font-semibold text-foreground mb-4">Create New Budget</h3>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <Label htmlFor="name" className="block text-sm font-medium text-foreground mb-2">Budget Name</Label>
            <Input
              {...register("name")}
              placeholder="e.g., Vacation Fund"
              data-testid="input-budget-name"
            />
            <div className="h-4">
              {errors.name && <p className="text-destructive text-xs mt-1">{errors.name.message}</p>}
            </div>
          </div>

          <div>
            <Label htmlFor="type" className="block text-sm font-medium text-foreground mb-2">Budget Type</Label>
            <Controller
              name="type"
              control={control}
              render={({ field }) => (
                <Select onValueChange={field.onChange} value={field.value}>
                  <SelectTrigger data-testid="select-budget-type">
                    <SelectValue placeholder="Select type..." />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="monthly">Monthly</SelectItem>
                    <SelectItem value="yearly">Yearly</SelectItem>
                    <SelectItem value="one-time">One-time</SelectItem>
                  </SelectContent>
                </Select>
              )}
            />
            <div className="h-4">
              {errors.type && <p className="text-destructive text-xs mt-1">{errors.type.message}</p>}
            </div>
          </div>

          <div>
            <Label htmlFor="limit" className="block text-sm font-medium text-foreground mb-2">Spending Limit</Label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground">$</span>
              <Input
                {...register("limit")}
                type="number"
                className="pl-8"
                placeholder="0.00"
                step="0.01"
                data-testid="input-budget-limit"
              />
            </div>
            <div className="h-4">
              {errors.limit && <p className="text-destructive text-xs mt-1">{errors.limit.message}</p>}
            </div>
          </div>

          <div>
            <Label htmlFor="icon" className="block text-sm font-medium text-foreground mb-2">Category</Label>
            <Controller
              name="icon"
              control={control}
              render={({ field }) => (
                <Select onValueChange={field.onChange} value={field.value}>
                  <SelectTrigger data-testid="select-budget-icon">
                    <SelectValue placeholder="Select category...">
                      {field.value && (() => {
                        const selected = BUDGET_ICONS.find(i => i.value === field.value);
                        return selected ? (
                          <span className="flex items-center space-x-2">
                            <span>{selected.icon}</span>
                            <span>{selected.label}</span>
                          </span>
                        ) : null;
                      })()}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    {BUDGET_ICONS.map((iconOption) => (
                      <SelectItem key={iconOption.value} value={iconOption.value}>
                        <span className="flex items-center space-x-2">
                          <span>{iconOption.icon}</span>
                          <span>{iconOption.label}</span>
                        </span>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
          </div>
          </div>
          <div className="flex justify-end">
            <Button
              type="submit"
              className="bg-secondary text-secondary-foreground hover:bg-secondary/90"
              disabled={createBudgetMutation.isPending}
              data-testid="button-create-budget"
            >
              {createBudgetMutation.isPending ? (
                "Creating..."
              ) : (
                <>
                  <Plus className="w-4 h-4 mr-2" />
                  Create Budget
                </>
              )}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
