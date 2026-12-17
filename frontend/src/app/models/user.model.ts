export type UserRole = 'member' | 'librarian';

export interface User {
  _id: string;
  name: string;
  role: UserRole;
  createdAt?: string;
  updatedAt?: string;
}
