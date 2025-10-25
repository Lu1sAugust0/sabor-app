import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

@Injectable({
  // Isso torna o serviço disponível em toda a aplicação
  providedIn: 'root'
})
export class ApiService {

  constructor(private http: HttpClient) { }

  // A função para buscar os detalhes da receita.
  // Você pode precisar ajustar o URL da API se for diferente.
  getRecipeDetails(id: string): Observable<any> {
    const url = `https://www.themealdb.com/api/json/v1/1/lookup.php?i=${id}`;
    return this.http.get(url);
  }

}
