import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { ApiService } from '../../services/api.service';
import { User } from '../../models/user.model';
import { UserSelectorComponent } from '../user-selector/user-selector.component';

@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [CommonModule, RouterLink, RouterLinkActive, UserSelectorComponent],
  templateUrl: './navbar.component.html',
  styleUrl: './navbar.component.css',
})
export class NavbarComponent implements OnInit {
  selectedUser: User | null = null;

  constructor(private readonly api: ApiService) {}

  ngOnInit(): void {
    this.api.selectedUser$.subscribe((user) => {
      this.selectedUser = user;
    });
  }
}
