import { NextResponse } from 'next/server';
import { getSysdate } from '@/lib/oracle';

export const dynamic = 'force-dynamic';

export async function GET() {
  const result = await getSysdate();
  return NextResponse.json(result);
}
