import { Injectable, inject } from '@angular/core';
import { Auth, UserCredential, signOut, signInWithEmailAndPassword, createUserWithEmailAndPassword } from '@angular/fire/auth'; // CORRIGIDO: O caminho deve ser em minúsculas

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  // CORRIGIDO: A injeção de Auth está correta para Angular Standalone
  private auth: Auth = inject(Auth);

  async login(email: string, password: string): Promise<UserCredential> {
    return await signInWithEmailAndPassword(this.auth, email, password);
  }

  async register(email: string, password: string): Promise<UserCredential> {
    return await createUserWithEmailAndPassword(this.auth, email, password);
  }

  async logout(): Promise<void> {
    return await signOut(this.auth);
  }
}
