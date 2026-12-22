import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ComponentsShowcase } from './components-showcase';

describe('ComponentsShowcase', () => {
  let component: ComponentsShowcase;
  let fixture: ComponentFixture<ComponentsShowcase>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ComponentsShowcase],
    }).compileComponents();

    fixture = TestBed.createComponent(ComponentsShowcase);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
