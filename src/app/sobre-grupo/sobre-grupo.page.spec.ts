import { ComponentFixture, TestBed } from '@angular/core/testing';
import { SobreGrupoPage } from './sobre-grupo.page';

describe('SobreGrupoPage', () => {
  let component: SobreGrupoPage;
  let fixture: ComponentFixture<SobreGrupoPage>;

  beforeEach(() => {
    fixture = TestBed.createComponent(SobreGrupoPage);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
