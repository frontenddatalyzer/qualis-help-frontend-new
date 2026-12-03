import { Component, effect, untracked, HostListener } from '@angular/core';
import { Products } from '../../utils/products.enum';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { LandingService } from '../../services/landing.service';
import { marked } from 'marked';
import { DomSanitizer, SafeHtml, SafeResourceUrl } from '@angular/platform-browser';
import { GlobalService } from '../../services/global.service';
import { VideoService, Video } from '../../services/video.service';
import { FolderDescriptionService, normalizeFolderName } from '../../services/folder-description.service';

// One entry in the Version dropdown
export interface ProductVersion {
  version: string;   // e.g. "1.2.101.0"
  node: any;         // the "SPC Version 1.2.101.0" folder from Strapi
}

// One card on the home page
export interface FolderCard {
  id: number;
  key: string;
  text: string;
  description: string | null;
  firstDocId: number | null;
  docCount: number;
}

@Component({
  selector: 'app-landing',
  imports: [CommonModule, FormsModule, RouterModule],
  templateUrl: './landing.html',
  styleUrl: './landing.scss'
})
export class Landing {
  videos: Video[] = [];
  videosLoading = false;

  get selectedProduct(): Products {
    return this.globalService.selectedProduct();
  }

  get selectedVersion(): string | null {
    return this.globalService.selectedVersion();
  }

  search = '';
  videoSearch = '';
  loading = false;
  error: string | null = null;

  versions: ProductVersion[] = [];
  folders: FolderCard[] = [];
  allDocs: any[] = [];        // documents of the selected version only (used by search)
  searchResults: any[] = [];

  selectedVideo: Video | null = null;
  videoUrl: SafeResourceUrl | null = null;

  // Video library (moves to Strapi in the next step)
  // videos: Video[] = [
  //   {
  //     youtubeId: '-9dePTlFfEg',
  //     title: 'Quality Management',
  //     description: 'Datalyzer Qualis Quality Management Software | SPC, FMEA, Gage Management, APQP& Six Sigma Analytics',
  //     version: '1.0',
  //     duration: 6.28,
  //     onboard: true,
  //     watched: false
  //   },
  //   {
  //     youtubeId: 'RvAwTLfOmsY',
  //     title: 'Real-Time SPC',
  //     description: 'Real-Time SPC Software with CMM Data – Automatic QDAS Integration with DataLyzer Qualis Explained',
  //     version: '2.0',
  //     duration: 3.18,
  //     onboard: true,
  //     watched: false
  //   },
  //   {
  //     youtubeId: 'QEviu1-IJtU',
  //     title: 'SPC Software',
  //     description: 'SPC Software | Statistical Process Control & Quality Management | Qualis',
  //     version: '2.1',
  //     duration: 6.22,
  //     onboard: false,
  //     watched: false
  //   }
  // ];
  folderDescriptions: Record<string, string> = {};

  constructor(
    private landingService: LandingService,
    private videoService: VideoService,
    private folderDescriptionService: FolderDescriptionService,
    private router: Router,
    private sanitizer: DomSanitizer,
    private globalService: GlobalService
  ) {
    this.folderDescriptionService.getDescriptions()
    .subscribe(descriptions => {
      console.log('DESCRIPTIONS', descriptions);
      this.folderDescriptions = descriptions;
    });

    // Product changed (from header) → reload that product's tree
    effect(() => {
      this.globalService.selectedProduct();

      untracked(() => {
        this.search = '';
        this.videoSearch = '';
        this.searchResults = [];
        this.loadAllDocs();
        this.loadVideos();
      });
    });
  }

  get productSlug(): string {
    return this.landingService.getSlug(this.selectedProduct);
  }

  // ---------- Load product tree ----------

  loadAllDocs() {
    this.loading = true;
    this.error = null;
    this.versions = [];
    this.folders = [];
    this.allDocs = [];

    this.landingService.getDocumentationNodes(this.selectedProduct).subscribe({
      next: (response: any) => {
        const data: any[] = response?.data ?? [];

        // Find the real root ("spc"), not just data[0] (the API also returns old top-level items)
        const root =
          data.find(n => !n.parent && n.text?.trim().toLowerCase() === this.productSlug) ?? data[0];

        // Root children that have a version number = versions
        this.versions = (root?.children ?? [])
          .map((node: any) => ({ version: this.getVersionNumber(node), node }))
          .filter((v: any) => !!v.version)
          .sort((a: ProductVersion, b: ProductVersion) => this.compareVersionsDesc(a.version, b.version));

        // Keep the current version if it exists for this product, else pick the latest
        const current = this.selectedVersion;
        const keep = this.versions.some(v => v.version === current);
        this.globalService.setVersion(keep ? current : this.versions[0]?.version ?? null);

        this.applyVersion();
        this.loading = false;
      },
      error: (err) => {
        this.error = 'Failed to load documents. Please try again later.';
        this.loading = false;
        console.error(err);
      }
    });
  }

