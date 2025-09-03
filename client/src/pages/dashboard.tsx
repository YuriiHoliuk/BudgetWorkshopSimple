import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Wallet, Bell, Plus } from "lucide-react";
import IncomeAllocation from "@/components/income-allocation";
import BudgetCard from "@/components/budget-card";
import QuickAddExpense from "@/components/quick-add-expense";
import RecentTransactions from "@/components/recent-transactions";
import MonthlyOverview from "@/components/monthly-overview";
import CreateBudgetForm from "@/components/create-budget-form";
import ExpenseModal from "@/components/expense-modal";
import AllocationModal from "@/components/allocation-modal";
import type { Budget, Transaction } from "@shared/schema";

export default function Dashboard() {
  const [expenseModalOpen, setExpenseModalOpen] = useState(false);
  const [allocationModalOpen, setAllocationModalOpen] = useState(false);
  const [selectedBudget, setSelectedBudget] = useState<Budget | null>(null);

  const { data: budgets = [], isLoading: budgetsLoading, refetch: refetchBudgets } = useQuery<Budget[]>({
    queryKey: ['/api/budgets']
  });

  const { data: transactions = [], refetch: refetchTransactions } = useQuery<Transaction[]>({
    queryKey: ['/api/transactions']
  });

  const handleExpenseAdded = () => {
    refetchBudgets();
    refetchTransactions();
  };

  const handleBudgetCreated = () => {
    refetchBudgets();
  };

  const handleAllocationUpdated = () => {
    refetchBudgets();
  };

  const openExpenseModal = (budget?: Budget) => {
    setSelectedBudget(budget || null);
    setExpenseModalOpen(true);
  };

  if (budgetsLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="bg-card border-b border-border shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center space-x-4">
              <div className="flex items-center space-x-2">
                <Wallet className="text-primary text-2xl" />
                <h1 className="text-xl font-bold text-foreground">BudgetFlow</h1>
              </div>
              <nav className="hidden md:flex space-x-6">
                <a href="#" className="text-primary font-medium border-b-2 border-primary pb-1">Dashboard</a>
                <a href="#" className="text-muted-foreground hover:text-foreground transition-colors">Budgets</a>
                <a href="#" className="text-muted-foreground hover:text-foreground transition-colors">Transactions</a>
                <a href="#" className="text-muted-foreground hover:text-foreground transition-colors">Reports</a>
              </nav>
            </div>
            <div className="flex items-center space-x-4">
              <button className="p-2 text-muted-foreground hover:text-foreground transition-colors" data-testid="button-notifications">
                <Bell className="h-5 w-5" />
              </button>
              <div className="w-8 h-8 bg-primary rounded-full flex items-center justify-center">
                <span className="text-primary-foreground text-sm font-medium">JD</span>
              </div>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Income Allocation Section */}
        <IncomeAllocation
          onAddIncomeClick={() => setAllocationModalOpen(true)}
          onAllocationUpdated={handleAllocationUpdated}
        />

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Budgets List */}
          <div className="lg:col-span-2">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-semibold text-foreground">Active Budgets</h2>
              <button 
                className="bg-secondary text-secondary-foreground px-4 py-2 rounded-md hover:bg-secondary/90 transition-colors font-medium"
                data-testid="button-new-budget"
              >
                <Plus className="w-4 h-4 mr-2 inline" />
                New Budget
              </button>
            </div>

            <div className="space-y-4" data-testid="budgets-list">
              {budgets.length === 0 ? (
                <div className="bg-card rounded-lg border border-border p-8 text-center">
                  <p className="text-muted-foreground">No budgets created yet. Create your first budget to get started.</p>
                </div>
              ) : (
                budgets.map((budget) => (
                  <BudgetCard
                    key={budget.id}
                    budget={budget}
                    onAddExpense={() => openExpenseModal(budget)}
                    onAllocationChange={handleAllocationUpdated}
                    data-testid={`card-budget-${budget.id}`}
                  />
                ))
              )}
            </div>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            <QuickAddExpense 
              budgets={budgets}
              onExpenseAdded={handleExpenseAdded}
            />
            <RecentTransactions transactions={transactions} />
            <MonthlyOverview />
          </div>
        </div>

        {/* Create Budget Form */}
        <CreateBudgetForm onBudgetCreated={handleBudgetCreated} />
      </main>

      {/* Modals */}
      <ExpenseModal
        isOpen={expenseModalOpen}
        onClose={() => setExpenseModalOpen(false)}
        budgets={budgets}
        selectedBudget={selectedBudget}
        onExpenseAdded={handleExpenseAdded}
      />

      <AllocationModal
        isOpen={allocationModalOpen}
        onClose={() => setAllocationModalOpen(false)}
        budgets={budgets}
        onAllocationUpdated={handleAllocationUpdated}
      />
    </div>
  );
}
