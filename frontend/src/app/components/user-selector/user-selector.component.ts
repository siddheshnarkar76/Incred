import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { ApiService } from '../../services/api.service';
import { User } from '../../models/user.model';

@Component({
  selector: 'app-user-selector',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './user-selector.component.html',
  styleUrl: './user-selector.component.css',
})
export class UserSelectorComponent implements OnInit {
  users: User[] = [];
  selectedUserId = '';
  loading = false;
  error = '';

  constructor(
    private readonly api: ApiService,
    private readonly router: Router
  ) {}

  ngOnInit(): void {
    this.api.users$.subscribe((users) => {
      this.users = users;
    });

    this.api.selectedUser$.subscribe((user) => {
      this.selectedUserId = user?._id || '';
    });

    if (this.users.length === 0) {
      this.loading = true;
      this.api.loadUsers().subscribe({
        next: () => {
          this.loading = false;
        },
        error: (err) => {
          this.loading = false;
          this.error = this.api.extractErrorMessage(err);
        },
      });
    }
  }

  onUserChange(event: Event): void {
    const target = event.target as HTMLSelectElement;
    const nextUser = this.users.find((u) => u._id === target.value) || null;
    this.api.setSelectedUser(nextUser);

    if (nextUser?.role === 'librarian' && this.router.url.startsWith('/my-loans')) {
      this.router.navigate(['/librarian']);
    } else if (nextUser?.role === 'member' && this.router.url.startsWith('/librarian')) {
      this.router.navigate(['/catalogue']);
    }
  }
}
