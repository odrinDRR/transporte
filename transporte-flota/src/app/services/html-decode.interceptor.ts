import { Injectable } from '@angular/core';
import { HttpRequest, HttpHandler, HttpEvent, HttpInterceptor, HttpResponse } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { environment } from '../../environments/environment';

const HTML_ENTITIES: Record<string, string> = {
  '&aacute;': 'á',
  '&eacute;': 'é',
  '&iacute;': 'í',
  '&oacute;': 'ó',
  '&uacute;': 'ú',
  '&uuml;': 'ü',
  '&ntilde;': 'ñ',
  '&Aacute;': 'Á',
  '&Eacute;': 'É',
  '&Iacute;': 'Í',
  '&Oacute;': 'Ó',
  '&Uacute;': 'Ú',
  '&Uuml;': 'Ü',
  '&Ntilde;': 'Ñ',
  '&iquest;': '¿',
  '&iexcl;': '¡',
  '&deg;': '°',
  '&ordm;': 'º',
  '&ordf;': 'ª'
};

const ENTITY_PATTERN = /&(?:[a-zA-Z]+);/g;

@Injectable()
export class HtmlDecodeInterceptor implements HttpInterceptor {
  intercept(request: HttpRequest<any>, next: HttpHandler): Observable<HttpEvent<any>> {
    if (!request.url.startsWith(environment.apiUrl)) {
      return next.handle(request);
    }

    return next.handle(request).pipe(
      map(event => {
        if (event instanceof HttpResponse && event.body != null) {
          return event.clone({ body: this.decodeValue(event.body) });
        }
        return event;
      })
    );
  }

  private decodeValue(value: any): any {
    if (value == null) {
      return value;
    }

    if (typeof value === 'string') {
      return value.includes('&')
        ? value.replace(ENTITY_PATTERN, match => HTML_ENTITIES[match] ?? match)
        : value;
    }

    if (Array.isArray(value)) {
      return value.map(item => this.decodeValue(item));
    }

    if (
      value instanceof Blob ||
      value instanceof ArrayBuffer ||
      value instanceof Date
    ) {
      return value;
    }

    if (typeof value === 'object') {
      const decoded: Record<string, any> = {};
      for (const key of Object.keys(value)) {
        decoded[key] = this.decodeValue(value[key]);
      }
      return decoded;
    }

    return value;
  }
}
