import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Button } from './button';

// An attribute-selector component needs a host <button> / <a> to attach to, hence this wrapper.
@Component({
  imports: [Button],
  template: `
    <form>
      <button quizzButton id="default">Annuler</button>
      <button quizzButton id="submit" type="submit" variant="secondary" size="sm">Enregistrer</button>
      <a quizzButton id="link" href="/component-showcase">Voir tout</a>
      <button quizzButton id="with-icon">Suivant <span icon>›</span></button>
    </form>
  `,
})
class TestHost {}

describe('Button', () => {
  let fixture: ComponentFixture<TestHost>;
  const get = (id: string): HTMLElement => fixture.nativeElement.querySelector(`#${id}`);

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TestHost],
    }).compileComponents();

    fixture = TestBed.createComponent(TestHost);
    await fixture.whenStable();
  });

  it('defaults to type="button" so it never submits a form by accident', () => {
    expect(get('default').getAttribute('type')).toBe('button');
  });

  it('keeps the type given by the parent', () => {
    expect(get('submit').getAttribute('type')).toBe('submit');
  });

  it('sets no type on a link', () => {
    expect(get('link').hasAttribute('type')).toBe(false);
  });

  it('applies the variant and size modifier classes', () => {
    expect(get('default').className).toBe('quizz-button');
    expect(get('submit').classList).toContain('quizz-button--secondary');
    expect(get('submit').classList).toContain('quizz-button--sm');
  });

  it('projects the icon before the text, whatever the order written by the parent', () => {
    expect(get('with-icon').textContent?.trim()).toMatch(/^›/);
  });
});
