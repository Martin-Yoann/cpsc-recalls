import { NextResponse, type NextRequest } from 'next/server';
import { LOCALE_COOKIE, publicLocale } from './lib/i18n/locale';

/** Resolve preferences through the public rollout policy, including old Spanish cookies. */
export function proxy(request: NextRequest) {
  const query = request.nextUrl.searchParams.get('lang');
  const existing = request.cookies.get(LOCALE_COOKIE)?.value;
  const accepted = request.headers.get('accept-language')?.split(',')[0];
  const locale = publicLocale(query ?? existing ?? accepted);
  if (!query && existing === locale) return NextResponse.next();
  request.cookies.set(LOCALE_COOKIE, locale);
  const response = NextResponse.next({ request: { headers: request.headers } });
  response.cookies.set(LOCALE_COOKIE, locale, { path: '/', maxAge: 31536000, sameSite: 'lax', secure: request.nextUrl.protocol === 'https:' });
  return response;
}

export const config = { matcher: ['/((?!api|_next|favicon.ico|.*\\..*).*)'] };
