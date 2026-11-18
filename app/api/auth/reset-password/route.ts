import { NextResponse } from "next/server";
import { adminDb } from "@/lib/firebaseAdmin";

export async function POST(req: Request) {
  try {
    const { email, otp, newPassword } = await req.json();

    if (!email || !otp || !newPassword) {
      return NextResponse.json(
        { success: false, message: "සියලුම තොරතුරු ඇතුළත් කරන්න." },
        { status: 400 }
      );
    }

    if (newPassword.length < 6) {
      return NextResponse.json(
        { success: false, message: "නව මුරපදය අවම වශයෙන් අක්ෂර 6ක් විය යුතුය." },
        { status: 400 }
      );
    }

    const cleanEmail = email.trim().toLowerCase();
    const userRef = adminDb.collection("users").doc(cleanEmail);
    const userSnap = await userRef.get();

    if (!userSnap.exists) {
      return NextResponse.json(
        { success: false, message: "ගිණුම හමු නොවීය." },
        { status: 404 }
      );
    }

    const userData = userSnap.data();

    // OTP නිවැරදිදැයි පරීක්ෂා කිරීම
    if (!userData?.resetOtp || userData.resetOtp !== otp.trim()) {
      return NextResponse.json(
        { success: false, message: "ඇතුළත් කළ OTP කේතය වැරදියයි!" },
        { status: 400 }
      );
    }

    // OTP කල්ඉක්මවා ඇත්දැයි පරීක්ෂා කිරීම
    if (!userData?.resetOtpExpiresAt || Date.now() > userData.resetOtpExpiresAt) {
      return NextResponse.json(
        { success: false, message: "OTP කේතය කල්ඉක්මවා ඇත. නැවත OTP එකක් ලබාගන්න." },
        { status: 400 }
      );
    }

    // Firestore හි නව Password එක Update කිරීම
    await userRef.update({
      password: newPassword,
      isVerified: true,
      resetOtp: null,
      resetOtpExpiresAt: null,
    });

    return NextResponse.json({
      success: true,
      message: "මුරපදය සාර්ථකව වෙනස් කරන ලදී!",
    });
  } catch (error: any) {
    console.error("RESET PASSWORD ERROR:", error);
    return NextResponse.json(
      { success: false, message: error.message || "මුරපදය වෙනස් කිරීමට නොහැකි විය." },
      { status: 500 }
    );
  }
}