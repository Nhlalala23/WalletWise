import { Component, inject,signal } from '@angular/core';
import { Auth, authState } from '@angular/fire/auth';
import { AuthService } from '../services/auth.services';
import { Router } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { AsyncPipe, CurrencyPipe, DatePipe,TitleCasePipe } from '@angular/common';
import { TransactionService } from '../services/transaction';
import { Transaction } from '../models/transaction.model';
import { BaseChartDirective } from 'ng2-charts';
import { ChartConfiguration } from 'chart.js';


@Component({
  selector: 'app-dashboard',
  imports: [MatButtonModule,
    AsyncPipe,
    CurrencyPipe,
    DatePipe,
    TitleCasePipe,
    BaseChartDirective,

  ],
  standalone: true,
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.css',
})
export class Dashboard {
  private authService = inject(AuthService);
  private router = inject(Router);
  private auth = inject(Auth);
  private transactionService = inject(TransactionService);

  transactions = signal<Transaction[]>([]);
  user$ = authState(this.auth);

  totalIncome = signal(0);
  totalExpenses =signal(0);
  balance = signal(0);

  constructor() {
    this.loadTransactions();
  }

  async loadTransactions() {
    const user = await new Promise<any>((resolve)=>{
      const subscription = this.user$.subscribe(currentUser =>{
        subscription.unsubscribe();
        resolve(currentUser);
      })
    })

    if (!user) {
      console.log('No logged-in user');
      return;
    }
      console.log('Logged-in UID:',user.uid);

    try {
     const data = await this.transactionService.getTransactions(user.uid);
     this.transactions.set(data);

     this.calculateSummary();


    // console.log('Transactions loaded:', this.transactions());
      // console.log('Fetched data:', this.transactions);
      // console.log('Array length :', this.transactions.length);
      // console.log('Dashboard property:', this.transactions);

    } catch (error) {

      console.error('Failed to load transactions:', error);
    }

  }

  calculateSummary() {
  const transactions = this.transactions();

  const income = transactions
    .filter(t => t.type === 'income')
    .reduce((total, t) => total + Number(t.amount), 0);

  const expenses = transactions
    .filter(t => t.type === 'expense')
    .reduce((total, t) => total + Number(t.amount), 0);

  this.totalIncome.set(income);
  this.totalExpenses.set(expenses);
  this.balance.set(income - expenses);

  this.incomeExpenseChartData = {
    labels: ['Income', 'Expenses'],
    datasets: [
      {
        label: 'Amount',
        data: [income, expenses],
        backgroundColor: ['#198754', '#dc3545']
      }
    ]
  };
  this.calculateSpendingByCategory();
}

  async logout(): Promise<void> {
    try {

      await this.authService.logout();
      await this.router.navigate(['/login']);

    } catch (error) {
      console.error('Logout failed:', error);
    }
  }

  incomeExpenseChartData: ChartConfiguration<'bar'>['data']={
    labels: ['Income', 'Expenses'],
    datasets:[
      {
        label:'Amount',
        data:[0,0]
      }
    ],
    
  };

 
  
  incomeExpensesChartOptions: ChartConfiguration<'bar'>['options']={
    responsive:true,
    plugins:{
      legend:{
        display:false
      }
    },
    scales:{
      y:{
        beginAtZero:true
      }
    }
  };


  spendingByCategoryChartData: ChartConfiguration<'doughnut'>['data'] ={
    labels:[],
    datasets: [
      {
        label: 'Spending',
        data:[]
          }
    ]
  };

  calculateSpendingByCategory() {
    const expenses = this.transactions().filter(
      t => t.type === 'expense'
    );

    const categoryTotals = expenses.reduce((totals,transaction)=>{

    
      const category = transaction.category;

    totals[category] = (totals[category]|| 0) + Number(transaction.amount);

    return totals;
    }, {} as Record<string, number>);

    this.spendingByCategoryChartData = {
      labels: Object.keys(categoryTotals),
      datasets:[
        {
          label:'Spending',
          data: Object.values(categoryTotals)
        }
      ]
    };
  }

  async deleteTransaction(transaction: Transaction){
    if(!transaction.id){
      console.error('Transaction ID is missing');
      return;
    }

    if(!confirm('Are you sure you want to delete tis transaction?')){
      return;
    }

    try{
      await this.transactionService.deleteTransaction(transaction.id);

      this.transactions.update(current =>
        current.filter(t => t.id !== transaction.id)
      );
      this.calculateSummary();

      console.log('Transaction deleted successfully');

    } catch(error){
      console.error('Failed to delete transaction:', error);
    }
  }
  
}
