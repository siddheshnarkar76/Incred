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
  selector: 'app-librarian-dashboard',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './librarian-dashboard.component.html',
  styleUrl: './librarian-dashboard.component.css',
})
export class LibrarianDashboardComponent implements OnInit, OnDestroy {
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

      if (user && user.role === 'librarian') {
        this.fetchAllActiveLoans();
      } else {
        this.loans = [];
      }
    });
  }

  ngOnDestroy(): void {
    this.userSub?.unsubscribe();
  }

  get overdueCount(): number {
    return this.loans.filter((loan) => loan.isOverdue).length;
  }

  fetchAllActiveLoans(): void {
    this.loading = true;
    this.errorMessage = '';

    this.loanService.getAllActiveLoans().subscribe({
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

  getMember(loan: Loan): User | null {
    return typeof loan.userId === 'object' ? loan.userId : null;
  }

  getBook(loan: Loan): Book | null {
    return typeof loan.bookId === 'object' ? loan.bookId : null;
  }

  onLibrarianReturn(loan: Loan): void {
    if (!this.selectedUser || this.selectedUser.role !== 'librarian') {
      return;
    }

    this.returningLoanId = loan._id;
    this.errorMessage = '';
    this.successMessage = '';

    this.loanService.librarianReturnBook(loan._id).subscribe({
      next: () => {
        this.returningLoanId = null;
        const title = this.getBook(loan)?.title || 'Book';
        const memberName = this.getMember(loan)?.name || 'member';
        this.successMessage = `Returned "${title}" on behalf of ${memberName}.`;
        this.fetchAllActiveLoans();
      },
      error: (err) => {
        this.returningLoanId = null;
        this.errorMessage = this.api.extractErrorMessage(err);
      },
    });
  }
}