  loadVideos() {
    const product = this.selectedProduct;
    this.videosLoading = true;
    this.videos = [];

    this.videoService.getVideos(product).subscribe(videos => {
      if (product !== this.selectedProduct) return; // user switched product meanwhile → ignore old result
      this.videos = videos;
      this.videosLoading = false;
    });
  }

  // ---------- Version ----------

  onVersionChange(version: string) {
    this.globalService.setVersion(version);
    this.search = '';
    this.searchResults = [];
    this.applyVersion();
  }

  // Build cards + search list from the selected version's folder
  private applyVersion() {
    const versionNode = this.versions.find(v => v.version === this.selectedVersion)?.node;
    const childFolders: any[] = versionNode?.children ?? [];

    this.folders = childFolders.map(folder => {
      const docs = this.flattenDocs(folder.children ?? []);
      const text = this.removeVersion(folder.text, this.selectedVersion);
      return {
        id: folder.id,
        key: normalizeFolderName(text),
        text,
        description: folder.description ?? null,
        firstDocId: docs[0]?.id ?? null,
        docCount: docs.length
      };
    });

    console.log('FOLDERS', this.folders.map(f => ({ key: f.key, own: f.description })));

    this.allDocs = this.flattenDocs(childFolders);
  }

  // "SPC Version 1.2.101.0" → "1.2.101.0" (uses the Strapi field first)
  private getVersionNumber(node: any): string | null {
    if (node?.versionNumber) return String(node.versionNumber).trim();
    const match = (node?.text ?? '').match(/\d+(\.\d+)+/);
    return match ? match[0] : null;
  }

  // "Administrative Guide 1.2.101.0" → "Administrative Guide"
  private removeVersion(text: string, version: string | null): string {
    const clean = (text ?? '').trim();
    return version ? clean.replace(version, '').trim() : clean;
  }

  // Sorts latest first: 1.2.101.0 before 1.1.106.0 before 1.1.99.0
  private compareVersionsDesc(a: string, b: string): number {
    const pa = a.split('.').map(Number);
    const pb = b.split('.').map(Number);
    for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
      const diff = (pb[i] ?? 0) - (pa[i] ?? 0);
      if (diff !== 0) return diff;
    }
    return 0;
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

  // ---------- Document search (selected version only) ----------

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

    const results = this.allDocs
      .map(doc => {
        const contentLower = (doc.content || '').toLowerCase();
        const index = contentLower.indexOf(q);
        if (index === -1) return null;

        const snippetStart = Math.max(0, index - 50);
        const snippetEnd = Math.min(doc.content.length, index + q.length + 50);
        let snippet = doc.content.substring(snippetStart, snippetEnd);

        const safeQ = q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        snippet = snippet.replace(new RegExp(`(${safeQ})`, 'ig'), '<mark>$1</mark>');

        return { ...doc, snippet };
      })
      .filter(Boolean);

    for (const doc of results) {
      doc.snippet = await this.markdownToHtml(doc.snippet);
    }

    this.searchResults = results;
  }

  // ---------- Videos ----------

  get filteredVideos(): Video[] {
    const q = this.videoSearch.trim().toLowerCase();
    if (!q) return this.videos;

    return this.videos.filter(v =>
      v.title.toLowerCase().includes(q) ||
      v.description.toLowerCase().includes(q)
    );
  }

  getVideoId(value: string): string {
    const match = (value || '').match(
      /(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|shorts\/))([\w-]{11})/
    );
    return match ? match[1] : value;
  }

  openVideo(video: Video) {
    this.selectedVideo = video;
    this.videoUrl = this.sanitizer.bypassSecurityTrustResourceUrl(
      `https://www.youtube-nocookie.com/embed/${video.youtubeId}?autoplay=1&rel=0`
    );
  }

  closeVideo() {
    this.videoUrl = null;
    this.selectedVideo = null;
  }

  @HostListener('document:keydown.escape')
  onEscape() {
    if (this.selectedVideo) this.closeVideo();
  }

  gotoHelp() {
    this.router.navigate(['/products', this.productSlug]);
  }
}