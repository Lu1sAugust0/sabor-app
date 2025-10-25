import { Injectable } from '@angular/core';
import { Preferences } from '@capacitor/preferences';
import { Filesystem, Directory } from '@capacitor/filesystem'; // NECESSÁRIO para salvar no celular

// Interface de Receita Salva, refletindo os dados guardados localmente
interface SavedRecipe {
  idMeal: string;
  strMeal: string;
  strMealThumb: string;
  localImageUri: string; // Caminho local/público da imagem
  [key: string]: any;
}

@Injectable({
  providedIn: 'root'
})
export class ReceitasSalvasService {
  private readonly STORAGE_KEY = 'savedRecipes';

  constructor() {}

  async getSavedRecipes(): Promise<SavedRecipe[]> {
    const { value } = await Preferences.get({ key: this.STORAGE_KEY });
    return value ? JSON.parse(value) : [];
  }

  // Alterado: Recebe 'base64Image' e usa Filesystem para salvar publicamente
  async saveRecipe(recipe: any, base64Image: string): Promise<void> {
    const savedRecipes = await this.getSavedRecipes();
    // Usa 'idMeal' para buscar, que é o padrão da API TheMealDB
    const recipeIndex = savedRecipes.findIndex(r => r.idMeal === recipe.idMeal); 

    if (recipeIndex === -1) {
      
      // 1. SALVAR A IMAGEM NO SISTEMA DE ARQUIVOS PÚBLICO
      const fileName = `${recipe.idMeal}.jpg`;
      
      try {
        const savedFile = await Filesystem.writeFile({
          path: fileName,
          data: base64Image,
          // ALTERAÇÃO PRINCIPAL: Usa Directory.Documents para armazenamento visível ao usuário
          directory: Directory.Documents, 
          recursive: true
        });
        
        // 2. SALVAR OS METADADOS (com o novo URI da imagem)
        const newRecipe: SavedRecipe = {
          ...recipe,
          localImageUri: savedFile.uri, // URI que aponta para o arquivo público
        };

        savedRecipes.push(newRecipe);
        
        await Preferences.set({
          key: this.STORAGE_KEY,
          value: JSON.stringify(savedRecipes),
        });
      } catch (e) {
        console.error('Erro ao salvar imagem publicamente:', e);
        throw new Error('Falha ao salvar a imagem no armazenamento público do dispositivo.');
      }
    }
  }

  // Alterado: Remove a receita e o arquivo do local público (Directory.Documents)
  async removeRecipe(recipeId: string): Promise<void> {
    const savedRecipes = await this.getSavedRecipes();
    // Busca a receita pelo ID da refeição
    const recipeToRemove = savedRecipes.find(r => r.idMeal === recipeId);

    if (recipeToRemove && recipeToRemove.localImageUri) {
        // 1. Tenta remover o arquivo do local público
        try {
            // Precisamos extrair o nome do arquivo a partir da URI salva
            const pathSegments = recipeToRemove.localImageUri.split('/');
            const fileName = pathSegments[pathSegments.length - 1];

            await Filesystem.deleteFile({
                path: fileName,
                directory: Directory.Documents // DEVE ser o mesmo diretório usado para salvar
            });
        } catch (e) {
            // Se o usuário deletou o arquivo manualmente, esta operação pode falhar. Apenas avisamos.
            console.warn('Erro ao deletar arquivo público (pode já ter sido deletado):', e);
        }
    }
    
    // 2. Remove o metadado (referência) do Preferences
    const filteredRecipes = savedRecipes.filter(r => r.idMeal !== recipeId);
    await Preferences.set({
      key: this.STORAGE_KEY,
      value: JSON.stringify(filteredRecipes),
    });
  }

  async isRecipeSaved(recipeId: string): Promise<boolean> {
    const savedRecipes = await this.getSavedRecipes();
    return savedRecipes.some(r => r.idMeal === recipeId);
  }
}
