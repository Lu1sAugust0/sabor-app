import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { IonicModule, InfiniteScrollCustomEvent } from '@ionic/angular';
import { HttpClient } from '@angular/common/http';
import { Router, RouterModule } from '@angular/router';
import { debounceTime, distinctUntilChanged } from 'rxjs/operators';
import { Subject } from 'rxjs';

// Importe e Injeção dos Serviços. O 'AuthService' é o principal alvo da correção.
// import { AuthService } from '../services/auth.service'; // Descomente quando o AuthService for criado/ajustado

@Component({
  selector: 'app-feed',
  templateUrl: './feed.page.html',
  styleUrls: ['./feed.page.scss'],
  standalone: true,
  imports: [IonicModule, CommonModule, FormsModule, RouterModule]
})
export class FeedPage implements OnInit {
  
  // Dados de Receitas
  recipes: any[] = [];
  filteredRecipes: any[] = [];
  isLoading = false;
  error = '';
  
  // Lógica de Paginação (Infinite Scroll)
  private alphabet = 'abcdefghijklmnopqrstuvwxyz'.split('');
  private currentPageIndex = 0; // Índice atual na lista de letras
  private maxPages = this.alphabet.length;
  private currentSearchTerm = ''; // Para manter o estado da busca

  private searchSubject = new Subject<string>();

  constructor(
    private http: HttpClient,
    // private authService: AuthService, // Descomente quando o AuthService for criado/ajustado
    private router: Router
  ) {
    /*
    // COMENTADO TEMPORARIAMENTE: Descomente esta seção assim que o 'AuthService' for ajustado
    this.authService.user$.subscribe(user => {
      this.currentUserId = user ? user.uid : null;
    });
    */
  }

  ngOnInit() {
    // Configura o debounce para a pesquisa
    this.searchSubject.pipe(
      debounceTime(500),
      distinctUntilChanged()
    ).subscribe(query => {
      this.handleSearch(query);
    });
    
    // Inicia o carregamento do feed com a primeira letra ('a')
    this.loadNextBatchByLetter(true); 
  }
  
  /**
   * Chamado pelo ionInput para iniciar a busca debounceada.
   * @param event Evento de input do Ionic Searchbar.
   */
  searchRecipes(event: any) {
    this.searchSubject.next(event.target.value);
  }

  /**
   * Lida com a lógica de busca por nome (s=query) ou reinicia o feed infinito.
   * @param query O termo de busca.
   */
  handleSearch(query: string) {
    this.currentSearchTerm = query.trim();
    
    if (this.currentSearchTerm) {
      // Se houver um termo, faz a busca específica e desativa o scroll infinito temporariamente.
      this.searchMealsByName(this.currentSearchTerm);
    } else {
      // Se o termo for limpo, volta a exibir a lista do infinite scroll.
      // Não precisamos recarregar tudo, apenas reaplicar o filtro.
      this.filteredRecipes = [...this.recipes];
      this.error = ''; // Limpa o erro, se houver.
    }
  }

  /**
   * Busca por nome de refeição. Usado APENAS pelo campo de busca.
   * Isso SOBRESCREVE o feed infinito enquanto a busca estiver ativa.
   * @param query Termo de busca completo.
   */
  searchMealsByName(query: string) {
    this.isLoading = true;
    this.error = '';

    const url = `https://www.themealdb.com/api/json/v1/1/search.php?s=${query}`;

    this.http.get<any>(url).subscribe({
      next: (response) => {
        if (response.meals) {
          // Mapeia e atualiza APENAS o filteredRecipes com os resultados da busca
          this.filteredRecipes = response.meals.map((meal: any) => ({
            idMeal: meal.idMeal,
            strMeal: meal.strMeal,
            strMealThumb: meal.strMealThumb,
            isSaved: false,
          }));
        } else {
          this.filteredRecipes = [];
        }
        this.isLoading = false;
      },
      error: (err) => {
        console.error('Erro ao buscar receitas:', err);
        this.error = 'Não foi possível buscar as receitas. Tente novamente.';
        this.isLoading = false;
      }
    });
  }

  /**
   * Carrega o próximo lote de receitas usando a próxima letra do alfabeto (f=letra).
   * Usado para o scroll infinito.
   * @param isInitialLoad Se true, reseta a lista e o índice de página.
   * @param event O evento do Infinite Scroll (opcional).
   */
  async loadNextBatchByLetter(isInitialLoad: boolean, event?: InfiniteScrollCustomEvent) {
    if (isInitialLoad) {
      this.recipes = []; // Limpa o feed principal
      this.filteredRecipes = [];
      this.currentPageIndex = 0;
      this.error = '';
    }

    if (this.currentPageIndex >= this.maxPages) {
      // Se já carregou todas as letras, desativa o scroll
      if (event) event.target.disabled = true;
      if (event) event.target.complete();
      return;
    }
    
    const letter = this.alphabet[this.currentPageIndex];
    this.isLoading = true;
    
    // Endpoint para busca por primeira letra
    const url = `https://www.themealdb.com/api/json/v1/1/search.php?f=${letter}`;
    
    try {
      const response: any = await this.http.get<any>(url).toPromise();
      
      const newMeals = response?.meals || [];
      const mappedMeals = newMeals.map((meal: any) => ({
        idMeal: meal.idMeal,
        strMeal: meal.strMeal,
        strMealThumb: meal.strMealThumb,
        isSaved: false, 
      }));
        
      // Adiciona as novas receitas à lista principal
      this.recipes = [...this.recipes, ...mappedMeals];
      
      // Atualiza a lista exibida
      this.filteredRecipes = [...this.recipes];
      
      this.currentPageIndex++; // Avança para a próxima letra
      
    } catch (err) {
      console.error('Erro ao carregar mais receitas:', err);
      // Se for o load inicial, exibe o erro. Se for um loadmore, apenas loga.
      if (isInitialLoad) this.error = 'Não foi possível carregar o feed inicial.';
    } finally {
      this.isLoading = false;
      if (event) event.target.complete(); // Finaliza o evento de scroll
    }
  }

  /**
   * Função chamada pelo evento (ionInfinite) do componente Ion Infinite Scroll.
   * @param event O evento customizado do Infinite Scroll.
   */
  loadMoreRecipes(event: InfiniteScrollCustomEvent) {
    // Importante: Se o usuário estiver buscando por termo (search is active), não carregamos mais itens.
    if (this.currentSearchTerm) {
      event.target.disabled = true;
      event.target.complete();
      return;
    }
    
    // Carrega o próximo lote de receitas e passa o evento para completá-lo.
    this.loadNextBatchByLetter(false, event);
  }
  
  // CORREÇÃO APLICADA: Usa o caminho de nível raiz '/receita-detalhe'
  goToRecipeDetail(recipeId: string) {
    this.router.navigate(['/receita-detalhe', recipeId]); 
  }
  
  toggleSave(recipe: any) {
    recipe.isSaved = !recipe.isSaved;
    console.log(`Receita ${recipe.strMeal} agora está salva: ${recipe.isSaved}`);
  }
}
