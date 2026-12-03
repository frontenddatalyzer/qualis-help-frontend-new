import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, of } from 'rxjs';
import { catchError, map } from 'rxjs/operators';
import { environment } from '../../environments/environments';
import { Products } from '../utils/products.enum';

export interface Video {
  youtubeId: string;
  title: string;
  description: string;
  duration: number;
  product?: Products;
}

@Injectable({
  providedIn: 'root'
})
export class VideoService {
  private endpoint = `${environment.apiUrl}/videos`;

  constructor(private http: HttpClient) {}

  // Videos for this product + videos marked "ALL"
  getVideos(product: Products): Observable<Video[]> {
    const params = new HttpParams()
      .set('filters[product][$in][0]', product)
      .set('filters[product][$in][1]', 'ALL')
      .set('sort[0]', 'createdAt:asc')
      .set('pagination[pageSize]', '100');

    return this.http.get<any>(this.endpoint, { params }).pipe(
      map(res => (res?.data ?? []).map((v: any): Video => ({
        youtubeId: this.getVideoId(v.youtubeUrl),
        title: v.title ?? '',
        description: v.description ?? '',
        duration: v.duration ?? 0,
        product: v.product
      }))),
      catchError(err => {
        console.error('Video API Error:', err);
        return of([]);
      })
    );
  }

  // Full YouTube link → 11-character id (a plain id is returned as it is)
  getVideoId(value: string): string {
    const match = (value || '').match(
      /(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|shorts\/))([\w-]{11})/
    );
    return match ? match[1] : (value || '').trim();
  }
}