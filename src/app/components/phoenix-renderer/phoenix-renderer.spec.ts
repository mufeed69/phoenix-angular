import { ComponentFixture, TestBed } from '@angular/core/testing';

import { PhoenixRenderer } from './phoenix-renderer';

describe('PhoenixRenderer', () => {
  let component: PhoenixRenderer;
  let fixture: ComponentFixture<PhoenixRenderer>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PhoenixRenderer]
    })
    .compileComponents();

    fixture = TestBed.createComponent(PhoenixRenderer);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
