import { Component, EventEmitter, Input, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Book } from '../../models/book.model';
import { UserRole } from '../../models/user.model';

@Component({
  selector: 'app-book-card',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './book-card.component.html',
  styleUrl: './book-card.component.css',
})
export class BookCardComponent {
  @Input({ required: true }) book!: Book;
  @Input() userRole: UserRole | null = null;
  @Input() isBorrowing = false;
  @Output() borrow = new EventEmitter<Book>();

  get canBorrow(): boolean {
    return (
      this.userRole === 'member' &&
      this.book.availableCopies > 0 &&
      !this.isBorrowing
    );
  }

  onBorrowClick(): void {
    if (this.canBorrow) {
      this.borrow.emit(this.book);
    }
  }
}
