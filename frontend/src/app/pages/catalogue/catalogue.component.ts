import { Component, OnDestroy, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Subscription } from 'rxjs';
import { Book } from '../../models/book.model';
import { User } from '../../models/user.model';
import { ApiService } from '../../services/api.service';
import { BookService } from '../../services/book.service';
import { LoanService } from '../../services/loan.service';
import { BookCardComponent } from '../../components/book-card/book-card.component';

@Component({
  selector: 'app-catalogue',
  standalone: true,
  imports: [CommonModule, FormsModule, BookCardComponent],
  templateUrl: './catalogue.component.html',
  styleUrl: './catalogue.component.css',
})
export class CatalogueComponent implements OnInit, OnDestroy {
  books: Book[] = [];
  searchQuery = '';
  selectedUser: User | null = null;
  loading = false;
  borrowingBookId: string | null = null;
  errorMessage = '';
  successMessage = '';

  private userSub?: Subscription;

  constructor(
    private readonly api: ApiService,
    private readonly bookService: BookService,
    private readonly loanService: LoanService
  ) {}

  ngOnInit(): void {
    this.userSub = this.api.selectedUser$.subscribe((user) => {
      this.selectedUser = user;
      this.errorMessage = '';
      this.successMessage = '';
    });

    this.fetchBooks();
  }

  ngOnDestroy(): void {
    this.userSub?.unsubscribe();
  }

  fetchBooks(): void {
    this.loading = true;
    this.errorMessage = '';

    this.bookService.getBooks(this.searchQuery).subscribe({
      next: (books) => {
        this.books = books;
        this.loading = false;
      },
      error: (err) => {
        this.loading = false;
        this.errorMessage = this.api.extractErrorMessage(err);
      },
    });
  }

  onSearchSubmit(): void {
    this.fetchBooks();
  }

  onClearSearch(): void {
    this.searchQuery = '';
    this.fetchBooks();
  }

  onBorrow(book: Book): void {
    if (!this.selectedUser || this.selectedUser.role !== 'member') {
      return;
    }

    this.borrowingBookId = book._id;
    this.errorMessage = '';
    this.successMessage = '';

    this.loanService.borrowBook(this.selectedUser._id, book._id).subscribe({
      next: (loan) => {
        this.borrowingBookId = null;
        const due = new Date(loan.dueDate).toLocaleDateString();
        this.successMessage = `Borrowed "${book.title}". Due back on ${due}.`;
        this.fetchBooks();
      },
      error: (err) => {
        this.borrowingBookId = null;
        this.errorMessage = this.api.extractErrorMessage(err);
      },
    });
  }
}
