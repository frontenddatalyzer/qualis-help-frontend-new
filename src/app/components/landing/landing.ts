import { Component, effect, untracked, HostListener } from '@angular/core';
import { Products } from '../../utils/products.enum';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { LandingService } from '../../services/landing.service';
import { marked } from 'marked';
import { DomSanitizer, SafeHtml, SafeResourceUrl } from '@angular/platform-browser';
import { GlobalService } from '../../services/global.service';

// Video model
export interface Video {
  youtubeId: string;      // https://www.youtube.com/watch?v=dQw4w9WgXcQ -> "dQw4w9WgXcQ"
  title: string;
  description: string;
  version: string;
  duration: number;       // minutes
  onboard: boolean;
  watched: boolean;
  product?: Products;     // optional: show only for this product
}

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
  selectedVideo: Video | null = null;
  videoUrl: SafeResourceUrl | null = null;

  // Video library
  videos: Video[] = [
    {
      youtubeId: '-9dePTlFfEg',
      title: 'Quality Management',
      description: 'Datalyzer Qualis Quality Management Software | SPC, FMEA, Gage Management, APQP& Six Sigma Analytics',
      version: '1.0',
      duration: 6.28,
      onboard: true,
      watched: false
    },
    {
      youtubeId: 'RvAwTLfOmsY',
      title: 'Real-Time SPC',
      description: 'Real-Time SPC Software with CMM Data – Automatic QDAS Integration with DataLyzer Qualis Explained',
      version: '2.0',
      duration: 3.18,
      onboard: true,
      watched: false
    },
    {
      youtubeId: 'QEviu1-IJtU',
      title: 'SPC Software',
      description: 'SPC Software | Statistical Process Control & Quality Management | Qualis',
      version: '2.1',
      duration: 6.22,
      onboard: false,
      watched: false
    }
    // ...add more videos here
  ];

  selectedProductVersionList: any[] = [
    { id: 1, version: '1.1.101.0' },
    { id: 2, version: '1.1.102.0' },
    { id: 3, version: '1.1.103.0' },
    { id: 4, version: '1.1.104.0' },
    { id: 5, version: '1.1.105.0' },
    { id: 6, version: '1.1.106.0' },
  ];
  folders: any[] = [
    {
      id: 1,
      text: 'Administrative Guide',
      version: '1.1.101.0',
      description: 'Installation, configuration, user management and system administration of Statistical Process Control.',
      firstDocId: 101
    },
    {
      id: 2,
      text: 'Hardware and Software Recommendations',
      version: '1.1.101.0',
      description: 'Supported hardware, operating systems, browsers, databases and minimum system requirements.',
      firstDocId: 201
    },
    {
      id: 3,
      text: 'Technical Reference Guides',
      version: '1.1.101.0',
      description: 'Detailed technical references covering architecture, data models, APIs and integrations.',
      firstDocId: 301
    },
    {
      id: 4,
      text: 'User Guides and Manuals',
      version: '1.1.101.0',
      description: 'Step by step instructions for charts, data collection, reports and everyday use of the product.',
      firstDocId: 401
    },
    {
      id: 5,
      text: 'Release Notes',
      version: '1.1.101.0',
      description: 'New features, improvements, bug fixes and known issues in this release.',
      firstDocId: 501
    }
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
        // this.filterVideos();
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
    // this.filterVideos();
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

  // Convert Markdown string to HTML for preview
  async markdownToHtml(md: string): Promise<SafeHtml> {
    const html = await marked(md || '');
    return this.sanitizer.bypassSecurityTrustHtml(html);
  }
  get filteredVideos(): Video[] {
    const q = (this.search || '').trim().toLowerCase();

    return this.videos.filter(v => {
      const productMatch = !v.product || v.product === this.selectedProduct;
      const textMatch =
        !q ||
        v.title.toLowerCase().includes(q) ||
        v.description.toLowerCase().includes(q) ||
        v.version.toLowerCase().includes(q);
      return productMatch && textMatch;
    });
  }
  getVideoId(value: string): string {
    const match = (value || '').match(
      /(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|shorts\/))([\w-]{11})/
    );
    return match ? match[1] : value;
  }
  // YouTube thumbnail from video id
  getThumbnail(video: Video): string {
    return `https://img.youtube.com/vi/${video.youtubeId}/hqdefault.jpg`;
  }
  // Open video in a new tab and mark as watched
  openVideo(video: Video) {
  const id = this.getVideoId(video.youtubeId);
  this.selectedVideo = video;
  this.videoUrl = this.sanitizer.bypassSecurityTrustResourceUrl(
    `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0`
  );
  video.watched = true;
}

  trackByVideoId(index: number, video: Video): string {
    return video.youtubeId;
  }


  closeVideo() {
  this.videoUrl = null;
  this.selectedVideo = null;
}

  @HostListener('document:keydown.escape')
  onEscape() {
    if (this.selectedVideo) this.closeVideo();
  }

  async onSearch() {
    // update the video list on every keystroke
    // this.filterVideos();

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