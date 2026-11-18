import { NextResponse } from "next/server";
import { Resend } from "resend";
import { adminDb } from "@/lib/firebaseAdmin";

const resend = new Resend(process.env.RESEND_API_KEY);

export async function POST(req: Request) {
  try {
    const { email } = await req.json();

    if (!email) {
      return NextResponse.json(
        { success: false, message: "කරුණාකර ඔබගේ Email ලිපිනය ඇතුළත් කරන්න." },
        { status: 400 }
      );
    }

    const cleanEmail = email.trim().toLowerCase();
    const userRef = adminDb.collection("users").doc(cleanEmail);
    const userSnap = await userRef.get();

    if (!userSnap.exists) {
      return NextResponse.json(
        { success: false, message: "මෙම Email ලිපිනයෙන් ලියාපදිංචි වූ ගිණුමක් හමු නොවීය." },
        { status: 404 }
      );
    }

    const userData = userSnap.data();

    // Google ගිණුමක් නම් Password Reset අවශ්‍ය නොවන බව දැන්වීම
    if (userData?.authProvider === "google" && !userData?.password) {
      return NextResponse.json(
        {
          success: false,
          message: "මෙම ගිණුම Google හරහා සාදා ඇත. කරුණාකර 'Google මගින් ඇතුළු වන්න' භාවිතා කරන්න.",
        },
        { status: 400 }
      );
    }

    // ඉලක්කම් 6ක OTP එකක් සෑදීම
    const resetOtp = Math.floor(100000 + Math.random() * 900000).toString();
    const resetOtpExpiresAt = Date.now() + 10 * 60 * 1000; // විනාඩි 10යි

    // Resend හරහා OTP Email යැවීම
    try {
      await resend.emails.send({
        from: "ගණිත මිතුරා <noreply@ganan.com.lk>",
        to: [cleanEmail],
        subject: "ගණිත මිතුරා AI - මුරපදය වෙනස් කිරීමේ OTP කේතය",
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 500px; margin: 0 auto; padding: 20px; border: 1px solid #e2e8f0; border-radius: 12px; background-color: #ffffff;">
            <h2 style="color: #059669; text-align: center;">ගණිත මිතුරා AI 📐</h2>
            <p style="color: #334155;">ආයුබෝවන් <b>${userData?.name || "මිතුරා"}</b>,</p>
            <p style="color: #334155;">ඔබගේ ගිණුමේ මුරපදය (Password) නැවත සැකසීම සඳහා පහත OTP අංකය ඇතුළත් කරන්න:</p>
            <div style="background-color: #ecfdf5; border: 1px solid #a7f3d0; padding: 15px; text-align: center; font-size: 32px; font-weight: bold; letter-spacing: 6px; color: #065f46; border-radius: 8px; margin: 20px 0;">
              ${resetOtp}
            </div>
            <p style="font-size: 13px; color: #64748b; text-align: center;">මෙම අංකය විනාඩි 10ක් ඇතුළත කල්ඉක්මවයි.</p>
          </div>
        `,
      });
    } catch (emailErr) {
      console.error("Resend Reset Email Error:", emailErr);
      return NextResponse.json(
        { success: false, message: "OTP Email එක යැවීමට නොහැකි විය. නැවත උත්සාහ කරන්න." },
        { status: 500 }
      );
    }

    // Firestore හි OTP සේව් කිරීම
    await userRef.update({
      resetOtp,
      resetOtpExpiresAt,
    });

    return NextResponse.json({
      success: true,
      message: "OTP කේතය ඔබගේ Email ලිපිනයට යවන ලදී.",
    });
  } catch (error: any) {
    console.error("FORGOT PASSWORD ERROR:", error);
    return NextResponse.json(
      { success: false, message: error.message || "දෝෂයක් සිදුවිය." },
      { status: 500 }
    );
  }
}