import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { SvgChevron } from './chevron';

// An attribute-selector component needs a host <svg> to attach to, hence this wrapper.
@Component({
  imports: [SvgChevron],
  template: `<svg svgChevron class="parent-class"></svg>`,
})
class TestHost {}

describe('SvgChevron', () => {
  let fixture: ComponentFixture<TestHost>;
  let svg: SVGSVGElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TestHost],
    }).compileComponents();

    fixture = TestBed.createComponent(TestHost);
    await fixture.whenStable();
    svg = fixture.nativeElement.querySelector('svg');
  });

  it('keeps the viewBox attribute case-sensitive', () => {
    expect(svg.getAttribute('viewBox')).toBe('0 0 320 512');
  });

  it('renders the path in the SVG namespace', () => {
    const path = svg.querySelector('path');
    expect(path?.namespaceURI).toBe('http://www.w3.org/2000/svg');
  });

  it('keeps the class given by the parent', () => {
    expect(svg.classList).toContain('parent-class');
  });
});
