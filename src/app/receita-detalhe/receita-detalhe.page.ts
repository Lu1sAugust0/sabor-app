import { Component, OnInit, OnDestroy, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { IonicModule, ToastController, Platform } from '@ionic/angular';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { finalize, Subscription } from 'rxjs';

// Imports para Armazenamento Local (Offline)
import { Preferences } from '@capacitor/preferences';
import { Filesystem, Directory, Encoding } from '@capacitor/filesystem'; 

// Interface para garantir a tipagem do objeto de receita (com todos os campos para salvar offline)
interface Recipe {
  idMeal: string;
  strMeal: string;
  strMealThumb: string;
  strYoutube: string;
  strInstructions: string;
  strArea: string;
  strCategory: string;
  localImageUri?: string; // Caminho local da imagem para uso offline
  [key: string]: any; // Permite acessar propriedades com nomes dinâmicos
}

@Component({
  selector: 'app-receita-detalhe',
  templateUrl: './receita-detalhe.page.html',
  styleUrls: ['./receita-detalhe.page.scss'],
  standalone: true,
  imports: [
    IonicModule,
    CommonModule,
    FormsModule,
    RouterModule 
  ]
})
export class ReceitaDetalhePage implements OnInit, OnDestroy {
  // Injeção de dependências usando 'inject()'
  private activatedRoute = inject(ActivatedRoute);
  private http = inject(HttpClient); 
  private sanitizer = inject(DomSanitizer);
  private toastController = inject(ToastController);
  private platform = inject(Platform);

  recipe: Recipe | null = null;
  isLoading = false;
  error: string | null = null;
  isFavorite = false;
  private recipeId: string | null = null;
  private recipeSubscription: Subscription | undefined;
  
  private readonly STORAGE_KEY = 'saved_recipes';

  ngOnInit() {
    this.recipeId = this.activatedRoute.snapshot.paramMap.get('id');
    if (this.recipeId) {
      this.loadRecipeDetails(this.recipeId);
    }
  }

  ngOnDestroy() {
    if (this.recipeSubscription) {
      this.recipeSubscription.unsubscribe();
    }
  }
  
  // Converte Blob (imagem) para Base64
  private blobToBase64(blob: Blob): Promise<string> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        resolve(reader.result as string);
      };
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
  }

  // Carrega os detalhes da receita e verifica o status de favorito
  loadRecipeDetails(id: string) {
    this.isLoading = true;
    this.error = null;
    
    // Primeiro, tenta carregar do cache local (se estiver em modo offline)
    this.loadRecipeFromLocalCache(id).then(cachedRecipe => {
      if (cachedRecipe) {
        this.recipe = cachedRecipe;
        this.isLoading = false;
        this.isFavorite = true; // Se está no cache, é favorito
        return;
      }
      
      // Se não estiver no cache ou não estiver rodando no modo Capacitor, busca online
      const url = `https://www.themealdb.com/api/json/v1/1/lookup.php?i=${id}`;
      
      this.recipeSubscription = this.http.get<any>(url)
        .pipe(finalize(() => this.isLoading = false))
        .subscribe({
          next: (response: any) => {
            if (response && response.meals && response.meals.length > 0) {
              this.recipe = response.meals[0] as Recipe;
              this.checkIfFavorite(this.recipe.idMeal); // Verifica status de favorito local
            } else {
              this.error = 'Receita não encontrada.';
            }
          },
          error: (e) => {
            console.error('Erro ao buscar detalhes da receita:', e);
            this.error = 'Não foi possível carregar os detalhes da receita. Verifique sua conexão.';
          }
        });
    });
  }
  
  // Tenta carregar a receita do cache local (Preferences)
  async loadRecipeFromLocalCache(idMeal: string): Promise<Recipe | null> {
    try {
      const result = await Preferences.get({ key: this.STORAGE_KEY });
      if (result.value) {
        const savedRecipes: Recipe[] = JSON.parse(result.value);
        const cachedRecipe = savedRecipes.find(r => r.idMeal === idMeal);
        
        // Se a receita for encontrada localmente, carregamos a URI da imagem salva
        if (cachedRecipe && cachedRecipe.localImageUri) {
             
             // Em ambientes de desenvolvimento web (sem Capacitor), o URI do Filesystem não funciona.
             // Em ambientes nativos, o localImageUri apontará para o arquivo.
             if (this.platform.is('capacitor')) {
                 // No app nativo, o URI precisa ser resolvido corretamente
                 // Usamos getUri para obter o caminho real
                 const localImageUriResult = await Filesystem.getUri({
                     directory: Directory.Data,
                     path: `${idMeal}.jpg`
                 });
                 cachedRecipe.localImageUri = localImageUriResult.uri;
             }
            
             return cachedRecipe;
        }
        return cachedRecipe || null;
      }
    } catch (e) {
      console.error('Erro ao carregar do cache local:', e);
    }
    return null;
  }

  // Verifica se a receita está salva no Preferences
  async checkIfFavorite(idMeal: string) {
    const result = await Preferences.get({ key: this.STORAGE_KEY });
    const saved = result.value ? JSON.parse(result.value) : [];
    
    this.isFavorite = saved.some((r: Recipe) => r.idMeal === idMeal);
  }

  async toggleFavorite() {
    if (!this.recipe || !this.recipeId) {
      return;
    }

    if (this.isFavorite) {
      await this.removeFavorite();
    } else {
      await this.saveFavorite();
    }
  }

  // Salva a receita completa e sua imagem no armazenamento local (Offline)
  async saveFavorite() {
    if (!this.recipe) return;

    try {
      // 1. Salva a imagem no Filesystem (para acesso offline)
      const response = await fetch(this.recipe!.strMealThumb);
      const blob = await response.blob();
      const base64Data = await this.blobToBase64(blob);
      const fileName = `${this.recipe!.idMeal}.jpg`;

      // CORREÇÃO FINAL AQUI: Usamos a string literal 'base64' para contornar o erro de tipagem.
      await Filesystem.writeFile({
        path: fileName,
        data: base64Data.split(',')[1], // Pega apenas a parte Base64, sem o prefixo mime
        directory: Directory.Data,
        recursive: true,
        encoding: 'base64' as Encoding // Força o tipo string para Encoding
      });
      
      // Obtém a URI local (necessário para o HTML exibir a imagem em ambientes nativos)
      const localImageUriResult = await Filesystem.getUri({
          directory: Directory.Data,
          path: fileName
      });
      const localImageUri = localImageUriResult.uri;
      
      // 2. Salva os dados da receita no Preferences
      const result = await Preferences.get({ key: this.STORAGE_KEY });
      let savedRecipes: Recipe[] = result.value ? JSON.parse(result.value) : [];
      
      // Adiciona a URI local no objeto da receita antes de salvar no Preferences
      const recipeToSave = { 
          ...this.recipe, 
          localImageUri: localImageUri 
      } as Recipe;

      savedRecipes.push(recipeToSave);
      
      await Preferences.set({
        key: this.STORAGE_KEY, 
        value: JSON.stringify(savedRecipes)
      });
      
      this.isFavorite = true;
      this.presentToast('Receita salva!', 'success');

    } catch (e) {
      console.error('Erro ao salvar receita:', e);
      this.presentToast('Não foi possível salvar a receita.', 'danger');
    }
  }

  // Remove a receita do armazenamento local
  async removeFavorite() {
    if (!this.recipe) return;

    try {
      // 1. Remove a imagem do Filesystem
      await Filesystem.deleteFile({
        path: `${this.recipe!.idMeal}.jpg`,
        directory: Directory.Data
      });
      
      // 2. Remove os dados da receita do Preferences
      const result = await Preferences.get({ key: this.STORAGE_KEY });
      let savedRecipes: Recipe[] = result.value ? JSON.parse(result.value) : [];
      
      const updatedRecipes = savedRecipes.filter((r: Recipe) => r.idMeal !== this.recipe!.idMeal);
      
      await Preferences.set({
        key: this.STORAGE_KEY, 
        value: JSON.stringify(updatedRecipes)
      });
      
      this.isFavorite = false;
      this.presentToast('Receita removida do "favoritos".', 'success');
      
    } catch (e) {
      console.error('Erro ao remover receita:', e);
      // Aqui tratamos a exceção, caso o arquivo já tenha sido removido, 
      // mas garantimos que o Preferences seja atualizado.
      this.presentToast('Não foi possível remover a receita.', 'danger');
    }
  }
  
  // Utilidade para mostrar feedback na tela
  async presentToast(message: string, color: 'success' | 'danger' | 'warning') {
    const toast = await this.toastController.create({
      message: message,
      duration: 3000,
      color: color,
      position: 'bottom',
    });
    await toast.present();
  }

  // Método para extrair ingredientes e medidas
  getIngredients(): string[] {
    const ingredients = [];
    if (!this.recipe) return [];
    for (let i = 1; i <= 20; i++) {
      const ingredient = this.recipe[`strIngredient${i}`];
      const measure = this.recipe[`strMeasure${i}`];
      if (ingredient && ingredient.trim() !== '') {
        ingredients.push(`${measure} ${ingredient}`);
      }
    }
    return ingredients;
  }

  // Sanitiza a URL do YouTube para poder ser incorporada
  getYouTubeVideoUrl(url: string | null): SafeResourceUrl {
    if (!url) {
      return this.sanitizer.bypassSecurityTrustResourceUrl('');
    }
    try {
        const urlObj = new URL(url);
        const videoId = urlObj.searchParams.get('v');
        if (videoId) {
            const embedUrl = `https://www.youtube.com/embed/${videoId}`;
            return this.sanitizer.bypassSecurityTrustResourceUrl(embedUrl);
        }
    } catch (e) {
        // Trata formatos de URL mais simples ou erros de parse
        const videoId = url.split('v=')[1];
        if (videoId) {
            const embedUrl = `https://www.youtube.com/embed/${videoId.split('&')[0]}`;
            return this.sanitizer.bypassSecurityTrustResourceUrl(embedUrl);
        }
    }
    
    return this.sanitizer.bypassSecurityTrustResourceUrl('');
  }
  
  // Obtém a URL da imagem a ser exibida (local ou remota)
  getRecipeImageUrl(): string {
      if (this.recipe && this.recipe.localImageUri) {
          // Se estiver no Capacitor, usamos a URI do sistema de arquivos
          if (this.platform.is('capacitor')) {
            return this.recipe.localImageUri;
          }
          // Se estiver no browser, essa URI não é válida, então voltamos para a remota
          return this.recipe.strMealThumb;
      }
      return this.recipe?.strMealThumb || 'https://placehold.co/600x400/eeeeee/888888?text=Sem+Imagem';
  }
}
