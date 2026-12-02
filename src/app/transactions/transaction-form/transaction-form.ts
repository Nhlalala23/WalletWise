import { Component,inject } from '@angular/core';
import {FormBuilder,ReactiveFormsModule,Validators} from '@angular/forms';
import { Auth } from '@angular/fire/auth';
import {Transaction} from '../../models/transaction.model';
import {TransactionService} from '../../services/transaction';

@Component({
  selector: 'app-transaction-form',
  standalone: true,
  imports: [ReactiveFormsModule],
  templateUrl: './transaction-form.html',
  styleUrl: './transaction-form.css',
})
export class TransactionForm {

  private fb = inject(FormBuilder);
  private auth = inject(Auth);
  private transactionService = inject(TransactionService);


  transactionForm = this.fb.group({
    title: ['',Validators.required],
    amount:[null as number | null,[Validators.required,Validators.min(0.01)]],
    type:['expense',Validators.required],
    category:['',Validators.required],
    date:['',Validators.required]
  });

  async onSubmit(){
    if(this.transactionForm.invalid){
      this.transactionForm.markAllAsTouched();
      return;
    }

    const user = this.auth.currentUser;

    if(!user){
      alert('Please log in before saving a transaction.');
      return;
    }

    const formValue = this.transactionForm.getRawValue();

    const transaction: Transaction ={
      userId:user.uid,
      title:formValue.title ?? '',
      amount: Number(formValue.amount),
      type: formValue.type as 'income' | 'expense',
      category: formValue.category ?? '',
      date:new Date(`${formValue.date}T00:00:00`),
      createdAt:new Date()
    };
    try{
      await this.transactionService.addTransaction(transaction);

      alert('Transaction saved successfully!');

      this.transactionForm.reset({
        title:'',
        amount:null,
        type:'expense',
        category:'',
        date:''
      });
    }catch (error){
      console.error('Error saing transaction:',error);
      alert('Failed to save transaction. Please try again.');
    }
  }

}
