import { Component, Injectable, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { IonicModule } from '@ionic/angular';
import { AuthService } from '../services/auth.service';
import { Router } from '@angular/router';


@Component({
  selector: 'app-login',
  templateUrl: './login.page.html',
  styleUrls: ['./login.page.scss'],
  standalone: true,
  imports: [IonicModule, CommonModule, FormsModule]
})
export class LoginPage implements OnInit {
  isLoginMode = true;
  email = '';
  password = '';
  confirmPassword = '';
  errorMessage = '';

  constructor(
    private authService: AuthService,
    private router: Router
  ) { }

  ngOnInit() {
    //
  }

  toggleMode() {
    this.isLoginMode = !this.isLoginMode;
    this.errorMessage = '';
    this.email = '';
    this.password = '';
    this.confirmPassword = '';
  }

  async handleMainButton() {
    if (this.isLoginMode) {
      if (!this.email || !this.password) {
        this.errorMessage = "Por favor, preencha todos os campos.";
        return;
      }
      try {
        await this.authService.login(this.email, this.password);
        this.router.navigate(['/feed']);
      } catch (error: any) {
        this.handleFirebaseError(error);
      }
    } else {
      if (!this.email || !this.password || !this.confirmPassword) {
        this.errorMessage = "Por favor, preencha todos os campos.";
        return;
      }
      if (this.password !== this.confirmPassword) {
        this.errorMessage = "As senhas não coincidem.";
        return;
      }
      try {
        await this.authService.register(this.email, this.password);
        this.router.navigate(['/feed']);
      } catch (error: any) {
        this.handleFirebaseError(error);
      }
    }
  }

  private handleFirebaseError(error: any) {
    switch (error.code) {
      case 'auth/email-already-in-use':
        this.errorMessage = "Este e-mail já está em uso.";
        break;
      case 'auth/invalid-email':
        this.errorMessage = "O formato do e-mail é inválido.";
        break;
      case 'auth/weak-password':
        this.errorMessage = "A senha deve ter pelo menos 6 caracteres.";
        break;
      case 'auth/user-not-found':
      case 'auth/wrong-password':
        this.errorMessage = "E-mail ou senha incorretos.";
        break;
      case 'auth/invalid-credential':
        this.errorMessage = "Credenciais inválidas. Verifique seu e-mail e senha.";
        break;
      default:
        this.errorMessage = "Ocorreu um erro. Tente novamente mais tarde.";
        console.error("Firebase Auth Error:", error.code, error.message);
        break;
    }
  }
}