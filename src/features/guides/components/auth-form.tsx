"use client";

import dynamic from "next/dynamic";

// Auth pages have no catalog or D1 work. Avoid rendering the large registration
// tree in the Worker on every HTML request; RSC carries only these small props.
const ClientAuthForm = dynamic(
  () =>
    import("@/features/partners/components/auth-form").then(
      (module) => module.AuthForm,
    ),
  { ssr: false, loading: () => <p role="status">Loading account form…</p> },
);

export function GuideAuthForm(props: { register?: boolean; shared: boolean }) {
  return <ClientAuthForm {...props} />;
}
