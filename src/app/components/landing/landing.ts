import { Component, effect, untracked } from '@angular/core';
import { Products } from '../../utils/products.enum';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { LandingService } from '../../services/landing.service';
import { marked } from 'marked';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { GlobalService } from '../../services/global.service';

@Component({
  selector: 'app-landing',
  imports: [
    CommonModule,
    FormsModule,
    RouterModule
  ],
  templateUrl: './landing.html',
  styleUrl: './landing.scss'
})
export class Landing {
  get selectedProduct(): Products {
    return this.globalService.selectedProduct();
  }

  search: string = '';
  firstThreeDocs: any;
  loading = false;
  error: string | null = null;
  firstDocID: any;

  allDocs: any[] = [];
  searchResults: any[] = [];

  selectedProductVersionList: any[] = [
    {id: 1, version: '1.1.101.0'},
    {id: 2, version: '1.1.102.0'},
    {id: 3, version: '1.1.103.0'},
    {id: 4, version: '1.1.104.0'},
    {id: 5, version: '1.1.105.0'},
    {id: 6, version: '1.1.106.0'},
  ];

  constructor(
    private landingService: LandingService,
    private router: Router,
    private sanitizer: DomSanitizer,
    private globalService: GlobalService
  ) {
    effect(() => {
      const product = this.globalService.selectedProduct(); // watch this signal

      untracked(() => {
        this.search = '';
        this.searchResults = [];
        this.loadAllDocs();
      });
    });
  }

  get productSlug(): string {
    return this.landingService.getSlug(this.selectedProduct);
  }

  onProductSwitch(product: Products) {
    this.globalService.setProduct(product);
    this.search = '';
    this.searchResults = [];
    this.loadAllDocs();
  }

  loadAllDocs() {
    this.loading = true;
    this.error = null;

    this.landingService.getDocumentationNodes(this.selectedProduct).subscribe({
      next: (response: any) => {
        const treeData = response?.data ?? [];
        
        // Keep only items where showTree === true
        const filteredTreeData = (treeData[0]?.children ?? []).filter((item: any) => item.showTree);

        // Flatten all document nodes into a list
        this.allDocs = this.flattenDocs(filteredTreeData);

        // Store first 3 docs for home display
        this.firstThreeDocs = this.allDocs.slice(0, 3);

        // Store first document ID for gotoHelp()
        this.firstDocID = this.allDocs[0]?.id;

        this.loading = false;
      },
      error: (err) => {
        this.error = 'Failed to load documents. Please try again later.';
        this.loading = false;
        console.error(err);
      }
    });
  }

  flattenDocs(nodes: any[], result: any[] = [], seenIds = new Set()): any[] {
    for (const node of nodes) {
      if (node.type === 'document' && !seenIds.has(node.id)) {
        seenIds.add(node.id);
        result.push(node);
      }
      if (node.children?.length) {
        this.flattenDocs(node.children, result, seenIds);
      }
    }
    return result;
  }

  // 🔹 Convert Markdown string to HTML for preview
  async markdownToHtml(md: string): Promise<SafeHtml> {
    const html = await marked(md || '');
    return this.sanitizer.bypassSecurityTrustHtml(html);
  }

  async onSearch() {
    const q = this.search.trim().toLowerCase();
    if (!q) {
      this.searchResults = [];
      return;
    }

    // Find docs with matches
    const results = this.allDocs
      .map(doc => {
        const contentLower = (doc.content || '').toLowerCase();
        const index = contentLower.indexOf(q);

        if (index === -1) return null; // no match

        const snippetStart = Math.max(0, index - 50);
        const snippetEnd = Math.min(doc.content.length, index + q.length + 50);
        let snippet = doc.content.substring(snippetStart, snippetEnd);

        // Highlight search term (case-insensitive)
        const regex = new RegExp(`(${q})`, 'ig');
        snippet = snippet.replace(regex, '<mark>$1</mark>');

        return { ...doc, snippet };
      })
      .filter(Boolean);

    // Convert each snippet to HTML (Markdown → HTML)
    for (let doc of results) {
      doc.snippet = await this.markdownToHtml(doc.snippet);
    }

    this.searchResults = results;
  }

  gotoHelp() {
    this.router.navigate(['/products', this.productSlug]);
  }
}
