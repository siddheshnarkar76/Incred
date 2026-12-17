import { Injectable } from '@angular/core';
import { HttpClient, HttpErrorResponse, HttpHeaders } from '@angular/common/http';
import { BehaviorSubject, Observable, tap } from 'rxjs';
import { User } from '../models/user.model';

@Injectable({
  providedIn: 'root',
})
export class ApiService {
  readonly baseUrl = 'http://localhost:5000/api';

  private readonly usersSubject = new BehaviorSubject<User[]>([]);
  readonly users$ = this.usersSubject.asObservable();

  private readonly selectedUserSubject = new BehaviorSubject<User | null>(null);
  readonly selectedUser$ = this.selectedUserSubject.asObservable();

  constructor(private readonly http: HttpClient) {}

  loadUsers(): Observable<User[]> {
    return this.http.get<User[]>(`${this.baseUrl}/users`).pipe(
      tap((users) => {
        this.usersSubject.next(users);
        const current = this.selectedUserSubject.value;
        if (!current && users.length > 0) {
          const defaultMember = users.find((u) => u.role === 'member') || users[0];
          this.selectedUserSubject.next(defaultMember);
        }
      })
    );
  }

  getSelectedUser(): User | null {
    return this.selectedUserSubject.value;
  }

  setSelectedUser(user: User | null): void {
    this.selectedUserSubject.next(user);
  }

  getAuthHeaders(): HttpHeaders {
    const user = this.selectedUserSubject.value;
    if (!user) {
      return new HttpHeaders();
    }
    return new HttpHeaders({ 'x-user-id': user._id });
  }

  extractErrorMessage(error: unknown): string {
    if (error instanceof HttpErrorResponse) {
      return error.error?.message || error.message || 'Request failed';
    }
    if (error instanceof Error) {
      return error.message;
    }
    return 'An unexpected error occurred';
  }
}
