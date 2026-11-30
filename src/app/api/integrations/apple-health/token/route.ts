import { NextRequest, NextResponse } from 'next/server';
import { withProfile } from '@/lib/api-utils';
import { getStatus, revokeToken, rotateToken } from '@/lib/integrations/appleHealth';

/** Status / create-or-rotate / revoke the Apple Health token of the ACTIVE profile. */
export async function GET(request: NextRequest) {
  return withProfile(request, async (profileId) => NextResponse.json(await getStatus(profileId)));
}

export async function POST(request: NextRequest) {
  return withProfile(request, async (profileId) => NextResponse.json({ token: await rotateToken(profileId) }));
}

export async function DELETE(request: NextRequest) {
  return withProfile(request, async (profileId) => {
    await revokeToken(profileId);
    return NextResponse.json({ ok: true });
  });
}
