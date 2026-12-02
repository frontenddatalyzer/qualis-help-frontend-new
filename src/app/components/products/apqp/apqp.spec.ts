import { ComponentFixture, TestBed } from '@angular/core/testing';

import { Apqp } from './apqp';

describe('Apqp', () => {
  let component: Apqp;
  let fixture: ComponentFixture<Apqp>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Apqp]
    })
    .compileComponents();

    fixture = TestBed.createComponent(Apqp);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
