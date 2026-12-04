import { Component, ElementRef, HostListener, signal, viewChild } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router } from '@angular/router';
import { filter } from 'rxjs/operators';
import { Products } from '../../utils/products.enum';
import { GlobalService } from '../../services/global.service';
import { LandingService } from '../../services/landing.service';

@Component({
  selector: 'app-header',
  imports: [],
  templateUrl: './header.html',
  styleUrl: './header.scss'
})
export class Header {
  helpBlock = viewChild<ElementRef<HTMLElement>>('helpBlock');
  showHelpDropdown = signal(false);

  constructor(
    protected globalService: GlobalService,
    private landingService: LandingService,
    private router: Router
  ) {
    // Keep the header in sync with the URL: /products/fmea/... → FMEA
    this.router.events
      .pipe(
        filter((e): e is NavigationEnd => e instanceof NavigationEnd),
        takeUntilDestroyed()
      )
      .subscribe(e => this.syncProductFromUrl(e.urlAfterRedirects));
  }

  toggleHelpDropdown() {
    this.showHelpDropdown.update(v => !v);
  }

  onProductSwitch(product: Products) {
    this.showHelpDropdown.set(false);

    if (product !== this.globalService.selectedProduct()) {
      this.globalService.setProduct(product);
    }

    // From any content page, go back to the home page of the chosen product
    if (this.router.url !== '/') {
      this.router.navigate(['/']);
    }
  }

  private syncProductFromUrl(url: string) {
    const match = url.match(/^\/products\/([^/?#]+)/);
    if (!match) return; // home page or other pages → keep the current product

    const product = this.landingService.getProductBySlug(match[1]);
    if (product && product !== this.globalService.selectedProduct()) {
      this.globalService.setProduct(product);
    }
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent) {
    const block = this.helpBlock()?.nativeElement;
    if (block && !block.contains(event.target as Node)) {
      this.showHelpDropdown.set(false);
    }
  }
}