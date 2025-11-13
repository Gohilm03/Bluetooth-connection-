import { ComponentFixture, TestBed } from '@angular/core/testing';

import { BluetoothSpp } from './bluetooth-spp';

describe('BluetoothSpp', () => {
  let component: BluetoothSpp;
  let fixture: ComponentFixture<BluetoothSpp>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [BluetoothSpp]
    })
    .compileComponents();

    fixture = TestBed.createComponent(BluetoothSpp);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
