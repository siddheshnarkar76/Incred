export interface Book {
  _id: string;
  title: string;
  author: string;
  description?: string;
  totalCopies: number;
  availableCopies: number;
  createdAt?: string;
  updatedAt?: string;
}
