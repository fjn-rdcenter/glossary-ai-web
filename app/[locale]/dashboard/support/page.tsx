import { Suspense } from "react";
import { SupportListView } from "./support-list-view";

export default function SupportPage() {
  // The list reads its filters from the address.
  return (
    <Suspense>
      <SupportListView />
    </Suspense>
  );
}
