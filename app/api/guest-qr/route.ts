import type { NextRequest } from 'next/server';
import QRCode from 'qrcode';
import { requestOrigin } from '../../../lib/party-server';

export async function GET(request: NextRequest) {
  const configured = process.env.PARTY_PUBLIC_URL;
  const origin = configured || requestOrigin(request);
  const png = await QRCode.toBuffer(new URL('/', origin).href, { width: 240, margin: 4, errorCorrectionLevel: 'M' });
  return new Response(new Uint8Array(png), { headers: { 'Content-Type': 'image/png', 'Cache-Control': 'no-store' } });
}
