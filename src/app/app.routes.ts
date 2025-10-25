import { Routes } from '@angular/router';

// CORREÇÃO: Removemos a rota 'tabs' principal e elevamos as rotas filhas.
export const routes: Routes = [
  // 1. Rota de Redirecionamento Inicial
  {
    path: 'login',
    loadComponent: () => import('./login/login.page').then(m => m.LoginPage)
  },
  // Se o usuário acessar a raiz ('/'), ele será levado para o feed.
  {
    path: '',
    redirectTo: 'login',
    pathMatch: 'full',
  },

  // 2. Rota do Feed (página principal de navegação)
  {
    path: 'feed',
    loadComponent: () => import('./feed/feed.page').then((m) => m.FeedPage),
  },

  // 3. Rota de Receitas Salvas (página principal de navegação)
  {
    path: 'salvas',
    loadComponent: () => import('./receitas-salvas/receitas-salvas.page').then(m => m.ReceitasSalvasPage)
  },

  // 4. Rota Sobre o Grupo (página principal de navegação)
  {
    path: 'sobre-grupo',
    loadComponent: () => import('./sobre-grupo/sobre-grupo.page').then(m => m.SobreGrupoPage)
  },

  // 5. Rota de Detalhe da Receita
  // É crucial que esta rota esteja FORA de qualquer estrutura 'tabs'.
  {
    path: 'receita-detalhe/:id',
    loadComponent: () => import('./receita-detalhe/receita-detalhe.page').then((m) => m.ReceitaDetalhePage),
  },

  // 6. Rota 404/Wildcard (Caso nenhuma rota corresponda)
  {
    path: '**',
    redirectTo: 'login', // Pode redirecionar para uma página 404 ou para o feed.
    pathMatch: 'full',
  },
];
