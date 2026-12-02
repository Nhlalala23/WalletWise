import { Injectable, inject} from '@angular/core';
import {Firestore,collection,
  addDoc,query,where,getDocs, Timestamp} from '@angular/fire/firestore';
import {Transaction} from '../models/transaction.model';

@Injectable({
  providedIn: 'root',
})
export class TransactionService {
  private firestore = inject(Firestore);

  addTransaction(transaction: Transaction) {
    const transactionsCollection = collection(this.firestore, 'transactions');
    
    return addDoc(transactionsCollection,transaction);
  }

  async getTransactions(userId:string): Promise<Transaction[]> {

    const transactionCollection = collection(
      this.firestore,
      'transactions'
    );
    const transactionQuery =query(
      transactionCollection,
      where('userId','==',userId)
    );

    const snapshot = await getDocs(transactionQuery);

    return snapshot.docs.map(doc =>{
      const data = doc.data();

      return{
        ...data,
        id: doc.id,

        date:data['date'] instanceof Timestamp
        ? data['date'].toDate()
        : data['date']
      } as Transaction;

    });
  }
}
