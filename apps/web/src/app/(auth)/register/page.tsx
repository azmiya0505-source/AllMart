import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { RegisterForm } from '../../../components/auth';

export async function generateMetadata(): Promise<Metadata> {
  const tRegister = await getTranslations('auth.register');
  return {
    title: tRegister('pageTitle'),
  };
}

/**
 * Thin route entry for /register: renders the centered Sign Up flow inside RootLayout's Container.
 */
export default function RegisterPage() {
  return (
    <div className="py-2 tablet:py-6">
      <RegisterForm />
    </div>
  );
}
