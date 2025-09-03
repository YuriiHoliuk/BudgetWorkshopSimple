import { Button } from "@/components/ui/button";
import { ShoppingCart, Car, Home, Gamepad2, TrendingUp } from "lucide-react";
import type { Transaction } from "@shared/schema";

interface RecentTransactionsProps {
  transactions: Transaction[];
}

const getTransactionIcon = (description: string) => {
  const desc = description.toLowerCase();
  if (desc.includes('grocery') || desc.includes('food') || desc.includes('restaurant')) {
    return <ShoppingCart className="w-4 h-4 text-muted-foreground" />;
  }
  if (desc.includes('gas') || desc.includes('transport') || desc.includes('uber')) {
    return <Car className="w-4 h-4 text-muted-foreground" />;
  }
  if (desc.includes('rent') || desc.includes('utilities') || desc.includes('housing')) {
    return <Home className="w-4 h-4 text-muted-foreground" />;
  }
  if (desc.includes('entertainment') || desc.includes('game') || desc.includes('movie')) {
    return <Gamepad2 className="w-4 h-4 text-muted-foreground" />;
  }
  if (desc.includes('paycheck') || desc.includes('salary') || desc.includes('income')) {
    return <TrendingUp className="w-4 h-4 text-muted-foreground" />;
  }
  return <ShoppingCart className="w-4 h-4 text-muted-foreground" />;
};

const formatDate = (date: string | Date) => {
  const transactionDate = new Date(date);
  const today = new Date();
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);

  if (transactionDate.toDateString() === today.toDateString()) {
    return "Today";
  } else if (transactionDate.toDateString() === yesterday.toDateString()) {
    return "Yesterday";
  } else {
    const diffTime = Math.abs(today.getTime() - transactionDate.getTime());
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    if (diffDays < 7) {
      return `${diffDays} days ago`;
    }
    return transactionDate.toLocaleDateString();
  }
};

export default function RecentTransactions({ transactions }: RecentTransactionsProps) {
  const recentTransactions = transactions.slice(0, 10);

  return (
    <div className="bg-card rounded-lg border border-border p-6 shadow-sm" data-testid="recent-transactions">
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-semibold text-foreground">Recent Transactions</h3>
        <Button variant="ghost" size="sm" data-testid="button-view-all-transactions">
          View All
        </Button>
      </div>
      <div className="space-y-3">
        {recentTransactions.length === 0 ? (
          <div className="text-center py-6">
            <p className="text-muted-foreground text-sm">No transactions yet</p>
          </div>
        ) : (
          recentTransactions.map((transaction) => (
            <div 
              key={transaction.id} 
              className="flex items-center justify-between py-2 border-b border-border last:border-b-0"
              data-testid={`transaction-${transaction.id}`}
            >
              <div className="flex items-center space-x-3">
                <div className="w-8 h-8 bg-muted rounded-full flex items-center justify-center">
                  {getTransactionIcon(transaction.description)}
                </div>
                <div>
                  <p className="text-sm font-medium text-foreground" data-testid={`text-transaction-description-${transaction.id}`}>
                    {transaction.description}
                  </p>
                  <p className="text-xs text-muted-foreground" data-testid={`text-transaction-budget-${transaction.id}`}>
                    {transaction.type === 'income' ? 'Income' : 'Expense'}
                  </p>
                </div>
              </div>
              <div className="text-right">
                <p 
                  className={`text-sm font-medium ${
                    transaction.type === 'income' ? 'text-secondary' : 'text-destructive'
                  }`}
                  data-testid={`text-transaction-amount-${transaction.id}`}
                >
                  {transaction.type === 'income' ? '+' : '-'}${parseFloat(transaction.amount).toFixed(2)}
                </p>
                <p className="text-xs text-muted-foreground" data-testid={`text-transaction-date-${transaction.id}`}>
                  {formatDate(transaction.date)}
                </p>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
