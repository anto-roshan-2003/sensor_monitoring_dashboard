import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';

@Injectable({
  providedIn: 'root'
})
export class AppConfigService {

  private config: any;

  constructor(private http: HttpClient) {}

  // Load config.json before app starts
  loadConfig(): Promise<void> {
    return this.http.get('/assets/config.json')
      .toPromise()
      .then(data => {
        this.config = data;
        console.log('✅ Config loaded:', this.config);
      })
      .catch(err => {
        console.error('❌ Failed to load config.json', err);
      });
  }

  // Build full middleware URL from parts
  get middlewareUrl(): string {
    const protocol = this.config?.MIDDLEWARE_PROTOCOL || 'http';
    const host = this.config?.MIDDLEWARE_HOST || 'localhost';
    const port = this.config?.MIDDLEWARE_PORT || '3000';

    return `${protocol}://${host}:${port}`;
  }
}
