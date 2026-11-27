import { Suspense } from "react";
import EmailOtpContent from "./email-otp-content";

export default function EmailOtpPage() {
  return (
    <Suspense>
      <EmailOtpContent />
    </Suspense>
  );
}
