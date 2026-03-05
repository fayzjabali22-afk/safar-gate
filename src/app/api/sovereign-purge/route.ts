import { NextResponse } from 'next/server';

/**
 * @file src/app/api/sovereign-purge/route.ts
 * @description [DEACTIVATED - SC-666-COMPLETE]
 * تم إبطال مفعول هذا السلاح بعد نجاح عملية التطهير الماسي.
 * يُمنع إعادة تفعيله إلا بأمر سيادي خاص.
 */

export async function GET() {
    return NextResponse.json({ 
        status: 'DEACTIVATED', 
        message: '[بروتوكول التطهير]: العملية اكتملت بنجاح سحيق. تم إغلاق وتأمين صمام الإبادة لحماية استقرار القلعة.' 
    });
}
