import { NzApiEnrolmentCheckout } from "@/components/nz-api-demo/NzApiEnrolmentCheckout";
import { loadNzApiDemoAgreement } from "@/lib/nz-api-demo/agreement";
import { nzApiDemoSubmissionsEnabled } from "@/lib/nz-api-demo/access";
import { defaultNzApiDemoFirstPaymentDate } from "@/lib/nz-api-demo/course";

export async function NzApiEnrolPage() {
  const agreement = await loadNzApiDemoAgreement();
  return (
    <NzApiEnrolmentCheckout
      defaultFirstPaymentDate={defaultNzApiDemoFirstPaymentDate()}
      submissionsOpen={nzApiDemoSubmissionsEnabled()}
      agreement={agreement}
    />
  );
}
