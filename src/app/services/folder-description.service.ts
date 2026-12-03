import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, of } from 'rxjs';
import { catchError, map, shareReplay } from 'rxjs/operators';
import { environment } from '../../environments/environments';

// "  Release Notes " → "release notes" (so small spacing/case differences still match)
export function normalizeFolderName(text: string): string {
  return (text ?? '').trim().toLowerCase().replace(/\s+/g, ' ');
}

@Injectable({
  providedIn: 'root'
})
export class FolderDescriptionService {
  private endpoint = `${environment.apiUrl}/descriptions`;
  private cache$?: Observable<Record<string, string>>;

  constructor(private http: HttpClient) {}

  // Returns { "administrative guide": "Installation, configuration...", ... }
  // Loaded once and reused for every product and version
  getDescriptions(): Observable<Record<string, string>> {
    if (!this.cache$) {
      const params = new HttpParams().set('pagination[pageSize]', '100');

      this.cache$ = this.http.get<any>(this.endpoint, { params }).pipe(
        map(res => {
          const result: Record<string, string> = {};
          for (const item of res?.data ?? []) {
            if (item.folders && item.description) {
              result[normalizeFolderName(item.folders)] = item.description;
            }
          }
          return result;
        }),
        catchError(err => {
          console.error('Description API Error:', err);
          this.cache$ = undefined; // try again next time
          return of({});
        }),
        shareReplay(1)
      );
    }
    return this.cache$;
  }
}