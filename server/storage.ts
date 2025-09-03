import { type Budget, type InsertBudget, type Transaction, type InsertTransaction, type Income, type InsertIncome } from "@shared/schema";
import { randomUUID } from "crypto";

export interface IStorage {
  // Budget operations
  getBudgets(): Promise<Budget[]>;
  getBudget(id: string): Promise<Budget | undefined>;
  createBudget(budget: InsertBudget): Promise<Budget>;
  updateBudget(id: string, updates: Partial<Budget>): Promise<Budget | undefined>;
  deleteBudget(id: string): Promise<boolean>;

  // Transaction operations
  getTransactions(): Promise<Transaction[]>;
  getTransactionsByBudget(budgetId: string): Promise<Transaction[]>;
  createTransaction(transaction: InsertTransaction): Promise<Transaction>;
  deleteTransaction(id: string): Promise<boolean>;

  // Income operations
  getIncomes(): Promise<Income[]>;
  createIncome(income: InsertIncome): Promise<Income>;
  updateIncome(id: string, updates: Partial<Income>): Promise<Income | undefined>;
  deleteIncome(id: string): Promise<boolean>;
}

export class MemStorage implements IStorage {
  private budgets: Map<string, Budget>;
  private transactions: Map<string, Transaction>;
  private incomes: Map<string, Income>;

  constructor() {
    this.budgets = new Map();
    this.transactions = new Map();
    this.incomes = new Map();
  }

  // Budget operations
  async getBudgets(): Promise<Budget[]> {
    return Array.from(this.budgets.values());
  }

  async getBudget(id: string): Promise<Budget | undefined> {
    return this.budgets.get(id);
  }

  async createBudget(insertBudget: InsertBudget): Promise<Budget> {
    const id = randomUUID();
    const budget: Budget = {
      ...insertBudget,
      id,
      allocated: insertBudget.allocated || "0",
      spent: insertBudget.spent || "0",
      icon: insertBudget.icon || "fas fa-folder",
      createdAt: new Date(),
    };
    this.budgets.set(id, budget);
    return budget;
  }

  async updateBudget(id: string, updates: Partial<Budget>): Promise<Budget | undefined> {
    const budget = this.budgets.get(id);
    if (!budget) return undefined;

    const updatedBudget = { ...budget, ...updates };
    this.budgets.set(id, updatedBudget);
    return updatedBudget;
  }

  async deleteBudget(id: string): Promise<boolean> {
    return this.budgets.delete(id);
  }

  // Transaction operations
  async getTransactions(): Promise<Transaction[]> {
    return Array.from(this.transactions.values()).sort(
      (a, b) => b.createdAt.getTime() - a.createdAt.getTime()
    );
  }

  async getTransactionsByBudget(budgetId: string): Promise<Transaction[]> {
    return Array.from(this.transactions.values())
      .filter(t => t.budgetId === budgetId)
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  }

  async createTransaction(insertTransaction: InsertTransaction): Promise<Transaction> {
    const id = randomUUID();
    const transaction: Transaction = {
      ...insertTransaction,
      id,
      createdAt: new Date(),
    };
    this.transactions.set(id, transaction);

    // Update budget spent amount if it's an expense
    if (transaction.type === 'expense') {
      const budget = this.budgets.get(transaction.budgetId);
      if (budget) {
        const currentSpent = parseFloat(budget.spent);
        const transactionAmount = parseFloat(transaction.amount);
        const newSpent = (currentSpent + transactionAmount).toFixed(2);
        await this.updateBudget(transaction.budgetId, { spent: newSpent });
      }
    }

    return transaction;
  }

  async deleteTransaction(id: string): Promise<boolean> {
    const transaction = this.transactions.get(id);
    if (!transaction) return false;

    // Update budget spent amount if it's an expense
    if (transaction.type === 'expense') {
      const budget = this.budgets.get(transaction.budgetId);
      if (budget) {
        const currentSpent = parseFloat(budget.spent);
        const transactionAmount = parseFloat(transaction.amount);
        const newSpent = Math.max(0, currentSpent - transactionAmount).toFixed(2);
        await this.updateBudget(transaction.budgetId, { spent: newSpent });
      }
    }

    return this.transactions.delete(id);
  }

  // Income operations
  async getIncomes(): Promise<Income[]> {
    return Array.from(this.incomes.values()).sort(
      (a, b) => b.createdAt.getTime() - a.createdAt.getTime()
    );
  }

  async createIncome(insertIncome: InsertIncome): Promise<Income> {
    const id = randomUUID();
    const income: Income = {
      ...insertIncome,
      id,
      allocated: insertIncome.allocated || "0",
      createdAt: new Date(),
    };
    this.incomes.set(id, income);
    return income;
  }

  async updateIncome(id: string, updates: Partial<Income>): Promise<Income | undefined> {
    const income = this.incomes.get(id);
    if (!income) return undefined;

    const updatedIncome = { ...income, ...updates };
    this.incomes.set(id, updatedIncome);
    return updatedIncome;
  }

  async deleteIncome(id: string): Promise<boolean> {
    return this.incomes.delete(id);
  }
}

export const storage = new MemStorage();
