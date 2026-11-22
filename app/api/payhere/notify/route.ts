import { NextResponse } from 'next/server';
import crypto from 'crypto';
import { adminDb } from '@/lib/firebaseAdmin';
import { Timestamp } from 'firebase-admin/firestore';

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const merchant_id = formData.get('merchant_id')?.toString() || '';
    const order_id = formData.get('order_id')?.toString() || '';
    const payhere_amount = formData.get('payhere_amount')?.toString() || '';
    const payhere_currency = formData.get('payhere_currency')?.toString() || '';
    const status_code = formData.get('status_code')?.toString() || '';
    const md5sig = formData.get('md5sig')?.toString() || '';
    
    const email = formData.get('custom_1')?.toString() || formData.get('email')?.toString() || ''; 
    const merchant_secret = process.env.PAYHERE_MERCHANT_SECRET || '';

    const hashedSecret = crypto
      .createHash('md5')
      .update(merchant_secret)
      .digest('hex')
      .toUpperCase();

    const localMd5Sig = crypto
      .createHash('md5')
      .update(
        merchant_id +
        order_id +
        payhere_amount +
        payhere_currency +
        status_code +
        hashedSecret
      )
      .digest('hex')
      .toUpperCase();

    if (localMd5Sig === md5sig && status_code === '2') {
      if (email) {
        const cleanEmail = email.trim().toLowerCase();
        const userRef = adminDb.collection('users').doc(cleanEmail);

        const now = new Date();
        const expiryDate = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000); // දින 30ක්
        const currentMonthStr = now.toISOString().slice(0, 7);
        const currentDayStr = now.toISOString().slice(0, 10);

        await userRef.set({
          email: cleanEmail,
          isPaid: true,
          plan: 'pro',
          packageExpiry: Timestamp.fromDate(expiryDate),
          lastPaymentDate: Timestamp.fromDate(now),
          updatedAt: now.toISOString(),
          dailyUsage: {
            askQuestions: 0,
            photoScans: 0,
            lastResetDate: currentDayStr,
          },
          monthlyUsage: {
            paperGen: 0,
            paper1Count: 0,
            paper2Count: 0,
            lastResetMonth: currentMonthStr,
          },
          limits: {
            maxDailyQuestions: 50,
            maxDailyScans: 50,
            maxMonthlyPapers: 10,
          },
        }, { merge: true });

        console.log(`Payment successful and user upgraded for 30 days: ${cleanEmail}`);
      } else {
        console.warn('Payment successful but no email found in custom_1.');
      }
    } else {
      console.warn('Payment signature verification failed or status is not 2.');
    }

    return NextResponse.json({ success: true }, { status: 200 });
  } catch (error) {
    console.error('PayHere Notify Error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}