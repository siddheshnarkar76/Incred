import { Component, OnDestroy, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { Subscription } from 'rxjs';
import { Loan } from '../../models/loan.model';
import { Book } from '../../models/book.model';
import { User } from '../../models/user.model';
import { ApiService } from '../../services/api.service';
import { LoanService } from '../../services/loan.service';

@Component({
  selector: 'app-my-loans',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './my-loans.component.html',
  styleUrl: './my-loans.component.css',
})
export class MyLoansComponent implements OnInit, OnDestroy {
  loans: Loan[] = [];
  selectedUser: User | null = null;
  loading = false;
  returningLoanId: string | null = null;
  errorMessage = '';
  successMessage = '';

  private userSub?: Subscription;

  constructor(
    private readonly api: ApiService,
    private readonly loanService: LoanService
  ) {}

  ngOnInit(): void {
    this.userSub = this.api.selectedUser$.subscribe((user) => {
      this.selectedUser = user;
      this.errorMessage = '';
      this.successMessage = '';

      if (user && user.role === 'member') {
        this.fetchMyLoans(user._id);
      } else {
        this.loans = [];
      }
    });
  }

  ngOnDestroy(): void {
    this.userSub?.unsubscribe();
  }

  fetchMyLoans(userId: string): void {
    this.loading = true;
    this.errorMessage = '';

    this.loanService.getMyLoans(userId).subscribe({
      next: (loans) => {
        this.loans = loans;
        this.loading = false;
      },
      error: (err) => {
        this.loading = false;
        this.errorMessage = this.api.extractErrorMessage(err);
      },
    });
  }

  getBook(loan: Loan): Book | null {
    return typeof loan.bookId === 'object' ? loan.bookId : null;
  }

  onReturnLoan(loan: Loan): void {
    if (!this.selectedUser || this.selectedUser.role !== 'member') {
      return;
    }

    this.returningLoanId = loan._id;
    this.errorMessage = '';
    this.successMessage = '';

    this.loanService.returnBook(loan._id).subscribe({
      next: () => {
        this.returningLoanId = null;
        const title = this.getBook(loan)?.title || 'Book';
        this.successMessage = `Returned "${title}".`;
        this.fetchMyLoans(this.selectedUser!._id);
      },
      error: (err) => {
        this.returningLoanId = null;
        this.errorMessage = this.api.extractErrorMessage(err);
      },
    });
  }
}
