import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertBudgetSchema, insertTransactionSchema, insertIncomeSchema, updateBudgetAllocationSchema } from "@shared/schema";
import { z } from "zod";

export async function registerRoutes(app: Express): Promise<Server> {
  // Budget routes
  app.get("/api/budgets", async (req, res) => {
    try {
      const budgets = await storage.getBudgets();
      res.json(budgets);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch budgets" });
    }
  });

  app.post("/api/budgets", async (req, res) => {
    try {
      const validatedData = insertBudgetSchema.parse(req.body);
      const budget = await storage.createBudget(validatedData);
      res.status(201).json(budget);
    } catch (error) {
      console.error('Budget creation error:', error);
      if (error instanceof z.ZodError) {
        res.status(400).json({ message: "Invalid budget data", errors: error.errors });
      } else {
        res.status(500).json({ message: "Failed to create budget" });
      }
    }
  });

  app.patch("/api/budgets/:id/allocate", async (req, res) => {
    try {
      const { id } = req.params;
      const { amount } = updateBudgetAllocationSchema.parse(req.body);
      
      const budget = await storage.updateBudget(id, { allocated: amount });
      if (!budget) {
        return res.status(404).json({ message: "Budget not found" });
      }
      
      res.json(budget);
    } catch (error) {
      if (error instanceof z.ZodError) {
        res.status(400).json({ message: "Invalid allocation data", errors: error.errors });
      } else {
        res.status(500).json({ message: "Failed to update budget allocation" });
      }
    }
  });

  app.delete("/api/budgets/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const deleted = await storage.deleteBudget(id);
      if (!deleted) {
        return res.status(404).json({ message: "Budget not found" });
      }
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ message: "Failed to delete budget" });
    }
  });

  // Transaction routes
  app.get("/api/transactions", async (req, res) => {
    try {
      const transactions = await storage.getTransactions();
      res.json(transactions);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch transactions" });
    }
  });

  app.post("/api/transactions", async (req, res) => {
    try {
      const validatedData = insertTransactionSchema.parse(req.body);
      
      // Check if budget has sufficient funds for expenses
      if (validatedData.type === 'expense') {
        const budget = await storage.getBudget(validatedData.budgetId);
        if (!budget) {
          return res.status(404).json({ message: "Budget not found" });
        }
        
        const currentSpent = parseFloat(budget.spent);
        const allocated = parseFloat(budget.allocated);
        const transactionAmount = parseFloat(validatedData.amount);
        
        if (currentSpent + transactionAmount > allocated) {
          return res.status(400).json({ 
            message: "Insufficient budget allocation",
            available: (allocated - currentSpent).toFixed(2),
            requested: transactionAmount.toFixed(2)
          });
        }
      }
      
      const transaction = await storage.createTransaction(validatedData);
      res.status(201).json(transaction);
    } catch (error) {
      if (error instanceof z.ZodError) {
        res.status(400).json({ message: "Invalid transaction data", errors: error.errors });
      } else {
        res.status(500).json({ message: "Failed to create transaction" });
      }
    }
  });

  app.delete("/api/transactions/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const deleted = await storage.deleteTransaction(id);
      if (!deleted) {
        return res.status(404).json({ message: "Transaction not found" });
      }
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ message: "Failed to delete transaction" });
    }
  });

  // Income routes
  app.get("/api/incomes", async (req, res) => {
    try {
      const incomes = await storage.getIncomes();
      res.json(incomes);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch incomes" });
    }
  });

  app.post("/api/incomes", async (req, res) => {
    try {
      console.log('Income request body:', req.body);
      const validatedData = insertIncomeSchema.parse(req.body);
      const income = await storage.createIncome(validatedData);
      res.status(201).json(income);
    } catch (error) {
      console.error('Income creation error:', error);
      if (error instanceof z.ZodError) {
        res.status(400).json({ message: "Invalid income data", errors: error.errors });
      } else {
        res.status(500).json({ message: "Failed to create income" });
      }
    }
  });

  // Statistics route
  app.get("/api/dashboard/stats", async (req, res) => {
    try {
      const budgets = await storage.getBudgets();
      const incomes = await storage.getIncomes();
      
      const totalAllocated = budgets.reduce((sum, budget) => sum + parseFloat(budget.allocated), 0);
      const totalSpent = budgets.reduce((sum, budget) => sum + parseFloat(budget.spent), 0);
      const totalIncome = incomes.reduce((sum, income) => sum + parseFloat(income.amount), 0);
      const totalIncomeAllocated = incomes.reduce((sum, income) => sum + parseFloat(income.allocated), 0);
      const availableToAllocate = totalIncome - totalIncomeAllocated;
      
      // Calculate budget health
      let budgetHealth = "good";
      const overBudgetCount = budgets.filter(b => parseFloat(b.spent) > parseFloat(b.allocated)).length;
      const nearLimitCount = budgets.filter(b => {
        const spent = parseFloat(b.spent);
        const allocated = parseFloat(b.allocated);
        return spent > allocated * 0.8 && spent <= allocated;
      }).length;
      
      if (overBudgetCount > 0) {
        budgetHealth = "over";
      } else if (nearLimitCount > budgets.length * 0.5) {
        budgetHealth = "warning";
      }
      
      res.json({
        totalIncome: totalIncome.toFixed(2),
        totalAllocated: totalAllocated.toFixed(2),
        totalSpent: totalSpent.toFixed(2),
        availableToAllocate: availableToAllocate.toFixed(2),
        budgetHealth,
        budgetCount: budgets.length
      });
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch dashboard stats" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
