import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ApqpDoc } from './apqp-doc';

describe('ApqpDoc', () => {
  let component: ApqpDoc;
  let fixture: ComponentFixture<ApqpDoc>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ApqpDoc]
    })
    .compileComponents();

    fixture = TestBed.createComponent(ApqpDoc);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
