import { Book } from './book.model';
import { User } from './user.model';

export interface Loan {
  _id: string;
  userId: string | User;
  bookId: string | Book;
  borrowDate: string;
  dueDate: string;
  returnDate: string | null;
  isOverdue: boolean;
  createdAt?: string;
  updatedAt?: string;
}
