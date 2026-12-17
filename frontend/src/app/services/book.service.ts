import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Book } from '../models/book.model';
import { ApiService } from './api.service';

@Injectable({
  providedIn: 'root',
})
export class BookService {
  constructor(
    private readonly http: HttpClient,
    private readonly api: ApiService
  ) {}

  getBooks(search?: string): Observable<Book[]> {
    let params = new HttpParams();
    if (search && search.trim().length > 0) {
      params = params.set('search', search.trim());
    }
    return this.http.get<Book[]>(`${this.api.baseUrl}/books`, { params });
  }
}
