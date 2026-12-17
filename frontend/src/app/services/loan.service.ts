import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Loan } from '../models/loan.model';
import { ApiService } from './api.service';

@Injectable({
  providedIn: 'root',
})
export class LoanService {
  constructor(
    private readonly http: HttpClient,
    private readonly api: ApiService
  ) {}

  borrowBook(userId: string, bookId: string): Observable<Loan> {
    return this.http.post<Loan>(
      `${this.api.baseUrl}/loans`,
      { userId, bookId },
      { headers: this.api.getAuthHeaders() }
    );
  }

  getMyLoans(userId: string): Observable<Loan[]> {
    return this.http.get<Loan[]>(`${this.api.baseUrl}/loans/my/${userId}`, {
      headers: this.api.getAuthHeaders(),
    });
  }

  returnBook(loanId: string): Observable<Loan> {
    return this.http.post<Loan>(
      `${this.api.baseUrl}/loans/${loanId}/return`,
      {},
      { headers: this.api.getAuthHeaders() }
    );
  }

  getAllActiveLoans(): Observable<Loan[]> {
    return this.http.get<Loan[]>(`${this.api.baseUrl}/loans`, {
      headers: this.api.getAuthHeaders(),
    });
  }

  librarianReturnBook(loanId: string): Observable<Loan> {
    return this.http.post<Loan>(
      `${this.api.baseUrl}/loans/${loanId}/librarian-return`,
      {},
      { headers: this.api.getAuthHeaders() }
    );
  }
}
