import { NextResponse } from "next/server";
import { adminDb } from "@/lib/firebaseAdmin";
import { Timestamp } from "firebase-admin/firestore";

export async function POST(req: Request) {
  try {
    const { email } = await req.json();

    if (!email) {
      return NextResponse.json({ error: "Email missing" }, { status: 400 });
    }

    const cleanEmail = email.trim().toLowerCase();
    const now = new Date();
    const expiryDate = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000); // හරියටම දින 30ක්
    const currentMonthStr = now.toISOString().slice(0, 7);
    const currentDayStr = now.toISOString().slice(0, 10);

    const userRef = adminDb.collection("users").doc(cleanEmail);

    await userRef.set(
      {
        email: cleanEmail,
        plan: "pro",
        isPaid: true,
        packageExpiry: Timestamp.fromDate(expiryDate),
        lastPaymentDate: Timestamp.fromDate(now),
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
      },
      { merge: true }
    );

    return NextResponse.json({
      success: true,
      expiresAt: expiryDate.toISOString(),
    });
  } catch (err: any) {
    console.error("Upgrade Error:", err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}