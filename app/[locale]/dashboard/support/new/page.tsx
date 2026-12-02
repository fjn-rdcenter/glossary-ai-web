import { Suspense } from "react";
import { SupportFormView } from "./support-form-view";

export default function NewSupportPostPage() {
  // The form reads what it reports from the address.
  return (
    <Suspense>
      <SupportFormView />
    </Suspense>
  );
}
