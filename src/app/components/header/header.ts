import { Component, ElementRef, HostListener, inject, OnInit, signal, viewChild } from '@angular/core';
import { Products } from '../../utils/products.enum';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { GlobalService } from '../../services/global.service';

@Component({
  selector: 'app-header',
  imports: [
    CommonModule,
    FormsModule
  ],
  templateUrl: './header.html',
  styleUrl: './header.scss'
})
export class Header implements OnInit {
  helpBlock = viewChild<ElementRef<HTMLElement>>('helpBlock');
  showHelpDropdown = signal(false);

  constructor(
    protected globalService: GlobalService
  ) {}

  ngOnInit(): void {
    
  }

  toggleHelpDropdown() {
    this.showHelpDropdown.update(v => !v);
  }

  onProductSwitch(product: Products) {
    this.globalService.setProduct(product);
    this.showHelpDropdown.set(false);
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent) {
    const block = this.helpBlock()?.nativeElement;
    if (block && !block.contains(event.target as Node)) {
      this.showHelpDropdown.set(false);
    }
  }
}
