import { Component, OnInit, OnDestroy, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
// CORREÇÃO: Usamos Router em vez de NavController para melhor compatibilidade com rotas Standalone
import { IonicModule, ToastController, NavController } from '@ionic/angular';
import { Router, RouterModule } from '@angular/router';
import { Preferences } from '@capacitor/preferences';
import { Filesystem, Directory } from '@capacitor/filesystem';
import { Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';
// Linha do serviço removida

// Interface de Receita Salva, refletindo os dados guardados localmente
interface SavedRecipe {
  idMeal: string;
  strMeal: string;
  strMealThumb: string;
  localImageUri: string; // Caminho local da imagem para uso offline
  [key: string]: any;
}

@Component({
  selector: 'app-receitas-salvas',
  templateUrl: './receitas-salvas.page.html',
  styleUrls: ['./receitas-salvas.page.scss'],
  standalone: true,
  imports: [IonicModule, CommonModule, FormsModule, RouterModule]
})
export class ReceitasSalvasPage implements OnInit, OnDestroy {
  // CORREÇÃO: Injete o Router
  private router = inject(Router);
  private toastController = inject(ToastController);

  savedRecipes: SavedRecipe[] = [];
  isLoading = false;
  error: string | null = null;
  
  // Chave de armazenamento local
  private readonly STORAGE_KEY = 'saved_recipes';
  
  // Observable para gerenciar o ciclo de vida e garantir a destruição da inscrição
  private destroy$ = new Subject<void>();
  
  // Subject para forçar a atualização dos dados
  private updateData = new Subject<void>();
  
  constructor() {}

  ngOnInit() {
    // Escuta a chamada de atualização (disparada em ionViewWillEnter)
    this.updateData
      .pipe(takeUntil(this.destroy$))
      .subscribe(() => {
        this.loadSavedRecipes();
      });
  }
  
  // Método do ciclo de vida chamado toda vez que a página está prestes a ser exibida
  ionViewWillEnter() {
    // Dispara a atualização dos dados para refletir as mudanças feitas na página de detalhes
    this.updateData.next();
  }

  ngOnDestroy() {
    // Garante que todas as assinaturas sejam encerradas
    this.destroy$.next();
    this.destroy$.complete();
  }
  
  // NOVO MÉTODO: Converte o caminho local do Capacitor em uma URL acessível pelo Ionic/Navegador
  async getLocalImageUrl(recipe: SavedRecipe): Promise<string> {
    if (!recipe.localImageUri) {
        return 'https://placehold.co/400x200/444/fff?text=Imagem+Offline';
    }
    
    // O Filesystem.getUri() é necessário para obter uma URL que o navegador possa carregar
    // Assumindo que localImageUri contém apenas o nome do arquivo (ex: '53086.jpg')
    try {
        const result = await Filesystem.getUri({
            directory: Directory.Data,
            path: `${recipe.idMeal}.jpg`, // Use o idMeal para construir o caminho
        });
        return result.uri;
    } catch (e) {
        console.error('Erro ao obter URI local:', e);
        return 'https://placehold.co/400x200/880000/fff?text=Erro+no+Arquivo';
    }
  }


  // Carrega a lista de receitas salvas do Capacitor Preferences
  async loadSavedRecipes() {
    this.isLoading = true;
    this.error = null;
    
    try {
      const result = await Preferences.get({ key: this.STORAGE_KEY });
      // Se houver valor, parse o JSON; caso contrário, use um array vazio
      this.savedRecipes = result.value ? JSON.parse(result.value) : [];

    } catch (e) {
      console.error('Erro ao carregar receitas salvas:', e);
      this.error = 'Não foi possível carregar as receitas salvas localmente.';
    } finally {
      this.isLoading = false;
    }
  }

  // Remove a receita do armazenamento local e do sistema de arquivos
  async removeRecipe(idMeal: string) {
    try {
      // 1. Remove a imagem associada do Filesystem
      // Usamos a receita para obter o nome do arquivo, garantindo que o arquivo exista.
      const recipeToRemove = this.savedRecipes.find(r => r.idMeal === idMeal);
      
      if (recipeToRemove) {
        // Assume que o nome do arquivo é o idMeal + .jpg.
        // Se você tiver salvo com outro nome (ex: apenas o nome do arquivo, não o caminho completo)
        // ajuste conforme necessário. A estrutura do Filesystem recomendada é usar o id da refeição.
        await Filesystem.deleteFile({
          path: `${idMeal}.jpg`,
          directory: Directory.Data
        }).catch(err => {
           // Ignora o erro se o arquivo não for encontrado, mas loga.
           console.warn('Erro ao deletar arquivo (pode não existir):', err);
        });
      }
      
      // 2. Filtra a lista atual de receitas e a salva novamente no Preferences
      const updatedRecipes = this.savedRecipes.filter(r => r.idMeal !== idMeal);
      await Preferences.set({
        key: this.STORAGE_KEY, 
        value: JSON.stringify(updatedRecipes)
      });
      
      this.savedRecipes = updatedRecipes; // Atualiza a lista exibida na UI
      this.presentToast('Receita removida do modo offline.', 'success');
      
    } catch (e) {
      console.error('Erro ao remover receita:', e);
      this.presentToast('Não foi possível remover a receita.', 'danger');
    }
  }
  
  // Navega para a página de detalhes da receita
  goToRecipeDetail(recipeId: string) {
    this.router.navigate(
      ['/receita-detalhe', recipeId],
      { 
        queryParams: { offline: true } 
      }
    );
  }
  
  // Utilidade para mostrar feedback na tela
  async presentToast(message: string, color: 'success' | 'danger') {
    const toast = await this.toastController.create({
      message: message,
      duration: 3000,
      color: color,
      position: 'bottom',
    });
    await toast.present();
  }
}
