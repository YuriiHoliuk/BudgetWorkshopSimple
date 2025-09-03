import { useQuery } from "@tanstack/react-query";

interface DashboardStats {
  totalIncome: string;
  totalAllocated: string;
  totalSpent: string;
  availableToAllocate: string;
  budgetHealth: string;
  budgetCount: number;
}

export default function MonthlyOverview() {
  const { data: stats } = useQuery<DashboardStats>({
    queryKey: ['/api/dashboard/stats']
  });

  const getHealthColor = (health: string) => {
    switch (health) {
      case 'good':
        return { bg: 'bg-secondary', text: 'text-secondary' };
      case 'warning':
        return { bg: 'bg-warning', text: 'text-warning' };
      case 'over':
        return { bg: 'bg-destructive', text: 'text-destructive' };
      default:
        return { bg: 'bg-muted-foreground', text: 'text-muted-foreground' };
    }
  };

  const healthColor = getHealthColor(stats?.budgetHealth || 'good');
  const healthText = stats?.budgetHealth === 'good' ? 'Good' : 
                    stats?.budgetHealth === 'warning' ? 'Warning' : 
                    stats?.budgetHealth === 'over' ? 'Needs Attention' : 'Unknown';

  return (
    <div className="bg-card rounded-lg border border-border p-6 shadow-sm" data-testid="monthly-overview">
      <h3 className="font-semibold text-foreground mb-4">Monthly Overview</h3>
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <span className="text-sm text-muted-foreground">Total Income</span>
          <span className="text-sm font-semibold text-secondary" data-testid="text-total-income">
            ${stats?.totalIncome || '0.00'}
          </span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-sm text-muted-foreground">Total Allocated</span>
          <span className="text-sm font-semibold text-foreground" data-testid="text-total-allocated">
            ${stats?.totalAllocated || '0.00'}
          </span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-sm text-muted-foreground">Total Spent</span>
          <span className="text-sm font-semibold text-destructive" data-testid="text-total-spent">
            ${stats?.totalSpent || '0.00'}
          </span>
        </div>
        <div className="border-t border-border pt-3">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-foreground">Budget Health</span>
            <div className="flex items-center space-x-2">
              <div className={`w-3 h-3 ${healthColor.bg} rounded-full`} />
              <span className={`text-sm font-medium ${healthColor.text}`} data-testid="text-budget-health">
                {healthText}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
