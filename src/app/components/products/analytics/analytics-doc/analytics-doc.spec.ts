import { ComponentFixture, TestBed } from '@angular/core/testing';

import { AnalyticsDoc } from './analytics-doc';

describe('AnalyticsDoc', () => {
  let component: AnalyticsDoc;
  let fixture: ComponentFixture<AnalyticsDoc>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AnalyticsDoc]
    })
    .compileComponents();

    fixture = TestBed.createComponent(AnalyticsDoc);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
