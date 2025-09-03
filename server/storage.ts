import { type Budget, type InsertBudget, type Transaction, type InsertTransaction, type Income, type InsertIncome, budgets, transactions, incomes } from "@shared/schema";
import { db } from "./db";
import { eq } from "drizzle-orm";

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

export class DatabaseStorage implements IStorage {
  // Budget operations
  async getBudgets(): Promise<Budget[]> {
    return await db.select().from(budgets);
  }

  async getBudget(id: string): Promise<Budget | undefined> {
    const [budget] = await db.select().from(budgets).where(eq(budgets.id, id));
    return budget || undefined;
  }

  async createBudget(insertBudget: InsertBudget): Promise<Budget> {
    const [budget] = await db
      .insert(budgets)
      .values(insertBudget)
      .returning();
    return budget;
  }

  async updateBudget(id: string, updates: Partial<Budget>): Promise<Budget | undefined> {
    const [budget] = await db
      .update(budgets)
      .set(updates)
      .where(eq(budgets.id, id))
      .returning();
    return budget || undefined;
  }

  async deleteBudget(id: string): Promise<boolean> {
    const result = await db.delete(budgets).where(eq(budgets.id, id));
    return (result.rowCount ?? 0) > 0;
  }

  // Transaction operations
  async getTransactions(): Promise<Transaction[]> {
    return await db.select().from(transactions).orderBy(transactions.createdAt);
  }

  async getTransactionsByBudget(budgetId: string): Promise<Transaction[]> {
    return await db
      .select()
      .from(transactions)
      .where(eq(transactions.budgetId, budgetId))
      .orderBy(transactions.createdAt);
  }

  async createTransaction(insertTransaction: InsertTransaction): Promise<Transaction> {
    const [transaction] = await db
      .insert(transactions)
      .values(insertTransaction)
      .returning();

    // Update budget spent amount if it's an expense
    if (transaction.type === 'expense') {
      const budget = await this.getBudget(transaction.budgetId);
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
    const [transaction] = await db.select().from(transactions).where(eq(transactions.id, id));
    if (!transaction) return false;

    // Update budget spent amount if it's an expense
    if (transaction.type === 'expense') {
      const budget = await this.getBudget(transaction.budgetId);
      if (budget) {
        const currentSpent = parseFloat(budget.spent);
        const transactionAmount = parseFloat(transaction.amount);
        const newSpent = Math.max(0, currentSpent - transactionAmount).toFixed(2);
        await this.updateBudget(transaction.budgetId, { spent: newSpent });
      }
    }

    const result = await db.delete(transactions).where(eq(transactions.id, id));
    return (result.rowCount ?? 0) > 0;
  }

  // Income operations
  async getIncomes(): Promise<Income[]> {
    return await db.select().from(incomes).orderBy(incomes.createdAt);
  }

  async createIncome(insertIncome: InsertIncome): Promise<Income> {
    const [income] = await db
      .insert(incomes)
      .values(insertIncome)
      .returning();
    return income;
  }

  async updateIncome(id: string, updates: Partial<Income>): Promise<Income | undefined> {
    const [income] = await db
      .update(incomes)
      .set(updates)
      .where(eq(incomes.id, id))
      .returning();
    return income || undefined;
  }

  async deleteIncome(id: string): Promise<boolean> {
    const result = await db.delete(incomes).where(eq(incomes.id, id));
    return (result.rowCount ?? 0) > 0;
  }
}

export const storage = new DatabaseStorage();
