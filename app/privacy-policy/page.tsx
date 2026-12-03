import { redirect } from 'next/navigation';

export default function PrivacyPolicyRedirectPage() {
  redirect('/docs/legal/privacy');
}
