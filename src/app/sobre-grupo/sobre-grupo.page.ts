import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { IonicModule } from '@ionic/angular'; // Importa IonicModule para ter acesso a IonCard, IonSegment, IonIcon, etc.
import { RouterModule } from '@angular/router';

@Component({
  selector: 'app-grupo',
  templateUrl: './sobre-grupo.page.html',
  styleUrls: ['./sobre-grupo.page.scss'],
  standalone: true,
  imports: [IonicModule, CommonModule, FormsModule, RouterModule]
})
// A classe DEVE ser exportada para que o compilador a encontre.
export class SobreGrupoPage implements OnInit { 
  
  // Define o segmento ativo por padrão: 'app' ou 'grupo'
  // Usamos signals para reatividade
  activeSegment = signal<'app' | 'grupo' | 'notas'>('app'); 

  // --- Dados do App ---
  appDetails = {
    title: 'Sabor App',
    subtitle: 'Aplicativo de Receitas com API de Alimentos',
    description: 'Este projeto se concentra em um aplicativo de receitas que consome uma API de alimentos. Ele atende a todos os critérios, incluindo a utilização de recursos nativos e de um Feed.',
    projectIdea: 'Um aplicativo que permite aos usuários explorar e salvar receitas de diversas culinarias. O feed principal exibirá novas receitas que se atualizam periodicamente, consumindo uma API de alimentos.',
    features: [
      { name: 'Feed', description: 'A página inicial do aplicativo será um feed de receitas, usando a API para exibir as informações de forma dinâmica.' },
      { name: 'Autenticação e Cadastro', description: 'Implementa o Firebase para gerenciar o login e o cadastro de novos usuários.' },
      { name: 'APIs Usadas', description: 'Utiliza uma API gratuita como a TheMealDB. Oferece endpoints para buscar receitas e ingredientes. A API escolhida fornece informações como imagens e textos.' },
      { name: 'Recurso Nativo', description: 'Usa o sistema de armazenamento para persistir as receitas favoritas do usuário, permitindo que ele as visualize mesmo sem conexão com a internet (Recurso nativo no contexto de PWA/Mobile).' }
    ],
    version: '1.0.0'
  };

  // --- Dados do Grupo ---
  groupDetails = {
    students: [
      'Luis Augusto Braga Rangel',
      'Rayane Gomes Moura',
      'Mattheus Bueno Alves dos Santos'
    ],
    courseDetails: {
      course: 'Análise e Desenvolvimento de Sistemas',
      period: '4º período',
      year: '2020.2',
      class: 'Manhã',
      unit: 'Bangu'
    }
  };

  constructor() { }

  ngOnInit() {
    // Inicialização do componente
  }

  /**
   * Função chamada ao trocar o ion-segment, atualizando a aba ativa.
   * @param event O evento de mudança do Ionic Segment.
   */
  segmentChanged(event: any) {
    this.activeSegment.set(event.detail.value);
  }
}
